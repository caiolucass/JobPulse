import { useState } from 'react';
import { install } from '../../application/installation.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';
import { Icon } from './Icon.jsx';

export const InstallSteps = ({ steps, edgeUrl }) => (
  <>
    <ol className="passos">
      {steps.map((step) => (
        <li key={step}>{step}</li>
      ))}
    </ol>
    {edgeUrl && (
      <p>
        <a className="btn" href={edgeUrl}>
          Abrir no Edge
          <Icon name="external" />
        </a>
      </p>
    )}
    <p className="s">Não achou a opção? Talvez o JobPulse já esteja instalado: procure o ícone dele no aparelho.</p>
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
        className="instalar"
        aria-label="Instalar no aparelho: abre o JobPulse direto da tela inicial"
        onClick={canInstall ? install : () => setGuideOpen(true)}
      >
        <Icon name="install" />
        Instalar no aparelho
      </button>
      {isGuideOpen && steps && (
        <Dialog id="dlgInstalar" aria-labelledby="dlgInstalarT" onClose={closeGuide}>
          <div className="pilha">
            <h2 id="dlgInstalarT">Instalar o JobPulse</h2>
            <p>{text}</p>
            <p>Os passos abaixo são para este navegador e este aparelho.</p>
            <InstallSteps steps={steps} edgeUrl={edgeUrl} />
            <div className="linha">
              <button className="p" onClick={closeGuide}>
                Entendi
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
