// Endereço da página ↔ estado. As rotas são #vagas, #vaga-<id>, #curriculo, #avisos, #guia, #ajustes e #saida-<motivo>.
import { toast } from './feedback.js';
import { t } from './i18n.js';
import { getState, setState } from './store.js';

const PAGES = ['vagas', 'curriculo', 'avisos', 'guia', 'ajustes'];
const JOB_ROUTE = 'vaga-';
const LOGIN_ROUTE = 'login-';
const SIGN_OUT_ROUTE = 'saida-';
const SIGN_OUT_REASONS = ['conta', 'todos', 'apagada'];

const LOGIN_NOTICES = {
  expired: 'A entrada demorou demais. Tente de novo.',
  cancelled: 'Você cancelou a entrada.',
  failed: 'O login não respondeu. Tente de novo.',
  'email-not-verified': 'Essa conta não tem um e-mail confirmado.',
  'not-allowed':
    'O acesso ainda não foi liberado para este e-mail. Se você deveria ter acesso, fale com quem te convidou.',
};

let justSignedIn = false;
export const hasJustSignedIn = () => justSignedIn;

function finishLogin(result) {
  justSignedIn = result === 'ok';
  setState({ signInNotice: LOGIN_NOTICES[result] ? t(LOGIN_NOTICES[result]) : '' });
  if (justSignedIn) toast(t('Você entrou. Seus dados agora acompanham você em qualquer aparelho.'));
  history.replaceState(null, '', '#ajustes');
}

/** A tela de saída aparece uma vez: recarregar leva à entrada. */
function finishSignOut(reason) {
  if (SIGN_OUT_REASONS.includes(reason)) setState({ signedOut: reason });
  history.replaceState(null, '', '#vagas');
}

export function syncRoute() {
  let route = location.hash.slice(1);
  if (route === 'conteudo') return;
  if (route.startsWith(LOGIN_ROUTE)) {
    finishLogin(route.slice(LOGIN_ROUTE.length));
    route = 'ajustes';
  }
  if (route.startsWith(SIGN_OUT_ROUTE)) {
    finishSignOut(route.slice(SIGN_OUT_ROUTE.length));
    route = 'vagas';
  }
  const jobId = route.startsWith(JOB_ROUTE) ? route.slice(JOB_ROUTE.length) : null;
  const known = PAGES.includes(route) || !!jobId || route.startsWith(LOGIN_ROUTE) || route.startsWith(SIGN_OUT_ROUTE);
  if (route && !known) toast(t('Esse endereço não existe. Mostramos suas vagas.'));
  const page = PAGES.includes(route) ? route : 'vagas';
  setState((state) => {
    const leavesJob = page === 'vagas' && !state.isWide;
    return {
      page,
      tab: jobId && jobId !== state.selectedJobId ? 'analysis' : state.tab,
      selectedJobId: jobId || (leavesJob ? null : state.selectedJobId),
    };
  });
}

export const signOutRoute = (reason) => '#' + SIGN_OUT_ROUTE + reason;

export function navigate(route) {
  if (location.hash.slice(1) === route) syncRoute();
  else location.hash = route;
}
export const openJob = (id) => navigate(JOB_ROUTE + id);
export const getSelectedJob = () => getState().jobs.find((job) => job.id === getState().selectedJobId);
