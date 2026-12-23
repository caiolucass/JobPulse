import { guarded } from '../../../application/feedback.js';
import { t } from '../../../application/i18n.js';
import { getMatch } from '../../../application/jobList.js';
import { deleteJob, openJobForm } from '../../../application/jobs.js';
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

export function JobTab({ job }) {
  const match = getMatch(job);
  return (
    <>
      {match.all.length > 0 && <Technologies match={match} />}
      <Heading level={3}>{t('Descrição')}</Heading>
      <p className="descricao">{job.descricao || t('Sem descrição. Abra a vaga, copie o texto e cole em Editar.')}</p>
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
