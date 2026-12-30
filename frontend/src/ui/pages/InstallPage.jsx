import { install } from '../../application/installation.js';
import { t } from '../../application/i18n.js';
import { useStore } from '../../application/store.js';
import { PulseArt } from '../components/Editorial.jsx';
import { InstallSteps } from '../components/InstallButton.jsx';
import { Message } from '../components/basics.jsx';

/** Instalação em tela própria, fora do login: botão quando o navegador deixa, passo a passo quando não. */
export function InstallPage() {
  const { installation } = useStore();
  const { text, steps, edgeUrl, canInstall } = installation;
  return (
    <section className="instalar-pagina" aria-labelledby="h-instalar">
      <PulseArt blips={4} className="instalar-arte" />
      <h1 id="h-instalar" tabIndex={-1} data-editorial={t('em um toque')}>
        {t('Instalar o JobPulse')}
      </h1>
      <p className="abre">{t('Com o ícone na tela inicial, você abre o JobPulse em um toque.')}</p>
      <p>{t(text)}</p>
      {steps && (
        <>
          <p>{t('Os passos abaixo são para este navegador e este aparelho.')}</p>
          <InstallSteps steps={steps} edgeUrl={edgeUrl} />
        </>
      )}
      {canInstall && (
        <p className="instalar-acao">
          <button className="p" onClick={install}>
            {t('Instalar')}
          </button>
        </p>
      )}
      <Message place="installation" id="msgInstalarPagina" />
    </section>
  );
}
