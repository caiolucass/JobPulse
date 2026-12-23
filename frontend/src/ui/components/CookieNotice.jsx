import { changePreference } from '../../application/appearance.js';
import { t } from '../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';

/** Fica no fluxo da página, sem cobrir nada nem roubar o foco. */
export function CookieNotice() {
  const { preferences } = useStore();
  if (IS_CLAUDE || preferences.noticeSeen) return null;
  return (
    <section className="aviso aviso-cookies" aria-label={t('Aviso sobre o que fica guardado no navegador')}>
      <span>
        {t(
          'Usamos só arquivos necessários do navegador (cookies) para manter sua entrada e lembrar suas escolhas. Nada de publicidade.',
        )}
      </span>
      <button onClick={() => changePreference('noticeSeen', '1')}>{t('Entendi')}</button>
    </section>
  );
}
