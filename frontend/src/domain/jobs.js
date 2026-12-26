// Identidade e etapas de uma vaga.
import { hash, slug, safeUrl } from './text.js';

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
  ['jobicy.com', 'Jobicy'],
  ['himalayas.app', 'Himalayas'],
  ['indeed.com', 'Indeed'],
  ['greenhouse.io', 'Greenhouse'],
  ['lever.co', 'Lever'],
  ['ashbyhq.com', 'Ashby'],
];
export function jobSource(url) {
  const host = hostOf(url);
  return SOURCES.find(([domain]) => belongsTo(host, domain))?.[1] ?? host;
}

/** Sites em que o servidor lê o anúncio pelo link. Mesma lista de PublicJobPages, no back-end. */
const READABLE_HOSTS = ['gupy.io', 'greenhouse.io', 'lever.co', 'ashbyhq.com', 'jobicy.com'];
export const isReadableLink = (url) => READABLE_HOSTS.some((domain) => belongsTo(hostOf(url), domain));

const LOGO_HOSTS = [
  'attachments.gupy.io',
  'jobicy.com',
  'media.licdn.com',
  'cdn-images.himalayas.app',
  'lever-client-logos.s3.amazonaws.com',
];
/** Logotipo só dos endereços que a política de segurança do app libera; '' para o resto. */
export const safeLogo = (url) => (LOGO_HOSTS.includes(hostOf(url)) ? safeUrl(url) : '');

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
