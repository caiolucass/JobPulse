import { useEffect, useId, useRef, useState } from 'react';
import { t } from '../../application/i18n.js';
import { ScreenReaderText } from './basics.jsx';

/**
 * Marquee tipográfico da spec 048. O trilho é decorativo e duplicado;
 * quem usa leitor de tela ouve os itens uma vez. Pausa no hover, no
 * foco e pelo botão; menos movimento para a animação no CSS.
 */
export function Marquee({ items, className = '' }) {
  const [paused, setPaused] = useState(false);
  const row = (copy) => (
    <span className="marquee-linha" key={copy} aria-hidden="true">
      {items.map((item, index) => (
        <span className="marquee-item" key={`${copy}-${item}`}>
          {index % 2 ? <em>{item}</em> : item}
          <i aria-hidden="true">•</i>
        </span>
      ))}
    </span>
  );
  return (
    <div className={`marquee ${paused ? 'marquee-pausado' : ''} ${className}`.trim()}>
      <ScreenReaderText>{items.join('. ')}</ScreenReaderText>
      <div className="marquee-janela">
        <div className="marquee-trilho" aria-hidden="true">
          {row(0)}
          {row(1)}
        </div>
      </div>
      <button
        type="button"
        className="marquee-pausa"
        aria-pressed={paused}
        aria-label={paused ? t('Retomar faixa em movimento') : t('Pausar faixa em movimento')}
        onClick={() => setPaused(!paused)}
      >
        {paused ? '▶' : '❚❚'}
      </button>
    </div>
  );
}

/**
 * Arte própria do JobPulse: grade, contornos e linha de pulso.
 * O símbolo rosa flutua e acompanha o mouse por poucos pixels
 * (variáveis --pulso-x/y do MouseFx); sem mouse, fica parado.
 */
export function PulseArt({ blips = 0, className = '' }) {
  const gradientId = useId().replaceAll(':', '');
  const points = [
    [142, 62],
    [66, 78],
    [128, 138],
    [54, 126],
    [104, 34],
    [164, 112],
  ];
  return (
    <svg className={`arte-pulso ${className}`.trim()} viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="arte-parada-1" />
          <stop offset="0.55" className="arte-parada-2" />
          <stop offset="1" className="arte-parada-3" />
        </linearGradient>
      </defs>
      <rect className="arte-fundo" width="200" height="200" rx="18" fill={`url(#${gradientId})`} />
      {[32, 62, 92, 122, 152].map((y) => (
        <path
          key={y}
          className="arte-contorno"
          d={`M-10 ${y} C 45 ${y - 18}, 75 ${y + 16}, 120 ${y - 6} S 185 ${y + 10}, 215 ${y - 12}`}
        />
      ))}
      {[28, 58, 88, 118, 148, 178].map((x) => (
        <line key={x} className="arte-grade" x1={x} y1="0" x2={x} y2="200" />
      ))}
      <path className="arte-linha" d="M8 128h48l16-44 24 78 18-34h78" />
      <g className="arte-simbolo">
        <circle cx="158" cy="42" r="17" />
        <path d="M146 42h8l4-9 6 18 4-9h8" />
      </g>
      {points.slice(0, blips).map(([x, y]) => (
        <circle key={`${x}-${y}`} className="arte-achado achado" cx={x} cy={y} r="5" />
      ))}
    </svg>
  );
}

const SIGNALS = [
  [720, 180],
  [1120, 96],
  [1400, 420],
  [790, 512],
  [930, 120],
  [1330, 180],
];

/**
 * Horizonte da entrada: o radar nasce atrás da linha do horizonte e o
 * pulso corre sobre ela. Cada ponto amarelo é uma vaga encontrada.
 * Desenho próprio do JobPulse; ocupa o hero de borda a borda.
 */
export const HorizonArt = ({ blips = 0 }) => (
  <svg
    className="arte-horizonte"
    viewBox="0 0 1440 820"
    preserveAspectRatio="xMidYMax slice"
    aria-hidden="true"
    focusable="false"
  >
    <g className="horizonte-radar">
      {[90, 170, 250, 330, 410, 490].map((radius) => (
        <path key={radius} d={`M${1060 - radius} 720a${radius} ${radius} 0 0 1 ${radius * 2} 0`} />
      ))}
      {[30, 60, 90, 120, 150].map((angle) => {
        const radians = (angle * Math.PI) / 180;
        return (
          <line
            key={angle}
            x1="1060"
            y1="720"
            x2={(1060 + 490 * Math.cos(radians)).toFixed(1)}
            y2={(720 - 490 * Math.sin(radians)).toFixed(1)}
          />
        );
      })}
    </g>
    <path className="horizonte-pulso" d="M0 720h640l26-46 36 92 44-190 48 232 30-88h616" />
    {SIGNALS.slice(0, blips).map(([x, y]) => (
      <circle key={x} className="horizonte-vaga achado" cx={x} cy={y} r="6" />
    ))}
    {[1, 2, 3].map((step) => (
      <path
        key={step}
        className="horizonte-eco"
        opacity={0.45 - step * 0.1}
        d={`M0 ${720 + step * 26}h640l26 ${10 - step * 2} 36 ${-22 + step * 4} 44 ${40 - step * 8} 48 ${-48 + step * 10} 30 ${20 - step * 4}h616`}
      />
    ))}
  </svg>
);

/**
 * Régua lateral segmentada: mostra o progresso da rolagem em
 * segmentos rosa/amarelo/azul, como na referência. Decorativa.
 */
export function ScrollRail() {
  const rail = useRef(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      rail.current?.style.setProperty('--progresso-rolagem', progress.toFixed(4));
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    return () => {
      removeEventListener('scroll', request);
      removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <span ref={rail} className="regua-rolagem" aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
