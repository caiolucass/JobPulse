import { useEffect } from 'react';
import { AnimatePresence, useReducedMotionConfig } from 'motion/react';
import * as m from 'motion/react-m';
import { t } from '../../application/i18n.js';
import { setState, useStore } from '../../application/store.js';

const DURATION = 2200;
const SPARKS = 14;
/** O feixe passa primeiro; o resultado vem depois dele. */
const SCAN = 0.55;
const POP = { type: 'spring', stiffness: 380, damping: 18 };

const draw = (delay, duration = 0.35) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: 1, opacity: 1 },
  transition: { delay, duration, ease: 'easeOut', opacity: { delay, duration: 0.01 } },
});

const Canvas = ({ children }) => (
  <svg viewBox="0 0 200 200" focusable="false">
    {children}
  </svg>
);

/** Uma volta de radar: a análise lendo a vaga. */
const Scan = () => (
  <>
    <circle className="trilho" cx="100" cy="100" r="56" />
    <m.path
      className="feixe"
      d="M100 100L100 44A56 56 0 0 1 148 72Z"
      style={{ originX: '0px', originY: '56px' }}
      initial={{ rotate: 0, opacity: 0.9 }}
      animate={{ rotate: 360, opacity: 0 }}
      transition={{ duration: SCAN, ease: 'linear', opacity: { delay: SCAN - 0.1, duration: 0.1 } }}
    />
  </>
);

function Sparks() {
  return Array.from({ length: SPARKS }, (_, index) => {
    const angle = (index / SPARKS) * 2 * Math.PI;
    const reach = index % 2 ? 92 : 78;
    return (
      <m.circle
        key={index}
        className={index % 2 ? 'faisca' : 'faisca outra'}
        cx="100"
        cy="100"
        r={index % 2 ? 5 : 3.5}
        initial={{ x: 0, y: 0, opacity: 0 }}
        animate={{ x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, opacity: [0, 1, 0] }}
        transition={{ delay: SCAN + 0.1, duration: 0.9, ease: 'easeOut' }}
      />
    );
  });
}

const Match = () => (
  <Canvas>
    <Scan />
    <Sparks />
    <m.circle
      className="cheio"
      cx="100"
      cy="100"
      r="56"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ ...POP, delay: SCAN }}
    />
    <m.path className="traco claro" d="M74 102L93 121L128 82" {...draw(SCAN + 0.2)} />
  </Canvas>
);

/** Sem festa e sem susto: o anel não fecha, e o desenho balança uma vez. */
const NoMatch = () => (
  <Canvas>
    <Scan />
    <m.g
      style={{ originX: '50%', originY: '50%' }}
      animate={{ rotate: [0, -7, 6, -3, 0] }}
      transition={{ delay: SCAN + 0.35, duration: 0.6 }}
    >
      <m.path className="traco" d="M100 44A56 56 0 1 1 51.5 72" {...draw(SCAN)} />
      <m.path className="traco" d="M80 100H120" {...draw(SCAN + 0.25, 0.2)} />
    </m.g>
  </Canvas>
);

const LINES = ['M72 78H112', 'M72 94H128', 'M72 108H128', 'M72 122H118'];
const Resume = () => (
  <Canvas>
    <m.g initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={POP}>
      <rect className="folha" x="54" y="40" width="92" height="116" rx="10" />
      <circle className="cheio" cx="78" cy="60" r="7" />
      {LINES.map((line, index) => (
        <m.path key={line} className="traco fino" d={line} {...draw(0.25 + index * 0.16, 0.25)} />
      ))}
    </m.g>
    <m.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 1 }}>
      <circle className="cheio" cx="146" cy="150" r="22" />
      <m.path className="traco claro medio" d="M136 151L143 158L157 142" {...draw(1.15, 0.25)} />
    </m.g>
  </Canvas>
);

/** A folha entra na pasta, a pasta dá um pulo, e o ✓ salta. */
const Saved = () => (
  <Canvas>
    <path className="folha" d="M44 78a8 8 0 0 1 8-8h30l10 12h56a8 8 0 0 1 8 8v58H44Z" />
    <m.g
      initial={{ y: -70, opacity: 0 }}
      animate={{ y: [-70, -34, 8], opacity: [0, 1, 1] }}
      transition={{ duration: 0.75, times: [0, 0.4, 1], ease: 'easeInOut' }}
    >
      <rect className="papel" x="66" y="62" width="68" height="78" rx="7" />
      <path className="traco fino" d="M78 80H112M78 94H122" />
    </m.g>
    <m.path
      className="cheio"
      d="M36 104a8 8 0 0 1 8-8h112a8 8 0 0 1 8 8l-6 50a8 8 0 0 1-8 7H50a8 8 0 0 1-8-7Z"
      animate={{ scale: [1, 1, 1.1, 1] }}
      transition={{ duration: 1, times: [0, 0.7, 0.82, 1] }}
    />
    <m.path className="traco claro medio" d="M84 129L96 141L118 116" {...draw(0.85, 0.3)} />
  </Canvas>
);

/** A folha desce até a bandeja, que cede um pouco com o peso. */
const Downloaded = () => (
  <Canvas>
    <m.g
      initial={{ y: -64, opacity: 0 }}
      animate={{ y: [-64, 8, 0], opacity: [0, 1, 1] }}
      transition={{ duration: 0.7, times: [0, 0.75, 1], ease: 'easeIn' }}
    >
      <rect className="cheio" x="66" y="34" width="68" height="86" rx="9" />
      <m.path className="traco claro medio" d="M100 54V94M84 79L100 95L116 79" {...draw(0.55, 0.35)} />
    </m.g>
    <m.path
      className="traco"
      d="M44 122V146a10 10 0 0 0 10 10H146a10 10 0 0 0 10-10V122"
      animate={{ y: [0, 0, 8, 0] }}
      transition={{ duration: 0.95, times: [0, 0.55, 0.75, 1] }}
    />
  </Canvas>
);

/** Uma folha vira duas. */
const Copied = () => (
  <Canvas>
    <rect className="papel" x="50" y="40" width="72" height="92" rx="10" />
    <m.g initial={{ x: 0, y: 0 }} animate={{ x: 28, y: 28 }} transition={{ ...POP, delay: 0.15 }}>
      <rect className="cheio" x="50" y="40" width="72" height="92" rx="10" />
      <m.path className="traco claro medio" d="M70 88L82 100L104 74" {...draw(0.45, 0.3)} />
    </m.g>
  </Canvas>
);

/** O avião sai pela direita, de propósito: a candidatura foi embora. */
const Sent = () => (
  <Canvas>
    <m.path className="traco rastro" d="M20 156C60 156 84 128 100 104" {...draw(0.1, 0.5)} />
    <m.g
      initial={{ x: -86, y: 58, opacity: 0 }}
      animate={{ x: [-86, 0, 0, 130], y: [58, 0, 0, -120], opacity: [0, 1, 1, 0], scale: [0.6, 1.1, 1, 0.7] }}
      transition={{ duration: 1.9, times: [0, 0.3, 0.55, 1], ease: 'easeInOut' }}
    >
      <path className="cheio" d="M62 104L146 66L114 142L98 114Z" />
      <path className="traco claro fino" d="M98 114L146 66" />
    </m.g>
  </Canvas>
);

/** A trilha das etapas acende até o ponto novo, que dá um pop com o ✓. */
const Stage = () => (
  <Canvas>
    <m.path className="traco rastro" d="M28 116H172" {...draw(0.05, 0.55)} />
    {[28, 64, 100, 136].map((x, index) => (
      <m.circle
        key={x}
        className="cheio"
        cx={x}
        cy="116"
        r="9"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ ...POP, delay: 0.15 + index * 0.14 }}
      />
    ))}
    <m.g initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: 0.75 }}>
      <circle className="cheio" cx="172" cy="116" r="24" />
      <m.path className="traco claro medio" d="M161 117L169 125L184 106" {...draw(0.9, 0.25)} />
    </m.g>
    <Sparks />
  </Canvas>
);

const SCENES = {
  stage: { Scene: Stage, text: 'Etapa atualizada' },
  match: { Scene: Match, text: 'Combina com você' },
  noMatch: { Scene: NoMatch, text: 'Combina pouco' },
  resume: { Scene: Resume, text: 'Currículo pronto' },
  saved: { Scene: Saved, text: 'Currículo salvo' },
  downloaded: { Scene: Downloaded, text: 'PDF baixado' },
  copied: { Scene: Copied, text: 'Copiado' },
  sent: { Scene: Sent, text: 'Candidatura enviada' },
};

/** Animação curta no meio da tela, que não prende o foco nem o clique. Com menos movimento, não aparece. */
export function Celebration() {
  const { celebration } = useStore();
  const isStill = useReducedMotionConfig();
  useEffect(() => {
    if (!celebration) return;
    const timer = setTimeout(() => setState({ celebration: null }), DURATION);
    return () => clearTimeout(timer);
  }, [celebration]);
  const { Scene, text } = SCENES[celebration?.kind] ?? {};
  return (
    <AnimatePresence>
      {Scene && !isStill && (
        <m.div
          key={celebration.id}
          className={'festa ' + celebration.kind}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.92 }}
          transition={{ duration: 0.2 }}
        >
          <Scene />
          <p>
            {celebration.kind === 'stage' && celebration.label
              ? t('Etapa: {name}', { name: t(celebration.label) })
              : t(text)}
          </p>
        </m.div>
      )}
    </AnimatePresence>
  );
}
