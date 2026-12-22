import { VOLTA } from '../acoes.js';
import { useRadar } from '../estado.js';
import { Icone } from '../componentes/basicos.jsx';

/** Porta do app. O login é do Google ou do LinkedIn: este app nunca vê nem guarda senha. */
export function Entrar() {
  const { conta: c, aviso } = useRadar(), nada = c && !c.semRede && !c.google && !c.linkedin;
  return <main id="conteudo" className="porta" tabIndex={-1}>
    <p className="marca"><Icone nome="vagas" />Radar de vagas</p>
    <h1>Entre para ver suas vagas</h1>
    <p>Use a mesma conta no celular e no computador. Só e-mails liberados por quem administra o app conseguem entrar.</p>
    {(aviso || c?.venceu) && <p className="msg ruim" role="alert">{aviso || VOLTA.venceu}</p>}
    {c?.semRede && <><p className="msg ruim" role="alert">O servidor não respondeu. Confira a internet e tente de novo.</p><button className="p" onClick={() => location.reload()}>Tentar de novo</button></>}
    {nada && <p className="msg ruim" role="alert">O login ainda não foi configurado no servidor. O passo a passo está no README do projeto.</p>}
    {c?.google && <a className="btn p" href="/api/entrar/google">Entrar com Google</a>}
    {c?.linkedin && <a className="btn" href="/api/entrar/linkedin">Entrar com LinkedIn</a>}
    <p className="s">Não pedimos nem guardamos senha. Do Google ou do LinkedIn, recebemos só seu nome e seu e-mail.</p>
  </main>;
}
