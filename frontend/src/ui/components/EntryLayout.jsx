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
        JobPulse
      </p>
      <LanguageSelect />
    </header>
    <main id="conteudo" className="porta" tabIndex={-1}>
      <div className="porta-arte">
        <Radar blips={blips} />
      </div>
      <Entrance className="porta-cartao">
        {children}
        <InstallButton />
      </Entrance>
    </main>
  </>
);
