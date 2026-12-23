// Avisos de vagas compatíveis: por e-mail e por notificação neste aparelho.
import { DEFAULT_NOTIFICATION_PREFERENCES, VIBRATION_PATTERN } from '../domain/notificationHealth.js';
import { requestApi } from '../infrastructure/apiClient.js';
import { writeNotificationPreferences } from '../infrastructure/notificationPreferences.js';
import {
  createPushSubscription,
  findPushSubscription,
  isPushBlocked,
  isPushSupported,
} from '../infrastructure/pushSubscriptions.js';
import { describeError } from './errors.js';
import { showError, showMessage, whileBusy } from './feedback.js';
import { t } from './i18n.js';
import { isAppleMobile } from './installation.js';
import { getState, setState } from './store.js';

const PLACE = 'notifications';
const FAILED = 'O servidor não respondeu agora. Tente de novo em alguns minutos.';

const post = (path, body = {}) => requestApi(path, { method: 'POST', body });
const reportFailure = (error) => showError(PLACE, describeError(error, t(FAILED)));

/* ---------- e-mail ---------- */
const setDigestActive = (digestActive) => setState(({ account }) => ({ account: { ...account, digestActive } }));

export async function changeDigest(active) {
  setDigestActive(active);
  try {
    await requestApi('digest/subscription', { method: 'PUT', body: { active } });
    showMessage(PLACE, active ? t('E-mails ligados.') : t('E-mails desligados.'));
  } catch (error) {
    setDigestActive(!active);
    reportFailure(error);
  }
}

/* ---------- tipos de aviso e horário do resumo, guardados na conta ---------- */
export const notificationPreferencesOf = (account) => ({
  ...DEFAULT_NOTIFICATION_PREFERENCES,
  ...account?.notificationPreferences,
});

const deviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_NOTIFICATION_PREFERENCES.timezone;
  } catch {
    return DEFAULT_NOTIFICATION_PREFERENCES.timezone;
  }
};

/** Muda um tipo ou a hora; o fuso vai junto, detectado neste aparelho. */
export async function changeNotificationPreference(field, value) {
  const { account } = getState();
  const previous = notificationPreferencesOf(account);
  const next = { ...previous, [field]: value, timezone: deviceTimezone() };
  setState({ account: { ...account, notificationPreferences: next } });
  try {
    await requestApi('notifications/preferences', { method: 'PUT', body: next });
    showMessage(PLACE, 'Escolha guardada.');
  } catch (error) {
    setState(({ account: current }) => ({
      account: { ...current, notificationPreferences: previous },
    }));
    reportFailure(error);
  }
}

/* ---------- som e vibração: preferência que o aviso fechado também lê ---------- */
// O service worker mostra o aviso com o app fechado e não lê cookie: a escolha
// fica espelhada num banco deste aparelho que ele consegue abrir. Sem o
// espelho, vale o padrão (som e vibração ligados), como antes.
export async function syncNotificationPreferences() {
  try {
    const { sound, vibration } = getState().preferences;
    await writeNotificationPreferences({ sound: sound !== 'off', vibration: vibration !== 'off' });
  } catch {
    // sem banco neste navegador: o aviso fechado usa o padrão
  }
}

/* ---------- notificação neste aparelho ---------- */
/** 'on', 'off', 'blocked', 'needs-install' (iPhone fora da tela inicial) ou 'unsupported'. */
async function detectPush() {
  if (!isPushSupported()) return isAppleMobile() ? 'needs-install' : 'unsupported';
  if (isPushBlocked()) return 'blocked';
  return (await findPushSubscription()) ? 'on' : 'off';
}

/** O navegador pode trocar o endereço sozinho: ao abrir, conta de novo ao servidor. */
export async function refreshPush() {
  syncNotificationPreferences();
  const push = await detectPush().catch(() => 'unsupported');
  setState({ push });
  if (push === 'on') await post('push/subscribe', await findPushSubscription()).catch(() => {});
}

async function turnPushOn() {
  const subscription = await createPushSubscription(async () => (await requestApi('push/key')).publicKey);
  try {
    await post('push/subscribe', subscription);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
}

/** Também usado ao sair: o aparelho para de receber avisos da conta. */
export async function turnPushOff() {
  const subscription = isPushSupported() && (await findPushSubscription());
  if (!subscription) return;
  await subscription.unsubscribe();
  // Se o servidor não souber agora, descobre no próximo envio.
  await post('push/unsubscribe', subscription).catch(() => {});
}

export const changePush = (active) =>
  whileBusy('push', async () => {
    try {
      await (active ? turnPushOn() : turnPushOff());
      if (active) syncNotificationPreferences();
      showMessage(
        PLACE,
        active ? t('Notificações ligadas neste aparelho.') : t('Notificações desligadas neste aparelho.'),
      );
    } catch (error) {
      reportFailure(error);
    }
    setState({ push: await detectPush() });
  });

/* ---------- teste ---------- */
export const sendTest = () =>
  whileBusy('test-notification', async () => {
    const { account, push } = getState();
    showMessage(PLACE, t('Enviando…'));
    try {
      if (push === 'on') await post('push/test');
      if (account.digestActive) await post('digest/test');
      const places = [
        push === 'on' && t('notificação'),
        account.digestActive && t('e-mail para {email}', { email: account.user.email }),
      ];
      const sent = t('Enviado: {places}.', { places: places.filter(Boolean).join(t(' e ')) });
      showMessage(PLACE, account.digestActive ? `${sent} ${t('Veja também o spam.')}` : sent);
      loadNotifications();
    } catch (error) {
      reportFailure(error);
    }
  });

/* ---------- som e vibração com o app aberto ---------- */
let audio = null;

/** Som curto, gerado aqui mesmo. Com o app fechado, quem decide é o aparelho. */
export function playNotificationSound() {
  if (getState().preferences.sound === 'off') return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const start = audio.currentTime;
    [880, 1174.66].forEach((frequency, index) => {
      const note = audio.createOscillator();
      const volume = audio.createGain();
      note.type = 'sine';
      note.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, start + index * 0.14);
      volume.gain.exponentialRampToValueAtTime(0.12, start + index * 0.14 + 0.02);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + index * 0.14 + 0.32);
      note.connect(volume).connect(audio.destination);
      note.start(start + index * 0.14);
      note.stop(start + index * 0.14 + 0.35);
    });
  } catch {
    // sem som neste navegador: o aviso continua na tela
  }
}

/** Vibra onde o aparelho aceita. Alguns, como o iPhone, ignoram o pedido do site. */
export function vibrateNow() {
  if (getState().preferences.vibration === 'off') return;
  try {
    navigator.vibrate?.(VIBRATION_PATTERN);
  } catch {
    // sem vibração neste aparelho: o aviso continua na tela
  }
}

/** Aviso novo com o app aberto: som e vibração, conforme a escolha da pessoa. */
export function announceNewNotification() {
  playNotificationSound();
  vibrateNow();
}

/* ---------- central: histórico do servidor ---------- */
let seenIds = null;
let seenBy = '';

/** Busca o histórico da conta. Aviso novo, com o app aberto, toca o som e vibra. */
export async function loadNotifications() {
  const { account } = getState();
  if (!account?.user) return;
  try {
    const { notifications } = await requestApi('notifications');
    const items = Array.isArray(notifications) ? notifications : [];
    if (seenBy !== account.user.email) {
      seenBy = account.user.email;
      seenIds = null;
    }
    const fresh = seenIds && items.some((item) => !item.read && !seenIds.has(item.id));
    seenIds = new Set(items.map((item) => item.id));
    setState({ notifications: items });
    if (fresh) announceNewNotification();
  } catch {
    // sem servidor agora: a central mostra o que já tinha
  }
}

const markLocally = (change) => setState((state) => ({ notifications: state.notifications.map(change) }));

export async function markNotificationRead(item) {
  if (item.read) return;
  markLocally((current) => (current.id === item.id ? { ...current, read: true } : current));
  await post('notifications/' + item.id + '/read').catch(() => loadNotifications());
}

export async function markAllNotificationsRead() {
  if (!getState().notifications.some((item) => !item.read)) return;
  markLocally((current) => ({ ...current, read: true }));
  await post('notifications/read-all').catch(() => loadNotifications());
}

/** Apaga um aviso do histórico do servidor, só da própria conta. */
export async function deleteNotification(item) {
  setState((state) => ({ notifications: state.notifications.filter((current) => current.id !== item.id) }));
  await requestApi('notifications/' + item.id, { method: 'DELETE' }).catch(() => loadNotifications());
}

/** Limpa o histórico do servidor desta conta; preferências e aparelhos ficam. */
export async function clearNotifications() {
  if (!getState().notifications.length) return;
  setState({ notifications: [] });
  seenIds = new Set();
  await requestApi('notifications', { method: 'DELETE' }).catch(() => loadNotifications());
}
