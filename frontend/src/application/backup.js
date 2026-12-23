// Cópia de segurança: baixar, copiar e importar.
import { parseBackup } from '../domain/documents.js';
import { parsePipeline } from '../domain/importers.js';
import { nowIso } from '../domain/text.js';
import { describeError } from './errors.js';
import { copyText, saveFile } from './files.js';
import { plural, showError, showMessage } from './feedback.js';
import { t } from './i18n.js';
import { addJobs } from './jobs.js';
import { documentAt } from './runtime.js';
import { getState } from './store.js';

const PLACE = 'backup';
const MAX_FILE_BYTES = 30e6;
const COLLECTIONS = ['vagas', 'curriculos', 'candidaturas', 'avisos'];

const byId = (items) => Object.fromEntries(items.map(({ id, ...data }) => [id, data]));

function collectionsById() {
  const { jobs, resumes, applications, alerts } = getState();
  return {
    vagas: byId(jobs),
    curriculos: byId(resumes),
    candidaturas: byId(Object.values(applications)),
    avisos: byId(alerts),
  };
}
const createBackup = () =>
  JSON.stringify(
    { formato: 'radar-vagas/copia-1', criada: nowIso(), perfil: getState().profile, ...collectionsById() },
    null,
    1,
  );

export async function downloadBackup() {
  try {
    const saved = await saveFile(`jobpulse-${nowIso().slice(0, 10)}.json`, createBackup());
    if (saved) showMessage(PLACE, t('Cópia baixada. Ela tem seu currículo: guarde em lugar seguro.'));
  } catch {
    showError(PLACE, t('Não consegui baixar aqui. Use Copiar como texto.'));
  }
}
export const copyBackup = () => copyText(createBackup());

/** Só acrescenta: nada do que já existe é trocado. */
async function restore(backup) {
  const { loaded, profile } = getState();
  if (![...COLLECTIONS, 'perfil'].every((name) => loaded[name])) throw { code: 'not_loaded' };
  const existing = collectionsById();
  const missing = COLLECTIONS.flatMap((name) =>
    backup[name].filter(([id]) => !existing[name][id]).map(([id, data]) => [`${name}/${id}`, data]),
  );
  for (const [path, data] of missing) await documentAt(path).set(data);
  const text = plural(missing.length, 'item importado', 'itens importados') + '.';
  if (!backup.perfil?.cv || profile.cv) return text;
  await documentAt('config/perfil').set(backup.perfil);
  return text + ' ' + t('Seu currículo base também veio.');
}

async function importText(text) {
  const isJson = /^\s*[{[]/.test(text);
  if (!isJson) return (await addJobs(parsePipeline(text))).text;
  const backup = parseBackup(text);
  if (backup) return restore(backup);
  const content = JSON.parse(text);
  return (await addJobs(Array.isArray(content) ? content : content.vagas || [])).text;
}

export async function importFile(file) {
  try {
    if (file.size > MAX_FILE_BYTES) throw { code: 'tool_error', message: t('Arquivo grande demais.') };
    showMessage(PLACE, t('Importando…'));
    showMessage(PLACE, await importText(await file.text()));
  } catch (error) {
    showError(PLACE, error instanceof SyntaxError ? t('Não consegui ler esse arquivo.') : describeError(error));
  }
}
