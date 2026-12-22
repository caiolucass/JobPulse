// Leitura de textos vindos de fora: alerta e página de vaga do LinkedIn, resposta do Indeed e pipeline do career-ops.
import { safeLogo } from './jobs.js';
import { safeUrl } from './text.js';

const LINKS = /https?:\/\/[^\s<>"')\]]+/g;
const LINKEDIN_JOB_PATH = /^\/(?:comm\/)?jobs\/view\/(?:[^/]*-)?(\d{6,})\/?$/;
const NOT_A_DETAIL = /https?:|^(ver vaga|view job|candidatura simplificada|easy apply)/i;

/** O número da vaga, só quando o endereço é mesmo do LinkedIn. */
function linkedinJobId(link) {
  if (!URL.canParse(link)) return undefined;
  const { hostname, pathname, searchParams } = new URL(link);
  const isLinkedin = hostname === 'linkedin.com' || hostname.endsWith('.linkedin.com');
  if (!isLinkedin) return undefined;
  // Na tela de busca, a vaga aberta vem no parâmetro.
  const selected = /^\d{6,}$/.exec(searchParams.get('currentJobId') ?? '')?.[0];
  return LINKEDIN_JOB_PATH.exec(pathname)?.[1] ?? selected;
}

const linkedinJobUrl = (id) => 'https://www.linkedin.com/jobs/view/' + id;

/** Endereço limpo da vaga, sem rastreio; '' quando não é uma vaga do LinkedIn. */
export function normalizeLinkedinUrl(link) {
  const id = linkedinJobId(String(link).trim());
  return id ? linkedinJobUrl(id) : '';
}

const SLUG = /\/jobs\/view\/(.+)-at-(.+)-\d{6,}\/?$/;
const fromSlug = (slug) => {
  const text = slug.replace(/-+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Só o que o próprio endereço diz: { url, cargo, empresa }, ou null se não for uma vaga do LinkedIn. Nada é acessado. */
export function parseLinkedinLink(link) {
  const url = normalizeLinkedinUrl(link);
  if (!url) return null;
  let path = '';
  try {
    path = decodeURIComponent(new URL(String(link).trim()).pathname);
  } catch {
    // endereço com código inválido: fica só o link
  }
  const [, cargo = '', empresa = ''] = SLUG.exec(path) ?? [];
  return { url, cargo: fromSlug(cargo), empresa: fromSlug(empresa) };
}

/** O logotipo que veio na página colada, só se a imagem disser que é desta empresa. */
export function findCompanyLogo(html, company) {
  const name = company.trim().toLowerCase();
  if (!name) return '';
  const image = (String(html).match(/<img\b[^>]*>/gi) ?? []).find((tag) => {
    const alt = /\balt="([^"]*)"/i.exec(tag)?.[1] ?? '';
    return tag.includes('company-logo') && alt.replaceAll('&amp;', '&').toLowerCase().includes(name);
  });
  return safeLogo(/\bsrc="([^"]+)"/i.exec(image ?? '')?.[1].replaceAll('&amp;', '&'));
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
      const url = linkedinJobUrl(id);
      if (jobs.has(url)) continue;
      const [cargo = 'Vaga do LinkedIn', empresa = '', local = ''] = detailsBefore(lines, index);
      jobs.set(url, { url, cargo, empresa, local });
    }
  });
  return [...jobs.values()];
}

/* ---------- página de uma vaga, copiada pela pessoa ---------- */
const POSTED =
  /(?:^|·\s*)(?:anunciada |republicada |publicada |reposted |posted )?(?:há )?\d+ (?:minutos?|horas?|dias?|semanas?|m[eê]s(?:es)?|minutes?|hours?|days?|weeks?|months?)(?: ago)?\b/i;
const DESCRIPTION_START = /^(sobre a vaga|about the job)$/i;
/** A página inteira de uma vaga, e não um trecho qualquer. */
export const isLinkedinPage = (text) => text.split('\n').some((line) => DESCRIPTION_START.test(line.trim()));
const DESCRIPTION_END =
  /^(definir alerta|set alert|sobre a empresa|about the company|candidatos? também|people also viewed|vagas semelhantes|similar jobs|mais vagas|more jobs|insights? (exclusivos|for)|exibir insights|ver menos|show less|\S* ?exibir menos|procurando talento|looking for talent)/i;
const PAGE_CONTROL =
  /^(compartilhar|share|exibir mais.*|show more.*|exibir todas.*|salvar|save|salva|saved|candidatar-se|apply|candidatura simplificada|easy apply|seguir|follow|seguindo|promovida|promoted|logo d.*|.* logo|· .*|\d+ notifica.*)$/i;
const WORKPLACES = [
  [/^(remoto|remote)$/i, 'Remoto'],
  [/^(híbrido|hybrid)$/i, 'Híbrido'],
  [/^(presencial|on-site)$/i, 'Presencial'],
];

const findWorkplace = (lines) =>
  WORKPLACES.find(([pattern]) => lines.some((line) => pattern.test(line.replace(/[()]/g, ''))))?.[1] ?? '';

function readDescription(lines) {
  const start = lines.findIndex((line) => DESCRIPTION_START.test(line)) + 1;
  if (!start) return '';
  const length = lines.slice(start).findIndex((line) => DESCRIPTION_END.test(line));
  const body = length < 0 ? lines.slice(start) : lines.slice(start, start + length);
  return body
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/(?:…|\.{3}) ?(?:mais|more)$/i, '')
    .trim();
}

const MIN_LOOSE_TEXT = 200;
/** No aplicativo do celular só dá para copiar a descrição, sem o título "Sobre a vaga". */
function readLooseText(lines) {
  const text = lines.join('\n').trim();
  return text.length >= MIN_LOOSE_TEXT ? text : '';
}

/**
 * Lê a página de uma vaga que a pessoa abriu, copiou inteira e colou.
 * A linha "Local · há 3 dias" vem logo depois do cargo, e a empresa, logo antes dele. O que não for achado volta vazio.
 */
export function parseLinkedinPage(text) {
  const lines = String(text)
    .split(/\r?\n/)
    .map((line) => line.replace(/[\u00a0\u200b]/g, ' ').trim());
  const aboutIndex = lines.findIndex((line) => DESCRIPTION_START.test(line));
  if (aboutIndex < 0) return { cargo: '', empresa: '', local: '', descricao: readLooseText(lines) };
  const header = lines.slice(0, aboutIndex);
  const postedIndex = header.findIndex((line) => POSTED.test(line));
  const before = header.slice(0, Math.max(postedIndex, 0)).filter((line) => line && !PAGE_CONTROL.test(line));
  const [empresa = '', cargo = ''] = before.slice(-2).length === 2 ? before.slice(-2) : ['', before[0]];
  const place = postedIndex < 0 ? '' : header[postedIndex].split('·')[0].trim();
  const workplace = findWorkplace(header.slice(Math.max(postedIndex, 0)));
  return {
    cargo,
    empresa,
    local: [workplace, POSTED.test(place) ? '' : place].filter(Boolean).join(' · '),
    descricao: readDescription(lines),
  };
}

const JOB_ANCHOR = /<a\b[^>]*\bhref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
const plain = (html) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();

/** O link da vaga no conteúdo copiado. A página cita outras: vale o link com o mesmo cargo, ou o único que houver. */
export function findLinkedinUrl(html, title = '') {
  const links = [...String(html).matchAll(JOB_ANCHOR)]
    .map(([, href, content]) => ({ url: normalizeLinkedinUrl(href.replace(/&amp;/g, '&')), text: plain(content) }))
    .filter(({ url }) => url);
  const sameTitle = title && links.find(({ text }) => text === title);
  const urls = new Set(links.map(({ url }) => url));
  return sameTitle?.url ?? (urls.size === 1 ? links[0].url : '');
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
