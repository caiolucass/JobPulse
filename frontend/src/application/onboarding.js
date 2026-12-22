// O que falta para o radar funcionar. Some sozinho quando tudo está pronto.
import { getAi } from './assistant.js';
import { getState } from './store.js';

export function getSetupSteps() {
  const { profile, jobs } = getState();
  return [
    { id: 'resume', isDone: !!profile?.cv?.trim() },
    { id: 'ai', isDone: !!getAi() },
    { id: 'jobs', isDone: jobs.length > 0 },
  ];
}
