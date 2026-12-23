// Única porta entre este projeto e o career-ops. Nada aqui edita arquivo de sistema dele.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { renderResumePdf } from '../frontend/src/domain/pdf/resumePdf.js';

const limpo = (s) => String(s ?? '').replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim();

export function safeUrl(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && !x.username && !x.password ? x.href : ''; } catch { return ''; }
}

/** Os scripts do career-ops recebem só o ambiente de que precisam: nenhum segredo do kit nem do shell. */
const AMBIENTE_PERMITIDO = ['PATH', 'HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'ComSpec', 'PATHEXT', 'TEMP', 'TMP', 'LANG', 'LC_ALL', 'TZ'];
export function ambiente(cfg, env = process.env) {
  const e = { CAREER_OPS_ROOT: cfg.dados };
  for (const k of AMBIENTE_PERMITIDO) if (env[k] !== undefined) e[k] = env[k];
  return e;
}

export function executar(cfg, args, { entrada, limiteMs = 120_000 } = {}) {
  return new Promise((ok, falha) => {
    const p = spawn(process.execPath, args, {
      cwd: cfg.home,
      env: ambiente(cfg),
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let out = '', err = '';
    const relogio = setTimeout(() => p.kill(), limiteMs);
    // utf8 no fluxo: um acento partido entre dois pedaços não vira lixo
    p.stdout.setEncoding('utf8').on('data', (d) => (out += d));
    p.stderr.setEncoding('utf8').on('data', (d) => (err += d));
    p.on('error', (e) => { clearTimeout(relogio); falha(e); });
    p.on('close', (codigo, sinal) => {
      clearTimeout(relogio);
      if (sinal) falha(new Error(`${args[0]} passou de ${Math.round(limiteMs / 1000)} s e foi interrompido`));
      else ok({ codigo, out, err });
    });
    p.stdin.on('error', () => {});
    p.stdin.end(entrada ?? '');
  });
}

export function diagnostico(cfg) {
  const tem = (...p) => existsSync(join(cfg.dados, ...p));
  const instalado = existsSync(join(cfg.home, 'AGENTS.md')) && existsSync(join(cfg.home, 'modes'));
  let versao = '';
  try { versao = JSON.parse(readFileSync(join(cfg.home, 'package.json'), 'utf8')).version; } catch {}
  return {
    instalado, versao, pasta: cfg.home,
    dependencias: existsSync(join(cfg.home, 'node_modules')),
    curriculo: tem('cv.md'), perfil: tem('config', 'profile.yml'), portais: tem('portals.yml'),
    pendentes: instalado ? lerPipeline(cfg).length : 0,
  };
}

export function exigir(cfg) {
  const d = diagnostico(cfg);
  if (!d.instalado) throw new Error(`Não achei o career-ops em ${cfg.home}. Ajuste CAREER_OPS_HOME no .env.`);
  if (!d.dependencias) throw new Error(`Rode "npm install" dentro de ${cfg.home}.`);
  return d;
}

/** Linhas "- [ ] url | empresa | cargo | local | ... | posted: data" de data/pipeline.md. */
export function parsePipeline(texto) {
  const vagas = [];
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(/^- \[ \] (.+)$/);
    if (!m) continue;
    const celulas = m[1].split(' | ').map((c) => c.trim());
    const url = safeUrl(celulas[0]);
    if (!url) continue;
    const rotulo = (n) => celulas.find((c) => c.startsWith(n + ':'))?.slice(n.length + 1).trim() ?? '';
    const livres = celulas.slice(1).filter((c) => !/^(posted|note|via|req):/.test(c));
    vagas.push({ url, empresa: livres[0] ?? '', cargo: livres[1] ?? '', local: livres[2] ?? '', publicada: rotulo('posted'), nota: rotulo('note'), fonte: fonteDe(url) });
  }
  return vagas;
}

export function fonteDe(url) {
  const h = new URL(url).hostname.replace(/^www\./, '');
  for (const [parte, nome] of [['gupy.io', 'Gupy'], ['linkedin.com', 'LinkedIn'], ['indeed.com', 'Indeed'], ['greenhouse.io', 'Greenhouse'], ['lever.co', 'Lever'], ['ashbyhq.com', 'Ashby'], ['workable.com', 'Workable']])
    if (h === parte || h.endsWith('.' + parte)) return nome;
  return h;
}

export function lerPipeline(cfg) {
  const f = join(cfg.dados, 'data', 'pipeline.md');
  return existsSync(f) ? parsePipeline(readFileSync(f, 'utf8')) : [];
}

/** Grava pelo appendToPipeline do próprio career-ops, que conhece o formato e a trava do arquivo. */
export async function addJobs(cfg, vagas) {
  exigir(cfg);
  const vistas = new Set(lerPipeline(cfg).map((v) => v.url));
  const novas = [];
  for (const v of vagas) {
    const url = safeUrl(v.url);
    if (!url || vistas.has(url)) continue;
    vistas.add(url);
    novas.push({ url, company: limpo(v.empresa) || '?', title: limpo(v.cargo) || 'Sem título', location: limpo(v.local) });
  }
  if (!novas.length) return { adicionadas: 0, repetidas: vagas.length };
  mkdirSync(join(cfg.dados, 'data'), { recursive: true });
  const codigo = `
    import { readFileSync } from 'node:fs';
    import { appendToPipeline, PIPELINE_PATH } from './scan.mjs';
    await appendToPipeline(JSON.parse(readFileSync(0, 'utf8')), { pipelinePath: PIPELINE_PATH });`;
  const r = await executar(cfg, ['--input-type=module', '-e', codigo], { entrada: JSON.stringify(novas) });
  if (r.codigo !== 0) throw new Error(`O career-ops não gravou as vagas: ${ultimaLinha(r.err)}`);
  return { adicionadas: novas.length, repetidas: vagas.length - novas.length };
}

const ultimaLinha = (t) => t.trim().split('\n').filter(Boolean).at(-1) ?? 'sem detalhe';

export async function scanPortals(cfg, dias = cfg.dias) {
  exigir(cfg);
  if (!existsSync(join(cfg.dados, 'portals.yml'))) throw new Error('Falta o portals.yml no career-ops. Copie templates/portals.example.yml e ligue a entrada Gupy.');
  const antes = new Set(lerPipeline(cfg).map((v) => v.url));
  const r = await executar(cfg, ['scan.mjs', '--json', '--quiet', '--since', String(dias)], { limiteMs: 15 * 60_000 });
  if (r.codigo === 1) throw new Error(`A varredura falhou: ${ultimaLinha(r.err)}`);
  return { novas: lerPipeline(cfg).filter((v) => !antes.has(v.url)), incompleta: r.codigo === 2 };
}

/** Pontua várias vagas, algumas por vez, na mesma ordem. */
export async function pontuarTodas(cfg, vagas, f = scoreJobs, juntas = 4) {
  const out = new Array(vagas.length); let i = 0;
  await Promise.all(Array.from({ length: Math.min(juntas, vagas.length) }, async () => { while (i < vagas.length) { const n = i++; out[n] = await f(cfg, vagas[n]); } }));
  return out;
}

/** Nota 0 a 5 sem gastar tokens, pelo prescore.mjs do career-ops. null = não dá para julgar. */
export async function scoreJobs(cfg, vaga) {
  const pasta = mkdtempSync(join(tmpdir(), 'radar-'));
  const arq = join(pasta, 'vaga.md');
  try {
    writeFileSync(arq, `URL: ${limpo(vaga.url)}\nTitle: ${limpo(vaga.cargo)}\nCompany: ${limpo(vaga.empresa)}\n\n${vaga.descricao ?? ''}\n`);
    const r = await executar(cfg, ['prescore.mjs', arq]);
    if (r.codigo !== 0) return null;
    const j = JSON.parse(r.out);
    if (j.override === 'not-configured' || j.override === 'no-evidence') return null;
    return { nota: j.score, motivo: j.dominantNegative?.reason ?? '' };
  } catch { return null; } finally { rmSync(pasta, { recursive: true, force: true }); }
}

export async function importLinkedIn(cfg, texto) {
  exigir(cfg);
  const antes = new Set(lerPipeline(cfg).map((v) => v.url));
  const r = await executar(cfg, ['linkedin-import.mjs', '--json'], { entrada: texto });
  let j; try { j = JSON.parse(r.out); } catch { throw new Error(`Não li o alerta: ${ultimaLinha(r.err || r.out)}`); }
  return { mensagem: j.message, novas: lerPipeline(cfg).filter((v) => !antes.has(v.url)) };
}

export function readResume(cfg) {
  const f = join(cfg.dados, 'cv.md');
  if (!existsSync(f)) throw new Error('Falta o cv.md no career-ops.');
  return readFileSync(f, 'utf8');
}

export const slug = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'vaga';

/** Salva o currículo em output/radar/ e passa pela trava de fatos do career-ops. */
export async function saveResume(cfg, { empresa, cargo, markdown }, agora = new Date()) {
  exigir(cfg);
  if (!String(markdown ?? '').trim()) throw new Error('O currículo chegou vazio.');
  if (markdown.length > 200_000) throw new Error('O currículo é grande demais.');
  const pasta = join(cfg.dados, 'output', 'radar');
  mkdirSync(pasta, { recursive: true });
  const dia = [agora.getFullYear(), agora.getMonth() + 1, agora.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const base = `${dia}-${slug(empresa)}-${slug(cargo)}`;
  let nome = `${base}.md`;
  for (let i = 2; existsSync(join(pasta, nome)); i++) nome = `${base}-v${i}.md`;
  const caminho = join(pasta, nome);
  writeFileSync(caminho, markdown);
  const pdf = caminho.replace(/\.md$/, '.pdf'), titulo = /^#\s+(.+)/m.exec(markdown)?.[1].trim() || 'Currículo';
  writeFileSync(pdf, renderResumePdf(markdown, { title: titulo, author: titulo }));
  if (!existsSync(join(cfg.dados, 'cv.md'))) return { arquivo: relative(cfg.dados, pdf), markdown: relative(cfg.dados, caminho), fatos: 'nao_verificado', detalhe: 'Falta o cv.md para comparar.' };
  const r = await executar(cfg, ['verify-cv-facts.mjs', caminho]);
  return { arquivo: relative(cfg.dados, pdf), markdown: relative(cfg.dados, caminho), fatos: r.codigo === 0 ? 'ok' : 'reprovado', detalhe: (r.codigo === 0 ? '' : (r.err + r.out).trim().slice(0, 2000)) };
}

/** Currículos (md, pdf) em output/, para avisar os novos. */
export function listResumes(cfg) {
  const raiz = join(cfg.dados, 'output');
  if (!existsSync(raiz)) return [];
  return readdirSync(raiz, { recursive: true })
    .filter((n) => /\.(pdf|md)$/i.test(n) && !/readme|overflow|cover/i.test(n))
    .filter((n) => statSync(join(raiz, n)).isFile())
    // O mesmo currículo sai em .md e .pdf: avisa só o PDF.
    .filter((n) => !/\.md$/i.test(n) || !existsSync(join(raiz, n.replace(/\.md$/i, '.pdf'))))
    .sort();
}
