import { useEffect, useRef } from 'react';

/** showModal prende o foco no diálogo e o devolve a quem abriu. */
export function Dialog({ onClose, focusOn, children, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    if (focusOn) document.getElementById(focusOn)?.focus();
    return () => dialog.close();
  }, [focusOn]);
  const handleCancel = (event) => {
    event.preventDefault();
    onClose();
  };
  return (
    <dialog ref={ref} onCancel={handleCancel} {...props}>
      {children}
    </dialog>
  );
}
