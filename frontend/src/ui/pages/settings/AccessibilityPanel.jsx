import { changePreference } from '../../../application/appearance.js';
import { t } from '../../../application/i18n.js';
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
            {t(name)}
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
  <Panel id="acessibilidade" title={t('Acessibilidade')}>
    <div className="dois">
      <Choice id="tema" label={t('Cores')} field="theme" options={THEMES} />
      <Choice id="tamanho" label={t('Tamanho do texto')} field="textSize" options={TEXT_SIZES} />
      <Choice id="movimento" label={t('Animações')} field="motion" options={MOTION} />
    </div>
    <p>
      {t(
        'O app funciona só com o teclado: Tab avança, Shift + Tab volta, Enter ativa e Esc fecha janelas. Nas abas de uma vaga, use as setas. Se o seu aparelho pede menos movimento ou mais contraste, o app segue.',
      )}
    </p>
    <p>{t('Encontrou uma barreira? Conte no GitHub. A página é pública: não inclua dados pessoais.')}</p>
    <div className="linha">
      <a className="btn" href={ISSUES} target="_blank" rel="noopener noreferrer">
        {t('Relatar barreira')}
        <ScreenReaderText>{t(' em outra janela')}</ScreenReaderText>
      </a>
    </div>
  </Panel>
);
