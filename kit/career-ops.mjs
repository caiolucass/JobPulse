// Única porta entre este projeto e o career-ops. Nada aqui edita arquivo de sistema dele.
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, relative } from 'node:path';
import { findUnsupportedClaims } from '../frontend/src/domain/matching.js';
import { checkResumeAts } from '../frontend/src/domain/pdf/atsCheck.js';
import { renderResumeLatex } from '../frontend/src/domain/pdf/resumeLatex.js';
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
    latex: motorLatex(cfg),
  };
}

/** Saúde pelo doctor.mjs do próprio career-ops: o que falta configurar, na palavra dele. null = não deu para perguntar. */
export async function saudeCareerOps(cfg) {
  try {
    const r = await executar(cfg, ['doctor.mjs', '--json'], { limiteMs: 60_000 });
    const j = JSON.parse(r.out);
    return {
      pronto: j.onboardingNeeded === false,
      faltando: Array.isArray(j.missing) ? j.missing.map(String) : [],
      avisos: Array.isArray(j.warnings) ? j.warnings.length : 0,
    };
  } catch { return null; }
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

/* ---------- perfil: cv.md + config/profile.yml, camada da pessoa ----------
   O app guarda o perfil na conta; aqui ele conversa com os arquivos do
   career-ops. Só os campos que o app usa entram e saem (currículo, cargos
   buscados, cidade); o resto do profile.yml fica como está. */
const semAspas = (s) => {
  const t = String(s ?? '').trim().replace(/\s+#.*$/, '');
  try { return t.startsWith('"') ? JSON.parse(t) : t.replace(/^'|'$/g, ''); } catch { return t; }
};

/** Lê só candidate.location e target_roles.primary do profile.yml, sem dependência de YAML. */
export function parseProfileYml(texto) {
  let secao = '', cidade = '', cargos = [], coletando = false;
  for (const linha of String(texto ?? '').split(/\r?\n/)) {
    const topo = linha.match(/^([A-Za-z_][\w-]*):/);
    if (topo) { secao = topo[1]; coletando = false; continue; }
    if (secao === 'candidate') {
      const m = linha.match(/^\s+location:\s*(.+)$/);
      if (m) cidade = semAspas(m[1]);
    }
    if (secao === 'target_roles') {
      const inline = linha.match(/^\s+primary:\s*\[(.*)\]\s*$/);
      if (inline) { cargos = inline[1].split(',').map(semAspas).filter(Boolean); coletando = false; }
      else if (/^\s+primary:\s*$/.test(linha)) { cargos = []; coletando = true; }
      else if (coletando && /^\s+-\s+/.test(linha)) cargos.push(semAspas(linha.replace(/^\s+-\s+/, '')));
      else if (/^\s+\w[\w-]*:/.test(linha)) coletando = false;
    }
  }
  return { alvo: cargos.join(', '), cidade };
}

/** Troca só location e primary no profile.yml, preservando todo o resto do arquivo. */
export function updateProfileYml(texto, { alvo = '', cidade = '' } = {}) {
  const cargos = String(alvo).split(',').map((c) => c.trim()).filter(Boolean).slice(0, 10);
  const blocoCargos = ['  primary:', ...cargos.map((c) => `    - ${JSON.stringify(c)}`)];
  let linhas = String(texto ?? '').split(/\r?\n/);
  const secaoDe = (nome) => {
    const inicio = linhas.findIndex((l) => new RegExp(`^${nome}:`).test(l));
    if (inicio < 0) return null;
    let fim = linhas.findIndex((l, i) => i > inicio && /^[A-Za-z_][\w-]*:/.test(l));
    if (fim < 0) fim = linhas.length;
    return { inicio, fim };
  };
  const trocar = (nome, chave, novas) => {
    const secao = secaoDe(nome);
    if (!secao) { linhas.push(`${nome}:`, ...novas); return; }
    const dentro = linhas.slice(secao.inicio + 1, secao.fim);
    const ini = dentro.findIndex((l) => new RegExp(`^\\s+${chave}:`).test(l));
    if (ini < 0) { linhas.splice(secao.inicio + 1, 0, ...novas); return; }
    let fim = ini + 1;
    // Linha em branco no meio da lista não encerra a lista: item antigo depois
    // dela ficava no arquivo e ressuscitava na leitura seguinte.
    while (fim < dentro.length) {
      if (/^\s+-\s/.test(dentro[fim]) || /^\s{4,}\S/.test(dentro[fim])) { fim++; continue; }
      if (!dentro[fim].trim()) {
        let proxima = fim + 1;
        while (proxima < dentro.length && !dentro[proxima].trim()) proxima++;
        if (proxima < dentro.length && (/^\s+-\s/.test(dentro[proxima]) || /^\s{4,}\S/.test(dentro[proxima]))) {
          fim = proxima;
          continue;
        }
      }
      break;
    }
    linhas.splice(secao.inicio + 1 + ini, fim - ini, ...novas);
  };
  if (cidade) trocar('candidate', 'location', [`  location: ${JSON.stringify(String(cidade).trim())}`]);
  if (cargos.length) trocar('target_roles', 'primary', blocoCargos);
  return linhas.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
}

export function readProfile(cfg) {
  const cv = join(cfg.dados, 'cv.md');
  const yml = join(cfg.dados, 'config', 'profile.yml');
  const { alvo, cidade } = existsSync(yml) ? parseProfileYml(readFileSync(yml, 'utf8')) : { alvo: '', cidade: '' };
  return {
    cv: existsSync(cv) ? readFileSync(cv, 'utf8') : '',
    alvo, cidade,
    temCurriculo: existsSync(cv), temPerfil: existsSync(yml),
  };
}

const gravar = (arquivo, texto) => {
  mkdirSync(dirname(arquivo), { recursive: true });
  const tmp = `${arquivo}.tmp-${process.pid}-${randomUUID()}`;
  writeFileSync(tmp, texto, { mode: 0o600, flag: 'wx' });
  renameSync(tmp, arquivo);
};

/** Grava o perfil do app nos arquivos da pessoa no career-ops. Nunca toca a camada de sistema. */
export function writeProfile(cfg, { cv = '', alvo = '', cidade = '' } = {}) {
  exigir(cfg);
  if (String(cv).length > 200_000) throw new Error('O currículo é grande demais.');
  const arquivos = [];
  if (String(cv).trim()) { gravar(join(cfg.dados, 'cv.md'), String(cv).trimEnd() + '\n'); arquivos.push('cv.md'); }
  if (String(alvo).trim() || String(cidade).trim()) {
    const yml = join(cfg.dados, 'config', 'profile.yml');
    const atual = existsSync(yml) ? readFileSync(yml, 'utf8') : '';
    gravar(yml, updateProfileYml(atual, { alvo, cidade }));
    arquivos.push('config/profile.yml');
  }
  if (!arquivos.length) throw new Error('O perfil chegou vazio: nada para gravar no career-ops.');
  return { arquivos };
}

export const slug = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'vaga';

/** Motor LaTeX ao alcance: o script do career-ops, tectonic ou pdflatex no PATH. */
export function motorLatex(cfg, env = process.env) {
  if (existsSync(join(cfg.home, 'generate-latex.mjs'))) return 'career-ops';
  const nomes = process.platform === 'win32' ? ['tectonic.exe', 'pdflatex.exe'] : ['tectonic', 'pdflatex'];
  for (const nome of nomes)
    for (const pasta of (env.PATH ?? '').split(delimiter))
      if (pasta && existsSync(join(pasta, nome))) return nome.replace(/\.exe$/, '');
  return null;
}

/** Compila sem shell, com tempo limite. Devolve true só se o PDF saiu. */
function compilar(comando, args, cwd, limiteMs = 180_000) {
  return new Promise((ok) => {
    const env = { ...process.env, openin_any: 'p', openout_any: 'p', shell_escape: 'f' };
    const p = spawn(comando, args, { cwd, env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const relogio = setTimeout(() => p.kill(), limiteMs);
    p.stdout.resume();
    p.stderr.resume();
    p.on('error', () => { clearTimeout(relogio); ok(false); });
    p.on('close', (codigo) => { clearTimeout(relogio); ok(codigo === 0); });
  });
}

/**
 * Compila o .tex onde houver motor, nesta ordem: o generate-latex.mjs do
 * career-ops (a trava de fatos dele roda dentro, nunca desligada), tectonic e
 * pdflatex do PATH. Sem motor ou com falha, devolve o motivo em pt-BR para a
 * pessoa saber que recebeu o PDF padrão junto do .tex.
 */
async function compilarLatex(cfg, tex, pdf) {
  const motor = motorLatex(cfg);
  if (!motor) return 'Não achei motor LaTeX (tectonic ou pdflatex) neste computador.';
  let compilou = false;
  if (motor === 'career-ops') {
    // --compile-only: o .tex é nosso; a trava de fatos dele continua valendo.
    const r = await executar(cfg, ['generate-latex.mjs', tex, pdf, '--compile-only'], { limiteMs: 300_000 }).catch(() => null);
    compilou = r?.codigo === 0 && existsSync(pdf);
    if (!compilou && existsSync(pdf)) rmSync(pdf, { force: true });
  } else if (motor === 'tectonic') {
    compilou = (await compilar('tectonic', ['--untrusted', '--outdir', dirname(pdf), tex], dirname(tex))) && existsSync(pdf);
  } else {
    const args = ['-interaction=nonstopmode', '-halt-on-error', '-no-shell-escape', '-output-directory', dirname(pdf), tex];
    compilou = (await compilar('pdflatex', args, dirname(tex))) && (await compilar('pdflatex', args, dirname(tex))) && existsSync(pdf);
  }
  // Auxiliares de compilação não são entrega: fica .md, .tex e .pdf.
  for (const ext of ['aux', 'log', 'out', 'toc']) rmSync(tex.replace(/\.tex$/, `.${ext}`), { force: true });
  return compilou ? '' : 'O motor LaTeX não conseguiu compilar este currículo.';
}

/**
 * Salva o currículo em output/radar/ e passa pela trava de fatos do career-ops.
 * formato 'latex' grava também o .tex e compila onde houver motor; sem motor,
 * entrega o PDF padrão com aviso, nunca nada. A conferência ATS acompanha.
 */
export async function saveResume(cfg, { empresa, cargo, markdown, formato = 'pdf', entregar = false }, agora = new Date()) {
  exigir(cfg);
  if (!String(markdown ?? '').trim()) throw new Error('O currículo chegou vazio.');
  if (markdown.length > 200_000) throw new Error('O currículo é grande demais.');
  if (!['pdf', 'latex'].includes(formato)) throw new Error('Formato desconhecido. Use pdf ou latex.');
  const pasta = join(cfg.dados, 'output', 'radar');
  mkdirSync(pasta, { recursive: true });
  const dia = [agora.getFullYear(), agora.getMonth() + 1, agora.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  const base = `${dia}-${slug(empresa)}-${slug(cargo)}`;
  let nome = `${base}.md`, caminho = join(pasta, nome);
  for (let i = 2; ; i++) {
    try { writeFileSync(caminho, markdown, { flag: 'wx', mode: 0o600 }); break; }
    catch (e) { if (e.code !== 'EEXIST') throw e; nome = `${base}-v${i}.md`; caminho = join(pasta, nome); }
  }
  const pdf = caminho.replace(/\.md$/, '.pdf'), titulo = /^#\s+(.+)/m.exec(markdown)?.[1].replace(/\*/g, '').trim() || 'Currículo';
  const ats = checkResumeAts(markdown);
  let latex = null, aviso = '';
  if (formato === 'latex') {
    const tex = caminho.replace(/\.md$/, '.tex');
    writeFileSync(tex, renderResumeLatex(markdown, { title: `Currículo de ${titulo}`, author: titulo }), { flag: 'wx', mode: 0o600 });
    latex = relative(cfg.dados, tex);
    aviso = await compilarLatex(cfg, tex, pdf);
    if (aviso) aviso += ' Entreguei o PDF padrão e o arquivo .tex para compilar onde houver motor.';
  }
  if (formato !== 'latex' || aviso)
    writeFileSync(pdf, renderResumePdf(markdown, { title: `Currículo de ${titulo}`, author: titulo }), { flag: 'wx', mode: 0o600 });
  const entrega = {
    // Para o app baixar o mesmo PDF compilado, sem depender do caminho no disco.
    ...(entregar ? { pdfBase64: readFileSync(pdf).toString('base64') } : {}),
    arquivo: relative(cfg.dados, pdf),
    markdown: relative(cfg.dados, caminho),
    formatoUsado: formato === 'latex' && !aviso ? 'latex' : 'pdf',
    ...(latex ? { latex } : {}),
    ...(aviso ? { aviso } : {}),
    ats,
  };
  if (!existsSync(join(cfg.dados, 'cv.md'))) return { ...entrega, conferir: [], fatos: 'nao_verificado', detalhe: 'Falta o cv.md para comparar.' };
  // Números e tecnologias sem prova no cv.md, para a pessoa conferir antes de usar.
  entrega.conferir = findUnsupportedClaims(markdown, readResume(cfg)).slice(0, 20);
  const r = await executar(cfg, ['verify-cv-facts.mjs', caminho]);
  return { ...entrega, fatos: r.codigo === 0 ? 'ok' : 'reprovado', detalhe: (r.codigo === 0 ? '' : (r.err + r.out).trim().slice(0, 2000)) };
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
