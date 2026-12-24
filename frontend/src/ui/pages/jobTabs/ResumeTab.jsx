import { downloadResume, downloadResumeLatex, stopWriting, writeResume } from '../../../application/assistant.js';
import { t } from '../../../application/i18n.js';
import { saveResumeToCareerOps } from '../../../application/careerOps.js';
import { copyText } from '../../../application/files.js';
import { getResumesOf } from '../../../application/jobList.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { stripHighlightsSection } from '../../../domain/pdf/resumeText.js';
import { Entrance } from '../../components/motion.jsx';
import { Markdown } from '../../components/Markdown.jsx';
import { Message, Notice } from '../../components/basics.jsx';
import { formatDateTime } from '../../formatting.js';
import { AiButton, AiRequirements, useAiStatus } from './AiRequirements.jsx';
import { GapNotice } from './SkillGap.jsx';

const LABELS = { first: 'Gerar currículo', again: 'Gerar nova versão', running: 'Escrevendo…' };

function Writing({ job }) {
  const partial = useStore().partialResumes[job.id];
  return (
    <>
      <div className="cv" aria-busy="true">
        {partial ? <Markdown text={partial} /> : <p>{t('Escrevendo…')}</p>}
      </div>
      <div className="linha">
        <button onClick={() => stopWriting(job)}>{t('Parar')}</button>
      </div>
    </>
  );
}

const Claims = ({ claims }) =>
  claims.length ? (
    <Notice>
      {t('Confira antes de usar. Não achei no seu currículo base: {claims}.', { claims: claims.join(', ') })}
    </Notice>
  ) : (
    <p className="s">{t('Os números e as tecnologias existem no seu currículo base. Releia o texto mesmo assim.')}</p>
  );

const Resume = ({ job, resume, version }) => (
  <>
    <Claims claims={resume.conferir} />
    {resume.alertas?.length > 0 && <Notice>{resume.alertas.join(' ')}</Notice>}
    <div className="linha">
      <button id="bPdf" className="p" onClick={() => downloadResume(job)}>
        {t('Baixar PDF pronto')}
      </button>
      <button className="discreto" onClick={() => downloadResumeLatex(job)}>
        {t('Baixar o arquivo .tex (avançado)')}
      </button>
      <button onClick={() => copyText(resume.markdown)}>{t('Copiar')}</button>
      {IS_CLAUDE && <button onClick={() => saveResumeToCareerOps(job)}>{t('Salvar no career-ops')}</button>}
    </div>
    <Message place="resume" id="msgCv" />
    <Entrance key={resume.criado} className="cv" tabIndex={0} role="region" aria-label={t('Currículo gerado')}>
      <Markdown text={stripHighlightsSection(resume.markdown)} />
    </Entrance>
    <p className="s">{t('Versão {version}, de {date}', { version, date: formatDateTime(resume.criado) })}</p>
  </>
);

export function ResumeTab({ job }) {
  const { task } = useAiStatus(job);
  const resumes = getResumesOf(job.id);
  if (task === 'resume') return <Writing job={job} />;
  return (
    <>
      <AiRequirements job={job} />
      <GapNotice job={job} />
      {resumes.length ? (
        <Resume job={job} resume={resumes[0]} version={resumes.length} />
      ) : (
        <p>{t('Reordena e reescreve sua experiência com os termos da vaga, sem inventar nada.')}</p>
      )}
      <AiButton
        id="bGerar"
        job={job}
        task="resume"
        hasResult={resumes.length > 0}
        labels={LABELS}
        onClick={writeResume}
      />
    </>
  );
}
