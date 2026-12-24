import { getAi } from '../../../application/assistant.js';
import { t } from '../../../application/i18n.js';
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
      {failures[job.id] && <Notice>{t(failures[job.id])}</Notice>}
      {!profile?.cv && (
        <Notice
          action={
            <a className="btn" href="#curriculo">
              {t('Adicionar currículo')}
            </a>
          }
        >
          {t('Falta seu currículo base para analisar e gerar textos.')}
        </Notice>
      )}
      {isIdle && aiFallback && (
        <p className="s">
          {t('Feito pelo career-ops, sem chave, porque {reason}. Para arrumar ou trocar de caminho, veja', {
            reason: t(FALLBACK_REASONS[aiFallback] ?? 'o assistente conectado não respondeu'),
          })}{' '}
          <a href="#ajustes">{t('Ajustes → Meu assistente')}</a>.
        </p>
      )}
      {isOffline && (
        <details className="como-feito">
          <summary>{t('Como isso é feito, sem chave')}</summary>
          <p className="s">
            {t(
              'Sem chave, quem trabalha é o career-ops: compara o que a vaga pede com o seu currículo, reorganiza o currículo para a vaga e prepara os textos, sem inventar nada e sem copiar e colar em outro lugar. Para textos mais elaborados, conecte um assistente com chave em Ajustes → Meu assistente.',
            )}
          </p>
        </details>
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
        {t(status.task === task ? labels.running : label)}
      </button>
    </div>
  );
}
