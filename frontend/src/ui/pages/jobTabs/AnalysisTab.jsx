import { analyzeJob } from '../../../application/assistant.js';
import { Heading, ScreenReaderText } from '../../components/basics.jsx';
import { Ring } from '../../components/motion.jsx';
import { formatScore } from '../../formatting.js';
import { AiButton, AiRequirements } from './AiRequirements.jsx';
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
        <ScreenReaderText> de 5</ScreenReaderText>
      </span>
    </b>
    <p>{analysis.resumo}</p>
  </div>
);

const Requirements = ({ items }) => (
  <>
    <Heading level={3}>Requisitos</Heading>
    <ul className="req">
      {items.map(({ item, status, evidencia }, index) => (
        <li key={index}>
          <b className={status}>{STATUS[status]}</b>
          <span>
            {item}
            {evidencia && (
              <>
                <br />
                <span className="s">{evidencia}</span>
              </>
            )}
          </span>
        </li>
      ))}
    </ul>
  </>
);

export const TextList = ({ title, items }) =>
  items.length > 0 && (
    <>
      <Heading level={3}>{title}</Heading>
      <ul className="itens">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </>
  );

const Analysis = ({ analysis }) => (
  <>
    <Score analysis={analysis} />
    {analysis.requisitos.length > 0 && <Requirements items={analysis.requisitos} />}
    <TextList title="Atenção" items={analysis.alertas} />
    <TextList title="Pergunte ao recrutador" items={analysis.perguntas} />
  </>
);

const Introduction = ({ job }) => (
  <p>
    {job.descricao.length < SHORT_DESCRIPTION
      ? 'Esta vaga só tem um resumo. Para uma análise fiel, copie a descrição do anúncio e cole em Vaga, Editar.'
      : 'Compara cada requisito com o seu currículo e dá uma nota de 0 a 5.'}
  </p>
);

export const AnalysisTab = ({ job }) => (
  <>
    <AiRequirements job={job} />
    {job.analise ? <Analysis analysis={job.analise} /> : <Introduction job={job} />}
    <SkillGap job={job} />
    <AiButton id="bAnalisar" job={job} task="analysis" hasResult={!!job.analise} labels={LABELS} onClick={analyzeJob} />
  </>
);
