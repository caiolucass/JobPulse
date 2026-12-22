import * as A from '../acoes.js';
import { useRadar } from '../estado.js';
import { SoLeitor } from '../componentes/basicos.jsx';
import { hora } from '../textos.js';

export function Avisos() {
  const { avisos, vagas, pronto } = useRadar(), l = [...avisos].sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, 100);
  const todos = A.tentar(async () => { await A.lerTodos(); document.getElementById('h-avisos')?.focus(); });
  return <section className="pagina" aria-labelledby="h-avisos">
    <div className="cab"><h1 id="h-avisos" tabIndex={-1}>Avisos</h1>{avisos.some((a) => !a.lido) && <button onClick={todos}>Marcar todos como lidos</button>}</div>
    <ul id="avisos" className="cartoes">{l.map((a) => <li key={a.id} className={'recado-aviso' + (a.lido ? '' : ' novo')}><div><strong>{a.tipo === 'cv' ? 'Novo currículo' : 'Possível match'}</strong>{!a.lido && <SoLeitor>, não lido</SoLeitor>}<p>{a.texto}</p><p className="s">{hora(a.criado)}</p></div>{vagas.some((v) => v.id === a.vagaId) && <a className="btn" href={'#vaga-' + a.vagaId} onClick={() => A.lerAviso(a)}>Ver vaga<SoLeitor>: {a.texto}</SoLeitor></a>}</li>)}
      {!l.length && pronto.avisos && <li className="vazio"><h2>Nenhum aviso ainda</h2><p>Eles aparecem quando chega uma vaga que combina ou quando um currículo fica pronto.</p></li>}</ul>
  </section>;
}
