import { t } from '../../application/i18n.js';

/**
 * Fundo animado da tela de Currículo, no espírito da referência:
 * grade, rótulo mono e o fluxo acontecendo — currículo, comparação
 * com a vaga e PDF pronto. Desenho próprio, só enfeite: quem informa
 * é o texto da tela. Menos movimento desliga a animação.
 */
export function ResumeFlow() {
  return (
    <div className="cv-fluxo" aria-hidden="true">
      <span className="cv-fluxo-rotulo">{'// ' + t('como funciona')}</span>
      <svg viewBox="0 0 720 200" focusable="false">
        <g className="cv-fluxo-mapa">
          <circle cx="42" cy="52" r="4" />
          <circle cx="250" cy="42" r="3" />
          <circle cx="472" cy="58" r="4" />
          <circle cx="682" cy="46" r="3" />
          <circle cx="228" cy="152" r="3" />
          <circle cx="452" cy="158" r="4" />
          <circle cx="690" cy="150" r="3" />
        </g>
        <path className="cv-fluxo-linha" d="M205 95h105M415 95h105" />
        <circle className="cv-fluxo-ponto" r="6" cx="205" cy="95" />
        <g className="cv-fluxo-cartao um">
          <rect x="70" y="30" width="135" height="130" rx="12" />
          <text className="cv-fluxo-passo" x="86" y="52">
            01 / 03
          </text>
          <path d="M92 62h70M92 84h92M92 106h92M92 128h58" />
          <text x="137" y="182" textAnchor="middle">
            {t('Currículo')}
          </text>
        </g>
        <g className="cv-fluxo-cartao dois">
          <rect x="292" y="30" width="135" height="130" rx="12" />
          <text className="cv-fluxo-passo" x="308" y="52">
            02 / 03
          </text>
          <circle className="cv-fluxo-anel" cx="360" cy="82" r="30" />
          <text className="cv-fluxo-nota" x="360" y="90" textAnchor="middle">
            4,5
          </text>
          <path d="M322 132h76" />
          <text x="360" y="182" textAnchor="middle">
            {t('Comparação com a vaga')}
          </text>
        </g>
        <g className="cv-fluxo-cartao tres">
          <rect x="515" y="30" width="135" height="130" rx="12" />
          <text className="cv-fluxo-passo" x="531" y="52">
            03 / 03
          </text>
          <path d="M537 62h70M537 84h92M537 106h64" />
          <circle className="cv-fluxo-selo" cx="618" cy="132" r="17" />
          <path className="cv-fluxo-check" d="M610 132l6 6 11-12" />
          <text x="582" y="182" textAnchor="middle">
            {t('PDF pronto')}
          </text>
        </g>
      </svg>
    </div>
  );
}
