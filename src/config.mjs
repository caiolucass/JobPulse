import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Lê KEY=valor de um .env. Variáveis já definidas no ambiente vencem. */
export function lerEnv(texto) {
  const out = {};
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^(["'])(.*)\1$/, '$2');
  }
  return out;
}

export function config(env = process.env, arquivo = join(RAIZ, '.env')) {
  const e = { ...(existsSync(arquivo) ? lerEnv(readFileSync(arquivo, 'utf8')) : {}), ...env };
  const num = (v, padrao) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : padrao);
  const home = e.CAREER_OPS_HOME ? resolve(e.CAREER_OPS_HOME) : resolve(RAIZ, '..', 'career-ops');
  return {
    home,
    dados: resolverDados(home, e),
    notaMinima: num(e.RADAR_NOTA_MINIMA, 4),
    dias: num(e.RADAR_DIAS, 7),
    ntfyTopico: e.RADAR_NTFY_TOPICO || '',
    ntfyServidor: /^https:\/\//.test(e.RADAR_NTFY_SERVIDOR || '') ? e.RADAR_NTFY_SERVIDOR.replace(/\/+$/, '') : 'https://ntfy.sh',
    ia: { url: e.RADAR_IA_URL || '', modelo: e.RADAR_IA_MODELO || '', chave: e.RADAR_IA_CHAVE || '' },
    desktop: e.RADAR_DESKTOP !== '0',
    estado: e.RADAR_ESTADO || join(RAIZ, '.radar', 'estado.json'),
  };
}

/** Mesma precedência do path-resolver do career-ops: variável, marcador, checkout. */
function resolverDados(home, e) {
  const v = e.CAREER_OPS_ROOT || e.CAREER_OPS_DATA_DIR;
  if (v) return resolve(home, v);
  const marcador = join(home, '.career-ops-data');
  const alvo = existsSync(marcador) ? readFileSync(marcador, 'utf8').trim() : '';
  return alvo ? resolve(home, alvo) : home;
}
