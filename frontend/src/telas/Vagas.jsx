import * as A from '../acoes.js';
import { NO_CLAUDE, por, useRadar } from '../estado.js';
import { ETAPAS } from '../lib/util.js';
import { Icone, Mensagem } from '../componentes/basicos.jsx';
import { dia, plural, virg } from '../textos.js';
import { Detalhe } from './Detalhe.jsx';

function Cartao({ v, k, atual }) {
  const n = A.nota(v), bom = n >= 4 || (n == null && k.match);
  return <li><a className="cartao" id={'l-' + v.id} href={'#vaga-' + v.id} aria-current={atual || undefined}><span className="tx"><strong>{v.cargo}</strong><span>{v.empresa}</span><span className="s">{[v.local, v.fonte, dia(v.publicada)].filter(Boolean).join(' · ')}</span></span><span className={'selo' + (bom ? ' m' : '')}>{n != null ? <><b>{virg(n)}</b><span>nota de 5</span></> : <><b>{k.comuns.length}</b><span>em comum</span></>}</span></a></li>;
}
function Vazio({ tem }) {
  const { conta } = useRadar();
  if (tem) return <li className="vazio"><h2>Nenhuma vaga aqui</h2><p>Mude a etapa ou a busca para ver as outras.</p><button onClick={() => por({ filtro: '', busca: '' })}>Ver todas</button></li>;
  return <li className="vazio"><h2>Seu radar está vazio</h2><p>{NO_CLAUDE ? 'Busque vagas novas, adicione uma pelo link ou cole um alerta do LinkedIn.' : conta?.usuario ? 'Preencha os cargos em Currículo e toque em Buscar novas, ou adicione uma pelo link.' : 'Adicione uma vaga pelo link, cole um alerta do LinkedIn ou importe uma cópia em Ajustes.'}</p><button className="p" onClick={() => A.abrirForm()}>Adicionar vaga</button></li>;
}
export function Vagas() {
  const s = useRadar(), l = A.visiveis(), n = (k) => s.vagas.filter((v) => v.status === k).length, busca = NO_CLAUDE || !!s.conta?.usuario;
  const etapas = [['', 'Todas', s.vagas.length - n('arquivada')], ...ETAPAS.map(([k, , r]) => [k, r, n(k)])];
  return <section id="v-vagas" aria-labelledby="h-vagas">
    <div className="lado">
      <div className="cab"><h1 id="h-vagas" tabIndex={-1}>Vagas</h1><div className="acoes">{busca && <button className="p" id="bBuscar" disabled={!!s.ocupado.busca} onClick={A.buscarNovas}>Buscar novas</button>}<button id="bNova" className={busca ? '' : 'p'} onClick={() => A.abrirForm()}>Adicionar</button></div></div>
      <Mensagem de="busca" id="msgBusca" />
      <div className="campo-busca"><Icone nome="busca" /><label className="so-leitor" htmlFor="busca">Buscar cargo, empresa ou tecnologia</label><input id="busca" type="search" placeholder="Cargo, empresa ou tecnologia" autoComplete="off" value={s.busca} onChange={(e) => por({ busca: e.target.value })} /></div>
      <div id="funil" role="group" aria-label="Filtrar por etapa">{etapas.map(([k, r, q]) => <button key={k} aria-pressed={s.filtro === k} onClick={() => por({ filtro: k })}>{r} <b>{q}</b></button>)}</div>
      <div className="linha entre"><p id="conta-vagas" className="s" role="status">{s.pronto.vagas && l.length ? plural(l.length, 'vaga', 'vagas') : ''}</p><label className="ordem" htmlFor="ordem"><span className="s">Ordenar</span><select id="ordem" value={s.ordem} onChange={(e) => por({ ordem: e.target.value })}><option value="match">Mais combinam</option><option value="data">Mais recentes</option></select></label></div>
      <ul id="lista" className="cartoes">{l.length ? l.map(({ v, k }) => <Cartao key={v.id} v={v} k={k} atual={s.sel === v.id} />) : s.pronto.vagas && <Vazio tem={s.vagas.length > 0} />}</ul>
    </div>
    <Detalhe />
  </section>;
}
