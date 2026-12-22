import { LazyMotion, MotionConfig, domMax, useReducedMotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { useStore } from '../../application/store.js';

const SPRING = { type: 'spring', stiffness: 420, damping: 34 };
const STAGGER = 0.045;
/** Numa lista longa, os últimos não podem demorar a aparecer. */
const MAX_STAGGERED = 8;

/** Segue o pedido de menos movimento do aparelho ou o de Ajustes → Acessibilidade. */
export function MotionRoot({ children }) {
  const { preferences } = useStore();
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion={preferences.motion ? 'always' : 'user'} transition={SPRING}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** Com menos movimento, nem esmaece: o conteúdo já nasce pronto. */
const useInitial = (initial) => (useReducedMotionConfig() ? false : initial);

/** Conteúdo que acabou de entrar na tela. */
export const Entrance = ({ children, ...props }) => (
  <m.div initial={useInitial({ opacity: 0, y: 14 })} animate={{ opacity: 1, y: 0 }} {...props}>
    {children}
  </m.div>
);

/** Item de lista: entra em sequência e desliza para o lugar novo quando a ordem muda. */
export const ListItem = ({ index, children, ...props }) => (
  <m.li
    layout="position"
    initial={useInitial({ opacity: 0, y: 18 })}
    animate={{ opacity: 1, y: 0 }}
    transition={{ ...SPRING, delay: Math.min(index, MAX_STAGGERED) * STAGGER, layout: SPRING }}
    {...props}
  >
    {children}
  </m.li>
);

/** Marca do item atual: desliza de um para o outro. Só enfeite; quem informa é o aria-current ou o aria-selected. */
export const CurrentMarker = ({ group }) => <m.span className="marcador-atual" layoutId={group} aria-hidden="true" />;

/** Anel que se enche até a fração dada. O número dentro dele é que informa. */
export function Ring({ fraction }) {
  const initial = useInitial({ pathLength: 0 });
  return (
    <svg className="anel" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="22" />
      {fraction > 0 && (
        <m.circle
          cx="24"
          cy="24"
          r="22"
          initial={initial}
          animate={{ pathLength: Math.min(fraction, 1) }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      )}
    </svg>
  );
}

export const Progress = ({ fraction }) => (
  <span className="progresso" aria-hidden="true">
    <m.span initial={useInitial({ scaleX: 0 })} animate={{ scaleX: fraction }} />
  </span>
);
