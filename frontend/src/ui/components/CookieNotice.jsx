import { changePreference } from '../../application/appearance.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';

/** Fica no fluxo da página, sem cobrir nada nem roubar o foco. */
export function CookieNotice() {
  const { preferences } = useStore();
  if (IS_CLAUDE || preferences.noticeSeen) return null;
  return (
    <section className="aviso aviso-cookies" aria-label="Aviso de cookies">
      <span>Usamos só os cookies necessários para você entrar com segurança e para lembrar suas preferências.</span>
      <button onClick={() => changePreference('noticeSeen', '1')}>Entendi</button>
    </section>
  );
}
