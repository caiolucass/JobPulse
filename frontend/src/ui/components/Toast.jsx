import { useEffect, useRef } from 'react';
import { toast as showToast } from '../../application/feedback.js';
import { t } from '../../application/i18n.js';
import { setState, useStore } from '../../application/store.js';
import { Icon } from './Icon.jsx';

const DURATION = 6000;
const close = () => setState({ toast: null });

export function Toast() {
  const { toast } = useStore();
  const ref = useRef(null);
  useEffect(() => {
    // Com Desfazer, quem decide a hora de fechar é a pessoa (WCAG 2.2.1).
    if (!toast || toast.undo) return;
    let timer;
    const closeUnlessInUse = () => {
      if (ref.current?.matches(':hover,:focus-within')) timer = setTimeout(closeUnlessInUse, 2000);
      else close();
    };
    timer = setTimeout(closeUnlessInUse, DURATION);
    return () => clearTimeout(timer);
  }, [toast]);

  const undo = async () => {
    close();
    try {
      await toast.undo();
    } catch {
      showToast('Não consegui desfazer.');
    }
  };
  // O elemento fica sempre na página: leitores de tela só anunciam mudanças em algo que já existia.
  return (
    <div id="recado" ref={ref} role="status" className={toast ? '' : 'some'}>
      {toast && <Icon name="check" />}
      <span>{t(toast?.text)}</span>
      {toast?.undo && <button onClick={undo}>{t('Desfazer')}</button>}
      {toast && (
        <button className="icone" aria-label={t('Fechar aviso')} onClick={close}>
          <Icon name="close" />
        </button>
      )}
      {toast && !toast.undo && <span className="recado-barra" aria-hidden="true" />}
    </div>
  );
}
