import { changePreference } from '../../../application/appearance.js';
import { t } from '../../../application/i18n.js';
import { useStore } from '../../../application/store.js';
import { Field, Panel, ScreenReaderText } from '../../components/basics.jsx';
import { Icon } from '../../components/Icon.jsx';
import { THEME_ICONS, THEMES } from '../../themes.js';

const Choice = ({ id, label, field, options }) => {
  const { preferences } = useStore();
  const select = (
    <select id={id} value={preferences[field]} onChange={(event) => changePreference(field, event.target.value)}>
      {options.map(([value, name]) => (
        <option key={value} value={value}>
          {t(name)}
        </option>
      ))}
    </select>
  );
  if (field === 'theme')
    return (
      <Field id={id} label={label}>
        <div className="cores cores-ajustes" id={id} role="group" aria-label={t(label)}>
          {options.map(([value, name]) => (
            <button
              key={value}
              type="button"
              data-tema={value || 'automatico'}
              aria-label={t(name)}
              aria-pressed={preferences.theme === value}
              title={t(name)}
              onClick={() => changePreference('theme', value)}
            >
              <Icon name={THEME_ICONS[value] || 'themeAuto'} />
            </button>
          ))}
        </div>
      </Field>
    );
  return (
    <Field id={id} label={label}>
      {select}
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
    <p className="referencia-git">
      <Icon name="github" />
      {t('Encontrou uma barreira? Conte no GitHub. A página é pública: não inclua dados pessoais.')}
    </p>
    <div className="linha">
      <a className="btn" href={ISSUES} target="_blank" rel="noopener noreferrer">
        <Icon name="github" />
        {t('Relatar barreira')}
        <ScreenReaderText>{t(' em outra janela')}</ScreenReaderText>
      </a>
    </div>
  </Panel>
);
