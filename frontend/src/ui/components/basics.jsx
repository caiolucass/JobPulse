import { createElement } from 'react';
import { useStore } from '../../application/store.js';

export const ScreenReaderText = ({ children }) => <span className="so-leitor">{children}</span>;

/** Mensagem ligada a um lugar do app; leitores de tela a anunciam quando muda. */
export function Message({ place, id, className = 'msg' }) {
  const message = useStore().messages[place];
  return (
    <p id={id} className={className + (message?.isError ? ' ruim' : '')} role="status">
      {message?.text}
    </p>
  );
}

export const Notice = ({ children, action }) => (
  <div className="aviso">
    <span>{children}</span>
    {action}
  </div>
);

export const hintId = (id) => 'd-' + id;
export const Field = ({ id, label, hint, className = '', children }) => (
  <div className={'campo ' + className}>
    <label htmlFor={id}>{label}</label>
    {hint && (
      <p className="s" id={hintId(id)}>
        {hint}
      </p>
    )}
    {children}
  </div>
);

/** No celular o título da vaga é o h1 da tela: os de dentro sobem um nível para quem usa leitor de tela. */
export function Heading({ level, children }) {
  const { isWide } = useStore();
  return createElement('h' + level, isWide ? null : { 'aria-level': level - 1 }, children);
}

export const Panel = ({ id, title, children }) => (
  <section className="bloco" id={id} aria-labelledby={'h-' + id}>
    <h2 id={'h-' + id}>{title}</h2>
    {children}
  </section>
);
