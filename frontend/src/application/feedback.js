// Como o app conversa com a pessoa: mensagem no lugar, aviso rápido, confirmação e botão ocupado.
import { describeError } from './errors.js';
import { t } from './i18n.js';
import { getState, setEntry, setState } from './store.js';

export const showMessage = (place, text) => setEntry('messages', place, { text, isError: false });
export const showError = (place, text) => setEntry('messages', place, { text, isError: true });
/** Aviso que pede ação, sem ser erro nem sucesso (ex.: alterações não salvas). */
export const showWarning = (place, text) => setEntry('messages', place, { text, isWarning: true });

/** kind: uma chave de SCENES, em Celebration.jsx. Só enfeite: quem informa é o aviso rápido, que vem junto. */
export const celebrate = (kind, label) => setState({ celebration: { kind, label, id: crypto.randomUUID() } });

export const toast = (text, undo) => setState({ toast: { text, undo } });

/** Resolve com true ou false. */
export const confirm = (title, text, action) =>
  new Promise((resolve) => {
    const answer = (value) => {
      setState({ question: null });
      resolve(value);
    };
    setState({ question: { title, text, action, answer } });
  });

/** Para botões: qualquer falha vira aviso, nunca silêncio. */
export const guarded =
  (action) =>
  async (...args) => {
    try {
      return await action(...args);
    } catch (error) {
      toast(describeError(error));
    }
  };

/** Marca o botão como ocupado e ignora um segundo toque enquanto a ação roda. */
export async function whileBusy(name, action) {
  if (getState().busy[name]) return;
  setEntry('busy', name, true);
  try {
    await action();
  } finally {
    setEntry('busy', name, undefined);
  }
}

export const plural = (count, one, many) => `${count} ${t(count === 1 ? one : many)}`;
