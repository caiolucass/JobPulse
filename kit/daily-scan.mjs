#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { config } from './config.mjs';
import * as co from './career-ops.mjs';
import { describeAi } from './ai.mjs';
import { resumeNotification, matchNotification, notify } from './notifications.mjs';

export function lerEstado(cfg) {
  if (!existsSync(cfg.estado)) return { primeira: true, avisadas: [], curriculos: [] };
  try {
    const e = JSON.parse(readFileSync(cfg.estado, 'utf8')), l = (x) => (Array.isArray(x) ? x : []);
    return { avisadas: l(e.avisadas), curriculos: l(e.curriculos), repetir: l(e.repetir) };
  } catch { return { primeira: true, avisadas: [], curriculos: [] }; } // arquivo estragado: recomeça sem avisar tudo de novo
}
function gravarEstado(cfg, { primeira, ...e }) {
  mkdirSync(dirname(cfg.estado), { recursive: true });
  const tmp = `${cfg.estado}.${process.pid}-${randomUUID()}.tmp`; // troca inteira
  writeFileSync(tmp, JSON.stringify(e, null, 2), { flag: 'wx', mode: 0o600 });
  renameSync(tmp, cfg.estado);
}

/** Uma rodada: varre, pontua, avisa os matches e avisa os currículos novos. Um aviso falho é tentado na próxima. */
export async function runDailyScan(cfg, { scanPortals = co.scanPortals, scoreJobs = co.scoreJobs, listar = co.listResumes, enviar = notify } = {}) {
  const estado = lerEstado(cfg);
  const falhas = [];
  let novas = [], erroVarredura = '';
  try {
    const r = await scanPortals(cfg);
    novas = r.novas;
    if (r.incompleta) falhas.push('Alguns portais não responderam nesta varredura.');
  } catch (e) { erroVarredura = e.message; }

  const candidatas = [...(estado.repetir ?? []), ...novas].filter((v) => !estado.avisadas.includes(v.url));
  const matches = [];
  let semNota = 0;
  const notas = await co.pontuarTodas(cfg, candidatas, scoreJobs);
  candidatas.forEach((v, i) => {
    if (!notas[i]) semNota++;
    else if (notas[i].nota >= cfg.notaMinima) matches.push({ ...v, nota: notas[i].nota });
  });
  matches.sort((a, b) => b.nota - a.nota);
  const repetir = [];
  if (matches.length) {
    const r = await enviar(cfg, matchNotification(matches));
    falhas.push(...r.falhas);
    if (r.enviados.length) estado.avisadas.push(...matches.map((m) => m.url));
    else repetir.push(...matches);
  }

  const atuais = listar(cfg);
  const novosCvs = estado.primeira ? [] : atuais.filter((n) => !estado.curriculos.includes(n));
  const vistos = new Set(estado.primeira ? atuais : estado.curriculos);
  for (const nome of novosCvs) {
    const r = await enviar(cfg, resumeNotification(nome));
    falhas.push(...r.falhas);
    if (r.enviados.length) vistos.add(nome);
  }
  gravarEstado(cfg, { avisadas: estado.avisadas.slice(-5000), curriculos: [...vistos], repetir });
  return { novas: novas.length, matches, semNota, curriculos: novosCvs, falhas, erroVarredura };
}

/** Marca um currículo como já avisado, para a próxima rodada não repetir. */
export function markResumeAsNotified(cfg, nome) {
  const e = lerEstado(cfg);
  if (e.primeira) e.curriculos = co.listResumes(cfg);
  if (!e.curriculos.includes(nome)) e.curriculos.push(nome);
  gravarEstado(cfg, e);
}

async function principal() {
  const [cmd = 'ajuda', arg] = process.argv.slice(2);
  const cfg = config();
  if (cmd === 'doctor') {
    const d = co.diagnostico(cfg);
    const s = (ok, t) => console.log(`${ok ? 'ok   ' : 'falta'}  ${t}`);
    s(d.instalado, `career-ops em ${d.pasta} ${d.versao ? 'v' + d.versao : ''}`);
    s(d.dependencias, 'dependências do career-ops (npm install)');
    s(d.curriculo, 'cv.md'); s(d.perfil, 'config/profile.yml'); s(d.portais, 'portals.yml');
    s(cfg.desktop || cfg.ntfyTopico, 'canal de notificação');
    console.log(`${describeAi(cfg).ligada ? 'ok   ' : 'opção'}  outra IA ${cfg.ia.modelo ? `(${cfg.ia.modelo})` : '(não configurada; veja o README)'}`);
    process.exitCode = d.instalado && d.dependencias && d.curriculo && d.perfil && d.portais ? 0 : 1;
  } else if (cmd === 'rodada') {
    const r = await runDailyScan(cfg);
    if (r.erroVarredura) console.error(r.erroVarredura);
    console.log(`${r.novas} vagas novas, ${r.matches.length} possíveis matches, ${r.curriculos.length} currículos novos.`);
    if (r.semNota) console.log(`${r.semNota} sem nota: confira cv.md e target_roles em config/profile.yml.`);
    r.matches.forEach((m) => console.log(`  ${m.nota.toFixed(1)}  ${m.cargo} · ${m.empresa}\n       ${m.url}`));
    r.falhas.forEach((f) => console.error(f));
    process.exitCode = r.erroVarredura ? 1 : 0;
  } else if (cmd === 'exportar') {
    const json = JSON.stringify({ formato: 'radar-vagas/1', vagas: co.lerPipeline(cfg) }, null, 2);
    if (arg) { writeFileSync(arg, json); console.log(`Exportado para ${arg}.`); } else console.log(json);
  } else if (cmd === 'testar-aviso') {
    console.log(await notify(cfg, { titulo: 'JobPulse', corpo: 'Notificações funcionando.' }));
  } else console.log('Uso: node kit/daily-scan.mjs doctor | rodada | exportar [arquivo.json] | testar-aviso');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal().catch((e) => { console.error(e.message); process.exitCode = 1; });
