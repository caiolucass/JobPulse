import { analyzeJob } from '../../../application/assistant.js';
import { t } from '../../../application/i18n.js';
import { Heading, ScreenReaderText } from '../../components/basics.jsx';
import { Radar } from '../../components/Radar.jsx';
import { Entrance, Ring } from '../../components/motion.jsx';
import { formatScore } from '../../formatting.js';
import { AiButton, AiRequirements, useAiStatus } from './AiRequirements.jsx';
import { SkillGap } from './SkillGap.jsx';

const GOOD_SCORE = 4;
const MAX_SCORE = 5;
const SHORT_DESCRIPTION = 500;
const LABELS = { first: 'Analisar vaga', again: 'Analisar de novo', running: 'Analisando…' };
const STATUS = { atende: 'Atende', parcial: 'Parcial', falta: 'Falta' };

const Score = ({ analysis }) => (
  <div className={'nota' + (analysis.nota < GOOD_SCORE ? ' baixa' : '')}>
    <b className="medidor">
      <Ring fraction={analysis.nota / MAX_SCORE} />
      <span>
        {formatScore(analysis.nota)}
        <ScreenReaderText>{' ' + t('de 5')}</ScreenReaderText>
      </span>
    </b>
    <p>{analysis.resumo}</p>
  </div>
);

const Requirements = ({ items }) => (
  <>
    <Heading level={3}>{t('Requisitos')}</Heading>
    <ul className="req">
      {items.map(({ item, status, evidencia }, index) => (
        <li key={index} className="req-item">
          <span className={'req-status ' + status}>
            {t(STATUS[status])}
            <ScreenReaderText>:</ScreenReaderText>
          </span>
          <span className="req-texto">
            <b className="req-titulo">{item}</b>
            {evidencia && <span className="req-evidencia">{evidencia}</span>}
          </span>
        </li>
      ))}
    </ul>
  </>
);

export const TextList = ({ title, items }) =>
  items.length > 0 && (
    <>
      <Heading level={3}>{t(title)}</Heading>
      <ul className="itens">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </>
  );

const Analysis = ({ analysis }) => (
  <Entrance className="pilha">
    <Score analysis={analysis} />
    {analysis.requisitos.length > 0 && <Requirements items={analysis.requisitos} />}
    <TextList title="Atenção" items={analysis.alertas} />
    <TextList title="Pergunte ao recrutador" items={analysis.perguntas} />
  </Entrance>
);

const Introduction = ({ job }) => (
  <p>
    {job.descricao.length < SHORT_DESCRIPTION
      ? t('Esta vaga só tem um resumo. Para uma análise fiel, copie a descrição do anúncio e cole em Vaga, Editar.')
      : t('Compara cada requisito com o seu currículo e dá uma nota de 0 a 5.')}
  </p>
);

/** Com IA a resposta demora: o radar gira só enquanto isso. */
const Reading = () => (
  <div className="lendo" aria-hidden="true">
    <Radar isSearching blips={3} />
  </div>
);

function Result({ job }) {
  if (useAiStatus(job).task === 'analysis') return <Reading />;
  // A chave refaz a entrada e o anel a cada nova análise.
  return job.analise ? <Analysis key={job.analise.em} analysis={job.analise} /> : <Introduction job={job} />;
}

export const AnalysisTab = ({ job }) => (
  <>
    <AiRequirements job={job} />
    <Result job={job} />
    <SkillGap job={job} />
    <AiButton id="bAnalisar" job={job} task="analysis" hasResult={!!job.analise} labels={LABELS} onClick={analyzeJob} />
  </>
);
