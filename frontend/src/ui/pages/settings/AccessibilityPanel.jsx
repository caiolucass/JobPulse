import { changePreference } from '../../../application/appearance.js';
import { useStore } from '../../../application/store.js';
import { Field, Panel, ScreenReaderText } from '../../components/basics.jsx';
import { THEMES } from '../../themes.js';

const Choice = ({ id, label, field, options }) => {
  const { preferences } = useStore();
  return (
    <Field id={id} label={label}>
      <select id={id} value={preferences[field]} onChange={(event) => changePreference(field, event.target.value)}>
        {options.map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </Field>
  );
};

const ISSUES = 'https://github.com/caiolucass/JobPulse/issues';
const TEXT_SIZES = [
  ['', 'Padrão'],
  ['g', 'Grande'],
  ['gg', 'Muito grande'],
];
const MOTION = [
  ['', 'Como no aparelho'],
  ['menos', 'Menos movimento'],
];

export const AccessibilityPanel = () => (
  <Panel id="acessibilidade" title="Acessibilidade">
    <div className="dois">
      <Choice id="tema" label="Cores" field="theme" options={THEMES} />
      <Choice id="tamanho" label="Tamanho do texto" field="textSize" options={TEXT_SIZES} />
      <Choice id="movimento" label="Animações" field="motion" options={MOTION} />
    </div>
    <p>
      O app funciona só com o teclado: Tab avança, Shift + Tab volta, Enter ativa e Esc fecha janelas. Nas abas de uma
      vaga, use as setas. Se o seu aparelho pede menos movimento ou mais contraste, o app segue.
    </p>
    <p>Encontrou uma barreira? Conte no GitHub. A página é pública: não inclua dados pessoais.</p>
    <div className="linha">
      <a className="btn" href={ISSUES} target="_blank" rel="noopener noreferrer">
        Relatar barreira<ScreenReaderText> em outra janela</ScreenReaderText>
      </a>
    </div>
  </Panel>
);
