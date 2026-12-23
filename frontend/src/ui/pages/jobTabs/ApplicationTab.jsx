import { editApplication, prepareApplication } from '../../../application/assistant.js';
import { t } from '../../../application/i18n.js';
import { guarded } from '../../../application/feedback.js';
import { copyText } from '../../../application/files.js';
import { changeStage } from '../../../application/jobs.js';
import { useStore } from '../../../application/store.js';
import { Field } from '../../components/basics.jsx';
import { AiButton, AiRequirements } from './AiRequirements.jsx';
import { TextList } from './AnalysisTab.jsx';

const LABELS = { first: 'Preparar candidatura', again: 'Preparar de novo', running: 'Preparando…' };
const ALREADY_SENT = ['enviada', 'entrevista'];
const LETTER = 'carta';
const answerId = (index) => 'resp' + index;
const currentText = (id) => document.getElementById(id).value;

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
      <div className="linha">
        <button onClick={copyAll}>{t('Copiar tudo')}</button>
        {!ALREADY_SENT.includes(job.status) && (
          <button id="bEnviei" className="p" onClick={guarded(() => changeStage(job, 'enviada'))}>
            {t('Já enviei')}
          </button>
        )}
      </div>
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
