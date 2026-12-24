// Avisos lidos e notificações do sistema, estas só no app instalado pelo Claude.
import { deviceStorage } from '../infrastructure/browserStorage.js';
import { plural } from './feedback.js';
import { t } from './i18n.js';
import { documentAt, runtime } from './runtime.js';
import { announceNewNotification } from './notifications.js';
import { getState } from './store.js';

const isUnread = (alert) => !alert.lido;

export async function markAsRead(alert) {
  if (isUnread(alert)) await documentAt('avisos/' + alert.id).update({ lido: true });
}
export async function markAllAsRead() {
  for (const alert of getState().alerts.filter(isUnread)) await markAsRead(alert);
}

/** Apaga só os avisos do app desta conta; vagas e currículos ficam. */
export async function deleteAlert(alert) {
  await documentAt('avisos/' + alert.id).delete();
}

export async function clearAlerts() {
  for (const alert of getState().alerts) await deleteAlert(alert);
}

function describeAlerts(alerts) {
  if (alerts.length === 1) {
    const [{ tipo, texto }] = alerts;
    return `${t(tipo === 'cv' ? 'Novo currículo' : 'Nova vaga que combina com você')}: ${texto}`.slice(0, 300);
  }
  const resumes = alerts.filter((alert) => alert.tipo === 'cv').length;
  const matches = alerts.length - resumes;
  return [
    matches && plural(matches, 'nova vaga que combina com você', 'novas vagas que combinam com você'),
    resumes && plural(resumes, 'currículo novo', 'currículos novos'),
  ]
    .filter(Boolean)
    .join(t(' e '));
}

let seenAlertIds = null;

/** Aviso novo do app, com ele aberto, toca o som e vibra. Na primeira carga, só marca o ponto de partida. */
function announceForNewAlerts(alerts) {
  const fresh = seenAlertIds && alerts.some((alert) => isUnread(alert) && !seenAlertIds.has(alert.id));
  seenAlertIds = new Set(alerts.map((alert) => alert.id));
  if (fresh) announceNewNotification();
}

let lastNotified = '';
let notifying = false;

export async function notifyNewAlerts() {
  const { loaded, alerts } = getState();
  if (loaded.avisos) announceForNewAlerts(alerts);
  const { desktop } = runtime;
  if (!desktop?.notification || !loaded.avisos || notifying) return;
  notifying = true;
  try {
    lastNotified ||= deviceStorage.get('last-notified');
    const newest = alerts.reduce((latest, { criado }) => (criado > latest ? criado : latest), '');
    // Na primeira vez, só marca o ponto de partida: não avisa o que já estava aqui.
    const fresh = lastNotified ? alerts.filter((alert) => isUnread(alert) && alert.criado > lastNotified) : [];
    if (fresh.length && (await desktop.permissions.state('notifications')) !== 'granted') return;
    if (fresh.length) await desktop.notification.show({ body: describeAlerts(fresh) });
    if (fresh.length || !lastNotified) lastNotified = newest || new Date().toISOString();
    deviceStorage.set('last-notified', lastNotified);
  } catch {
    // o sistema recusou
  } finally {
    notifying = false;
  }
}
