import { copyBackup, downloadBackup, importFile } from '../../application/backup.js';
import { t } from '../../application/i18n.js';
import { enableNotifications, install } from '../../application/installation.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';
import { InstallSteps } from '../components/InstallButton.jsx';
import { LanguageSelect } from '../components/LanguageSelect.jsx';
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
    <Panel id="inst" title={IS_CLAUDE ? t('Instalar e receber avisos') : t('Instalar')}>
      <p>{t(text)}</p>
      {steps && <InstallSteps steps={steps} edgeUrl={edgeUrl} />}
      {(canInstall || canNotify) && (
        <div className="linha">
          {canInstall && (
            <button className="p" onClick={install}>
              {t('Instalar')}
            </button>
          )}
          {canNotify && (
            <button className="p" onClick={enableNotifications}>
              {t('Ligar notificações')}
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
    return t(
      'Ficam na sua conta Claude e aparecem em todos os aparelhos. Quem você convidar para este app também vê o seu currículo.',
    );
  }
  return account?.user
    ? t('Ficam na sua conta e em cada aparelho em que você entrou. Sair apaga a cópia deste aparelho.')
    : t(
        'Ficam só neste aparelho. Para levar a outro, baixe uma cópia aqui e importe lá. Apagar os dados do navegador apaga tudo.',
      );
}

const IMPORT_HINT = 'Uma cópia baixada daqui ou um arquivo de vagas do career-ops. Nada do que já existe é apagado.';

function DataPanel() {
  const { account } = useStore();
  return (
    <Panel id="dados" title={t('Seus dados')}>
      <p>{whereDataLives(account)}</p>
      <div className="linha">
        <button id="bExportar" onClick={downloadBackup}>
          {t('Baixar cópia')}
        </button>
        <button onClick={copyBackup}>{t('Copiar como texto')}</button>
      </div>
      <FilePicker
        id="arquivo"
        label={t('Importar arquivo')}
        hint={t(IMPORT_HINT)}
        action={t('Importar')}
        accept=".json,.md,.txt"
        onChoose={importFile}
      />
      <Message place="backup" id="msgDados" />
    </Panel>
  );
}

function LanguagePanel() {
  return (
    <Panel id="idioma" title={t('Idioma')}>
      <p>{t('Escolha o idioma do app. A escolha fica salva neste aparelho. Seu currículo e suas vagas não mudam.')}</p>
      <div className="linha">
        <LanguageSelect />
      </div>
    </Panel>
  );
}

const getSections = (isSignedIn, isOwner) =>
  [
    isSignedIn && ['conta', 'Conta'],
    isOwner && ['acesso', 'Quem pode entrar'],
    isSignedIn && ['notificacoes', 'Avisos'],
    ['inst', 'Instalar'],
    ['ia', 'Meu assistente (opcional)'],
    ['kit', 'career-ops'],
    ['acessibilidade', 'Acessibilidade'],
    ['idioma', 'Idioma'],
    ['dados', 'Seus dados'],
    !IS_CLAUDE && ['cookies', 'Cookies e cache'],
  ].filter(Boolean);

export function SettingsPage() {
  const { account } = useStore();
  return (
    <section className="ajustes" aria-labelledby="h-ajustes">
      <h1 id="h-ajustes" tabIndex={-1}>
        {t('Ajustes')}
      </h1>
      <SectionIndex sections={getSections(!!account?.user, !!account?.user?.owner)} />
      <div className="pagina">
        <AccountPanel />
        <AccessPanel />
        <NotificationsPanel />
        <InstallationPanel />
        <AiPanel />
        <CareerOpsPanel />
        <AccessibilityPanel />
        <LanguagePanel />
        <DataPanel />
        {!IS_CLAUDE && <PrivacyPanel />}
      </div>
    </section>
  );
}
