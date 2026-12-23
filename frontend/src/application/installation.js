// Instalar o app e ligar notificações, no navegador ou pelo Claude para desktop.
import { showError, showMessage } from './feedback.js';
import { t } from './i18n.js';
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
/** Para o diagnóstico dos avisos: aberto pelo ícone instalado ou pelo navegador. */
export const isAppInstalled = () => !!isInstalled();
export const isAppleMobile = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const uses = (pattern) => pattern.test(navigator.userAgent);
const isClaudePane = () => uses(/Electron|Claude\//);
const isWindows = () => uses(/Windows/);

const STEPS = {
  ios: ['Toque em Compartilhar.', 'Toque em Adicionar à Tela de Início.', 'Toque em Adicionar.'],
  android: ['Abra o menu do navegador (⋮ ou ☰).', 'Toque em Instalar ou Adicionar à tela inicial.', 'Confirme.'],
  edge: ['Abra o menu … do Edge, no canto de cima.', 'Escolha Aplicativos.', 'Clique em Instalar JobPulse.'],
  chrome: [
    'Procure o ícone de instalar na barra de endereço e clique nele.',
    'Se não aparecer, abra o menu do navegador, no canto de cima.',
    'Escolha a opção Instalar. No Chrome, ela fica em Transmitir, salvar e compartilhar.',
  ],
  firefoxOnWindows: [
    'Na barra de endereço do Firefox, clique no ícone Adicionar à barra de tarefas. Ele fica à direita e não aparece em janela privativa.',
    'Confirme, se o Windows perguntar.',
    'O JobPulse abre em janela própria e entra na barra de tarefas e no menu Iniciar.',
  ],
  safari: ['No Safari, abra o menu Arquivo.', 'Escolha Adicionar ao Dock.', 'Clique em Adicionar.'],
  openInEdge: [
    'Clique em Abrir no Edge e confirme, se o navegador perguntar.',
    'No Edge, entre com a sua conta.',
    'Clique em Instalar.',
  ],
  openInAnother: [
    'Este navegador não instala sites. Copie o endereço desta página.',
    'Abra o endereço no Chrome, no Edge ou no Brave.',
    'Entre e clique em Instalar.',
  ],
};

/** O primeiro que combinar vale. A ordem importa: quase todo navegador também se diz Chrome ou Safari. */
const GUIDES = [
  [() => isClaudePane() && isWindows(), 'openInEdge'],
  [isClaudePane, 'openInAnother'],
  [isAppleMobile, 'ios'],
  [() => uses(/Android/), 'android'],
  [() => uses(/Firefox\//) && isWindows(), 'firefoxOnWindows'],
  [() => uses(/Edg\//), 'edge'],
  [() => uses(/OPR\//) && isWindows(), 'openInEdge'],
  [() => uses(/Firefox\/|OPR\//), 'openInAnother'],
  [() => uses(/Chrome\//), 'chrome'],
  [() => uses(/Macintosh.*Safari\//), 'safari'],
  [() => true, 'openInAnother'],
];

/** Todo Windows tem o Edge, que instala com um clique; este endereço abre a página nele. */
const edgeUrlFor = (guide) =>
  ['openInEdge', 'firefoxOnWindows'].includes(guide)
    ? 'microsoft-edge:' + location.origin + location.pathname
    : undefined;

/** Com canInstall, um toque instala. Sem ele, steps ensina o caminho neste navegador. */
function describeInBrowser() {
  if (isInstalled()) return { text: t('Este app já está instalado.') };
  const text = t(
    'Instale para abrir o JobPulse direto da tela inicial, como um aplicativo. Sem internet, você ainda vê o que já estava salvo neste aparelho; vagas novas e o envio das suas mudanças precisam de internet.',
  );
  if (installPrompt) return { text, canInstall: true };
  const [, guide] = GUIDES.find(([matches]) => matches());
  return { text, steps: STEPS[guide].map((step) => t(step)), edgeUrl: edgeUrlFor(guide) };
}

async function describeInClaude() {
  const { desktop } = runtime;
  if (desktop?.notification) {
    return {
      text: t(
        'Você está no app instalado. Com as notificações ligadas, ele avisa de vagas e currículos novos enquanto estiver aberto.',
      ),
      canNotify: (await desktop.permissions.state('notifications').catch(() => '')) !== 'granted',
    };
  }
  if ((await desktop?.install?.state().catch(() => '')) === 'available') {
    return {
      text: t('Instale no computador para abrir pelo menu Iniciar e receber avisos.'),
      canInstall: true,
    };
  }
  return {
    text: t(
      'No celular, este app abre dentro do Claude, em Artefatos. Para ter um ícone próprio na tela inicial, use a versão do site.',
    ),
  };
}

export const refreshInstallation = async () =>
  setState({ installation: IS_CLAUDE ? await describeInClaude() : describeInBrowser() });

const CLAUDE_RESULTS = {
  installed: 'Instalando. Depois, abra o JobPulse pelo menu Iniciar.',
  cancelled: 'Instalação cancelada.',
};
async function requestInstallation() {
  if (!installPrompt) return t(CLAUDE_RESULTS[await runtime.desktop.install.request()]);
  installPrompt.prompt();
  const { outcome } = await installPrompt.userChoice;
  installPrompt = null;
  wasInstalled = outcome === 'accepted';
  return wasInstalled ? t('Instalando…') : t('Instalação cancelada.');
}
export async function install() {
  const failed = t('Não foi possível instalar aqui.');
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
      await notification.show({ body: t('Notificações ligadas.') });
      showMessage(PLACE, t('Notificações ligadas.'));
    } else {
      showMessage(PLACE, t('As notificações continuam desligadas.'));
    }
  } catch {
    showError(PLACE, t('O sistema bloqueou as notificações neste computador.'));
  }
  refreshInstallation();
}
