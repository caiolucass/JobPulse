// Avisos de vagas compatíveis: por e-mail e por notificação neste aparelho.
import { requestApi } from '../infrastructure/apiClient.js';
import {
  createPushSubscription,
  findPushSubscription,
  isPushBlocked,
  isPushSupported,
} from '../infrastructure/pushSubscriptions.js';
import { describeError } from './errors.js';
import { showError, showMessage, whileBusy } from './feedback.js';
import { isAppleMobile } from './installation.js';
import { getState, setState } from './store.js';

const PLACE = 'notifications';
const FAILED = 'O servidor não respondeu agora. Tente de novo em alguns minutos.';

const post = (path, body = {}) => requestApi(path, { method: 'POST', body });
const reportFailure = (error) => showError(PLACE, describeError(error, FAILED));

/* ---------- e-mail ---------- */
const setDigestActive = (digestActive) => setState(({ account }) => ({ account: { ...account, digestActive } }));

export async function changeDigest(active) {
  setDigestActive(active);
  try {
    await requestApi('digest/subscription', { method: 'PUT', body: { active } });
    showMessage(PLACE, active ? 'E-mails ligados.' : 'E-mails desligados.');
  } catch (error) {
    setDigestActive(!active);
    reportFailure(error);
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
      showMessage(PLACE, active ? 'Notificações ligadas neste aparelho.' : 'Notificações desligadas neste aparelho.');
    } catch (error) {
      reportFailure(error);
    }
    setState({ push: await detectPush() });
  });

/* ---------- teste ---------- */
export const sendTest = () =>
  whileBusy('test-notification', async () => {
    const { account, push } = getState();
    showMessage(PLACE, 'Enviando…');
    try {
      if (push === 'on') await post('push/test');
      if (account.digestActive) await post('digest/test');
      const places = [push === 'on' && 'notificação', account.digestActive && `e-mail para ${account.user.email}`];
      const spam = account.digestActive ? ' Veja também o spam.' : '';
      showMessage(PLACE, `Enviado: ${places.filter(Boolean).join(' e ')}.${spam}`);
    } catch (error) {
      reportFailure(error);
    }
  });
