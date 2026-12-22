import { useEffect, useRef } from 'react';
import * as A from '../acoes.js';
import { NO_CLAUDE, por, useRadar } from '../estado.js';
import { Aviso, Campo, Icone, Markdown, Mensagem, SoLeitor, Titulo } from '../componentes/basicos.jsx';
import { ETAPAS } from '../lib/util.js';
import { dia, hora, virg } from '../textos.js';

const ABAS = [['analise', 'Análise'], ['cv', 'Currículo'], ['kit', 'Candidatura'], ['vaga', 'Vaga']];
const SITUACAO = { atende: 'Atende', parcial: 'Parcial', falta: 'Falta' };
const Itens = ({ l }) => <ul className="itens">{l.map((x, i) => <li key={i}>{x}</li>)}</ul>;

/** O que impede de usar a IA agora, com o caminho para resolver. */
function Pendencias({ v }) {
  const s = useRadar();
  return <>{s.falha[v.id] && <Aviso>{s.falha[v.id]}</Aviso>}
    {!s.perfil?.cv ? <Aviso acao={<a className="btn" href="#curriculo">Adicionar currículo</a>}>Falta seu currículo base para analisar e gerar textos.</Aviso>
      : !A.ia() && s.pronto.ia ? <Aviso acao={<a className="btn" href="#ajustes">Abrir Ajustes</a>}>{NO_CLAUDE ? 'A IA escolhida não está disponível nesta janela.' : 'Escolha uma IA para analisar e gerar textos.'}</Aviso> : null}</>;
}
function Analise({ v, trava, o }) {
  const a = v.analise;
  return <>{a ? <><div className={'nota' + (a.nota < 4 ? ' baixa' : '')}><b>{virg(a.nota)}<SoLeitor> de 5</SoLeitor></b><p>{a.resumo}</p></div>
    {a.requisitos.length > 0 && <><Titulo n={3}>Requisitos</Titulo><ul className="req">{a.requisitos.map((r, i) => <li key={i}><b className={r.status}>{SITUACAO[r.status]}</b><span>{r.item}{r.evidencia && <><br /><span className="s">{r.evidencia}</span></>}</span></li>)}</ul></>}
    {a.alertas.length > 0 && <><Titulo n={3}>Atenção</Titulo><Itens l={a.alertas} /></>}
    {a.perguntas.length > 0 && <><Titulo n={3}>Pergunte ao recrutador</Titulo><Itens l={a.perguntas} /></>}</>
    : <p>{v.descricao.length < 500 ? 'Esta vaga só tem um resumo. Para uma análise fiel, copie a descrição do anúncio e cole em Vaga, Editar.' : 'Compara cada requisito com o seu currículo e dá uma nota de 0 a 5.'}</p>}
  <div className="linha"><button id="bAnalisar" className={a ? '' : 'p'} disabled={trava} onClick={() => A.analisar(v)}>{o === 'analise' ? 'Analisando…' : a ? 'Analisar de novo' : 'Analisar vaga'}</button></div></>;
}
function Curriculo({ v, trava, o }) {
  const { parcial } = useRadar(), meus = A.doVaga(v.id), cv = meus[0];
  if (o === 'cv') return <><div className="cv" id="previa" aria-busy="true">{parcial[v.id] ? <Markdown texto={parcial[v.id]} /> : <p>Escrevendo…</p>}</div><div className="linha"><button onClick={() => A.pararGeracao(v)}>Parar</button></div></>;
  return <>{cv ? <>{cv.conferir.length ? <Aviso>Confira antes de usar. Não achei no seu currículo base: {cv.conferir.join(', ')}.</Aviso> : <p className="s">Os números e as tecnologias existem no seu currículo base. Releia o texto mesmo assim.</p>}
    <div className="linha"><button id="bPdf" className="p" onClick={() => A.baixarPdf(v)}>Baixar PDF</button><button onClick={() => A.copiar(cv.markdown)}>Copiar</button>{NO_CLAUDE && <button onClick={() => A.salvarNoCareerOps(v)}>Salvar no career-ops</button>}</div><Mensagem de="cv" id="msgCv" />
    <div className="cv" tabIndex={0} role="region" aria-label="Currículo gerado"><Markdown texto={cv.markdown} /></div><p className="s">Versão {meus.length}, de {hora(cv.criado)}</p></>
    : <p>Reordena e reescreve sua experiência com os termos da vaga, sem inventar nada.</p>}
  <div className="linha"><button id="bGerar" className={cv ? '' : 'p'} disabled={trava} onClick={() => A.gerar(v)}>{cv ? 'Gerar nova versão' : 'Gerar currículo'}</button></div></>;
}
/** O texto é da pessoa enquanto ela escreve; grava ao sair do campo. */
function Editavel({ id, rotulo, valor, linhas, gravar }) {
  return <Campo id={id} rotulo={rotulo}><textarea id={id} rows={linhas} defaultValue={valor} onBlur={(e) => { if (e.target.value !== valor) gravar(e.target.value); }} /></Campo>;
}
function Candidatura({ v, trava, o }) {
  const k = useRadar().kits[v.id], salvar = A.tentar((x) => A.salvarKit(v, x)), val = (i) => document.getElementById(i).value;
  return <>{k ? <div key={k.criado} className="pilha"><Editavel id="carta" rotulo="Carta de apresentação" linhas={10} valor={k.carta} gravar={(carta) => salvar({ carta })} />
    {k.respostas.map((r, i) => <Editavel key={i} id={'resp' + i} rotulo={r.pergunta} linhas={5} valor={r.resposta} gravar={(resposta) => salvar({ respostas: k.respostas.map((x, j) => j === i ? { ...x, resposta } : x) })} />)}
    <p className="s">Suas mudanças são salvas quando você sai de cada campo.</p>
    {k.confirmar.length > 0 && <><Titulo n={3}>Só você pode responder</Titulo><Itens l={k.confirmar} /></>}
    <div className="linha"><button onClick={() => A.copiar([val('carta'), ...k.respostas.map((r, i) => r.pergunta + '\n' + val('resp' + i))].join('\n\n'))}>Copiar tudo</button>{!['enviada', 'entrevista'].includes(v.status) && <button id="bEnviei" className="p" onClick={A.tentar(() => A.etapa(v, 'enviada'))}>Já enviei</button>}</div></div>
    : <p>Prepara a carta e respostas para as perguntas mais comuns. O envio é sempre seu, no site da vaga.</p>}
  <div className="linha"><button id="bKit" className={k ? '' : 'p'} disabled={trava} onClick={() => A.candidatar(v)}>{o === 'kit' ? 'Preparando…' : k ? 'Preparar de novo' : 'Preparar candidatura'}</button></div></>;
}
function Dados({ v }) {
  const k = A.combina(v);
  return <>{k.todas.length > 0 && <><p>{k.outra ? `O título pede ${k.outra}, que não está no seu perfil.` : `${k.comuns.length} de ${k.todas.length} tecnologias citadas estão no seu perfil.`}</p><ul className="tags">{k.todas.map((t) => <li key={t} className={k.comuns.includes(t) ? 'ok' : ''}>{t}{k.comuns.includes(t) && <SoLeitor>, você tem</SoLeitor>}</li>)}</ul></>}
    <Titulo n={3}>Descrição</Titulo><p className="descricao">{v.descricao || 'Sem descrição. Abra a vaga, copie o texto e cole em Editar.'}</p>
    <div className="linha"><button id="bEditar" onClick={() => A.abrirForm(v)}>Editar vaga</button><button id="bApagar" className="perigo" onClick={A.tentar(() => A.apagarVaga(v))}>Apagar vaga</button></div></>;
}
const PAINEL = { analise: Analise, cv: Curriculo, kit: Candidatura, vaga: Dados };

export function Detalhe() {
  const s = useRadar(), v = A.vagaSel(), el = useRef(null);
  useEffect(() => { document.body.classList.toggle('aberta', !!v); }, [v]);
  useEffect(() => { if (el.current) el.current.scrollTop = 0; }, [s.sel]);
  if (!v) return s.vagas.length > 0 && <article id="detalhe" aria-label="Detalhes da vaga"><div className="vazio"><h2>Escolha uma vaga</h2><p>Aqui aparecem a análise, o currículo e a candidatura.</p></div></article>;
  const T = s.largo ? 'h2' : 'h1', o = s.ocup[v.id], Painel = PAINEL[s.aba], trava = !!o || !s.perfil?.cv || !A.ia();
  const seta = (e) => { const i = ABAS.findIndex(([k]) => k === s.aba), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ABAS.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); const k = ABAS[(n + ABAS.length) % ABAS.length][0]; por({ aba: k }); document.getElementById('t-' + k).focus(); };
  return <article id="detalhe" ref={el} aria-label="Detalhes da vaga">
    <a className="btn volta" href="#vagas"><Icone nome="volta" />Vagas</a>
    <div className="topo"><T id="tituloVaga" tabIndex={-1}>{v.cargo}</T><p>{[v.empresa, v.local].filter(Boolean).join(' · ')}</p><p className="s">{[v.fonte, v.publicada && 'publicada em ' + dia(v.publicada)].filter(Boolean).join(', ')}</p></div>
    <div className="linha"><a className="btn" href={v.url} target="_blank" rel="noopener noreferrer">Abrir anúncio<SoLeitor> em outra janela</SoLeitor></a><span className="etapa"><label className="so-leitor" htmlFor="etapa">Etapa</label><select id="etapa" value={v.status} onChange={A.tentar((e) => A.etapa(v, e.target.value))}>{ETAPAS.map(([k, r]) => <option key={k} value={k}>{r}</option>)}</select></span></div>
    <div role="tablist" aria-label="Partes da vaga" onKeyDown={seta}>{ABAS.map(([k, r]) => <button key={k} role="tab" id={'t-' + k} aria-controls="painel" aria-selected={s.aba === k} tabIndex={s.aba === k ? 0 : -1} onClick={() => por({ aba: k })}>{r}</button>)}</div>
    <div role="tabpanel" id="painel" aria-labelledby={'t-' + s.aba} key={v.id + s.aba}>{s.aba !== 'vaga' && <Pendencias v={v} />}<Painel v={v} o={o} trava={trava} /></div>
  </article>;
}
