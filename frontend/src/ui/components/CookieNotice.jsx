import { changePreference } from '../../application/appearance.js';
import { t } from '../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';

/**
 * Aviso no fluxo, no fim do conteúdo: cookie necessário não é portão de
 * consentimento, então não flutua sobre a ação da tela nem rouba o foco.
 */
export function CookieNotice() {
  const { preferences } = useStore();
  if (IS_CLAUDE || preferences.noticeSeen) return null;
  const dismiss = () => {
    changePreference('noticeSeen', '1');
    document.getElementById('conteudo')?.focus({ preventScroll: true });
  };
  return (
    <section className="aviso-cookies" aria-label={t('Aviso sobre o que fica guardado no navegador')}>
      <span>
        <strong>{t('Cookies necessários.')}</strong>{' '}
        {t('Só para manter sua entrada e lembrar suas escolhas. Nada de publicidade.')}
      </span>
      <button onClick={dismiss}>{t('Entendi')}</button>
    </section>
  );
}
