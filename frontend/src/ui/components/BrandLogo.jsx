import { t } from '../../application/i18n.js';

/**
 * Ícone do JobPulse (opção 5 aprovada por Caio em 2026-12-28): selo roxo
 * com o P de Pulse cortado pela linha verde do pulso — o significado do
 * nome. Mesmo desenho de public/icons/icon.svg e do ícone instalável.
 * Na barra ele só aparece quando o nome não cabe (320 px); nos demais
 * lugares quem assina é o wordmark da opção 1, sem selo.
 */
export const BrandMark = () => (
  <svg className="marca-simbolo" viewBox="0 0 256 256" aria-hidden="true" focusable="false">
    <rect x="12" y="12" width="232" height="232" rx="52" fill="#7c3aed" />
    <path
      d="M88 196V60h48c24 0 42 18 42 42s-18 42-42 42h-12v52zM124 88h16c8 0 14 6 14 14s-6 14-14 14h-16z"
      fill="#fff"
      fillRule="evenodd"
    />
    <path
      d="M27 139h69l21-59 22 112 18-53h67"
      fill="none"
      stroke="#7c3aed"
      strokeWidth="34"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M27 139h69l21-59 22 112 18-53h67"
      fill="none"
      stroke="#4ade80"
      strokeWidth="17"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Logo do JobPulse (opção 1 aprovada por Caio em 2026-12-28): o nome
 * inteiro, "Job" na cor do texto e "Pulse" em roxo, com a linha verde do
 * pulso atravessando o P — pulse é o batimento, o sinal vivo da busca.
 * O texto continua texto (leitor de tela e busca leem "JobPulse"); o
 * pulso é só desenho por cima da letra.
 */
export const BrandLogo = ({ phrase = true }) => (
  <>
    <BrandMark />
    <span className="marca-nome">
      Job
      <span className="marca-pulse">
        <span className="marca-p">
          P
          <svg className="marca-pulso" viewBox="0 0 44 30" aria-hidden="true" focusable="false">
            <path
              d="M2 16h9l5-12 6 22 5-10h15"
              fill="none"
              stroke="var(--marca-fundo, var(--bg))"
              strokeWidth="7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M2 16h9l5-12 6 22 5-10h15"
              fill="none"
              stroke="var(--lima-texto)"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        ulse
      </span>
    </span>
    {phrase && <span className="marca-frase">{t('seu radar de vagas')}</span>}
  </>
);
