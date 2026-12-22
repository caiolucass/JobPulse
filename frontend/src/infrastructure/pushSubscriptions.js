// Inscrição deste navegador nas notificações. Quem as mostra é o service worker, mesmo com o app fechado.
export const isPushSupported = () =>
  'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

export const isPushBlocked = () => Notification.permission === 'denied';

const registration = () => navigator.serviceWorker.getRegistration();

export async function findPushSubscription() {
  return (await (await registration())?.pushManager.getSubscription()) ?? null;
}

const fromBase64Url = (text) =>
  Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) => char.charCodeAt(0));

/** A permissão vem antes de qualquer espera: o Safari só a pede logo depois do toque. */
export async function createPushSubscription(loadPublicKey) {
  if ((await Notification.requestPermission()) !== 'granted') throw { code: 'push_blocked' };
  const applicationServerKey = fromBase64Url(await loadPublicKey());
  const { pushManager } = await navigator.serviceWorker.ready;
  try {
    // Uma inscrição feita com outra chave impediria a nova.
    await (await pushManager.getSubscription())?.unsubscribe();
    return await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
  } catch {
    throw { code: 'push_unsupported' };
  }
}
