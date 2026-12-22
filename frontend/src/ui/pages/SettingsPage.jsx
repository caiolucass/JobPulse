import { copyBackup, downloadBackup, importFile } from '../../application/backup.js';
import { enableNotifications, install } from '../../application/installation.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';
import { InstallSteps } from '../components/InstallButton.jsx';
import { FilePicker } from '../components/FilePicker.jsx';
import { Message, Panel } from '../components/basics.jsx';
import { AccessibilityPanel } from './settings/AccessibilityPanel.jsx';
import { AccessPanel } from './settings/AccessPanel.jsx';
import { AccountPanel } from './settings/AccountPanel.jsx';
import { AiPanel } from './settings/AiPanel.jsx';
import { CareerOpsPanel } from './settings/CareerOpsPanel.jsx';
import { NotificationsPanel } from './settings/NotificationsPanel.jsx';
import { PrivacyPanel } from './settings/PrivacyPanel.jsx';
import { SectionIndex } from './settings/SectionIndex.jsx';

function InstallationPanel() {
  const { installation } = useStore();
  const { text, steps, edgeUrl, canInstall, canNotify } = installation;
  return (
    <Panel id="inst" title={IS_CLAUDE ? 'Instalar e receber avisos' : 'Instalar'}>
      <p>{text}</p>
      {steps && <InstallSteps steps={steps} edgeUrl={edgeUrl} />}
      {(canInstall || canNotify) && (
        <div className="linha">
          {canInstall && (
            <button className="p" onClick={install}>
              Instalar
            </button>
          )}
          {canNotify && (
            <button className="p" onClick={enableNotifications}>
              Ligar notificações
            </button>
          )}
        </div>
      )}
      <Message place="installation" id="msgInst" />
    </Panel>
  );
}

function whereDataLives(account) {
  if (IS_CLAUDE) {
    return 'Ficam na sua conta Claude e aparecem em todos os aparelhos. Quem você convidar para este app também vê o seu currículo.';
  }
  return account?.user
    ? 'Ficam na sua conta e em cada aparelho em que você entrou. Sair apaga a cópia deste aparelho.'
    : 'Ficam só neste aparelho. Para levar a outro, baixe uma cópia aqui e importe lá. Apagar os dados do navegador apaga tudo.';
}

const IMPORT_HINT = (
  <>
    Uma cópia baixada daqui, o <code>pipeline.md</code> do career-ops ou o JSON do kit. Nada do que já existe é apagado.
  </>
);

function DataPanel() {
  const { account } = useStore();
  return (
    <Panel id="dados" title="Seus dados">
      <p>{whereDataLives(account)}</p>
      <div className="linha">
        <button id="bExportar" onClick={downloadBackup}>
          Baixar cópia
        </button>
        <button onClick={copyBackup}>Copiar como texto</button>
      </div>
      <FilePicker
        id="arquivo"
        label="Importar arquivo"
        hint={IMPORT_HINT}
        action="Importar"
        accept=".json,.md,.txt"
        onChoose={importFile}
      />
      <Message place="backup" id="msgDados" />
    </Panel>
  );
}

const getSections = (isSignedIn, isOwner) =>
  [
    isSignedIn && ['conta', 'Conta'],
    isOwner && ['acesso', 'Quem pode entrar'],
    isSignedIn && ['notificacoes', 'Avisos'],
    ['inst', 'Instalar'],
    ['ia', 'Inteligência artificial'],
    IS_CLAUDE && ['kit', 'career-ops'],
    ['acessibilidade', 'Acessibilidade'],
    ['dados', 'Seus dados'],
    !IS_CLAUDE && ['cookies', 'Cookies e cache'],
  ].filter(Boolean);

export function SettingsPage() {
  const { account } = useStore();
  return (
    <section className="ajustes" aria-labelledby="h-ajustes">
      <h1 id="h-ajustes" tabIndex={-1}>
        Ajustes
      </h1>
      <SectionIndex sections={getSections(!!account?.user, !!account?.user?.owner)} />
      <div className="pagina">
        <AccountPanel />
        <AccessPanel />
        <NotificationsPanel />
        <InstallationPanel />
        <AiPanel />
        {IS_CLAUDE && <CareerOpsPanel />}
        <AccessibilityPanel />
        <DataPanel />
        {!IS_CLAUDE && <PrivacyPanel />}
      </div>
    </section>
  );
}
