// Formato gravado do app. Os nomes dos campos são em português e não podem mudar sem migração.
import { STAGES, jobSource, safeLogo } from './jobs.js';
import { nowIso, safeUrl } from './text.js';

// Dados salvos podem vir de outra versão, da tarefa agendada ou de um arquivo: nada é confiável na leitura.
const text = (x, n) =>
  (typeof x === 'string' || typeof x === 'number' ? String(x) : '').replaceAll('\0', '').slice(0, n);
const list = (x, n, f) => (Array.isArray(x) ? x.slice(0, n).map(f) : []);
const timestamp = (x) => (/^\d{4}-\d\d-\d\dT/.test(x) ? text(x, 30) : '');
export function normalizeAnalysis(a) {
  const n = Number(a?.nota);
  if (a?.nota == null || !Number.isFinite(n)) return null;
  return {
    nota: Math.min(5, Math.max(0, n)),
    resumo: text(a.resumo, 1200),
    em: timestamp(a.em),
    alertas: list(a.alertas, 8, (x) => text(x, 500)),
    perguntas: list(a.perguntas, 8, (x) => text(x, 500)),
    requisitos: list(a.requisitos, 14, (q) => ({
      item: text(q?.item, 300),
      status: ['atende', 'parcial', 'falta'].includes(q?.status) ? q.status : 'parcial',
      evidencia: text(q?.evidencia, 500),
    })),
  };
}
export function normalizeJob(v) {
  const url = safeUrl(v?.url);
  if (!url) return null;
  const a = normalizeAnalysis(v.analise);
  const logo = safeLogo(v.logo);
  return {
    url,
    cargo: text(v.cargo, 300) || 'Vaga sem título',
    empresa: text(v.empresa, 200),
    local: text(v.local, 200),
    publicada: /^\d{4}-\d\d-\d\d/.test(v.publicada) ? v.publicada.slice(0, 10) : '',
    expira: /^\d{4}-\d\d-\d\d/.test(v.expira) ? v.expira.slice(0, 10) : '',
    fonte: jobSource(url),
    descricao: text(v.descricao, 20_000),
    status: STAGES.some(([k]) => k === v.status) ? v.status : 'nova',
    criada: timestamp(v.criada) || nowIso(),
    ...(logo ? { logo } : {}),
    ...(v.favorita === true ? { favorita: true } : {}),
    ...(a ? { analise: a } : {}),
    ...(timestamp(v.enviadaEm) ? { enviadaEm: v.enviadaEm } : {}),
  };
}
export const normalizeResume = (c) =>
  text(c?.markdown, 1) && text(c?.vagaId, 200)
    ? {
        vagaId: text(c.vagaId, 200),
        markdown: text(c.markdown, 60_000),
        conferir: list(c.conferir, 20, (x) => text(x, 80)),
        alertas: list(c.alertas, 8, (x) => text(x, 500)),
        criado: timestamp(c.criado) || nowIso(),
      }
    : null;
export const normalizeApplication = (k) =>
  k
    ? {
        carta: text(k.carta, 8000),
        respostas: list(k.respostas, 8, (r) => ({
          pergunta: text(r?.pergunta, 400),
          resposta: text(r?.resposta, 4000),
        })),
        confirmar: list(k.confirmar, 10, (x) => text(x, 300)),
        alertas: list(k.alertas, 8, (x) => text(x, 500)),
        criado: timestamp(k.criado) || nowIso(),
      }
    : null;
export const normalizeAlert = (a) =>
  text(a?.texto, 1)
    ? {
        tipo: a.tipo === 'cv' ? 'cv' : 'match',
        texto: text(a.texto, 400),
        vagaId: text(a.vagaId, 200),
        criado: timestamp(a.criado) || nowIso(),
        lido: a.lido === true,
      }
    : null;
export const normalizeProfile = (p) => ({
  cv: text(p?.cv, 60_000),
  alvo: text(p?.alvo, 500),
  tecs: text(p?.tecs, 1000),
  cidade: text(p?.cidade, 120),
  pref: text(p?.pref, 500),
  minimo: Math.min(15, Math.max(1, Math.round(Number(p?.minimo)) || 3)),
  tutorialVisto: p?.tutorialVisto === true,
  tutorialPasso: Math.min(4, Math.max(0, Math.round(Number(p?.tutorialPasso)) || 0)),
});

/** Lê uma cópia de segurança. Ignora o que não reconhece; recusa arquivo de outro tipo. */
export function parseBackup(texto) {
  const j = JSON.parse(texto);
  if (j?.formato !== 'radar-vagas/copia-1') return null;
  const ok = /^[a-z0-9-]{1,120}$/,
    col = (o, f) =>
      Object.entries(o && typeof o === 'object' ? o : {})
        .slice(0, 5000)
        .flatMap(([k, v]) => {
          const n = ok.test(k) && f(v);
          return n ? [[k, n]] : [];
        });
  return {
    perfil: j.perfil ? normalizeProfile(j.perfil) : null,
    vagas: col(j.vagas, normalizeJob),
    curriculos: col(j.curriculos, normalizeResume),
    candidaturas: col(j.candidaturas, normalizeApplication),
    avisos: col(j.avisos, normalizeAlert),
  };
}
