import { changePreference } from '../../application/appearance.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';

/** Fica no fluxo da página, sem cobrir nada nem roubar o foco. */
export function CookieNotice() {
  const { preferences } = useStore();
  if (IS_CLAUDE || preferences.noticeSeen) return null;
  return (
    <section className="aviso aviso-cookies" aria-label="Aviso de cookies">
      <span>Só cookies necessários: entrada segura e suas preferências.</span>
      <button onClick={() => changePreference('noticeSeen', '1')}>Entendi</button>
    </section>
  );
}
