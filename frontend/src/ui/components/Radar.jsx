const POSITIONS = [
  [142, 62],
  [66, 78],
  [128, 138],
  [54, 126],
  [104, 34],
  [164, 112],
];

/**
 * A marca em movimento. Enfeite: não informa nada sozinho.
 * Gira só enquanto uma busca corre; fora disso, dá uma volta curta e para (WCAG 2.2.2).
 */
export const Radar = ({ blips = 0, isSearching = false }) => (
  <svg
    className={'radar' + (isSearching ? ' buscando' : '')}
    viewBox="0 0 200 200"
    aria-hidden="true"
    focusable="false"
  >
    <circle className="alcance" cx="100" cy="100" r="92" />
    <circle className="alcance" cx="100" cy="100" r="62" />
    <circle className="alcance" cx="100" cy="100" r="32" />
    <circle className="onda" cx="100" cy="100" r="92" />
    <g className="varredura">
      <path className="feixe" d="M100 100L100 8A92 92 0 0 1 179.7 54Z" />
      <path className="ponteiro" d="M100 100L179.7 54" />
    </g>
    {POSITIONS.slice(0, blips).map(([x, y]) => (
      <circle key={x} className="achado" cx={x} cy={y} r="6" />
    ))}
  </svg>
);
