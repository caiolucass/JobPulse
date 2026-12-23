import { changePreference } from '../../application/appearance.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';

/** Fica no fluxo da página, sem cobrir nada nem roubar o foco. */
export function CookieNotice() {
  const { preferences } = useStore();
  if (IS_CLAUDE || preferences.noticeSeen) return null;
  return (
    <section className="aviso aviso-cookies" aria-label="Aviso sobre o que fica guardado no navegador">
      <span>
        Usamos só arquivos necessários do navegador (cookies) para manter sua entrada e lembrar suas escolhas. Nada de
        publicidade.
      </span>
      <button onClick={() => changePreference('noticeSeen', '1')}>Entendi</button>
    </section>
  );
}
