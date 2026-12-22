import { useEffect, useState } from 'react';
import * as A from '../acoes.js';
import { NO_CLAUDE, local, msg, useRadar } from '../estado.js';
import { Campo, Mensagem } from '../componentes/basicos.jsx';
import { SERVICOS, urlDaIA } from '../lib/ia.js';
import { hora } from '../textos.js';

const Bloco = ({ id, titulo, children }) => <section className="bloco" id={id} aria-labelledby={'h-' + id}><h2 id={'h-' + id}>{titulo}</h2>{children}</section>;

function Conta() {
  const { conta: c, levar, ocupado, acessos } = useRadar(), u = c?.usuario, entrou = !!u;
  useEffect(() => { if (entrou) A.verAcessos(); }, [entrou]);
  if (!u) return null;
  return <Bloco id="conta" titulo="Sua conta">
    <p>Você entrou como {u.nome ? u.nome + ', ' : ''}{u.email}.</p>
    <div className="linha"><button disabled={!!ocupado.conta} onClick={A.sincronizarConta}>Sincronizar agora</button>{levar && <button onClick={A.tentar(A.levarConta)}>Trazer o que está só neste aparelho</button>}</div>
      {c.email && <div className="pilha"><h3>E-mail de vagas compatíveis</h3><p className="s">Nos dias úteis de manhã, busca na Gupy pelos cargos do seu perfil e envia o que combina. Se nada combinar, não envia.</p><label className="marca-caixa" htmlFor="emailAvisos"><input id="emailAvisos" type="checkbox" checked={!!c.querEmail} onChange={(e) => A.ligarEmail(e.target.checked)} /> Receber por e-mail</label><div className="linha"><button disabled={!!ocupado.email} onClick={A.testarEmail}>Enviar um teste</button></div></div>}
    {acessos?.length > 0 && <div className="pilha"><h3>Últimos acessos</h3><ul className="itens">{acessos.map((a, i) => <li key={i}>{hora(a.quando)}, {a.aparelho}, com {a.provedor === 'google' ? 'Google' : 'LinkedIn'}</li>)}</ul></div>}
    <div className="linha"><button onClick={A.tentar(A.sair)}>Sair</button><button onClick={A.tentar(A.sairDeTudo)}>Sair de todos os aparelhos</button><button className="perigo" onClick={A.tentar(A.apagarConta)}>Apagar conta</button></div>
    <Mensagem de="conta" id="msgConta" />
  </Bloco>;
}
function Inteligencia() {
  const { cfgIA: g, chaveIA, conta, ocupado } = useRadar(), [f, por] = useState(null);
  const base = { op: NO_CLAUDE ? g.fonte : g.servico, url: g.url ?? SERVICOS[g.servico]?.url ?? '', modelo: g.modelo ?? SERVICOS[g.servico]?.modelo ?? '', chave: chaveIA, lembrar: !!local.ler('chave') }, x = f ?? base;
  const op = NO_CLAUDE ? [['claude', 'Claude'], ['kit', 'Outra IA, pelo kit no computador (Muse e outras)']] : [...(conta?.ia || g.servico === 'conta' ? [['conta', 'IA da sua conta' + (conta?.ia ? ` (${conta.ia.modelo})` : '')]] : []), ...Object.entries(SERVICOS).map(([k, s]) => [k, s.nome])];
  const muda = (y) => { por({ ...x, ...y }); msg('ia', ''); }, s = SERVICOS[x.op];
  const cfg = () => NO_CLAUDE ? { fonte: x.op } : x.op === 'conta' ? { fonte: 'servico', servico: 'conta' } : { fonte: 'servico', servico: x.op, nome: s.nome, url: urlDaIA(x.url), modelo: x.modelo.trim() };
  return <Bloco id="ia" titulo="Inteligência artificial"><p>Escolha quem analisa as vagas e escreve os textos. Seu currículo e a vaga são enviados para essa IA.</p>
    <form id="fIA" className="pilha" onSubmit={(e) => { e.preventDefault(); A.salvarIA(cfg(), x.chave.trim(), x.lembrar); }}>
      <Campo id="iaFonte" rotulo="Usar"><select id="iaFonte" value={x.op} onChange={(e) => { const n = SERVICOS[e.target.value]; muda({ op: e.target.value, url: n?.url ?? '', modelo: n?.modelo ?? '', chave: '' }); }}>{op.map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></Campo>
      {!NO_CLAUDE && s && <><p className="s">{s.ajuda}</p><div className="dois"><Campo id="iaUrl" rotulo="Endereço da API"><input id="iaUrl" type="url" placeholder="https://" autoComplete="off" spellCheck={false} value={x.url} onChange={(e) => muda({ url: e.target.value })} /></Campo><Campo id="iaModelo" rotulo="Modelo"><input id="iaModelo" autoComplete="off" spellCheck={false} value={x.modelo} onChange={(e) => muda({ modelo: e.target.value })} /></Campo></div>
        <Campo id="iaChave" rotulo="Chave da API" dica="Fica só neste aparelho e vai apenas para o endereço acima. Use uma chave com limite de gasto."><input id="iaChave" type="password" autoComplete="off" aria-describedby="d-iaChave" value={x.chave} onChange={(e) => muda({ chave: e.target.value })} /></Campo>
        <label className="marca-caixa" htmlFor="iaLembrar"><input id="iaLembrar" type="checkbox" checked={x.lembrar} onChange={(e) => muda({ lembrar: e.target.checked })} /> Lembrar a chave neste aparelho</label></>}
      {x.op === 'conta' && <p className="s">A chave fica no servidor. Funciona com qualquer serviço, mesmo os que não aceitam chamadas do navegador.</p>}
      {x.op === 'kit' && <p className="s">A chave fica no arquivo <code>.env</code> da pasta radar-vagas, no computador. O README do projeto mostra como preencher, com o exemplo do Muse.</p>}
      <div className="linha"><button className="p">Salvar</button><button type="button" id="bTestarIA" disabled={!!ocupado.ia} onClick={() => A.testarIA(cfg(), x.chave.trim())}>Testar</button></div><Mensagem de="ia" id="msgIA" /></form>
  </Bloco>;
}
function CareerOps() {
  const { kitSt, perm, ocupado: o } = useRadar(), [termo, porTermo] = useState(''), [modo, porModo] = useState('');
  return <Bloco id="kit" titulo="career-ops no computador"><p className="s" role="status">{kitSt}</p><div className="linha"><button id="bSinc" disabled={!!o.kit} onClick={A.sincronizarKit}>Sincronizar</button><button disabled={!!o.kit} onClick={A.varrer}>Varrer portais</button>{perm && <button onClick={A.permissoes}>Permissões do app</button>}</div><Mensagem de="co" id="msgCo" />
    <form className="pilha" onSubmit={(e) => { e.preventDefault(); A.buscarGupy(termo, modo); }}><h3>Buscar na Gupy</h3><div className="linha"><Campo id="termo" rotulo="Cargo" className="cresce"><input id="termo" placeholder="java sênior" required value={termo} onChange={(e) => porTermo(e.target.value)} /></Campo><Campo id="modo" rotulo="Modelo"><select id="modo" value={modo} onChange={(e) => porModo(e.target.value)}><option value="">Qualquer</option><option value="remote">Remoto</option><option value="hybrid">Híbrido</option><option value="on-site">Presencial</option></select></Campo><button disabled={!!o.gupy}>Buscar</button></div><Mensagem de="gupy" id="msgGupy" /></form></Bloco>;
}
export function Ajustes() {
  const { inst: i, texto, conta } = useRadar();
  const onde = NO_CLAUDE ? 'Ficam na sua conta Claude e aparecem em todos os aparelhos. Quem você convidar para este app também vê o seu currículo.' : conta?.usuario ? 'Ficam na sua conta e em cada aparelho em que você entrou. Sair apaga a cópia deste aparelho.' : 'Ficam só neste aparelho. Para levar a outro, baixe uma cópia aqui e importe lá. Apagar os dados do navegador apaga tudo.';
  return <section className="pagina" aria-labelledby="h-ajustes">
    <h1 id="h-ajustes" tabIndex={-1}>Ajustes</h1>
    {!NO_CLAUDE && <Conta />}
    <Bloco id="inst" titulo="Instalar e receber avisos"><p>{i.t}</p>{(i.inst || i.not) && <div className="linha">{i.inst && <button className="p" onClick={A.instalar}>Instalar</button>}{i.not && <button className="p" onClick={A.ligarNotificacoes}>Ligar notificações</button>}</div>}<Mensagem de="inst" id="msgInst" /></Bloco>
    <Inteligencia />
    {NO_CLAUDE && <CareerOps />}
    <Bloco id="tela" titulo="Leitura"><Campo id="tamanho" rotulo="Tamanho do texto" className="estreito"><select id="tamanho" value={texto} onChange={(e) => A.tamanhoTexto(e.target.value)}><option value="">Padrão</option><option value="g">Grande</option><option value="gg">Muito grande</option></select></Campo></Bloco>
    <Bloco id="dados" titulo="Seus dados"><p>{onde}</p><div className="linha"><button id="bExportar" onClick={A.exportar}>Baixar cópia</button><button onClick={A.copiarTudo}>Copiar como texto</button></div><Campo id="arquivo" rotulo="Importar arquivo" dica={<>Uma cópia baixada daqui, o <code>pipeline.md</code> do career-ops ou o JSON do kit. Nada do que já existe é apagado.</>}><input id="arquivo" type="file" accept=".json,.md,.txt" aria-describedby="d-arquivo" onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f) A.importarArquivo(f); }} /></Campo><Mensagem de="dados" id="msgDados" /></Bloco>
  </section>;
}
