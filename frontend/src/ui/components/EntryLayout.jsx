import { Icon } from './Icon.jsx';
import { InstallButton } from './InstallButton.jsx';
import { LanguageSelect } from './LanguageSelect.jsx';
import { Radar } from './Radar.jsx';
import { Entrance } from './motion.jsx';

/** Telas de fora do app, entrada e saída: a marca de um lado, o conteúdo do outro. */
export const EntryLayout = ({ blips, children }) => (
  <main id="conteudo" className="porta" tabIndex={-1}>
    <div className="porta-arte">
      <p className="marca">
        <Icon name="vagas" />
        JobPulse
      </p>
      <Radar blips={blips} />
    </div>
    <Entrance className="porta-cartao">
      {children}
      <LanguageSelect />
      <InstallButton />
    </Entrance>
  </main>
);
