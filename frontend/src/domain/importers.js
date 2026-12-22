// Leitura de textos vindos de fora: alerta do LinkedIn, resposta do Indeed e pipeline do career-ops.
import { safeUrl } from './text.js';

const LINKS = /https?:\/\/[^\s<>"')\]]+/g;
const LINKEDIN_JOB_PATH = /^\/(?:comm\/)?jobs\/view\/(?:[^/]*-)?(\d{6,})\/?$/;
const NOT_A_DETAIL = /https?:|^(ver vaga|view job|candidatura simplificada|easy apply)/i;

/** O número da vaga, só quando o endereço é mesmo do LinkedIn. */
function linkedinJobId(link) {
  if (!URL.canParse(link)) return undefined;
  const { hostname, pathname } = new URL(link);
  const isLinkedin = hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com');
  return isLinkedin ? LINKEDIN_JOB_PATH.exec(pathname)?.[1] : undefined;
}

const linkedinJobIds = (line) => (line.match(LINKS) || []).map(linkedinJobId).filter(Boolean);

/** As linhas logo antes do link trazem cargo, empresa e local, nessa ordem. */
function detailsBefore(lines, index) {
  let start = index;
  while (start > 0 && !linkedinJobIds(lines[start - 1]).length) start--;
  return lines
    .slice(start, index)
    .filter((line) => line && !NOT_A_DETAIL.test(line))
    .slice(-3);
}

export function parseLinkedinAlert(email) {
  const lines = String(email)
    .replace(/=\r?\n/g, '')
    .replace(/=3D/gi, '=')
    .split(/\r?\n/)
    .map((line) => line.trim());
  const jobs = new Map();
  lines.forEach((line, index) => {
    for (const id of linkedinJobIds(line)) {
      const url = 'https://www.linkedin.com/jobs/view/' + id;
      if (jobs.has(url)) continue;
      const [cargo = 'Vaga do LinkedIn', empresa = '', local = ''] = detailsBefore(lines, index);
      jobs.set(url, { url, cargo, empresa, local });
    }
  });
  return [...jobs.values()];
}

const MONTHS = 'January February March April May June July August September October November December'.split(' ');

function parseEnglishDate(text) {
  const [, month, day, year] = /(\w+) (\d+), (\d{4})/.exec(text) || [];
  const index = MONTHS.indexOf(month);
  return index < 0 ? '' : `${year}-${String(index + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
}

export function parseIndeedResults(markdown) {
  const field = (block, name) => new RegExp('\\*\\*' + name + ':\\*\\*[ \\t]*(.*)').exec(block)?.[1].trim() || '';
  return String(markdown)
    .split(/\*\*Job Title:\*\*/)
    .slice(1)
    .map((block) => ({
      cargo: block.split('\n')[0].trim(),
      empresa: field(block, 'Company'),
      local: field(block, 'Location'),
      url: field(block, 'View Job URL'),
      indeedId: field(block, 'Job Id'),
      publicada: parseEnglishDate(field(block, 'Posted on')),
    }))
    .filter((job) => job.cargo && safeUrl(job.url));
}

const PENDING = '- [ ] ';
export function parsePipeline(markdown) {
  return String(markdown)
    .split(/\r?\n/)
    .filter((line) => line.startsWith(PENDING))
    .map((line) => {
      const [url, ...rest] = line
        .slice(PENDING.length)
        .split(' | ')
        .map((part) => part.trim());
      const [empresa, cargo, local] = rest.filter((part) => !/^(posted|note|via|req):/.test(part));
      const posted = rest.find((part) => part.startsWith('posted:')) || '';
      return { url, empresa, cargo, local, publicada: posted.slice('posted:'.length).trim() };
    });
}
