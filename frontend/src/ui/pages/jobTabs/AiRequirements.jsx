import { getAi } from '../../../application/assistant.js';
import { useStore } from '../../../application/store.js';
import { Notice } from '../../components/basics.jsx';

/** Situação das tarefas de uma vaga: o que está rodando e se dá para pedir algo agora. */
export function useAiStatus(job) {
  const { running, profile } = useStore();
  const task = running[job.id];
  return { task, isBlocked: !!task || !profile?.cv };
}

const FALLBACK_REASONS = {
  ai_no_credit: 'o assistente conectado está sem saldo',
  ai_invalid_key: 'a chave do assistente foi recusada',
  ai_unknown_model: 'a versão escolhida não existe nesse serviço',
};

/** O que falta ou o que falhou, com o caminho para resolver, e se o texto sai sem IA. */
export function AiRequirements({ job }) {
  const { aiFallback, failures, profile, running } = useStore();
  const isIdle = profile?.cv && !failures[job.id] && !running[job.id];
  const isOffline = isIdle && !aiFallback && !getAi();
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
      {isIdle && aiFallback && (
        <p className="s">
          Feito pelo próprio app, de graça, porque{' '}
          {FALLBACK_REASONS[aiFallback] ?? 'o assistente conectado não respondeu'}. Para arrumar ou trocar de caminho,
          veja <a href="#ajustes">Ajustes → Meu assistente</a>.
        </p>
      )}
      {isOffline && (
        <p className="s">
          Só o JobPulse, grátis: compara o que a vaga pede com o seu currículo e reorganiza o currículo para a vaga, sem
          inventar nada. Para textos mais elaborados, use o assistente que você já tem aqui embaixo, sem chave — ou
          conecte um em Ajustes → Meu assistente.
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
