import { isEnglish, t } from '../../application/i18n.js';

/**
 * Animação do Guia rápido: janela do JobPulse com vagas fictícias de
 * verdade (cargo, empresa, nota, etapa), a comparação requisito a
 * requisito, o PDF pronto e o botão "Você envia". Só enfeite
 * (aria-hidden); com menos movimento, a cena fica parada e completa.
 * Os nomes são inventados para a ilustração e marcados como exemplo.
 */
const VAGAS = [
  { cargo: 'Desenvolvedora Java Sênior', empresa: 'Empresa Exemplo', local: 'Remoto', nota: '4,5', destaque: true },
  { cargo: 'Analista de Dados Pleno', empresa: 'Outra Empresa', local: 'Híbrido', nota: '3,8' },
  { cargo: 'Designer de Produto', empresa: 'Empresa Exemplo', local: 'Remoto', nota: '3,2' },
];

export function GuideFlow() {
  const score = isEnglish() ? '4.5' : '4,5';
  const nota = (value) => (isEnglish() ? value.replace(',', '.') : value);
  return (
    <div className="guia-fluxo" aria-hidden="true">
      <span className="cv-fluxo-rotulo">{t('Como funciona')}</span>
      <div className="guia-janela">
        <div className="guia-janela-topo">
          <span />
          <span />
          <span />
          <b>JobPulse</b>
        </div>
        <div className="guia-cena">
          <div className="guia-coluna">
            <p className="guia-capitulo">01 · {t('Vagas')}</p>
            {VAGAS.map((vaga) => (
              <div key={vaga.cargo} className={'guia-vaga' + (vaga.destaque ? ' guia-vaga-foco' : '')}>
                <span className="guia-mini-logo">{vaga.empresa[0]}</span>
                <span className="guia-vaga-texto">
                  <strong>{t(vaga.cargo)}</strong>
                  <span>
                    {t(vaga.empresa)} · {t(vaga.local)}
                  </span>
                </span>
                <span className="guia-vaga-lado">
                  <b className="guia-vaga-nota">{nota(vaga.nota)}</b>
                  <span className="guia-vaga-etapa">{t('Nova')}</span>
                </span>
              </div>
            ))}
            <p className="guia-exemplo">{t('Vagas de exemplo, só para ilustrar.')}</p>
          </div>
          <div className="guia-coluna">
            <p className="guia-capitulo">02 · {t('Comparação com a vaga')}</p>
            <div className="guia-comparacao">
              <span className="guia-anel">
                <b>{score}</b>
              </span>
              <ul className="guia-requisitos">
                <li className="ok">Java ✓</li>
                <li className="ok">Spring ✓</li>
                <li className="ok">AWS ✓</li>
                <li className="falta">Kafka — {t('falta')}</li>
              </ul>
            </div>
            <p className="guia-capitulo">03 · {t('PDF pronto')}</p>
            <div className="guia-pdf">
              <span className="guia-pdf-texto">
                <strong>{t('Currículo para a vaga')}</strong>
                <span>
                  {t('Desenvolvedora Java Sênior')} · {t('Empresa Exemplo')}
                </span>
              </span>
              <span className="guia-check">✓</span>
            </div>
            <span className="guia-envia">{t('Você envia')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
