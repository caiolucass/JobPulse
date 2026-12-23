import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { changePreference } from '../../application/appearance.js';
import { t } from '../../application/i18n.js';
import { IS_CLAUDE, useStore } from '../../application/store.js';

/** Pop-up no canto da tela: aparece por cima, sem roubar o foco de quem está usando. */
export function CookieNotice() {
  const { preferences } = useStore();
  const caixa = useRef(null);
  const [recuado, setRecuado] = useState(false);
  // Quem navega por teclado não pode ter o foco escondido atrás do pop-up:
  // se o elemento focado ficar atrás dele, o pop-up recua até o foco sair.
  useEffect(() => {
    const aoFocar = (event) => {
      const pop = caixa.current;
      if (!pop || pop.contains(event.target)) return setRecuado(false);
      const a = pop.getBoundingClientRect();
      const b = event.target.getBoundingClientRect?.();
      setRecuado(!!b && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top);
    };
    document.addEventListener('focusin', aoFocar);
    return () => document.removeEventListener('focusin', aoFocar);
  }, []);
  if (IS_CLAUDE || preferences.noticeSeen) return null;
  return createPortal(
    <section
      ref={caixa}
      className={'aviso-cookies' + (recuado ? ' recuado' : '')}
      aria-label={t('Aviso sobre o que fica guardado no navegador')}
    >
      <strong>{t('Cookies necessários')}</strong>
      <span>
        {t(
          'Usamos só arquivos necessários do navegador (cookies) para manter sua entrada e lembrar suas escolhas. Nada de publicidade.',
        )}
      </span>
      <button className="p" onClick={() => changePreference('noticeSeen', '1')}>
        {t('Entendi')}
      </button>
    </section>,
    document.body,
  );
}
