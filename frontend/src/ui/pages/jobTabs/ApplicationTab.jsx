import { downloadResume, editApplication, prepareApplication } from '../../../application/assistant.js';
import { t } from '../../../application/i18n.js';
import { confirm, guarded } from '../../../application/feedback.js';
import { copyText } from '../../../application/files.js';
import { changeStage } from '../../../application/jobs.js';
import { getResumesOf } from '../../../application/jobList.js';
import { setState, useStore } from '../../../application/store.js';
import { JobSiteLink } from '../../components/JobSiteLink.jsx';
import { Field } from '../../components/basics.jsx';
import { AiButton, AiRequirements } from './AiRequirements.jsx';
import { TextList } from './AnalysisTab.jsx';

const LABELS = { first: 'Preparar candidatura', again: 'Preparar de novo', running: 'Preparando…' };
const ALREADY_SENT = ['enviada', 'entrevista'];
const LETTER = 'carta';
const answerId = (index) => 'resp' + index;
const currentText = (id) => document.getElementById(id).value;

const Step = ({ number, children, hint }) => (
  <li>
    <span className="passo-numero" aria-hidden="true">
      {number}
    </span>
    <div className="passo-acao">
      {children}
      {hint && <p className="s">{hint}</p>}
    </div>
  </li>
);

/** O texto é da pessoa enquanto ela escreve; grava ao sair do campo. */
const EditableText = ({ id, label, value, rows, onSave }) => (
  <Field id={id} label={label}>
    <textarea
      id={id}
      rows={rows}
      defaultValue={value}
      onBlur={(event) => event.target.value !== value && onSave(event.target.value)}
    />
  </Field>
);

function Application({ job, application }) {
  const { carta, respostas, confirmar, alertas = [] } = application;
  const save = guarded((change) => editApplication(job, change));
  const saveAnswer = (index, resposta) =>
    save({ respostas: respostas.map((answer, i) => (i === index ? { ...answer, resposta } : answer)) });
  const copyAll = () => {
    const answers = respostas.map(({ pergunta }, index) => pergunta + '\n' + currentText(answerId(index)));
    copyText([currentText(LETTER), ...answers].join('\n\n'));
  };
  return (
    <div className="pilha">
      <EditableText
        id={LETTER}
        label={t('Carta de apresentação')}
        rows={10}
        value={carta}
        onSave={(text) => save({ carta: text })}
      />
      {respostas.map(({ pergunta, resposta }, index) => (
        <EditableText
          key={index}
          id={answerId(index)}
          label={pergunta}
          rows={5}
          value={resposta}
          onSave={(text) => saveAnswer(index, text)}
        />
      ))}
      <p className="s">{t('Suas mudanças são salvas quando você sai de cada campo.')}</p>
      <TextList title="Atenção" items={alertas} />
      <TextList title="Só você pode responder" items={confirmar} />
      <ol className="passos-candidatura">
        <Step number={1}>
          {getResumesOf(job.id).length ? (
            <button className="p" onClick={() => downloadResume(job)}>
              {t('Baixar PDF pronto')}
            </button>
          ) : (
            <button className="p" onClick={() => setState({ tab: 'resume' })}>
              {t('Gerar o currículo da vaga')}
            </button>
          )}
        </Step>
        <Step number={2}>
          <button onClick={copyAll}>{t('Copiar carta e respostas')}</button>
        </Step>
        <Step number={3} hint={t('Abra o site da vaga, cole os textos, revise e envie você.')}>
          <JobSiteLink job={job} className="btn" />
        </Step>
        {!ALREADY_SENT.includes(job.status) && (
          <Step number={4}>
            <button
              id="bEnviei"
              onClick={guarded(async () => {
                if (
                  confirmar.length &&
                  !(await confirm(
                    'Ainda falta responder',
                    t('Há itens em “Só você pode responder”. Você já enviou mesmo assim?'),
                    'Já enviei mesmo assim',
                  ))
                )
                  return;
                await changeStage(job, 'enviada');
              })}
            >
              {t('Já enviei')}
            </button>
          </Step>
        )}
      </ol>
      <p className="s">{t('O JobPulse nunca envia por você: o clique final é seu, no site da vaga.')}</p>
    </div>
  );
}

export function ApplicationTab({ job }) {
  const application = useStore().applications[job.id];
  return (
    <>
      <AiRequirements job={job} />
      {application ? (
        <Application key={application.criado} job={job} application={application} />
      ) : (
        <p>{t('Prepara a carta e respostas para as perguntas mais comuns. O envio é sempre seu, no site da vaga.')}</p>
      )}
      <AiButton
        id="bKit"
        job={job}
        task="application"
        hasResult={!!application}
        labels={LABELS}
        onClick={prepareApplication}
      />
    </>
  );
}
