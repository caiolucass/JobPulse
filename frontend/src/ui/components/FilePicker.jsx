import { useRef, useState } from 'react';
import { t } from '../../application/i18n.js';
import { onFileChosen } from '../fileInput.js';
import { Icon } from './Icon.jsx';
import { hintId } from './basics.jsx';

/** O campo de arquivo do navegador aparece no idioma dele e não aceita estilo. Este é o mesmo campo, com botão próprio. */
export function FilePicker({ id, label, hint, action, accept, onChoose }) {
  const input = useRef(null);
  const [isOver, setIsOver] = useState(false);
  const handleDrop = (event) => {
    event.preventDefault();
    setIsOver(false);
    const [file] = event.dataTransfer.files;
    if (file) onChoose(file);
  };
  const handleDragOver = (event) => {
    event.preventDefault();
    setIsOver(true);
  };
  return (
    <div
      className={'arquivo' + (isOver ? ' sobre' : '')}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
    >
      <Icon name="upload" />
      <div>
        <label className="rotulo" htmlFor={id}>
          {t(label)}
        </label>
        <p className="s" id={hintId(id)}>
          {t(hint)}
        </p>
      </div>
      <input
        ref={input}
        id={id}
        className="so-leitor"
        type="file"
        accept={accept}
        aria-describedby={hintId(id)}
        onChange={onFileChosen(onChoose)}
      />
      {/* O campo acima já recebe foco e nome; este botão é a parte visível dele. */}
      <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => input.current.click()}>
        {t(action)}
      </button>
    </div>
  );
}
