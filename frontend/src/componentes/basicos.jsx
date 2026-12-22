import { createElement, Fragment } from 'react';
import { useRadar } from '../estado.js';

const DESENHO = {
  vagas: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12l6-6" /></>,
  curriculo: <><path d="M6 3h8l4 4v14H6z" /><path d="M9 12h6M9 16h6M9 8h2" /></>,
  avisos: <><path d="M6 17V11a6 6 0 0112 0v6l1.5 2h-15z" /><path d="M10 21h4" /></>,
  ajustes: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  volta: <path d="M15 5l-7 7 7 7" />, busca: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></>, fecha: <path d="M6 6l12 12M18 6L6 18" />,
};
export const Icone = ({ nome }) => <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24">{DESENHO[nome]}</svg>;
export const SoLeitor = ({ children }) => <span className="so-leitor">{children}</span>;
export const Mensagem = ({ de, id, className = 'msg' }) => { const m = useRadar().msg[de]; return <p id={id} className={className + (m?.ruim ? ' ruim' : '')} role="status">{m?.t}</p>; };
export const Aviso = ({ children, acao }) => <div className="aviso"><span>{children}</span>{acao}</div>;
export const Campo = ({ id, rotulo, dica, className = '', children }) => <div className={'campo ' + className}><label htmlFor={id}>{rotulo}</label>{dica && <p className="s" id={'d-' + id}>{dica}</p>}{children}</div>;
/** No celular o título da vaga é o h1 da tela: os de dentro sobem um nível para quem usa leitor de tela. */
export function Titulo({ n, children }) { const { largo } = useRadar(); return createElement('h' + n, largo ? null : { 'aria-level': n - 1 }, children); }

const enfase = (t) => t.split(/(\*\*.+?\*\*|(?<!\w)\*[^*]+\*(?!\w))/).map((p, i) => <Fragment key={i}>{/^\*\*.+\*\*$/.test(p) ? <strong>{p.slice(2, -2)}</strong> : /^\*[^*]+\*$/.test(p) ? <em>{p.slice(1, -1)}</em> : p}</Fragment>);
/** Markdown mínimo, em elementos do React: texto de fora nunca vira HTML, e links não são criados. */
export function Markdown({ texto }) {
  const out = []; let ul = null;
  String(texto ?? '').split('\n').forEach((l, i) => {
    const b = /^\s*[-*•] (.*)/.exec(l);
    if (b) { if (!ul) out.push(ul = { ul: [], i }); ul.ul.push(<li key={i}>{enfase(b[1])}</li>); return; }
    ul = null; const c = /^(#{1,3}) (.*)/.exec(l);
    if (c) out.push(<Titulo key={i} n={c[1].length + 2}>{enfase(c[2])}</Titulo>); else if (l.trim() && !/^-{3,}$/.test(l.trim())) out.push(<p key={i}>{enfase(l)}</p>);
  });
  return out.map((x) => x.ul ? <ul key={x.i}>{x.ul}</ul> : x);
}
