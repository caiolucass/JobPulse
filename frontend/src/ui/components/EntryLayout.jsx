import { t } from '../../application/i18n.js';
import { Footer } from './Footer.jsx';
import { Icon } from './Icon.jsx';
import { InstallButton } from './InstallButton.jsx';
import { LanguageSelect } from './LanguageSelect.jsx';
import { Radar } from './Radar.jsx';
import { Entrance } from './motion.jsx';

/** Telas de fora do app, entrada e saída: barra no topo com marca e idioma, arte de um lado, conteúdo do outro. */
export const EntryLayout = ({ blips, children }) => (
  <>
    <header className="barra-topo">
      <p className="marca">
        <Icon name="vagas" />
        <span className="marca-nome">JobPulse</span>
        <span className="marca-frase">{t('seu radar de vagas')}</span>
      </p>
      <LanguageSelect />
    </header>
    <main id="conteudo" className="porta" tabIndex={-1}>
      <div className="porta-arte">
        <p className="porta-eyebrow">{'// ' + t('radar de vagas')}</p>
        <Radar blips={blips} />
        <p className="porta-frase">
          <span className="porta-frase-linha">{t('Pare de se candidatar no escuro.')}</span>{' '}
          <span className="porta-frase-linha porta-frase-destaque">{t('Comece a escolher onde vale entrar.')}</span>
        </p>
        <p className="porta-apoio">{t('Você escolhe a vaga. O JobPulse prepara. Você envia.')}</p>
      </div>
      <div className="porta-lado">
        <Entrance className="porta-cartao">
          {children}
          <InstallButton />
        </Entrance>
      </div>
    </main>
    <Footer />
  </>
);
