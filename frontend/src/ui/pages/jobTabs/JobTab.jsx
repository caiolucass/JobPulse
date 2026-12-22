import { guarded } from '../../../application/feedback.js';
import { getMatch } from '../../../application/jobList.js';
import { deleteJob, openJobForm } from '../../../application/jobs.js';
import { Heading, ScreenReaderText } from '../../components/basics.jsx';

const describeMatch = ({ foreignLanguage, common, all }) =>
  foreignLanguage
    ? `O título pede ${foreignLanguage}, que não está no seu perfil.`
    : `${common.length} de ${all.length} tecnologias citadas estão no seu perfil.`;

const Technology = ({ name, isKnown }) => (
  <li className={isKnown ? 'ok' : ''}>
    {name}
    {isKnown && <ScreenReaderText>, você tem</ScreenReaderText>}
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

export function JobTab({ job }) {
  const match = getMatch(job);
  return (
    <>
      {match.all.length > 0 && <Technologies match={match} />}
      <Heading level={3}>Descrição</Heading>
      <p className="descricao">{job.descricao || 'Sem descrição. Abra a vaga, copie o texto e cole em Editar.'}</p>
      <div className="linha">
        <button id="bEditar" onClick={() => openJobForm(job)}>
          Editar vaga
        </button>
        <button id="bApagar" className="perigo" onClick={guarded(() => deleteJob(job))}>
          Apagar vaga
        </button>
      </div>
    </>
  );
}
