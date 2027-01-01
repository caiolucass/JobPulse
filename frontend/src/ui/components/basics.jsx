import { createElement } from 'react';
import { t } from '../../application/i18n.js';
import { useStore } from '../../application/store.js';

// Texto de interface recebido por prop (rótulo, dica, título, mensagem) passa por t() aqui,
// em quem mostra: quem chama pode passar o PT-BR, que é a chave da tradução.
export const ScreenReaderText = ({ children }) => <span className="so-leitor">{children}</span>;

/** Mensagem ligada a um lugar do app; leitores de tela a anunciam quando muda. */
export function Message({ place, id, className = 'msg' }) {
  const message = useStore().messages[place];
  return (
    <p
      id={id}
      className={className + (message?.isError ? ' ruim' : message?.isWarning ? ' atencao' : '')}
      role="status"
    >
      {t(message?.text)}
    </p>
  );
}

export const Notice = ({ children, action, isError }) => (
  <div className={'aviso' + (isError ? ' ruim' : '')}>
    <span>{children}</span>
    {action}
  </div>
);

export const hintId = (id) => 'd-' + id;
export const Field = ({ id, label, hint, className = '', children }) => (
  <div className={'campo ' + className}>
    <label htmlFor={id}>{t(label)}</label>
    {hint && (
      <p className="s" id={hintId(id)}>
        {t(hint)}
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
    <h2 id={'h-' + id} tabIndex={-1}>
      {t(title)}
    </h2>
    {children}
  </section>
);
