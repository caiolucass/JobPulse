import { useEffect, useRef, useState } from 'react';
import { goToLogin, signOut } from '../application/account.js';
import { changePreference } from '../application/appearance.js';
import { guarded } from '../application/feedback.js';
import { t } from '../application/i18n.js';
import { BrandLogo } from './components/BrandLogo.jsx';
import { Celebration } from './components/Celebration.jsx';
import { InstallButton } from './components/InstallButton.jsx';
import { LanguageSelect } from './components/LanguageSelect.jsx';
import { IS_CLAUDE, useStore } from '../application/store.js';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { Footer } from './components/Footer.jsx';
import { CookieNotice } from './components/CookieNotice.jsx';
import { Icon } from './components/Icon.jsx';
import { JobFormDialog } from './components/JobFormDialog.jsx';
import { CurrentMarker, Entrance, MotionRoot } from './components/motion.jsx';
import { Toast } from './components/Toast.jsx';
import { Tutorial } from './components/Tutorial.jsx';
import { ScrollRail } from './components/Editorial.jsx';
import { MenuOverlay } from './components/MenuOverlay.jsx';
import { MouseFx } from './components/MouseFx.jsx';
import { ScreenReaderText } from './components/basics.jsx';
import { formatCount } from './formatting.js';
import { THEME_ICONS, THEMES } from './themes.js';
import { AlertsPage } from './pages/AlertsPage.jsx';
import { GuidePage } from './pages/GuidePage.jsx';
import { InstallPage } from './pages/InstallPage.jsx';
import { JobsPage } from './pages/JobsPage.jsx';
import { EntryLayout } from './components/EntryLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { ResumePage } from './pages/ResumePage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';
import { SignedOutPage } from './pages/SignedOutPage.jsx';

const PAGES = [
  { id: 'vagas', name: 'Vagas', Page: JobsPage },
  { id: 'curriculo', name: 'Currículo', Page: ResumePage },
  { id: 'notificacoes', name: 'Notificações', short: 'Avisos', Page: AlertsPage },
  { id: 'ajustes', name: 'Ajustes', Page: SettingsPage },
  { id: 'guia', name: 'Guia rápido', short: 'Guia', Page: GuidePage },
];
// Tela apartada, fora do menu: alcançável pelo rodapé, com ou sem login.
const ROUTE_PAGES = [...PAGES, { id: 'instalar', name: 'Instalar', Page: InstallPage }];

/** Quem usa teclado ou leitor de tela precisa cair no lugar certo quando a tela muda. */
function useFocusOnNavigation({ page, selectedJobId, isWide, checkingEntry, mustSignIn }) {
  const previous = useRef(null);
  const focusedInside = useRef(false);
  useEffect(() => {
    const mark = () => (focusedInside.current = true);
    document.addEventListener('focusin', mark);
    return () => document.removeEventListener('focusin', mark);
  }, []);
  useEffect(() => {
    const before = previous.current;
    previous.current = { page, selectedJobId, checkingEntry, mustSignIn };
    // A tela de verificação desmonta antes deste efeito: o foco já voltou
    // ao body, então vale o registro do focusin durante a espera.
    const hadFocusInside =
      (document.activeElement && document.activeElement !== document.body) ||
      (focusedInside.current && before && (before.checkingEntry || before.mustSignIn));
    const entered =
      before && (before.checkingEntry || before.mustSignIn) && !checkingEntry && !mustSignIn && hadFocusInside;
    const samePage = before?.page === page;
    if (!before || (!entered && samePage && (isWide || before.selectedJobId === selectedJobId))) return;
    const isJobOnPhone = !isWide && page === 'vagas' && selectedJobId;
    const cardLeft = !isWide && samePage && !selectedJobId && document.getElementById('l-' + before.selectedJobId);
    if (cardLeft) return cardLeft.focus();
    scrollTo(0, 0);
    document.getElementById(isJobOnPhone ? 'tituloVaga' : 'h-' + page)?.focus({ preventScroll: true });
  }, [page, selectedJobId, isWide, checkingEntry, mustSignIn]);
}

function usePageTitle(page, name, checkingEntry, mustSignIn) {
  useEffect(() => {
    const entry = page !== 'guia' && page !== 'instalar' && (checkingEntry || mustSignIn);
    document.title = entry ? t('Entrar') + ' · JobPulse' : (page === 'vagas' ? '' : name + ' · ') + 'JobPulse';
  }, [page, name, checkingEntry, mustSignIn]);
}

function SkipLink() {
  const skip = (event) => {
    event.preventDefault();
    document.getElementById('conteudo').focus();
  };
  return (
    <a className="pular" href="#conteudo" onClick={skip}>
      {t('Pular para o conteúdo')}
    </a>
  );
}

/** Atalho para as cores: só o ícone, sem texto. É a mesma preferência de Ajustes. */
const ThemeSelect = () => {
  const { preferences } = useStore();
  const index = Math.max(
    0,
    THEMES.findIndex(([value]) => value === preferences.theme),
  );
  const [value, name] = THEMES[index];
  const next = THEMES[(index + 1) % THEMES.length];
  return (
    <button
      type="button"
      id="coresAtalho"
      className="cores dica-direita"
      data-tema={value || 'automatico'}
      aria-label={t('Cores: {name}. Toque para trocar.', { name: t(name) })}
      data-dica={t('Cores: {name}. Toque para trocar.', { name: t(name) })}
      onClick={() => changePreference('theme', next[0])}
    >
      <Icon name={THEME_ICONS[value] || 'themeAuto'} />
      <span className="tema-nome">{t(name)}</span>
    </button>
  );
};

/** Tela de login (para trocar de conta) e tela de saída, em qualquer tamanho de tela. */
function AccountButtons() {
  const { account, busy } = useStore();
  if (!account?.user) return null;
  const isLeaving = !!busy.signOut;
  return (
    <>
      <button
        className="conta dica-direita"
        data-dica={t('Trocar conta')}
        aria-label={t('Trocar conta')}
        disabled={isLeaving}
        onClick={guarded(goToLogin)}
      >
        <Icon name="switchAccount" />
        <span>{t('Trocar conta')}</span>
      </button>
      <button
        className="conta sair dica-direita"
        data-dica={t('Sair')}
        aria-label={t('Sair')}
        disabled={isLeaving}
        onClick={guarded(signOut)}
      >
        <Icon name="signOut" />
        <span>{isLeaving ? t('Saindo…') : t('Sair')}</span>
      </button>
    </>
  );
}

function Navigation() {
  const { page, alerts, notifications } = useStore();
  const unread = alerts.filter((alert) => !alert.lido).length + notifications.filter((item) => !item.read).length;
  return (
    <header className="barra">
      <div className="barra-topo">
        <a className="marca" href="#vagas" aria-label={t('JobPulse — voltar para as vagas')}>
          <BrandLogo />
        </a>
        <p className="barra-tagline" aria-hidden="true">
          {t('Vagas que combinam · você envia')}
        </p>
        <nav className="nav-principal" aria-label={t('Principal')}>
          <ul>
            {PAGES.map(({ id, name, short }) => (
              <li key={id}>
                <a href={'#' + id} aria-current={page === id ? 'page' : undefined}>
                  {page === id && <CurrentMarker group="menu" />}
                  <Icon name={id} />
                  <span className="nav-longo">{t(name)}</span>
                  <span className="nav-curto">{t(short || name)}</span>
                  {id === 'notificacoes' && unread > 0 && (
                    <b>
                      {formatCount(unread)}
                      <ScreenReaderText>{' ' + t('não lidos')}</ScreenReaderText>
                    </b>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="atalhos">
          <InstallButton />
          <ThemeSelect />
          <AccountButtons />
        </div>
        <LanguageSelect />
        <MenuOverlay
          items={PAGES.map(({ id, name }) => ({
            id,
            name,
            href: '#' + id,
            current: page === id,
            badge: id === 'notificacoes' ? unread : 0,
          }))}
        />
      </div>
    </header>
  );
}

function MainScreen({ Page }) {
  const { loadingText, page } = useStore();
  return (
    <>
      <SkipLink />
      <Navigation />
      <main id="conteudo" tabIndex={-1}>
        {PAGES.map(({ id }) => (
          <span key={id} id={id} hidden />
        ))}
        <p id="estado" role="status">
          {t(loadingText)}
        </p>
        <Entrance key={page}>
          <Page />
        </Entrance>
        <CookieNotice />
      </main>
      <Footer />
      <JobFormDialog />
    </>
  );
}

/**
 * Guia e instalação de quem ainda não entrou: telas apartadas, públicas.
 * Sem menu do app, sem atalhos de conta e sem caminho para telas internas:
 * só marca, idioma, a tela pedida e a volta para a entrada.
 */
function PublicPage({ Page }) {
  return (
    <>
      <SkipLink />
      <header className="barra-topo">
        <p className="marca" aria-label="JobPulse">
          <BrandLogo />
        </p>
        <p className="barra-tagline" aria-hidden="true">
          {t('Vagas que combinam · você envia')}
        </p>
        <a className="btn p guia-entrar" href="#vagas">
          {t('Entrar')}
        </a>
        <LanguageSelect />
        <MenuOverlay
          items={[
            { id: 'vagas', name: 'Entrar', href: '#vagas' },
            { id: 'guia', name: 'Guia rápido', href: '#guia' },
            { id: 'instalar', name: 'Instalar', href: '#instalar' },
          ]}
        />
      </header>
      <main id="conteudo" className="guia-publico" tabIndex={-1}>
        <Page />
        <p className="guia-volta">
          <a className="btn" href="#vagas">
            {t('Voltar para a tela de entrada')}
          </a>
        </p>
      </main>
      <Footer />
    </>
  );
}

/** Abertura: nada de dados piscando antes de o servidor confirmar a sessão. */
const CheckingEntry = () => {
  const { loadingText } = useStore();
  const [slow, setSlow] = useState(false);
  const [verySlow, setVerySlow] = useState(false);
  useEffect(() => {
    const timers = [setTimeout(() => setSlow(true), 8000), setTimeout(() => setVerySlow(true), 20000)];
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <EntryLayout blips={5}>
      <h1>JobPulse</h1>
      <p role="status">
        <strong>
          {t(slow ? 'Ainda verificando… pode levar alguns segundos.' : loadingText || 'Verificando se você já entrou…')}
        </strong>
      </p>
      <p>{t('O JobPulse separa vagas que combinam com você e ajuda a preparar cada candidatura.')}</p>
      {slow && (
        <p>
          <a href="#guia">{t('Ver o guia enquanto espera')}</a>
        </p>
      )}
      {verySlow && (
        <p>
          <button type="button" onClick={() => location.reload()}>
            {t('Tentar de novo')}
          </button>
        </p>
      )}
    </EntryLayout>
  );
};

export function App() {
  const state = useStore();
  const { name, Page } = ROUTE_PAGES.find(({ id }) => id === state.page);
  useFocusOnNavigation(state);
  usePageTitle(state.page, t(name), state.checkingEntry, state.mustSignIn);
  // Gate do tutorial (spec 039): logado e nunca concluiu o tutorial interativo (passo < 4; quem só viu os slides antigos, spec 023, faz este uma vez), só o tutorial —
  // qualquer rota, admin inclusive. Quem já concluiu entra direto.
  const tutorialGate =
    !state.mustSignIn &&
    !state.checkingEntry &&
    state.loaded.perfil &&
    state.profile &&
    state.profile.tutorialPasso < 4;
  return (
    <MotionRoot>
      {tutorialGate || (state.tutorialReaberto && !state.mustSignIn) ? (
        <Tutorial />
      ) : ['guia', 'instalar'].includes(state.page) &&
        !IS_CLAUDE &&
        (!state.account?.user || state.mustSignIn || state.checkingEntry) ? (
        <PublicPage Page={Page} />
      ) : ['guia', 'instalar'].includes(state.page) ? (
        <MainScreen Page={Page} />
      ) : state.checkingEntry && !state.mustSignIn ? (
        <CheckingEntry />
      ) : state.mustSignIn ? (
        state.signedOut ? (
          <SignedOutPage />
        ) : (
          <LoginPage />
        )
      ) : (
        <MainScreen Page={Page} />
      )}
      <ConfirmDialog />
      <Toast />
      <Celebration />
      <ScrollRail />
      <MouseFx />
    </MotionRoot>
  );
}
