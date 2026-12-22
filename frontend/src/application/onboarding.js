// O que falta para o radar funcionar. Some sozinho quando tudo está pronto.

import { getState } from './store.js';

export function getSetupSteps() {
  const { profile, jobs } = getState();
  return [
    { id: 'resume', isDone: !!profile?.cv?.trim() },

    { id: 'jobs', isDone: jobs.length > 0 },
  ];
}
