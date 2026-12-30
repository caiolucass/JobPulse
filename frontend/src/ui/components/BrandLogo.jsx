import { t } from '../../application/i18n.js';

/**
 * Ícone do JobPulse (opção 5 aprovada por Caio em 2026-12-28): selo preto
 * com o P de Pulse cortado pela linha rosa do pulso — o significado do
 * nome. Mesmo desenho de public/icons/icon.svg e do ícone instalável.
 * Ele é a marca principal na barra (spec 036): no tamanho real da
 * barra o pulso dentro do P do wordmark vira rabisco, então quem
 * mostra o significado de "pulse" é o selo, legível, ao lado do nome.
 */
export const BrandMark = () => (
  <svg className="marca-simbolo" viewBox="0 0 256 256" aria-hidden="true" focusable="false">
    <rect x="12" y="12" width="232" height="232" rx="52" fill="#090909" />
    <path
      d="M88 196V60h48c24 0 42 18 42 42s-18 42-42 42h-12v52zM124 88h16c8 0 14 6 14 14s-6 14-14 14h-16z"
      fill="#fff8db"
      fillRule="evenodd"
    />
    <path
      d="M27 139h69l21-59 22 112 18-53h67"
      fill="none"
      stroke="#090909"
      strokeWidth="34"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M27 139h69l21-59 22 112 18-53h67"
      fill="none"
      stroke="#f7aae0"
      strokeWidth="17"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Logo do JobPulse: selo (opção 5) + nome inteiro (opção 1), "Job" na
 * cor do texto e "Pulse" em rosa. O pulso verde mora no selo, onde é
 * legível no tamanho real; o nome fica limpo, sem desenho por cima da
 * letra. O texto continua texto (leitor de tela lê "JobPulse").
 * Em 320 px o nome sai e fica só o selo, maior.
 */
export const BrandLogo = ({ phrase = true }) => (
  <>
    <BrandMark />
    <span className="marca-nome">
      Job<span className="marca-pulse">Pulse</span>
    </span>
    {phrase && <span className="marca-frase">{t('seu radar de vagas')}</span>}
  </>
);
