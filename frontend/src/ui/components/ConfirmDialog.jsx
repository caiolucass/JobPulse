import { t } from '../../application/i18n.js';
import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';

export function ConfirmDialog() {
  const { question } = useStore();
  if (!question) return null;
  const { title, text, action, answer } = question;
  return (
    <Dialog id="dlgOk" aria-labelledby="okT" aria-describedby="okX" focusOn="okNao" onClose={() => answer(false)}>
      <div className="pilha">
        <h2 id="okT">{t(title)}</h2>
        <p id="okX">{t(text)}</p>
        <div className="linha">
          <button className="perigo" id="okSim" onClick={() => answer(true)}>
            {t(action)}
          </button>
          <button id="okNao" onClick={() => answer(false)}>
            {t('Cancelar')}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
