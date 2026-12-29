// English texts, keyed by the PT-BR source text shown in the app.
// A missing key falls back to PT-BR, so a new text never breaks the screen.
import { EN_ALERTS_RESUME_SETTINGS } from './enAlertsResumeSettings.js';
import { EN_APPLICATION } from './enApplication.js';
import { EN_COMPONENTS } from './enComponents.js';
import { EN_ENTRY_JOBS } from './enEntryJobs.js';
import { EN_GUIDE } from './enGuide.js';

export const EN = {
  Avisos: 'Alerts',
  Guia: 'Guide',
  ...EN_ENTRY_JOBS,
  ...EN_ALERTS_RESUME_SETTINGS,
  ...EN_COMPONENTS,
  ...EN_APPLICATION,
  ...EN_GUIDE,
};
