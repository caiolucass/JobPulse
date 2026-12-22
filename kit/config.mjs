import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** Lê o ambiente e o .env. O que já está definido no ambiente vence. */
export function config(env = process.env, envFile = join(ROOT, '.env')) {
  if (env === process.env && existsSync(envFile)) process.loadEnvFile(envFile);
  const e = env;
  const num = (v, padrao) => (Number.isFinite(Number(v)) && v !== undefined && v !== '' ? Number(v) : padrao);
  const home = e.CAREER_OPS_HOME ? resolve(e.CAREER_OPS_HOME) : resolve(ROOT, '..', 'career-ops');
  return {
    home,
    dados: resolverDados(home, e),
    notaMinima: num(e.RADAR_NOTA_MINIMA, 4),
    dias: num(e.RADAR_DIAS, 7),
    ntfyTopico: e.RADAR_NTFY_TOPICO || '',
    ntfyServidor: /^https:\/\//.test(e.RADAR_NTFY_SERVIDOR || '') ? e.RADAR_NTFY_SERVIDOR.replace(/\/+$/, '') : 'https://ntfy.sh',
    ia: { url: e.RADAR_IA_URL || '', modelo: e.RADAR_IA_MODELO || '', chave: e.RADAR_IA_CHAVE || '' },
    desktop: e.RADAR_DESKTOP !== '0',
    estado: e.RADAR_ESTADO || join(ROOT, '.radar', 'estado.json'),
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
