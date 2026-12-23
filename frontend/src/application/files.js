// Salvar arquivo e copiar texto, no navegador ou dentro do Claude.
import { celebrate, toast } from './feedback.js';
import { t } from './i18n.js';
import { runtime } from './runtime.js';
import { IS_CLAUDE } from './store.js';

function downloadInBrowser(name, data, type) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
}

/** Devolve false quando a pessoa recusa o download. */
export async function saveFile(name, data, type = 'application/json') {
  if (!IS_CLAUDE) {
    downloadInBrowser(name, data, type);
    return true;
  }
  if (!runtime.downloads) throw { code: 'server_unavailable' };
  try {
    await runtime.downloads.save({ filename: name, data });
    return true;
  } catch (error) {
    if (error?.code === 'declined') return false;
    throw error;
  }
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('Copiado.'));
    celebrate('copied');
  } catch {
    toast(t('O navegador bloqueou a cópia. Selecione o texto e copie.'));
  }
}
