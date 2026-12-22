import { useEffect, useRef } from 'react';
import { fecharForm, mudarForm, recado, salvarForm } from '../acoes.js';
import { por, useRadar } from '../estado.js';
import { Campo, Icone } from './basicos.jsx';

function Dialogo({ aoFechar, foco, children, ...p }) {
  const r = useRef(null);
  // showModal prende o foco no diálogo e o devolve a quem abriu.
  useEffect(() => { const d = r.current; if (!d.open) d.showModal(); if (foco) document.getElementById(foco)?.focus(); return () => d.close(); }, [foco]);
  return <dialog ref={r} onCancel={(e) => { e.preventDefault(); aoFechar(); }} {...p}>{children}</dialog>;
}
export function Pergunta() {
  const { pergunta: q } = useRadar();
  return q && <Dialogo id="dlgOk" aria-labelledby="okT" aria-describedby="okX" foco="okNao" aoFechar={() => q.responder(false)}><div className="pilha"><h2 id="okT">{q.titulo}</h2><p id="okX">{q.texto}</p><div className="linha"><button className="perigo" id="okSim" onClick={() => q.responder(true)}>{q.sim}</button><button id="okNao" onClick={() => q.responder(false)}>Cancelar</button></div></div></Dialogo>;
}
export function FormVaga() {
  const { form: f } = useRadar(), aberto = !!f, erro = f?.erro;
  useEffect(() => { if (aberto) document.getElementById(document.getElementById('fUrl')?.readOnly ? 'fDesc' : 'fUrl')?.focus(); }, [aberto]);
  useEffect(() => { if (erro?.campo) document.getElementById(erro.campo)?.focus(); }, [erro]);
  if (!f) return null;
  const lig = (k) => ({ value: f[k], onChange: (e) => mudarForm({ [k]: e.target.value }) });
  return <Dialogo id="dlg" aria-labelledby="dlgT" aoFechar={fecharForm}><form id="fVaga" className="pilha" noValidate onSubmit={(e) => { e.preventDefault(); salvarForm(); }}>
    <div className="cab"><h2 id="dlgT">{f.id ? 'Editar vaga' : 'Adicionar vaga'}</h2><button type="button" className="icone" aria-label="Fechar" onClick={fecharForm}><Icone nome="fecha" /></button></div>
    {!f.id && <div role="group" aria-label="Como adicionar" className="segmento">{[['uma', 'Uma vaga'], ['alerta', 'Alerta do LinkedIn']].map(([m, r]) => <button key={m} type="button" aria-pressed={f.modo === m} onClick={() => mudarForm({ modo: m, erro: null })}>{r}</button>)}</div>}
    {f.modo === 'uma' ? <><Campo id="fUrl" rotulo="Link da vaga"><input id="fUrl" type="url" placeholder="https://" autoComplete="off" readOnly={!!f.id} {...lig('url')} /></Campo>
      <div className="dois"><Campo id="fCargo" rotulo="Cargo"><input id="fCargo" autoComplete="off" {...lig('cargo')} /></Campo><Campo id="fEmpresa" rotulo="Empresa"><input id="fEmpresa" autoComplete="off" {...lig('empresa')} /></Campo></div>
      <Campo id="fLocal" rotulo="Local e modelo de trabalho"><input id="fLocal" autoComplete="off" {...lig('local')} /></Campo>
      <Campo id="fDesc" rotulo="Descrição completa" dica="Copie do anúncio. Sem ela, a análise fica superficial."><textarea id="fDesc" rows="7" aria-describedby="d-fDesc" {...lig('descricao')} /></Campo></>
      : <Campo id="fTexto" rotulo="Texto do alerta" dica="Abra o e-mail de alerta de vagas, selecione tudo, copie e cole aqui."><textarea id="fTexto" rows="10" aria-describedby="d-fTexto" {...lig('texto')} /></Campo>}
    <p id="msgVaga" className="erro" role="alert">{erro?.t}</p><div className="linha"><button className="p">Salvar</button><button type="button" onClick={fecharForm}>Cancelar</button></div></form></Dialogo>;
}
export function Recado() {
  const { recado: r } = useRadar(), el = useRef(null);
  useEffect(() => { if (!r) return; let t; const some = () => { if (el.current?.matches(':hover,:focus-within')) t = setTimeout(some, 2000); else por({ recado: null }); }; t = setTimeout(some, r.desfazer ? 10000 : 5000); return () => clearTimeout(t); }, [r]);
  const desfazer = async () => { const f = r.desfazer; por({ recado: null }); try { await f(); } catch { recado('Não consegui desfazer.'); } };
  // O elemento fica sempre na página: leitores de tela só anunciam mudanças em algo que já existia.
  return <div id="recado" ref={el} role="status" className={r ? '' : 'some'}><span>{r?.texto}</span>{r?.desfazer && <button onClick={desfazer}>Desfazer</button>}</div>;
}
