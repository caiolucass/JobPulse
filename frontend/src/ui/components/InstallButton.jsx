import { useState } from 'react';
import { t } from '../../application/i18n.js';
import { install } from '../../application/installation.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

export const InstallSteps = ({ steps, edgeUrl }) => (
  <>
    <ol className="passos">
      {steps.map((step) => (
        <li key={step}>{t(step)}</li>
      ))}
    </ol>
    {edgeUrl && (
      <p>
        <a className="btn" href={edgeUrl}>
          {t('Abrir no Edge')}
          <Icon name="external" />
        </a>
      </p>
    )}
    <p className="s">
      {t('Não achou a opção? Talvez o JobPulse já esteja instalado: procure o ícone dele no aparelho.')}
    </p>
  </>
);

/** Some só quando o app já está instalado. Se o navegador não instala com um toque, abre o passo a passo. */
export function InstallButton() {
  const { installation } = useStore();
  const { text, canInstall, steps, edgeUrl } = installation;
  const [isGuideOpen, setGuideOpen] = useState(false);
  if (!canInstall && !steps) return null;
  const closeGuide = () => setGuideOpen(false);
  return (
    <>
      <button
        className="instalar dica-direita"
        data-dica={t('Instalar no aparelho')}
        aria-label={t('Instalar no aparelho: abre o JobPulse direto da tela inicial')}
        onClick={canInstall ? install : () => setGuideOpen(true)}
      >
        <Icon name="install" />
        <span className="instalar-nome">{t('Instalar')}</span>
      </button>
      {isGuideOpen && steps && (
        <Dialog id="dlgInstalar" aria-labelledby="dlgInstalarT" focusOn="dlgInstalarT" onClose={closeGuide}>
          <div className="pilha">
            {/* o foco começa no título: no botão, a tela pequena abria rolada para o fim */}
            <h2 id="dlgInstalarT" tabIndex={-1}>
              {t('Instalar o JobPulse')}
            </h2>
            <p>{t(text)}</p>
            <p>{t('Os passos abaixo são para este navegador e este aparelho.')}</p>
            <InstallSteps steps={steps} edgeUrl={edgeUrl} />
            <div className="linha">
              <button className="p" onClick={closeGuide}>
                {t('Entendi')}
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
