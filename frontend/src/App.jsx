import { useEffect, useRef } from 'react';
import { FormVaga, Pergunta, Recado } from './componentes/dialogos.jsx';
import { Icone, SoLeitor } from './componentes/basicos.jsx';
import { useRadar } from './estado.js';
import { Ajustes } from './telas/Ajustes.jsx';
import { Avisos } from './telas/Avisos.jsx';
import { Curriculo } from './telas/Curriculo.jsx';
import { Entrar } from './telas/Entrar.jsx';
import { Vagas } from './telas/Vagas.jsx';

const MENU = [['vagas', 'Vagas', Vagas], ['curriculo', 'Currículo', Curriculo], ['avisos', 'Avisos', Avisos], ['ajustes', 'Ajustes', Ajustes]];

/** Quem usa teclado ou leitor de tela precisa cair no lugar certo quando a tela muda. */
function useFoco({ tela, sel, largo }) {
  const antes = useRef(null);
  useEffect(() => {
    const a = antes.current; antes.current = { tela, sel };
    if (!a || (a.tela === tela && (a.sel === sel || largo))) return;
    const volta = !largo && tela === 'vagas' && a.sel && !sel && document.getElementById('l-' + a.sel);
    if (volta) return volta.focus();
    scrollTo(0, 0); document.getElementById(!largo && tela === 'vagas' && sel ? 'tituloVaga' : 'h-' + tela)?.focus({ preventScroll: true });
  }, [tela, sel, largo]);
}
export function App() {
  const s = useRadar(), n = s.avisos.filter((a) => !a.lido).length, [, nome, Tela] = MENU.find(([k]) => k === s.tela);
  useFoco(s);
  const porta = s.porta;
  useEffect(() => { document.title = (s.tela === 'vagas' ? '' : nome + ' · ') + 'Radar de vagas'; }, [s.tela, nome]);
  if (porta) return <><Entrar /><Pergunta /><Recado /></>;
  return <>
    <a className="pular" href="#conteudo" onClick={(e) => { e.preventDefault(); document.getElementById('conteudo').focus(); }}>Pular para o conteúdo</a>
    <header className="barra"><p className="marca"><Icone nome="vagas" />Radar de vagas</p><nav aria-label="Principal"><ul>{MENU.map(([k, r]) => <li key={k}><a href={'#' + k} aria-current={s.tela === k ? 'page' : undefined}><Icone nome={k} /><span>{r}</span>{k === 'avisos' && n > 0 && <b>{n}<SoLeitor> não lidos</SoLeitor></b>}</a></li>)}</ul></nav></header>
    <main id="conteudo" tabIndex={-1}><p id="estado" role="status">{s.estado}</p><Tela /></main>
    <FormVaga /><Pergunta /><Recado />
  </>;
}
