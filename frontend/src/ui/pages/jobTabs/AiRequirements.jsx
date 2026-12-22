import { getAi } from '../../../application/assistant.js';
import { useStore } from '../../../application/store.js';
import { Notice } from '../../components/basics.jsx';

/** Situação das tarefas de uma vaga: o que está rodando e se dá para pedir algo agora. */
export function useAiStatus(job) {
  const { running, profile } = useStore();
  const task = running[job.id];
  return { task, isBlocked: !!task || !profile?.cv };
}

/** O que falta ou o que falhou, com o caminho para resolver, e se o texto sai sem IA. */
export function AiRequirements({ job }) {
  const { failures, profile, running } = useStore();
  const isOffline = profile?.cv && !getAi() && !failures[job.id] && !running[job.id];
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
      {isOffline && (
        <p className="s">
          Modo sem IA, grátis: compara tecnologias e reorganiza o seu currículo para a vaga, sem reescrever. Para textos
          mais elaborados, ligue uma IA em Ajustes.
        </p>
      )}
    </>
  );
}

/** Botão que pede análise ou texto: destaque na primeira vez, discreto para refazer. */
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
