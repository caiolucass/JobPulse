import { guarded } from '../../../application/feedback.js';
import { t } from '../../../application/i18n.js';
import { getMatch } from '../../../application/jobList.js';
import { deleteJob, openJobForm } from '../../../application/jobs.js';
import { formatJobDescription } from '../../../domain/jobDescription.js';
import { Heading, ScreenReaderText } from '../../components/basics.jsx';

const describeMatch = ({ foreignLanguage, common, all }) =>
  foreignLanguage
    ? t('O título pede {language}, que não está no seu perfil.', { language: foreignLanguage })
    : t('{common} de {all} tecnologias citadas estão no seu perfil.', { common: common.length, all: all.length });

const Technology = ({ name, isKnown }) => (
  <li className={isKnown ? 'ok' : ''}>
    {name}
    {isKnown && <ScreenReaderText>{', ' + t('você tem')}</ScreenReaderText>}
  </li>
);

const Technologies = ({ match }) => (
  <>
    <p>{describeMatch(match)}</p>
    <ul className="tags">
      {match.all.map((name) => (
        <Technology key={name} name={name} isKnown={match.common.includes(name)} />
      ))}
    </ul>
  </>
);

const DescriptionBlock = ({ block }) => {
  if (block.type === 'heading') return <Heading level={4}>{block.text}</Heading>;
  if (block.type === 'list')
    return (
      <ul className="descricao-lista">
        {block.items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    );
  return <p className={block.type === 'meta' ? 'descricao-fonte' : undefined}>{block.text}</p>;
};

const Description = ({ job }) => {
  const blocks = formatJobDescription(job.descricao);
  if (!blocks.length) return <p>{t('Sem descrição. Abra a vaga, copie o texto e cole em Editar.')}</p>;
  return (
    <div className="descricao">
      {blocks.map((block, index) => (
        <DescriptionBlock key={index} block={block} />
      ))}
    </div>
  );
};

export function JobTab({ job }) {
  const match = getMatch(job);
  return (
    <>
      {match.all.length > 0 && <Technologies match={match} />}
      <Heading level={3}>{t('Descrição')}</Heading>
      <Description job={job} />
      <div className="linha">
        <button id="bEditar" onClick={() => openJobForm(job)}>
          {t('Editar vaga')}
        </button>
        <button id="bApagar" className="perigo" onClick={guarded(() => deleteJob(job))}>
          {t('Apagar vaga')}
        </button>
      </div>
    </>
  );
}
