import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * showModal prende o foco no diálogo e o devolve a quem abriu.
 * Vai direto no body: aberto pela barra, herdava o estilo dos ícones dela.
 */
export function Dialog({ onClose, focusOn, children, ...props }) {
  const ref = useRef(null);
  // useLayoutEffect: fecha antes de sair da página, senão o foco se perde.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    if (focusOn) document.getElementById(focusOn)?.focus();
    return () => dialog.close();
  }, [focusOn]);
  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };
  return createPortal(
    <dialog ref={ref} onCancel={handleCancel} {...props}>
      {children}
    </dialog>,
    document.body,
  );
}
