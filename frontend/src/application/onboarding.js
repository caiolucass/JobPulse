// O que falta para o radar funcionar. Some sozinho quando o essencial está pronto;
// o passo do assistente é opcional e nunca segura o guia.

import { getState } from './store.js';

export function getSetupSteps() {
  const { profile, jobs, aiConfig } = getState();
  return [
    { id: 'resume', isDone: !!profile?.cv?.trim() },
    { id: 'jobs', isDone: jobs.length > 0 },
    // Pronto quando a pessoa escolheu um caminho — inclusive "só o JobPulse" — ou já tinha um conectado.
    { id: 'assistant', isOptional: true, isDone: !!aiConfig?.path || aiConfig?.source !== 'offline' },
  ];
}
