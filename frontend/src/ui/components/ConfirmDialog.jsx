import { useStore } from '../../application/store.js';
import { Dialog } from './Dialog.jsx';

export function ConfirmDialog() {
  const { question } = useStore();
  if (!question) return null;
  const { title, text, action, answer } = question;
  return (
    <Dialog id="dlgOk" aria-labelledby="okT" aria-describedby="okX" focusOn="okNao" onClose={() => answer(false)}>
      <div className="pilha">
        <h2 id="okT">{title}</h2>
        <p id="okX">{text}</p>
        <div className="linha">
          <button className="perigo" id="okSim" onClick={() => answer(true)}>
            {action}
          </button>
          <button id="okNao" onClick={() => answer(false)}>
            Cancelar
          </button>
        </div>
      </div>
    </Dialog>
  );
}
