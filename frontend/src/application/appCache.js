// Cópia dos arquivos do app guardada no aparelho para abrir rápido e sem internet.
import { showError, showMessage, whileBusy } from './feedback.js';

const PLACE = 'cache';

/** Apaga só arquivos do app: vagas, currículos e sessão continuam. */
export const refreshAppFiles = () =>
  whileBusy(PLACE, async () => {
    if (!navigator.onLine) return showError(PLACE, 'Sem internet agora. Conecte e tente de novo.');
    try {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => name.startsWith('radar-')).map((name) => caches.delete(name)));
      const registration = await navigator.serviceWorker?.getRegistration();
      await registration?.unregister();
      showMessage(PLACE, 'Cache limpo. Recarregando…');
      location.reload();
    } catch {
      showError(PLACE, 'Este navegador não deixou limpar o cache.');
    }
  });
