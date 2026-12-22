// Instalar o app e ligar notificações, no navegador ou pelo Claude para desktop.
import { showError, showMessage } from './feedback.js';
import { runtime } from './runtime.js';
import { IS_CLAUDE, setState } from './store.js';

const PLACE = 'installation';
let installPrompt = null;

export function rememberInstallPrompt(event) {
  event?.preventDefault();
  installPrompt = event;
  refreshInstallation();
}

const isInstalled = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function describeInBrowser() {
  if (isInstalled()) return { text: 'Este app já está instalado.' };
  if (installPrompt)
    return { text: 'Instale para abrir direto da tela inicial, mesmo sem internet.', canInstall: true };
  if (isAppleMobile()) {
    return { text: 'No iPhone ou iPad, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.' };
  }
  return { text: 'No menu do navegador, escolha Instalar app ou Adicionar à tela inicial.' };
}

async function describeInClaude() {
  const { desktop } = runtime;
  if (desktop?.notification) {
    return {
      text: 'Você está no app instalado. Com as notificações ligadas, ele avisa de vagas e currículos novos enquanto estiver aberto.',
      canNotify: (await desktop.permissions.state('notifications').catch(() => '')) !== 'granted',
    };
  }
  if ((await desktop?.install?.state().catch(() => '')) === 'available') {
    return { text: 'Instale no computador para abrir pelo menu Iniciar e receber avisos.', canInstall: true };
  }
  return {
    text: 'No celular, este app abre dentro do Claude, em Artefatos. Para ter um ícone próprio na tela inicial, use a versão do site.',
  };
}

export const refreshInstallation = async () =>
  setState({ installation: IS_CLAUDE ? await describeInClaude() : describeInBrowser() });

const CLAUDE_RESULTS = {
  installed: 'Instalando. Depois, abra o Radar de vagas pelo menu Iniciar.',
  cancelled: 'Instalação cancelada.',
};
async function requestInstallation() {
  if (!installPrompt) return CLAUDE_RESULTS[await runtime.desktop.install.request()];
  installPrompt.prompt();
  const { outcome } = await installPrompt.userChoice;
  installPrompt = null;
  return outcome === 'accepted' ? 'Instalando…' : 'Instalação cancelada.';
}
export async function install() {
  const failed = 'Não foi possível instalar aqui.';
  try {
    showMessage(PLACE, (await requestInstallation()) || failed);
  } catch {
    showError(PLACE, failed);
  }
  refreshInstallation();
}

export async function enableNotifications() {
  const { permissions, notification } = runtime.desktop;
  try {
    if ((await permissions.state('notifications')) === 'denied') await permissions.manage();
    else await permissions.request(['notifications']);
    if ((await permissions.state('notifications')) === 'granted') {
      await notification.show({ body: 'Notificações ligadas.' });
      showMessage(PLACE, 'Notificações ligadas.');
    } else {
      showMessage(PLACE, 'As notificações continuam desligadas.');
    }
  } catch {
    showError(PLACE, 'O sistema bloqueou as notificações neste computador.');
  }
  refreshInstallation();
}
