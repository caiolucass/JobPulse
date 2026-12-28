// Conta no servidor: quem entrou, sincronização e saída.
import { openAccountDatabase } from '../infrastructure/accountDatabase.js';
import { fetchMe, requestApi } from '../infrastructure/apiClient.js';
import { deviceStorage } from '../infrastructure/browserStorage.js';
import { openLocalDatabase } from '../infrastructure/localDatabase.js';
import { clearAiSettings } from './aiSettings.js';
import { describeError } from './errors.js';
import { confirm, showError, showMessage, toast, whileBusy } from './feedback.js';
import { t } from './i18n.js';
import { hasJustSignedIn, signOutRoute } from './navigation.js';
import { removePushFromServer, restorePushOnServer, turnPushOff } from './notifications.js';
import { isAdmin } from '../domain/roles.js';
import { documentAt, runtime } from './runtime.js';
import { getState, setState } from './store.js';

const PLACE = 'account';
const STORAGE_KEY = 'account';
const SERVER_DOWN = 'O servidor não respondeu agora. Tente de novo em alguns minutos.';

const updateAccount = (change) => setState((state) => ({ account: { ...state.account, ...change } }));
const post = (path, body = {}) => requestApi(path, { method: 'POST', body });

/* ---------- a conta lembrada neste aparelho ---------- */
const remember = (account) => deviceStorage.set(STORAGE_KEY, JSON.stringify(account));
function recall() {
  try {
    const account = JSON.parse(deviceStorage.get(STORAGE_KEY) || 'null');
    return account?.user?.email ? account : null;
  } catch {
    return null;
  }
}
function reload(route = '#ajustes') {
  history.replaceState(null, '', route);
  location.reload();
}

/* ---------- abertura ---------- */
function handleSyncStatus(status) {
  if (status === 'syncing') return showMessage(PLACE, t('Sincronizando…'));
  if (status === 'synced') return showMessage(PLACE, t('Tudo sincronizado.'));
  if (status === 'sign_in_required') lock();
  showError(PLACE, describeError({ code: status }, t(SERVER_DOWN)));
}
function lock() {
  updateAccount({ expired: true });
  setState({ mustSignIn: true });
}

async function openAccount(account) {
  setState({ account });
  const database = await openAccountDatabase(account.user.email, { onStatus: handleSyncStatus });
  const device = await openLocalDatabase();
  setState({ hasDeviceData: Object.keys(device.snapshot()).length > 0 });
  device.close();
  return database;
}

/** O servidor pode estar acordando: o app já abriu com a cópia do aparelho e confere a sessão depois. */
async function confirmSession(database, remembered) {
  const me = await fetchMe();
  if (me?.user && me.user.email !== remembered.user.email) {
    remember(me);
    return reload();
  }
  if (me?.user) {
    remember(me);
    setState({ account: me });
  } else if (me?.providers) {
    updateAccount({ providers: me.providers });
    return lock();
  }
  database.sync();
}

/** Banco da conta, do aparelho quando não há servidor, ou null quando falta entrar. */
export async function openDatabase() {
  const remembered = recall();
  if (remembered) {
    const database = await openAccount(remembered);
    confirmSession(database, remembered);
    return database;
  }
  setState({ loadingText: hasJustSignedIn() ? t('Entrando…') : t('Verificando se você já entrou…') });
  const me = await fetchMe();
  if (!me) return openLocalDatabase();
  if (!me.user) {
    setState({ account: me, mustSignIn: true, loadingText: '' });
    return null;
  }
  remember(me);
  const database = await openAccount(me);
  // Num aparelho novo, espera a primeira carga para não mostrar um radar vazio.
  await database.sync();
  return database;
}

/* ---------- ações ---------- */
export const syncAccount = () => whileBusy(PLACE, () => runtime.database.sync());

/* ---------- quem pode entrar (só o administrador) ---------- */
const adminOnly = () => {
  if (isAdmin(getState().account?.user)) return true;
  setState({ allowedEmails: null, accessRequests: null });
  return false;
};
export async function loadAllowedEmails() {
  if (!adminOnly()) return;
  try {
    setState({ allowedEmails: await requestApi('account/allowed-emails') });
  } catch (error) {
    showError('access', describeError(error, t(SERVER_DOWN)));
  }
}

export async function addAllowedEmail(email) {
  try {
    const entry = await requestApi('account/allowed-emails', { method: 'POST', body: { email } });
    setState((state) => ({ allowedEmails: [...(state.allowedEmails || []), entry] }));
    toast(t('E-mail liberado. A pessoa já pode entrar.'));
    return true;
  } catch (error) {
    showError('access', describeError(error, t(SERVER_DOWN)));
    return false;
  }
}

export async function removeAllowedEmail(email) {
  const warning =
    'A pessoa perde o acesso na hora, inclusive se estiver com o app aberto. As vagas e os textos dela continuam guardados.';
  if (!(await confirm(t('Remover este e-mail?'), t(warning), t('Remover')))) return;
  try {
    await requestApi('account/allowed-emails/' + encodeURIComponent(email), { method: 'DELETE' });
    setState((state) => ({ allowedEmails: (state.allowedEmails || []).filter((entry) => entry.email !== email) }));
    toast(t('E-mail removido da lista.'));
  } catch (error) {
    showError('access', describeError(error, t(SERVER_DOWN)));
  }
}

/* ---------- conta pessoal (e-mail + senha) ---------- */
export async function registerPersonal({ name, email, password, website }) {
  await requestApi('auth/register', { method: 'POST', body: { name, email, password, website } });
}
export async function verifyPersonal({ email, code, password }) {
  await requestApi('auth/verify', { method: 'POST', body: { email, code, password } });
  reload('#vagas');
}
export async function loginPersonal({ email, password }) {
  await requestApi('auth/login', { method: 'POST', body: { email, password } });
  reload('#vagas');
}
export async function resendPersonalCode({ email, purpose }) {
  await requestApi('auth/resend', { method: 'POST', body: { email, purpose } });
}
export async function requestPasswordReset({ email, website }) {
  await requestApi('auth/reset', { method: 'POST', body: { email, website } });
}
export async function confirmPasswordReset({ email, code, password }) {
  await requestApi('auth/reset/confirm', { method: 'POST', body: { email, code, password } });
  reload('#vagas');
}

/* ---------- pedir acesso (sem login) e decidir pedidos (só o administrador) ---------- */
/** A resposta é sempre a mesma: não diz se o e-mail já entra ou já pediu. */
export async function requestAccess({ name, email, reason, website }) {
  await requestApi('access-requests', { method: 'POST', body: { name, email, reason, website } });
}

export async function loadAccessRequests() {
  if (!adminOnly()) return;
  try {
    setState({ accessRequests: await requestApi('account/access-requests') });
  } catch (error) {
    showError('access', describeError(error, t(SERVER_DOWN)));
  }
}

export async function approveAccessRequest(request) {
  try {
    const entry = await requestApi(`account/access-requests/${request.id}/approve`, { method: 'POST', body: {} });
    setState((state) => ({
      accessRequests: (state.accessRequests || []).filter((item) => item.id !== request.id),
      allowedEmails: (state.allowedEmails || []).some((item) => item.email === entry.email)
        ? state.allowedEmails
        : [...(state.allowedEmails || []), entry],
    }));
    toast(t('Pedido aprovado. A pessoa já pode entrar.'));
  } catch (error) {
    showError('access', describeError(error, t(SERVER_DOWN)));
    loadAccessRequests();
  }
}

export async function rejectAccessRequest(request) {
  const warning = 'A pessoa não entra e não recebe aviso da recusa.';
  if (!(await confirm(t('Recusar este pedido?'), t(warning), t('Recusar')))) return;
  try {
    await requestApi(`account/access-requests/${request.id}/reject`, { method: 'POST', body: {} });
    setState((state) => ({
      accessRequests: (state.accessRequests || []).filter((item) => item.id !== request.id),
    }));
    toast(t('Pedido recusado.'));
  } catch (error) {
    showError('access', describeError(error, t(SERVER_DOWN)));
    loadAccessRequests();
  }
}

export async function loadSignIns() {
  try {
    setState({ signIns: await requestApi('account/sign-ins') });
  } catch {
    // a lista é só informativa
  }
}

/** Leva para a conta o que foi criado neste aparelho antes de entrar. */
export async function importDeviceData() {
  const device = await openLocalDatabase();
  const documents = device.snapshot();
  device.close();
  const { jobs, resumes, applications, alerts, profile } = getState();
  const existing = new Set([
    ...jobs.map(({ id }) => 'vagas/' + id),
    ...resumes.map(({ id }) => 'curriculos/' + id),
    ...Object.keys(applications).map((id) => 'candidaturas/' + id),
    ...alerts.map(({ id }) => 'avisos/' + id),
    ...(profile.cv ? ['config/perfil'] : []),
  ]);
  const missing = Object.entries(documents).filter(([path]) => !existing.has(path));
  for (const [path, data] of missing) await documentAt(path).set(data);
  toast(
    !missing.length
      ? t('A conta já tem tudo o que está neste aparelho.')
      : missing.length === 1
        ? t('1 item trazido para a conta.')
        : t('{count} itens trazidos para a conta.', { count: missing.length }),
  );
}

async function forgetDevice(reason, subscription) {
  await turnPushOff(subscription).catch(() => {});
  clearAiSettings();
  await runtime.database.forget();
  deviceStorage.set(STORAGE_KEY, '');
  reload(reason ? signOutRoute(reason) : '#vagas');
}

/**
 * A inscrição push sai do servidor antes de a sessão acabar: depois do logout
 * o servidor recusaria o pedido e o aparelho continuaria recebendo avisos.
 * Só esquece o aparelho se o servidor confirmar a saída; se ela falhar, a
 * inscrição volta para o servidor e a pessoa continua como estava.
 */
async function leave(reason, request) {
  const subscription = await removePushFromServer().catch(() => null);
  try {
    await request();
  } catch (error) {
    if (subscription) await restorePushOnServer(subscription).catch(() => {});
    return showError(PLACE, describeError(error, t(SERVER_DOWN)));
  }
  await forgetDevice(reason, subscription ?? undefined);
}

async function acceptsLosingPending() {
  const pending = runtime.database.pendingCount();
  if (!pending) return true;
  const warning =
    pending === 1
      ? t('1 mudança ainda não foi enviada para a conta e será perdida.')
      : t('{count} mudanças ainda não foram enviadas para a conta e serão perdidas.', { count: pending });
  return confirm(t('Sair sem sincronizar?'), warning, t('Sair mesmo assim'));
}

export const signOut = () =>
  whileBusy('signOut', async () => {
    await runtime.database.sync();
    if (await acceptsLosingPending()) await leave('conta', () => post('logout'));
  });

/** Sai e cai direto na tela de login, onde o Google deixa escolher outra conta. */
export const goToLogin = () =>
  whileBusy('signOut', async () => {
    await runtime.database.sync();
    if (await acceptsLosingPending()) await leave(null, () => post('logout'));
  });

export async function signOutEverywhere() {
  const warning =
    'Todas as sessões abertas acabam agora, inclusive esta. Use se perdeu um aparelho ou não reconhece um acesso.';
  if (!(await confirm(t('Sair de todos os aparelhos?'), t(warning), t('Sair de todos')))) return;
  await runtime.database.sync();
  if (await acceptsLosingPending()) await leave('todos', () => post('account/sign-out-everywhere'));
}

export async function deleteAccount() {
  const warning =
    'Vagas, currículos, textos e avisos serão apagados do servidor e deste aparelho. Não dá para desfazer. Se quiser guardar, cancele e baixe uma cópia antes.';
  if (!(await confirm(t('Apagar sua conta?'), t(warning), t('Apagar tudo')))) return;
  await leave('apagada', () => requestApi('account', { method: 'DELETE' }));
}
