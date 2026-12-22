// Identidade e etapas de uma vaga.
import { hash, slug } from './text.js';

const hostOf = (url) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
const belongsTo = (host, domain) => host === domain || host.endsWith('.' + domain);

const SOURCES = [
  ['linkedin.com', 'LinkedIn'],
  ['gupy.io', 'Gupy'],
  ['indeed.com', 'Indeed'],
  ['greenhouse.io', 'Greenhouse'],
  ['lever.co', 'Lever'],
  ['ashbyhq.com', 'Ashby'],
];
export function jobSource(url) {
  const host = hostOf(url);
  return SOURCES.find(([domain]) => belongsTo(host, domain))?.[1] ?? host;
}

/** O Indeed troca o link a cada busca; lá a vaga é reconhecida por empresa e cargo. */
export const jobId = (job) =>
  belongsTo(hostOf(job.url), 'indeed.com') ? 'ind-' + slug(`${job.empresa ?? ''} ${job.cargo ?? ''}`) : hash(job.url);

/** Etapas do funil: valor gravado, nome no singular e no plural. */
export const STAGES = [
  ['nova', 'Nova', 'Novas'],
  ['analisada', 'Analisada', 'Analisadas'],
  ['curriculo', 'Currículo pronto', 'Com currículo'],
  ['enviada', 'Enviada', 'Enviadas'],
  ['entrevista', 'Entrevista', 'Entrevistas'],
  ['arquivada', 'Arquivada', 'Arquivadas'],
];
