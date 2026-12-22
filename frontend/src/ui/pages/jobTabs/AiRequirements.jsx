import { getAi } from '../../../application/assistant.js';
import { IS_CLAUDE, useStore } from '../../../application/store.js';
import { Notice } from '../../components/basics.jsx';

/** Situação da IA para uma vaga: o que está rodando e se dá para pedir algo agora. */
export function useAiStatus(job) {
  const { running, profile } = useStore();
  const task = running[job.id];
  return { task, isBlocked: !!task || !profile?.cv || !getAi() };
}

/** O que impede de usar a IA agora, com o caminho para resolver. */
export function AiRequirements({ job }) {
  const { failures, profile, loaded } = useStore();
  const needsAi = profile?.cv && !getAi() && loaded.ia;
  return (
    <>
      {failures[job.id] && <Notice>{failures[job.id]}</Notice>}
      {!profile?.cv && (
        <Notice
          action={
            <a className="btn" href="#curriculo">
              Adicionar currículo
            </a>
          }
        >
          Falta seu currículo base para analisar e gerar textos.
        </Notice>
      )}
      {needsAi && (
        <Notice
          action={
            <a className="btn" href="#ajustes">
              Abrir Ajustes
            </a>
          }
        >
          {IS_CLAUDE
            ? 'A IA escolhida não está disponível nesta janela.'
            : 'Escolha uma IA para analisar e gerar textos.'}
        </Notice>
      )}
    </>
  );
}

/** Botão que pede algo à IA: destaque na primeira vez, discreto para refazer. */
export function AiButton({ id, job, task, hasResult, labels, onClick }) {
  const status = useAiStatus(job);
  const label = hasResult ? labels.again : labels.first;
  return (
    <div className="linha">
      <button id={id} className={hasResult ? '' : 'p'} disabled={status.isBlocked} onClick={() => onClick(job)}>
        {status.task === task ? labels.running : label}
      </button>
    </div>
  );
}
