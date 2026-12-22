// Conta no servidor: quem entrou, sincronização, e-mail diário e saída.
import { openAccountDatabase } from '../infrastructure/accountDatabase.js';
import { fetchMe, requestApi } from '../infrastructure/apiClient.js';
import { deviceStorage } from '../infrastructure/browserStorage.js';
import { openLocalDatabase } from '../infrastructure/localDatabase.js';
import { describeError } from './errors.js';
import { confirm, plural, showError, showMessage, toast, whileBusy } from './feedback.js';
import { hasJustSignedIn } from './navigation.js';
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
function reload() {
  history.replaceState(null, '', '#ajustes');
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
  setState({ loadingText: hasJustSignedIn() ? 'Entrando…' : 'Conectando ao servidor…' });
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

export async function changeDigest(active) {
  updateAccount({ digestActive: active });
  try {
    await requestApi('digest/subscription', { method: 'PUT', body: { active } });
    showMessage(PLACE, active ? 'E-mails ligados.' : 'E-mails desligados.');
  } catch (error) {
    updateAccount({ digestActive: !active });
    showError(PLACE, describeError(error, SERVER_DOWN));
  }
}

export const sendTestEmail = () =>
  whileBusy('test-email', async () => {
    showMessage(PLACE, 'Enviando…');
    try {
      await post('digest/test');
      showMessage(PLACE, `Enviado para ${getState().account.user.email}. Veja também o spam.`);
    } catch (error) {
      showError(PLACE, describeError(error, SERVER_DOWN));
    }
  });

async function forgetDevice() {
  await runtime.database.forget();
  deviceStorage.set(STORAGE_KEY, '');
  reload();
}

/** Só esquece o aparelho se o servidor confirmar. */
async function leave(request) {
  try {
    await request();
  } catch (error) {
    return showError(PLACE, describeError(error, SERVER_DOWN));
  }
  await forgetDevice();
}

async function acceptsLosingPending() {
  const pending = runtime.database.pendingCount();
  if (!pending) return true;
  const changes = plural(pending, 'mudança ainda não foi enviada', 'mudanças ainda não foram enviadas');
  const lost = pending === 1 ? 'será perdida' : 'serão perdidas';
  return confirm('Sair sem sincronizar?', `${changes} para a conta e ${lost}.`, 'Sair mesmo assim');
}

export async function signOut() {
  await runtime.database.sync();
  if (await acceptsLosingPending()) await leave(() => post('logout'));
}

export async function signOutEverywhere() {
  const warning =
    'Todas as sessões abertas acabam agora, inclusive esta. Use se perdeu um aparelho ou não reconhece um acesso.';
  if (!(await confirm('Sair de todos os aparelhos?', warning, 'Sair de todos'))) return;
  await runtime.database.sync();
  if (await acceptsLosingPending()) await leave(() => post('account/sign-out-everywhere'));
}

export async function deleteAccount() {
  const warning =
    'Vagas, currículos, textos e avisos serão apagados do servidor e deste aparelho. Não dá para desfazer. Se quiser guardar, cancele e baixe uma cópia antes.';
  if (!(await confirm('Apagar sua conta?', warning, 'Apagar tudo'))) return;
  await leave(() => requestApi('account', { method: 'DELETE' }));
}
