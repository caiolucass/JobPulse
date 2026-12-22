// Busca pública da Gupy: a mesma API sem login que o portal e o career-ops usam.
import { urlSegura } from './career-ops.mjs';

const API = 'https://portal.gupy.io/api/job-search/jobs';
const MODALIDADE = { remote: 'Remoto', hybrid: 'Híbrido', 'on-site': 'Presencial' };

export function converter(j) {
  const url = urlSegura(j?.jobUrl);
  if (!url || !/(^|\.)gupy\.io$/.test(new URL(url).hostname)) return null;
  return {
    url, fonte: 'Gupy',
    empresa: String(j.careerPageName ?? '').trim(),
    cargo: String(j.name ?? '').trim(),
    local: [MODALIDADE[j.workplaceType], [j.city, j.state].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
    publicada: String(j.publishedDate ?? '').slice(0, 10),
    descricao: String(j.description ?? '').replace(/<[^>]+>/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, 12_000),
  };
}

export async function buscarGupy({ termo, limite = 20, modalidade }, buscar = fetch) {
  if (!String(termo ?? '').trim()) throw new Error('Informe um termo, por exemplo "java sênior".');
  const u = new URL(API);
  u.searchParams.set('jobName', String(termo).trim());
  u.searchParams.set('limit', String(Math.min(100, Math.max(1, Number(limite) || 20))));
  u.searchParams.set('offset', '0');
  if (modalidade && MODALIDADE[modalidade]) u.searchParams.set('workplaceType', modalidade);
  let r;
  try { r = await buscar(u, { signal: AbortSignal.timeout(20_000), redirect: 'error' }); } catch { throw new Error('Não consegui falar com a Gupy. Confira a internet e tente de novo.'); }
  if (!r.ok) throw new Error(`A Gupy respondeu ${r.status}. Tente de novo em alguns minutos.`);
  const j = await r.json().catch(() => null);
  if (!Array.isArray(j?.data)) throw new Error('A Gupy mudou o formato da resposta.');
  return j.data.map(converter).filter((v) => v && !/^(empresa\s+)?confidencial$/i.test(v.empresa));
}
