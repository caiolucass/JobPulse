// Conta no servidor: quem entrou, sincronização e saída.
import { openAccountDatabase } from '../infrastructure/accountDatabase.js';
import { fetchMe, requestApi } from '../infrastructure/apiClient.js';
import { deviceStorage } from '../infrastructure/browserStorage.js';
import { openLocalDatabase } from '../infrastructure/localDatabase.js';
import { describeError } from './errors.js';
import { confirm, plural, showError, showMessage, toast, whileBusy } from './feedback.js';
import { hasJustSignedIn, signOutRoute } from './navigation.js';
import { turnPushOff } from './notifications.js';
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
  if (status === 'syncing') return showMessage(PLACE, 'Sincronizando…');
  if (status === 'synced') return showMessage(PLACE, 'Tudo sincronizado.');
  if (status === 'sign_in_required') lock();
  showError(PLACE, describeError({ code: status }, SERVER_DOWN));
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
  setState({ loadingText: hasJustSignedIn() ? 'Entrando…' : 'Verificando se você já entrou…' });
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

/* ---------- quem pode entrar (só o dono) ---------- */
export async function loadAllowedEmails() {
  try {
    setState({ allowedEmails: await requestApi('account/allowed-emails') });
  } catch (error) {
    showError('access', describeError(error, SERVER_DOWN));
  }
}

export async function addAllowedEmail(email) {
  try {
    const entry = await requestApi('account/allowed-emails', { method: 'POST', body: { email } });
    setState((state) => ({ allowedEmails: [...(state.allowedEmails || []), entry] }));
    toast('E-mail liberado. A pessoa já pode entrar.');
    return true;
  } catch (error) {
    showError('access', describeError(error, SERVER_DOWN));
    return false;
  }
}

export async function removeAllowedEmail(email) {
  const warning =
    'A pessoa perde o acesso na hora, inclusive se estiver com o app aberto. As vagas e os textos dela continuam guardados.';
  if (!(await confirm('Remover este e-mail?', warning, 'Remover'))) return;
  try {
    await requestApi('account/allowed-emails/' + encodeURIComponent(email), { method: 'DELETE' });
    setState((state) => ({ allowedEmails: (state.allowedEmails || []).filter((entry) => entry.email !== email) }));
    toast('E-mail removido da lista.');
  } catch (error) {
    showError('access', describeError(error, SERVER_DOWN));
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
    missing.length
      ? plural(missing.length, 'item trazido para a conta', 'itens trazidos para a conta') + '.'
      : 'A conta já tem tudo o que está neste aparelho.',
  );
}

async function forgetDevice(reason) {
  await turnPushOff().catch(() => {});
  await runtime.database.forget();
  deviceStorage.set(STORAGE_KEY, '');
  reload(reason ? signOutRoute(reason) : '#vagas');
}

/** Só esquece o aparelho se o servidor confirmar. */
async function leave(reason, request) {
  try {
    await request();
  } catch (error) {
    return showError(PLACE, describeError(error, SERVER_DOWN));
  }
  await forgetDevice(reason);
}

async function acceptsLosingPending() {
  const pending = runtime.database.pendingCount();
  if (!pending) return true;
  const changes = plural(pending, 'mudança ainda não foi enviada', 'mudanças ainda não foram enviadas');
  const lost = pending === 1 ? 'será perdida' : 'serão perdidas';
  return confirm('Sair sem sincronizar?', `${changes} para a conta e ${lost}.`, 'Sair mesmo assim');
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
  if (!(await confirm('Sair de todos os aparelhos?', warning, 'Sair de todos'))) return;
  await runtime.database.sync();
  if (await acceptsLosingPending()) await leave('todos', () => post('account/sign-out-everywhere'));
}

export async function deleteAccount() {
  const warning =
    'Vagas, currículos, textos e avisos serão apagados do servidor e deste aparelho. Não dá para desfazer. Se quiser guardar, cancele e baixe uma cópia antes.';
  if (!(await confirm('Apagar sua conta?', warning, 'Apagar tudo'))) return;
  await leave('apagada', () => requestApi('account', { method: 'DELETE' }));
}
