import { isEnglish, t } from '../../application/i18n.js';

/**
 * Animação do Guia rápido (versão anterior, a que o Caio preferiu): janela
 * do JobPulse com vagas chegando, comparação com a vaga (nota 4,5), PDF
 * pronto e o botão "Você envia" com cursor clicando, em loop suave.
 * Só enfeite (aria-hidden); com menos movimento, a cena fica parada e
 * completa (as animações são desligadas globalmente no CSS).
 */
function Linhas({ quantas = 2 }) {
  return (
    <span className="guia-linhas">
      {Array.from({ length: quantas }, (_, indice) => (
        <span key={indice} className={`linha-${indice}`} />
      ))}
    </span>
  );
}

export function GuideFlow() {
  const score = isEnglish() ? '4.5' : '4,5';
  return (
    <div className="guia-fluxo" aria-hidden="true">
      <span className="cv-fluxo-rotulo">{'// ' + t('como funciona')}</span>
      <div className="guia-janela">
        <div className="guia-janela-topo">
          <span />
          <span />
          <span />
          <b>JobPulse</b>
        </div>
        <div className="guia-cena">
          <div className="guia-coluna">
            <p className="guia-capitulo">01 · {t('Vagas').toUpperCase()}</p>
            <div className="guia-vaga destaque">
              <span className="guia-mini-logo" />
              <Linhas />
              <b className="guia-vaga-nota">{score}</b>
            </div>
            <div className="guia-vaga">
              <span className="guia-mini-logo" />
              <Linhas />
            </div>
            <div className="guia-vaga">
              <span className="guia-mini-logo" />
              <Linhas />
            </div>
          </div>
          <div className="guia-coluna">
            <p className="guia-capitulo">02 · {t('Comparação com a vaga').toUpperCase()}</p>
            <div className="guia-comparacao">
              <span className="guia-anel" />
              <b>{score}</b>
              <Linhas quantas={3} />
            </div>
            <p className="guia-capitulo">03 · {t('PDF pronto').toUpperCase()}</p>
            <div className="guia-pdf">
              <Linhas quantas={3} />
              <span className="guia-check">✓</span>
            </div>
            <span className="guia-envia">{t('Você envia')}</span>
          </div>
          <span className="guia-cursor" />
        </div>
      </div>
    </div>
  );
}
