import { useEffect, useRef } from 'react';
import { install } from '../application/installation.js';
import { useStore } from '../application/store.js';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { CookieNotice } from './components/CookieNotice.jsx';
import { Icon } from './components/Icon.jsx';
import { JobFormDialog } from './components/JobFormDialog.jsx';
import { Toast } from './components/Toast.jsx';
import { ScreenReaderText } from './components/basics.jsx';
import { AlertsPage } from './pages/AlertsPage.jsx';
import { JobsPage } from './pages/JobsPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { ResumePage } from './pages/ResumePage.jsx';
import { SettingsPage } from './pages/SettingsPage.jsx';

const PAGES = [
  { id: 'vagas', name: 'Vagas', Page: JobsPage },
  { id: 'curriculo', name: 'Currículo', Page: ResumePage },
  { id: 'avisos', name: 'Avisos', Page: AlertsPage },
  { id: 'ajustes', name: 'Ajustes', Page: SettingsPage },
];

/** Quem usa teclado ou leitor de tela precisa cair no lugar certo quando a tela muda. */
function useFocusOnNavigation({ page, selectedJobId, isWide }) {
  const previous = useRef(null);
  useEffect(() => {
    const before = previous.current;
    previous.current = { page, selectedJobId };
    const samePage = before?.page === page;
    if (!before || (samePage && (isWide || before.selectedJobId === selectedJobId))) return;
    const isJobOnPhone = !isWide && page === 'vagas' && selectedJobId;
    const cardLeft = !isWide && samePage && !selectedJobId && document.getElementById('l-' + before.selectedJobId);
    if (cardLeft) return cardLeft.focus();
    scrollTo(0, 0);
    document.getElementById(isJobOnPhone ? 'tituloVaga' : 'h-' + page)?.focus({ preventScroll: true });
  }, [page, selectedJobId, isWide]);
}

function usePageTitle(page, name) {
  useEffect(() => {
    document.title = (page === 'vagas' ? '' : name + ' · ') + 'JobPulse';
  }, [page, name]);
}

function SkipLink() {
  const skip = (event) => {
    event.preventDefault();
    document.getElementById('conteudo').focus();
  };
  return (
    <a className="pular" href="#conteudo" onClick={skip}>
      Pular para o conteúdo
    </a>
  );
}

/** Só aparece quando o navegador deixa instalar com um toque; nos outros, Ajustes explica o caminho. */
function InstallButton() {
  const { installation } = useStore();
  if (!installation.canInstall) return null;
  return (
    <button className="instalar" onClick={install}>
      <Icon name="install" />
      Instalar
    </button>
  );
}

function Navigation() {
  const { page, alerts } = useStore();
  const unread = alerts.filter((alert) => !alert.lido).length;
  return (
    <header className="barra">
      <p className="marca">
        <Icon name="vagas" />
        JobPulse
      </p>
      <InstallButton />
      <nav aria-label="Principal">
        <ul>
          {PAGES.map(({ id, name }) => (
            <li key={id}>
              <a href={'#' + id} aria-current={page === id ? 'page' : undefined}>
                <Icon name={id} />
                <span>{name}</span>
                {id === 'avisos' && unread > 0 && (
                  <b>
                    {unread}
                    <ScreenReaderText> não lidos</ScreenReaderText>
                  </b>
                )}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

function MainScreen({ Page }) {
  const { loadingText } = useStore();
  return (
    <>
      <SkipLink />
      <Navigation />
      <main id="conteudo" tabIndex={-1}>
        <p id="estado" role="status">
          {loadingText}
        </p>
        <CookieNotice />
        <Page />
      </main>
      <JobFormDialog />
    </>
  );
}

export function App() {
  const state = useStore();
  const { name, Page } = PAGES.find(({ id }) => id === state.page);
  useFocusOnNavigation(state);
  usePageTitle(state.page, name);
  return (
    <>
      {state.mustSignIn ? <LoginPage /> : <MainScreen Page={Page} />}
      <ConfirmDialog />
      <Toast />
    </>
  );
}
