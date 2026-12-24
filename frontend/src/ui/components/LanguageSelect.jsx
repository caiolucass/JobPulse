import { changePreference } from '../../application/appearance.js';
import { t } from '../../application/i18n.js';
import { useStore } from '../../application/store.js';
import { Icon } from './Icon.jsx';

const OPTIONS = [
  ['', 'PT-BR', 'Português (Brasil)', 'flagBr'],
  ['en', 'EN', 'English', 'flagUs'],
];

/** Troca o idioma da interface. A escolha fica salva neste aparelho. */
export function LanguageSelect() {
  const { preferences } = useStore();
  return (
    <span className="idioma" role="group" aria-label={t('Idioma')}>
      {OPTIONS.map(([value, short, name, flag]) => (
        <button
          key={short}
          type="button"
          aria-pressed={preferences.language === value}
          aria-label={`${short} — ${name}`}
          data-dica={name}
          className="dica-direita"
          lang={value === 'en' ? 'en' : 'pt-BR'}
          onClick={() => changePreference('language', value)}
        >
          <Icon name={flag} className="bandeira" />
          {short}
        </button>
      ))}
    </span>
  );
}
