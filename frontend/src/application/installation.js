// Instalar o app e ligar notificações, no navegador ou pelo Claude para desktop.
import { showError, showMessage } from './feedback.js';
import { runtime } from './runtime.js';
import { IS_CLAUDE, setState } from './store.js';

const PLACE = 'installation';
let installPrompt = null;
let wasInstalled = false;

export function rememberInstallPrompt(event) {
  event.preventDefault();
  installPrompt = event;
  refreshInstallation();
}

export function markInstalled() {
  installPrompt = null;
  wasInstalled = true;
  refreshInstallation();
}

const isInstalled = () => wasInstalled || matchMedia('(display-mode: standalone)').matches || navigator.standalone;
export const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const isWindows = () => /Windows/.test(navigator.userAgent);
/** Todo Windows tem o Edge, que instala com um clique; este endereço abre a página nele. */
const edgeLink = () => 'microsoft-edge:' + location.origin + location.pathname;
const OPEN_IN_EDGE = [
  'Clique em Abrir no Edge e confirme, se o navegador perguntar.',
  'No Edge, entre com a sua conta.',
  'Clique em Instalar.',
];
const OPEN_IN_CHROME = [
  'Copie o endereço desta página.',
  'Abra o Chrome ou o Edge e cole o endereço.',
  'Entre e clique em Instalar.',
];
/** O primeiro que combinar vale. A ordem importa: quase todo navegador também se diz Chrome ou Safari. */
const GUIDES = [
  {
    matches: () => isWindows() && /Electron|Claude\/|Firefox\//.test(navigator.userAgent),
    steps: OPEN_IN_EDGE,
    edgeLink,
  },
  { matches: () => /Electron|Claude\//.test(navigator.userAgent), steps: OPEN_IN_CHROME },
  {
    matches: isAppleMobile,
    steps: ['Abra esta página no Safari.', 'Toque em Compartilhar.', 'Toque em Adicionar à Tela de Início.'],
  },
  {
    matches: () => /Android/.test(navigator.userAgent),
    steps: [
      'Abra esta página no Chrome.',
      'Toque no menu ⋮, no canto de cima.',
      'Toque em Instalar app ou Adicionar à tela inicial.',
    ],
  },
  {
    matches: () => /Edg\//.test(navigator.userAgent),
    steps: ['Abra o menu … do Edge, no canto de cima.', 'Escolha Aplicativos.', 'Clique em Instalar JobPulse.'],
  },
  {
    matches: () => /Chrome\//.test(navigator.userAgent),
    steps: [
      'Abra o menu ⋮ do Chrome, no canto de cima.',
      'Escolha Transmitir, salvar e compartilhar.',
      'Clique em Instalar página como app.',
    ],
  },
  {
    matches: () => /Macintosh.*Safari\//.test(navigator.userAgent),
    steps: ['No Safari, abra o menu Arquivo.', 'Escolha Adicionar ao Dock.'],
  },
  { matches: () => true, steps: OPEN_IN_CHROME },
];

/** Com canInstall, um toque instala. Sem ele, steps ensina o caminho neste navegador. */
function describeInBrowser() {
  if (isInstalled()) return { text: 'Este app já está instalado.' };
  const text = 'Instale para abrir direto da tela inicial, mesmo sem internet.';
  if (installPrompt) return { text, canInstall: true };
  const { steps, edgeLink: createLink } = GUIDES.find(({ matches }) => matches());
  return { text, steps, edgeUrl: createLink?.() };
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
  installed: 'Instalando. Depois, abra o JobPulse pelo menu Iniciar.',
  cancelled: 'Instalação cancelada.',
};
async function requestInstallation() {
  if (!installPrompt) return CLAUDE_RESULTS[await runtime.desktop.install.request()];
  installPrompt.prompt();
  const { outcome } = await installPrompt.userChoice;
  installPrompt = null;
  wasInstalled = outcome === 'accepted';
  return wasInstalled ? 'Instalando…' : 'Instalação cancelada.';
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
