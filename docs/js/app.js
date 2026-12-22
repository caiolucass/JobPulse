import * as U from './util.js';
import { SERVICOS, criarIA, urlDaIA } from './ia.js';
import { criarKit } from './kit.js';

const { esc, agora } = U;
const $ = (i) => document.getElementById(i);
const NO_CLAUDE = !!window.claude?.use;
const VISOES = ['vagas', 'curriculo', 'avisos', 'ajustes'];
const CAMPOS_PERFIL = ['cv', 'alvo', 'tecs', 'cidade', 'pref', 'minimo'];

let db, sample, mcp, downloads, desktop, kit = criarKit({}), convite = null;
let vagas = [], cvs = [], kits = {}, avisos = [], perfil = null;
let sel = null, aba = 'analise', filtro = '', pronto = {};
const ocup = {}, falha = {}, parcial = {}, parar = {};

/* ---------- guardados só neste aparelho ---------- */
const guarda = (tipo) => ({ ler(k) { try { return window[tipo].getItem('radar-' + k) || ''; } catch { return ''; } }, por(k, v) { try { v ? window[tipo].setItem('radar-' + k, v) : window[tipo].removeItem('radar-' + k); return true; } catch { return false; } } });
const local = guarda('localStorage'), sessao = guarda('sessionStorage');
let cfgIA = (() => { try { return { fonte: NO_CLAUDE ? 'claude' : 'servico', servico: 'muse', ...JSON.parse(local.ler('ia') || '{}') }; } catch { return { fonte: NO_CLAUDE ? 'claude' : 'servico', servico: 'muse' }; } })();
if (NO_CLAUDE && cfgIA.fonte === 'servico') cfgIA.fonte = 'claude';
let chaveIA = NO_CLAUDE ? '' : sessao.ler('chave') || local.ler('chave');
const ia = () => criarIA({ cfg: cfgIA, sample, kit: kit.direto ? kit.chamar : null, chave: chaveIA });

/* ---------- textos ---------- */
const dia = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: +m[1] === new Date().getFullYear() ? undefined : 'numeric' }) : ''; };
const hora = (s) => { const d = new Date(s); return isNaN(d) ? '' : d.toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const virg = (n) => n.toFixed(1).replace('.', ',');
const plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
const ERROS = {
  not_granted: 'Você não autorizou o app a usar esse recurso. Recarregue a página para decidir de novo.', rate_limited: 'Limite de uso atingido. Espere alguns minutos e tente de novo.', session_expired: 'Sua sessão expirou. Entre de novo no Claude.', refused: 'A IA não respondeu a este texto. Revise a descrição da vaga.', invalid_json: 'A resposta veio incompleta. Tente de novo.', empty_completion: 'A IA respondeu em branco. Tente de novo.',
  ia_config: 'Falta configurar a IA em Ajustes.', ia_chave: 'A chave da IA foi recusada. Confira em Ajustes.', ia_modelo: 'Esse modelo não existe nesse endereço. Confira em Ajustes.', ia_saldo: 'Sua conta nesse serviço está sem saldo.', ia_rede: 'Não consegui falar com a IA. Pode ser a internet, ou o serviço não aceita chamadas vindas do navegador. Nesse caso, use o OpenRouter ou o app no computador.', ia_erro: 'O serviço de IA respondeu com erro. Tente de novo em alguns minutos.',
  server_not_connected: 'O career-ops só responde no Radar de vagas instalado no computador. Abra-o pelo menu Iniciar.', sem_acesso: 'Falta a permissão de acesso ao computador. Toque em Permissões do app, ligue o acesso total e tente de novo.', sem_kit: 'Não achei o kit em Projects\\radar-vagas, na sua pasta de usuário.', approval_required: 'Falta autorizar. Toque de novo e escolha Permitir.', cancelled: 'Ação cancelada.', needs_reauth: 'A conexão expirou. Reconecte nas configurações do Claude.', server_unavailable: 'O serviço não respondeu agora. Tente de novo em alguns minutos.', upstream_error: 'O serviço não respondeu agora. Tente de novo em alguns minutos.', blocked_by_policy: 'Sua conta não permite essa conexão.', nao_carregou: 'Espere as vagas carregarem e tente de novo.',
};
const textoErro = (e, padrao = 'Não consegui salvar. Tente de novo.') => ERROS[e?.code] || (e?.code === 'falha_kit' ? `Não consegui abrir o kit. ${e.message || ''}` : e?.code === 'tool_error' && e.message ? e.message : padrao);
const msg = (i, t, ruim) => { const e = $(i); e.textContent = t; e.classList.toggle('ruim', !!ruim); };

/* ---------- desenho que não rouba o foco ---------- */
const ultimo = new WeakMap();
function trocar(el, html) {
  if (ultimo.get(el) === html) return;
  const f = document.activeElement, dentro = el.contains(f) && f !== el;
  if (dentro && f.tagName === 'TEXTAREA' && f.dataset.sujo) return; // não apaga o que está sendo escrito
  const chave = dentro && (f.id ? '#' + CSS.escape(f.id) : f.dataset.a ? `[data-a="${f.dataset.a}"]` : ''), rola = el.scrollTop;
  ultimo.set(el, html); el.innerHTML = html; el.scrollTop = rola;
  if (chave) el.querySelector(chave)?.focus({ preventScroll: true });
}
let relogio;
function recado(t, desfazer) {
  const r = $('recado'), b = r.lastElementChild; clearTimeout(relogio);
  r.hidden = false; r.firstElementChild.textContent = t; b.hidden = !desfazer;
  b.onclick = async () => { r.hidden = true; try { await desfazer(); } catch { recado('Não consegui desfazer.'); } };
  relogio = setTimeout(function some() { if (r.matches(':hover,:focus-within')) relogio = setTimeout(some, 2000); else r.hidden = true; }, desfazer ? 10000 : 5000);
}
function perguntar(titulo, texto, sim) {
  return new Promise((ok) => { const d = $('dlgOk'); $('okT').textContent = titulo; $('okX').textContent = texto; $('okSim').textContent = sim; let r = false; $('okSim').onclick = () => { r = true; d.close(); }; $('okNao').onclick = () => d.close(); d.onclose = () => ok(r); d.showModal(); $('okNao').focus(); });
}

/* ---------- vagas ---------- */
const minhas = () => [...new Set([...U.tecnologias(perfil?.tecs), ...U.tecnologias(perfil?.cv)])];
let memoria = { chave: '', mapa: new Map() };
function combina(v) {
  const chave = (perfil?.tecs || '') + '|' + (perfil?.cv || '') + '|' + (perfil?.minimo || 3);
  if (memoria.chave !== chave) memoria = { chave, mapa: new Map(), minhas: minhas() };
  const k = v.cargo + '\n' + v.descricao; let r = memoria.mapa.get(k);
  if (!r) memoria.mapa.set(k, r = U.combina(v, memoria.minhas, perfil?.minimo || 3));
  return r;
}
const nota = (v) => v.analise?.nota;
const doVaga = (id) => cvs.filter((c) => c.vagaId === id).sort((a, b) => b.criado.localeCompare(a.criado));
const vagaSel = () => vagas.find((v) => v.id === sel);

function visiveis() {
  const q = $('busca').value.trim().toLowerCase();
  return vagas.filter((v) => (filtro ? v.status === filtro : v.status !== 'arquivada') && (!q || [v.cargo, v.empresa, v.local, v.descricao].join(' ').toLowerCase().includes(q))).map((v) => ({ v, k: combina(v) }))
    .sort((a, b) => $('ordem').value === 'data' ? (b.v.publicada || b.v.criada).localeCompare(a.v.publicada || a.v.criada) : (nota(b.v) ?? -1) - (nota(a.v) ?? -1) || b.k.match - a.k.match || !!a.k.outra - !!b.k.outra || b.k.comuns.length - a.k.comuns.length || b.v.publicada.localeCompare(a.v.publicada));
}
function pintarFunil() {
  const n = (k) => vagas.filter((v) => v.status === k).length, bt = (k, r, q) => `<button id="f-${k || 'todas'}" data-f="${k}" aria-pressed="${filtro === k}">${r} <b>${q}</b></button>`;
  trocar($('funil'), bt('', 'Todas', vagas.length - n('arquivada')) + U.ETAPAS.map(([k, , r]) => bt(k, r, n(k))).join(''));
  const x = avisos.filter((a) => !a.lido).length; $('nAvisos').hidden = !x; $('nAvisos').innerHTML = `${x}<span class="so-leitor"> não lidos</span>`;
}
function pintarLista() {
  const l = visiveis();
  $('conta').textContent = pronto.vagas && l.length ? plural(l.length, 'vaga', 'vagas') : '';
  trocar($('lista'), l.map(({ v, k }) => {
    const n = nota(v), bom = n >= 4 || (n == null && k.match);
    return `<li><a class="cartao" id="l-${esc(v.id)}" href="#vaga-${esc(v.id)}" ${sel === v.id ? 'aria-current="true"' : ''}><span class="tx"><strong>${esc(v.cargo)}</strong><span>${esc(v.empresa)}</span><span class="s">${esc([v.local, v.fonte, dia(v.publicada)].filter(Boolean).join(' · '))}</span></span><span class="selo ${bom ? 'm' : ''}">${n != null ? `<b>${virg(n)}</b><span>nota de 5</span>` : `<b>${k.comuns.length}</b><span>em comum</span>`}</span></a></li>`;
  }).join('') || (pronto.vagas ? `<li class="vazio">${vagas.length ? '<h2>Nenhuma vaga aqui</h2><p>Mude a etapa ou a busca para ver as outras.</p><button data-a="limpar">Ver todas</button>' : `<h2>Seu radar está vazio</h2><p>${NO_CLAUDE ? 'Busque vagas novas, adicione uma pelo link ou cole um alerta do LinkedIn.' : 'Adicione uma vaga pelo link, cole um alerta do LinkedIn ou importe uma cópia em Ajustes.'}</p><button class="p" data-a="nova">Adicionar vaga</button>`}</li>` : ''));
}

const aviso = (t, b = '') => `<div class="aviso"><span>${esc(t)}</span>${b}</div>`;
const PASSO = { analise: 'Analisando…', cv: 'Escrevendo…', kit: 'Preparando…' };
function painel(v) {
  const o = ocup[v.id], a = v.analise, meus = doVaga(v.id), cv = meus[0], kt = kits[v.id], inteligencia = ia(), k = combina(v);
  const falta = !perfil?.cv ? aviso('Falta seu currículo base para analisar e gerar textos.', '<a class="btn" href="#curriculo">Adicionar currículo</a>') : !inteligencia && pronto.ia ? aviso(NO_CLAUDE ? 'A IA escolhida não está disponível nesta janela.' : 'Escolha uma IA para analisar e gerar textos.', '<a class="btn" href="#ajustes">Abrir Ajustes</a>') : '';
  const trava = o || !perfil?.cv || !inteligencia ? 'disabled' : '', topo = (falha[v.id] ? aviso(falha[v.id]) : '') + falta;
  if (aba === 'vaga') return `${k.todas.length ? `<p>${k.outra ? `O título pede ${esc(k.outra)}, que não está no seu perfil.` : `${k.comuns.length} de ${k.todas.length} tecnologias citadas estão no seu perfil.`}</p><ul class="tags">${k.todas.map((t) => `<li class="${k.comuns.includes(t) ? 'ok' : ''}">${esc(t)}${k.comuns.includes(t) ? '<span class="so-leitor">, você tem</span>' : ''}</li>`).join('')}</ul>` : ''}<h3>Descrição</h3><p class="descricao">${esc(v.descricao) || 'Sem descrição. Abra a vaga, copie o texto e cole em Editar.'}</p><div class="linha"><button data-a="editar">Editar vaga</button><button class="perigo" data-a="apagar">Apagar vaga</button></div>`;
  if (aba === 'cv') return `${topo}${o === 'cv' ? `<div class="cv" id="previa" aria-busy="true">${parcial[v.id] ? U.md(parcial[v.id]) : '<p>Escrevendo…</p>'}</div><div class="linha"><button data-a="parar">Parar</button></div>` : cv ? `${cv.conferir.length ? aviso('Confira antes de usar. Não achei no seu currículo base: ' + cv.conferir.join(', ') + '.') : '<p class="s">Os números e as tecnologias existem no seu currículo base. Releia o texto mesmo assim.</p>'}<div class="linha"><button data-a="copiarCv">Copiar</button><button data-a="baixar">Baixar para imprimir</button>${NO_CLAUDE ? '<button data-a="salvarCo">Salvar no career-ops</button>' : ''}</div><p id="msgCv" class="msg" role="status"></p><div class="cv" tabindex="0" role="region" aria-label="Currículo gerado">${U.md(cv.markdown)}</div><p class="s">Versão ${meus.length}, de ${hora(cv.criado)}</p>` : '<p>Reordena e reescreve sua experiência com os termos da vaga, sem inventar nada.</p>'}${o === 'cv' ? '' : `<div class="linha"><button class="${cv ? '' : 'p'}" data-a="gerar" ${trava}>${cv ? 'Gerar nova versão' : 'Gerar currículo'}</button></div>`}`;
  if (aba === 'kit') return `${topo}${kt ? `<div class="campo"><label for="carta">Carta de apresentação</label><textarea id="carta" rows="10">${esc(kt.carta)}</textarea></div>${kt.respostas.map((r, i) => `<div class="campo"><label for="resp${i}">${esc(r.pergunta)}</label><textarea id="resp${i}" rows="5">${esc(r.resposta)}</textarea></div>`).join('')}<p class="s">Suas mudanças são salvas quando você sai de cada campo.</p>${kt.confirmar.length ? `<h3>Só você pode responder</h3><ul class="itens">${kt.confirmar.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}<div class="linha"><button data-a="copiarKit">Copiar tudo</button>${['enviada', 'entrevista'].includes(v.status) ? '' : '<button class="p" data-a="enviei">Já enviei</button>'}</div>` : '<p>Prepara a carta e respostas para as perguntas mais comuns. O envio é sempre seu, no site da vaga.</p>'}<div class="linha"><button class="${kt ? '' : 'p'}" data-a="kit" ${trava}>${o === 'kit' ? PASSO.kit : kt ? 'Preparar de novo' : 'Preparar candidatura'}</button></div>`;
  return `${topo}${a ? `<div class="nota ${a.nota < 4 ? 'baixa' : ''}"><b>${virg(a.nota)}<span class="so-leitor"> de 5</span></b><p>${esc(a.resumo)}</p></div>${a.requisitos.length ? `<h3>Requisitos</h3><ul class="req">${a.requisitos.map((r) => `<li><b class="${r.status}">${{ atende: 'Atende', parcial: 'Parcial', falta: 'Falta' }[r.status]}</b><span>${esc(r.item)}${r.evidencia ? `<br><span class="s">${esc(r.evidencia)}</span>` : ''}</span></li>`).join('')}</ul>` : ''}${a.alertas.length ? `<h3>Atenção</h3><ul class="itens">${a.alertas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${a.perguntas.length ? `<h3>Pergunte ao recrutador</h3><ul class="itens">${a.perguntas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}` : `<p>${v.descricao.length < 500 ? 'Esta vaga só tem um resumo. Para uma análise fiel, copie a descrição do anúncio e cole em Vaga, Editar.' : 'Compara cada requisito com o seu currículo e dá uma nota de 0 a 5.'}</p>`}<div class="linha"><button class="${a ? '' : 'p'}" data-a="analisar" ${trava}>${o === 'analise' ? PASSO.analise : a ? 'Analisar de novo' : 'Analisar vaga'}</button></div>`;
}
const ABAS = [['analise', 'Análise'], ['cv', 'Currículo'], ['kit', 'Candidatura'], ['vaga', 'Vaga']];
function pintarDetalhe() {
  const v = vagaSel(), d = $('detalhe'); document.body.classList.toggle('aberta', !!v);
  if (!v) { trocar(d, vagas.length ? '<div class="vazio"><h2>Escolha uma vaga</h2><p>Aqui aparecem a análise, o currículo e a candidatura.</p></div>' : ''); d.hidden = !vagas.length; return; }
  d.hidden = false;
  const titulo = innerWidth < 900 ? 'h1' : 'h2'; // no celular a lista some e este vira o título da tela
  const corpo = titulo === 'h1' ? painel(v).replace(/<h([3-5])>/g, (_, n) => `<h${n} aria-level="${n - 1}">`) : painel(v);
  trocar(d, `<a class="btn volta" href="#vagas"><svg aria-hidden="true"><use href="#i-volta"/></svg>Vagas</a><div class="topo"><${titulo} id="tituloVaga" tabindex="-1">${esc(v.cargo)}</${titulo}><p>${esc([v.empresa, v.local].filter(Boolean).join(' · '))}</p><p class="s">${esc([v.fonte, v.publicada && 'publicada em ' + dia(v.publicada)].filter(Boolean).join(', '))}</p></div>
<div class="linha"><a class="btn" href="${esc(v.url)}" target="_blank" rel="noopener noreferrer">Abrir anúncio<span class="so-leitor"> em outra janela</span></a><span class="etapa"><label class="so-leitor" for="etapa">Etapa</label><select id="etapa">${U.ETAPAS.map(([x, r]) => `<option value="${x}" ${v.status === x ? 'selected' : ''}>${r}</option>`).join('')}</select></span></div>
<div role="tablist" aria-label="Partes da vaga">${ABAS.map(([k, r]) => `<button role="tab" id="t-${k}" data-aba="${k}" aria-controls="painel" aria-selected="${aba === k}" tabindex="${aba === k ? 0 : -1}">${r}</button>`).join('')}</div><div role="tabpanel" id="painel" aria-labelledby="t-${aba}">${corpo}</div>`);
}
function pintarAvisos() {
  $('bLidos').hidden = !avisos.some((a) => !a.lido);
  trocar($('avisos'), [...avisos].sort((a, b) => b.criado.localeCompare(a.criado)).slice(0, 100).map((a) => `<li class="recado-aviso ${a.lido ? '' : 'novo'}"><div><strong>${a.tipo === 'cv' ? 'Novo currículo' : 'Possível match'}</strong>${a.lido ? '' : '<span class="so-leitor">, não lido</span>'}<p>${esc(a.texto)}</p><p class="s">${hora(a.criado)}</p></div>${vagas.some((v) => v.id === a.vagaId) ? `<a class="btn" href="#vaga-${esc(a.vagaId)}" data-av="${esc(a.id)}">Ver vaga<span class="so-leitor">: ${esc(a.texto)}</span></a>` : ''}</li>`).join('') || (pronto.avisos ? '<li class="vazio"><h2>Nenhum aviso ainda</h2><p>Eles aparecem quando chega uma vaga que combina ou quando um currículo fica pronto.</p></li>' : ''));
}
function pintarPerfil() { if (perfil) for (const c of CAMPOS_PERFIL) if (!$(c).dataset.sujo && document.activeElement !== $(c)) $(c).value = perfil[c] ?? ''; }
let fila; const pintar = () => { fila ??= requestAnimationFrame(() => { fila = null; pintarJa(); }); };
let escolheu = false;
function pintarJa() {
  // No computador, abre na vaga que mais combina, depois de saber o perfil.
  if (!escolheu && pronto.vagas && pronto.perfil) { escolheu = true; if (!sel && innerWidth >= 900) sel = visiveis()[0]?.v.id ?? null; }
  pintarFunil(); pintarLista(); pintarDetalhe(); pintarAvisos(); }

/* ---------- navegação ---------- */
let rotaAnterior = null;
function rota() {
  const h = location.hash.slice(1), v = h.startsWith('vaga-') ? h.slice(5) : null, t = v ? 'vagas' : VISOES.includes(h) ? h : 'vagas';
  if (h === 'conteudo') return;
  if (v && v !== sel) aba = 'analise';
  if (v) sel = v; else if (t === 'vagas' && innerWidth < 900) sel = null;
  for (const x of VISOES) $('v-' + x).hidden = x !== t;
  for (const a of document.querySelectorAll('.barra a')) a.hash === '#' + t ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  document.title = (t === 'vagas' ? '' : { curriculo: 'Currículo', avisos: 'Avisos', ajustes: 'Ajustes' }[t] + ' · ') + 'Radar de vagas';
  pintarJa();
  if (rotaAnterior !== null && rotaAnterior !== h) {
    const volta = rotaAnterior.startsWith('vaga-') && t === 'vagas' && !v ? $('l-' + rotaAnterior.slice(5)) : null;
    if (volta) volta.focus(); else if (v) { if (innerWidth < 900) { scrollTo(0, 0); $('tituloVaga')?.focus({ preventScroll: true }); } else $('detalhe').scrollTop = 0; } else { scrollTo(0, 0); $('h-' + t).focus({ preventScroll: true }); }
  }
  rotaAnterior = h;
}
const ir = (h) => { if (location.hash.slice(1) === h) rota(); else location.hash = h; };

/* ---------- gravação ---------- */
const doc = (p) => { if (!db) throw { code: 'nao_carregou' }; return db.doc(p); };
const mudar = (v, x) => doc('vagas/' + v.id).update(x);
async function avisar(tipo, texto, vagaId) { const i = U.hash(tipo + vagaId + (tipo === 'cv' ? agora() : '')); await doc('avisos/' + i).set({ tipo, texto, vagaId, criado: agora(), lido: false }); }
async function incluir(novas) {
  if (!db || !pronto.vagas || !pronto.perfil) throw { code: 'nao_carregou' };
  let n = 0, m = 0, ult = ''; const vistos = new Set(vagas.map((v) => v.id));
  for (const x of novas) {
    const v = U.normVaga({ ...x, status: 'nova', analise: null, criada: agora() }); if (!v) continue;
    const i = U.idVaga(v); if (vistos.has(i)) continue; vistos.add(i);
    await doc('vagas/' + i).set(v); n++; ult = i;
    if (combina(v).match) { m++; await avisar('match', `${v.cargo} · ${v.empresa}`, i); }
  }
  return { n, m, id: ult, texto: n ? `${plural(n, 'vaga adicionada', 'vagas adicionadas')}${m ? `, ${m} com possível match` : ''}.` : 'Nenhuma vaga nova: todas já estavam aqui.' };
}
async function etapa(v, status) { const antes = v.status; if (antes === status) return; await mudar(v, { status, ...(status === 'enviada' ? { enviadaEm: agora() } : {}) }); recado(`Movida para ${U.ETAPAS.find(([k]) => k === status)[1]}.`, () => mudar(v, { status: antes })); }
async function tarefa(v, nome, f) {
  if (ocup[v.id]) return;
  falha[v.id] = ''; ocup[v.id] = nome; pintarDetalhe();
  try { await f(); recado({ analise: 'Análise pronta.', cv: 'Currículo pronto.', kit: 'Candidatura preparada.' }[nome]); } catch (e) { if (e?.code !== 'cancelled') falha[v.id] = textoErro(e, e?.code ? 'A resposta foi interrompida. Tente de novo.' : undefined); } finally { delete ocup[v.id]; delete parcial[v.id]; delete parar[v.id]; pintarDetalhe(); }
}

/* ---------- busca no Indeed ---------- */
async function indeed(tool, input) { mcp ??= await claude.use('mcp'); if (!mcp) throw { code: 'server_not_connected' }; const r = await mcp.callTool('Indeed', tool, input); return (r.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n') || String(r.payload?.result ?? r.payload ?? ''); }
async function buscarIndeed() {
  const cargos = perfil.alvo.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 3);
  if (!cargos.length) { msg('msgBusca', 'Preencha os cargos que você busca, em Currículo.', true); return; }
  const locais = [perfil.cidade.trim(), 'remote'].filter(Boolean), vistos = new Set(vagas.map((v) => v.id)), novas = []; let falhas = 0, fora = 0, ult;
  for (const c of cargos) for (const l of locais) {
    msg('msgBusca', `Buscando ${c}, ${l === 'remote' ? 'remoto' : l}…`); let lista;
    try { lista = U.lerIndeed(await indeed('search_jobs', { search: c, location: l, country_code: 'BR' })); } catch (e) { if (['server_not_connected', 'needs_reauth', 'not_granted', 'approval_required', 'blocked_by_policy', 'rate_limited'].includes(e?.code)) { if (novas.length) { falhas++; break; } throw e; } falhas++; ult = e; continue; }
    for (const x of lista) {
      const i = U.idVaga(x); if (vistos.has(i)) continue; vistos.add(i);
      if (combina({ ...x, descricao: '' }).outra) { fora++; continue; }
      x.descricao = ''; if (novas.length < 20) { msg('msgBusca', `Lendo ${x.cargo}, ${x.empresa}…`); try { x.descricao = (await indeed('get_job_details', { job_id: x.jid })).replace(/^[\s\S]*?\*\*Compensation:\*\*.*\n/, '').replace(/^[ \t]+/gm, '').trim(); } catch { /* fica com o resumo */ } }
      if (x.descricao && !combina(x).comuns.length) { fora++; continue; } novas.push(x);
    }
  }
  if (falhas === cargos.length * locais.length) throw ult;
  const r = await incluir(novas);
  msg('msgBusca', r.texto + (fora ? ` ${plural(fora, 'fora do seu perfil ficou', 'fora do seu perfil ficaram')} de lado.` : '') + (falhas ? ' Uma parte da busca falhou; tente de novo mais tarde.' : ''));
}

/* ---------- arquivos ---------- */
let leitor;
async function lerPdf(f) {
  leitor ??= import('../lib/pdf.js').then((L) => { L.GlobalWorkerOptions.workerSrc = new URL('../lib/pdf.worker.js', import.meta.url).href; return L; }).catch((e) => { leitor = null; throw e; });
  const L = await leitor, d = await L.getDocument({ data: await f.arrayBuffer(), isEvalSupported: false, enableXfa: false, disableFontFace: true, useSystemFonts: false }).promise, pags = [];
  for (let i = 1; i <= Math.min(d.numPages, 20); i++) {
    const p = await d.getPage(i), w = p.getViewport({ scale: 1 }).width, it = (await p.getTextContent()).items.filter((x) => x.str?.trim());
    // O PDF do LinkedIn tem uma coluna lateral estreita: a principal vem primeiro.
    const lado = it.filter((x) => x.transform[4] < w * .33), resto = it.filter((x) => x.transform[4] >= w * .33), duas = lado.length > 4 && resto.length > 4 && lado.every((x) => x.transform[4] + x.width < w * .37);
    const txt = (l) => { let o = '', y = null; for (const x of l) { const ny = x.transform[5]; o += y === null ? '' : Math.abs(ny - y) > 3 ? '\n' : ' '; o += x.str; y = ny; } return o; };
    pags.push(duas ? [txt(resto), txt(lado)] : [txt(it), '']);
  }
  await d.destroy();
  return [...pags.map((p) => p[0]), ...pags.map((p) => p[1])].filter(Boolean).join('\n\n').replace(/[ \t]{2,}/g, ' ').trim();
}
async function baixarArquivo(nome, dados) {
  if (downloads) { await downloads.save({ filename: nome, data: dados }); return; }
  if (NO_CLAUDE) throw { code: 'unavailable' };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dados])); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function copiar(t) { try { await navigator.clipboard.writeText(t); recado('Copiado.'); } catch { recado('O navegador bloqueou a cópia. Selecione o texto e copie.'); } }
const mapa = (l) => Object.fromEntries(l.map(({ id, ...x }) => [id, x]));
const copia = () => JSON.stringify({ formato: 'radar-vagas/copia-1', criada: agora(), perfil, vagas: mapa(vagas), curriculos: mapa(cvs), candidaturas: mapa(Object.values(kits)), avisos: mapa(avisos) }, null, 1);
async function importar(t) {
  if (!/^\s*[{[]/.test(t)) return incluir(U.lerPipeline(t));
  const c = U.lerCopia(t);
  if (!c) { const j = JSON.parse(t); return incluir(Array.isArray(j) ? j : j.vagas || []); }
  if (!pronto.vagas || !pronto.curriculos || !pronto.candidaturas || !pronto.avisos || !pronto.perfil) throw { code: 'nao_carregou' };
  let n = 0; const tem = { vagas: vagas.map((x) => x.id), curriculos: cvs.map((x) => x.id), candidaturas: Object.keys(kits), avisos: avisos.map((x) => x.id) };
  for (const k of Object.keys(tem)) { const s = new Set(tem[k]); for (const [i, d] of c[k]) if (!s.has(i)) { await doc(k + '/' + i).set(d); n++; } }
  let p = ''; if (c.perfil?.cv && !perfil.cv) { await doc('config/perfil').set(c.perfil); p = ' Seu currículo base também veio.'; }
  return { texto: `${plural(n, 'item importado', 'itens importados')}.${p}` };
}

/* ---------- ações ---------- */
const ACAO = {
  nova() { abrirForm(); }, editar(v) { abrirForm(v); }, fechar() { $('dlg').close(); },
  limpar() { filtro = ''; $('busca').value = ''; pintarJa(); },
  async buscarNovas(_, b) { if (!NO_CLAUDE) return; if (!pronto.perfil) return; b.disabled = true; try { await buscarIndeed(); } catch (e) { msg('msgBusca', e?.code === 'server_not_connected' ? 'O Indeed não está ligado na sua conta Claude. Ligue em Conectores e tente de novo.' : textoErro(e, 'A busca falhou. Tente de novo em alguns minutos.'), true); } finally { b.disabled = false; } },
  analisar: (v) => tarefa(v, 'analise', async () => {
    const a = U.normAnalise({ ...(await ia().json(U.pedidoAnalise(v, perfil))), em: agora() }); if (!a) throw { code: 'invalid_json' };
    await mudar(v, { analise: a, ...(v.status === 'nova' ? { status: 'analisada' } : {}) });
    if (a.nota >= 4 && !avisos.some((x) => x.tipo === 'match' && x.vagaId === v.id)) await avisar('match', `${v.cargo} · ${v.empresa} (nota ${virg(a.nota)})`, v.id);
  }),
  gerar: (v) => tarefa(v, 'cv', async () => {
    const c = parar[v.id] = new AbortController(), base = perfil.cv;
    const r = await ia().texto(U.pedidoCurriculo(v, perfil), { signal: c.signal, onText: ({ text }) => { parcial[v.id] = text; const p = $('previa'); if (p && sel === v.id && aba === 'cv') p.innerHTML = U.md(text); } });
    if (r.truncated) throw { code: 'invalid_json' };
    const t = r.text.replace(/^```(?:markdown)?\n?|\n?```\s*$/g, '').trim();
    await doc('curriculos/' + U.hash(v.id + agora())).set({ vagaId: v.id, markdown: t, conferir: U.conferir(t, base).slice(0, 20), criado: agora() });
    if (['nova', 'analisada'].includes(v.status)) await mudar(v, { status: 'curriculo' });
    await avisar('cv', `${v.cargo} · ${v.empresa}`, v.id);
  }),
  parar(v) { parar[v.id]?.abort(); },
  kit: (v) => tarefa(v, 'kit', async () => { const k = U.normKit({ ...(await ia().json(U.pedidoCandidatura(v, perfil))), criado: agora() }); if (!k.carta) throw { code: 'invalid_json' }; await doc('candidaturas/' + v.id).set(k); }),
  copiarKit(v) { const k = lerKit(v); return copiar([k.carta, ...k.respostas.map((r) => r.pergunta + '\n' + r.resposta)].join('\n\n')); },
  enviei: (v) => etapa(v, 'enviada'), copiarCv: (v) => copiar(doVaga(v.id)[0].markdown),
  async apagar(v) {
    if (!await perguntar('Apagar esta vaga?', `${v.cargo}, ${v.empresa}. Os currículos e textos feitos para ela também serão apagados. Não dá para desfazer.`, 'Apagar')) return;
    const c = doVaga(v.id), a = avisos.filter((x) => x.vagaId === v.id), k = kits[v.id];
    for (const x of c) await doc('curriculos/' + x.id).delete(); for (const x of a) await doc('avisos/' + x.id).delete(); if (k) await doc('candidaturas/' + v.id).delete();
    await doc('vagas/' + v.id).delete(); sel = null; ir('vagas'); recado('Vaga apagada.');
  },
  async baixar(v) { const css = '@page{margin:16mm}body{font:11pt/1.4 Arial,sans-serif;max-width:180mm;margin:auto;color:#111}h1{font-size:20pt;margin:0}h2{font-size:13pt;border-bottom:1px solid #999;margin:14pt 0 4pt}h3{font-size:11pt;margin:9pt 0 2pt}p{margin:3pt 0}ul{margin:3pt 0;padding-left:16pt}'; try { await baixarArquivo(`curriculo-${U.slug(v.empresa + ' ' + v.cargo).slice(0, 70)}.html`, `<!DOCTYPE html><html lang="pt-BR"><meta charset="utf-8"><title>Currículo</title><style>${css}</style>${U.md(doVaga(v.id)[0].markdown, 0)}</html>`); msg('msgCv', 'Baixado. Abra o arquivo e imprima como PDF.'); } catch (e) { if (e?.code !== 'declined') msg('msgCv', 'Não consegui baixar aqui. Use Copiar.', true); } },
  async salvarCo(v) { msg('msgCv', 'Salvando no career-ops…'); try { const r = await chamar('salvar_curriculo', { empresa: v.empresa, cargo: v.cargo, markdown: doVaga(v.id)[0].markdown }); msg('msgCv', r.fatos === 'reprovado' ? `Salvo em ${r.arquivo}, mas a conferência achou problemas: ${r.detalhe}` : `Salvo em ${r.arquivo}.`, r.fatos === 'reprovado'); } catch (e) { msg('msgCv', textoErro(e, 'O career-ops não respondeu.'), true); } },
  async lerCv() { msg('msgPerfil', 'Lendo cv.md…'); try { const r = await chamar('ler_curriculo'); $('cv').value = r.markdown; $('cv').dataset.sujo = 1; msg('msgPerfil', 'Trazido do career-ops. Revise e salve.'); } catch (e) { msg('msgPerfil', textoErro(e, 'O career-ops não respondeu.')); } },
  async sincronizar(_, b) {
    msg('msgCo', 'Conversando com o career-ops…'); b.disabled = true;
    try {
      const s = await chamar('status'); if (!s.instalado) throw { code: 'tool_error', message: `O kit respondeu, mas não achou o career-ops em ${s.pasta}.` };
      const l = await chamar('listar_pipeline', { limite: 500 }), la = new Set(l.vagas.map((v) => U.idVaga(v))), r = await incluir(l.vagas);
      const levar = vagas.filter((v) => v.status !== 'arquivada' && !la.has(v.id)).slice(0, 200).map(({ url, empresa, cargo, local: lo }) => ({ url, empresa, cargo, local: lo }));
      const e = levar.length ? (await chamar('adicionar_vagas', { vagas: levar })).adicionadas : 0;
      msg('msgCo', `Sincronizado com o career-ops ${s.versao}: ${plural(la.size + e, 'vaga', 'vagas')} lá. ${r.n ? r.texto : ''} ${e ? plural(e, 'enviada agora', 'enviadas agora') + '.' : ''}`.trim());
    } catch (e) { msg('msgCo', textoErro(e, 'O career-ops não respondeu.'), true); } finally { b.disabled = false; verKit(); }
  },
  async varrer(_, b) { msg('msgCo', 'Varrendo os portais. Pode levar alguns minutos…'); b.disabled = true; try { const r = await chamar('varrer_portais'); msg('msgCo', (await incluir(r.vagas)).texto + (r.incompleta ? ' Alguns portais não responderam.' : '')); } catch (e) { msg('msgCo', textoErro(e, 'A varredura falhou.') + ' Se ela demorou, pode ter terminado: sincronize em alguns minutos.', true); } finally { b.disabled = false; } },
  async permissoes() { try { await desktop.permissions.manage(); } catch { /* a pessoa fechou */ } verKit(); },
  async lerTodos() { for (const a of avisos.filter((x) => !x.lido)) await doc('avisos/' + a.id).update({ lido: true }); $('h-avisos').focus(); },
  async exportar() { try { await baixarArquivo(`radar-de-vagas-${agora().slice(0, 10)}.json`, copia()); msg('msgDados', 'Cópia baixada. Ela tem seu currículo: guarde em lugar seguro.'); } catch (e) { if (e?.code !== 'declined') msg('msgDados', 'Não consegui baixar aqui. Use Copiar como texto.', true); } },
  copiarTudo: () => copiar(copia()),
  async instalar() {
    if (convite) { convite.prompt(); const r = await convite.userChoice; convite = null; msg('msgInst', r.outcome === 'accepted' ? 'Instalando…' : 'Instalação cancelada.'); return verInstalar(); }
    try { const r = await desktop.install.request(); msg('msgInst', { installed: 'Instalando. Depois, abra o Radar de vagas pelo menu Iniciar.', cancelled: 'Instalação cancelada.' }[r] || 'Não foi possível instalar aqui.'); } catch { msg('msgInst', 'Não foi possível instalar aqui.', true); } verInstalar();
  },
  async notificar() { try { const s = await desktop.permissions.state('notifications'); if (s === 'denied') await desktop.permissions.manage(); else await desktop.permissions.request(['notifications']); if (await desktop.permissions.state('notifications') === 'granted') { await desktop.notification.show({ body: 'Notificações ligadas.' }); msg('msgInst', 'Notificações ligadas.'); } else msg('msgInst', 'As notificações continuam desligadas.'); } catch { msg('msgInst', 'O sistema bloqueou as notificações neste computador.', true); } verInstalar(); },
  async testarIA() {
    lerFormIA(); msg('msgIA', 'Testando…'); const x = ia(); if (!x) { msg('msgIA', cfgIA.fonte === 'kit' ? 'O kit só responde no app instalado no computador.' : cfgIA.fonte === 'claude' ? 'O Claude não está disponível nesta janela.' : 'Preencha o endereço (https) e o modelo.', true); return; }
    try { const r = await x.texto('Responda só com a palavra: funcionando'); msg('msgIA', `${x.nome} respondeu: ${r.text.trim().slice(0, 80)}`); } catch (e) { msg('msgIA', textoErro(e, 'A IA não respondeu.'), true); }
  },
};
const lerKit = (v) => ({ ...kits[v.id], carta: $('carta')?.value ?? kits[v.id].carta, respostas: kits[v.id].respostas.map((r, i) => ({ pergunta: r.pergunta, resposta: $('resp' + i)?.value ?? r.resposta })) });
// Resultado técnico da última tentativa, para achar a causa de uma falha. Sem dados pessoais.
function registrar(alvo, x) { if (NO_CLAUDE && db) db.doc('diagnostico/' + alvo).set({ ...x, em: agora() }).catch(() => {}); }
async function chamar(tool, input) { try { const r = await kit.chamar(tool, input); if (!r) throw { code: 'falha_kit', message: 'Resposta vazia.' }; return r; } catch (e) { registrar('chamada', { ferramenta: tool, ok: false, codigo: String(e?.code || 'erro').slice(0, 60), mensagem: String(e?.message || '').slice(0, 300) }); throw e; } }

/* ---------- ajustes ---------- */
async function verKit() { const s = await kit.permissao(); $('bPerm').hidden = s !== 'denied'; $('kitSt').textContent = !kit.direto ? 'Funciona no Radar de vagas instalado no computador, com o kit radar-vagas.' : s === 'granted' ? 'Pronto neste computador.' : 'Na primeira vez, o Claude pede acesso total ao computador. Este app usa esse acesso só para abrir o kit em Projects\\radar-vagas.'; }
async function verInstalar() {
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let t, inst = false, not = false;
  if (NO_CLAUDE) {
    try { if (desktop?.notification) { not = await desktop.permissions.state('notifications') !== 'granted'; t = 'Você está no app instalado. Com as notificações ligadas, ele avisa de vagas e currículos novos enquanto estiver aberto.'; } else inst = await desktop?.install?.state() === 'available'; } catch { /* janela sem suporte */ }
    t ??= inst ? 'Instale no computador para abrir pelo menu Iniciar e receber avisos.' : 'No celular, este app abre dentro do Claude, em Artefatos. Para ter um ícone próprio na tela inicial, use a versão instalável do projeto no GitHub.';
  } else t = instalado ? 'Este app já está instalado.' : convite ? (inst = true, 'Instale para abrir direto da tela inicial, mesmo sem internet.') : ios ? 'No iPhone ou iPad, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.' : 'No menu do navegador, escolha Instalar app ou Adicionar à tela inicial.';
  $('txInst').textContent = t; $('bInst').hidden = !inst; $('bNot').hidden = !not;
}
function mostrarIA() {
  const op = NO_CLAUDE ? [['claude', 'Claude'], ['kit', 'Outra IA, pelo kit no computador (Muse e outras)']] : Object.entries(SERVICOS).map(([k, s]) => [k, s.nome]);
  $('iaFonte').innerHTML = op.map(([k, r]) => `<option value="${k}">${r}</option>`).join(''); $('iaFonte').value = NO_CLAUDE ? cfgIA.fonte : cfgIA.servico;
  $('iaServico').hidden = NO_CLAUDE; $('iaKit').hidden = !(NO_CLAUDE && cfgIA.fonte === 'kit');
  if (!NO_CLAUDE) { const s = SERVICOS[cfgIA.servico]; $('iaAjuda').textContent = s.ajuda; $('iaUrl').value = cfgIA.url ?? s.url; $('iaModelo').value = cfgIA.modelo ?? s.modelo; $('iaChave').value = chaveIA; $('iaLembrar').checked = !!local.ler('chave'); }
}
function lerFormIA() {
  if (NO_CLAUDE) { cfgIA = { fonte: $('iaFonte').value }; } else { const s = $('iaFonte').value; cfgIA = { fonte: 'servico', servico: s, nome: SERVICOS[s].nome, url: urlDaIA($('iaUrl').value), modelo: $('iaModelo').value.trim() }; chaveIA = $('iaChave').value.trim(); }
}

/* ---------- formulários ---------- */
let editando = null, modo = 'uma';
function trocarModo(m) { modo = m; $('mUma').hidden = m !== 'uma'; $('mAlerta').hidden = m !== 'alerta'; for (const b of $('modos').children) b.setAttribute('aria-pressed', b.dataset.m === m); $('msgVaga').textContent = ''; }
function abrirForm(v) { editando = v || null; $('dlgT').textContent = v ? 'Editar vaga' : 'Adicionar vaga'; for (const [i, k] of [['fUrl', 'url'], ['fCargo', 'cargo'], ['fEmpresa', 'empresa'], ['fLocal', 'local'], ['fDesc', 'descricao']]) $(i).value = v?.[k] || ''; $('fUrl').readOnly = !!v; $('modos').hidden = !!v; trocarModo('uma'); $('dlg').showModal(); $(v ? 'fDesc' : 'fUrl').focus(); }
$('fVaga').addEventListener('submit', async (e) => {
  e.preventDefault(); const erro = (t, i) => { $('msgVaga').textContent = t; $(i)?.focus(); };
  try {
    if (modo === 'alerta') { const l = U.lerLinkedin($('fTexto').value); if (!l.length) return erro('Não achei links de vagas. Copie o e-mail inteiro, com os links.', 'fTexto'); const r = await incluir(l); $('fTexto').value = ''; $('dlg').close(); recado(r.texto + (r.n ? ' Confira cargo e empresa.' : '')); return; }
    const x = { cargo: $('fCargo').value.trim(), empresa: $('fEmpresa').value.trim(), local: $('fLocal').value.trim(), descricao: $('fDesc').value.trim().slice(0, 20000) }, url = U.https($('fUrl').value.trim());
    if (!url) return erro('Use um link que comece com https://', 'fUrl'); if (!x.cargo) return erro('Escreva o cargo.', 'fCargo'); if (!x.empresa) return erro('Escreva a empresa.', 'fEmpresa');
    if (editando) { await mudar(editando, x); $('dlg').close(); recado('Vaga atualizada.'); return; }
    const r = await incluir([{ url, ...x }]); if (!r.n) return erro('Essa vaga já está no radar.', 'fUrl'); $('dlg').close(); ir('vaga-' + r.id);
  } catch (x) { erro(textoErro(x)); }
});
$('fPerfil').addEventListener('submit', async (e) => { e.preventDefault(); const p = U.normPerfil(Object.fromEntries(CAMPOS_PERFIL.map((c) => [c, $(c).value]))); try { await doc('config/perfil').set(p); for (const c of CAMPOS_PERFIL) delete $(c).dataset.sujo; msg('msgPerfil', 'Salvo.'); } catch (x) { msg('msgPerfil', 'Não consegui salvar. Seu texto continua aqui; tente de novo.'); } });
$('fGupy').addEventListener('submit', async (e) => { e.preventDefault(); msg('msgGupy', 'Buscando…'); try { const r = await chamar('buscar_gupy', { termo: $('termo').value, limite: 30, ...($('modo').value ? { modalidade: $('modo').value } : {}) }); msg('msgGupy', r.vagas.length ? (await incluir(r.vagas)).texto : 'Nenhuma vaga com esse termo. Tente um título mais curto.'); } catch (x) { msg('msgGupy', textoErro(x, 'A Gupy não respondeu.'), true); } });
$('fIA').addEventListener('submit', (e) => { e.preventDefault(); lerFormIA(); if (!NO_CLAUDE && (!cfgIA.url || !cfgIA.modelo)) return msg('msgIA', 'Preencha o endereço, com https, e o modelo.', true); local.por('ia', JSON.stringify(cfgIA)); if (!NO_CLAUDE) { sessao.por('chave', chaveIA); local.por('chave', $('iaLembrar').checked ? chaveIA : ''); } mostrarIA(); msg('msgIA', 'Salvo.'); pintar(); });
$('iaFonte').addEventListener('change', () => { if (NO_CLAUDE) { $('iaKit').hidden = $('iaFonte').value !== 'kit'; } else { const s = SERVICOS[$('iaFonte').value]; $('iaAjuda').textContent = s.ajuda; $('iaUrl').value = s.url; $('iaModelo').value = s.modelo; $('iaChave').value = ''; } msg('msgIA', ''); });

/* ---------- eventos ---------- */
document.addEventListener('click', async (e) => {
  const av = e.target.closest('[data-av]'); if (av) { const a = avisos.find((x) => x.id === av.dataset.av); if (a && !a.lido) Promise.resolve(doc('avisos/' + a.id).update({ lido: true })).catch(() => {}); return; }
  if (e.target.closest('#pular')) { e.preventDefault(); $('conteudo').focus(); return; }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.f !== undefined) { filtro = b.dataset.f; pintarJa(); return; }
  if (b.dataset.m) { trocarModo(b.dataset.m); return; }
  if (b.dataset.aba) { aba = b.dataset.aba; pintarDetalhe(); $('t-' + aba)?.focus(); return; }
  const f = ACAO[b.dataset.a]; if (!f) return;
  try { await f(vagaSel(), b); } catch (x) { recado(textoErro(x)); }
});
document.addEventListener('keydown', (e) => { const t = e.target.closest?.('[role=tab]'); if (!t) return; const i = ABAS.findIndex(([k]) => k === aba), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ABAS.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault(); aba = ABAS[(n + ABAS.length) % ABAS.length][0]; pintarDetalhe(); $('t-' + aba).focus(); });
document.addEventListener('input', (e) => { if (/^(carta|resp\d+)$/.test(e.target.id)) e.target.dataset.sujo = 1; });
document.addEventListener('change', async (e) => {
  const i = e.target.id, v = vagaSel();
  if (i === 'etapa' && v) try { await etapa(v, e.target.value); } catch (x) { recado(textoErro(x)); }
  if (/^(carta|resp\d+)$/.test(i) && v && kits[v.id]) try { const k = lerKit(v), { id, ...d } = k; delete e.target.dataset.sujo; await doc('candidaturas/' + v.id).set(d); } catch (x) { e.target.dataset.sujo = 1; recado(textoErro(x)); }
  if (i === 'ordem') pintarLista();
  if (i === 'tamanho') { local.por('texto', e.target.value); document.documentElement.dataset.texto = e.target.value; }
  if (i === 'arquivo' && e.target.files[0]) { try { const f = e.target.files[0]; if (f.size > 30e6) throw { code: 'tool_error', message: 'Arquivo grande demais.' }; msg('msgDados', 'Importando…'); msg('msgDados', (await importar(await f.text())).texto); } catch (x) { msg('msgDados', x instanceof SyntaxError ? 'Não consegui ler esse arquivo.' : textoErro(x), true); } e.target.value = ''; }
  if (i === 'pdf' && e.target.files[0]) { const f = e.target.files[0]; msg('msgPerfil', 'Lendo o arquivo…'); try { if (f.size > 15e6) throw 0; const t = /\.pdf$/i.test(f.name) ? await lerPdf(f) : await f.text(); if (t.trim().length < 80) throw 0; const tinha = $('cv').value.trim(); $('cv').value = (tinha ? tinha + '\n\n---\n\n' : '') + t; $('cv').dataset.sujo = 1; msg('msgPerfil', tinha ? 'Texto incluído no fim. Apague o que repetir e salve.' : 'Texto lido. Revise e salve.'); } catch { msg('msgPerfil', 'Não consegui ler esse arquivo. Se for escaneado, cole o texto.'); } e.target.value = ''; }
});
let espera; $('busca').addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(pintarLista, 120); });
for (const c of CAMPOS_PERFIL) $(c).addEventListener('input', () => { $(c).dataset.sujo = 1; msg('msgPerfil', 'Alterações não salvas.'); });
$('dlg').addEventListener('click', (e) => { if (e.target === $('dlg') && !$('fUrl').value && !$('fTexto').value) $('dlg').close(); });
addEventListener('hashchange', rota);
matchMedia('(min-width:900px)').addEventListener('change', () => { if (!sel && innerWidth >= 900) sel = visiveis()[0]?.v.id ?? null; pintarJa(); });
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; verInstalar(); });
addEventListener('appinstalled', () => { convite = null; verInstalar(); });
addEventListener('claude:export', (e) => e.detail.setRows?.('#lista', vagas.map((v) => ({ Cargo: v.cargo, Empresa: v.empresa, Local: v.local, Etapa: v.status, Nota: nota(v) ?? '', Link: v.url }))));

/* ---------- avisos do sistema, só no app instalado ---------- */
function icone() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#00a86b'; x.beginPath(); x.roundRect(12, 12, 232, 232, 52); x.fill(); x.strokeStyle = '#04140d'; x.lineWidth = 16; for (const r of [34, 72]) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); } x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(186, 70); x.stroke(); x.fillStyle = '#ffd6e0'; x.beginPath(); x.arc(186, 70, 20, 0, 7); x.fill(); return c.toDataURL('image/png'); }
let ultimaVez = '', avisando = false;
async function notificarNovos() {
  if (!desktop?.notification || !pronto.avisos || avisando) return; avisando = true;
  try {
    ultimaVez ||= local.ler('visto'); const maior = avisos.reduce((m, a) => a.criado > m ? a.criado : m, '');
    if (!ultimaVez) ultimaVez = maior || agora(); else {
      const n = avisos.filter((a) => !a.lido && a.criado > ultimaVez); if (!n.length || await desktop.permissions.state('notifications') !== 'granted') return;
      ultimaVez = maior; const c = n.filter((a) => a.tipo === 'cv').length, m = n.length - c;
      await desktop.notification.show({ body: n.length === 1 ? `${n[0].tipo === 'cv' ? 'Novo currículo' : 'Possível match'}: ${n[0].texto}`.slice(0, 300) : [m && plural(m, 'possível match', 'possíveis matches'), c && plural(c, 'currículo novo', 'currículos novos')].filter(Boolean).join(' e ') });
    } local.por('visto', ultimaVez);
  } catch { /* o sistema recusou */ } finally { avisando = false; }
}

/* ---------- atualização da página sem perder o que foi digitado ---------- */
const hot = window.claude?.hot, GUARDAR = [...CAMPOS_PERFIL, 'busca', 'termo', 'fUrl', 'fCargo', 'fEmpresa', 'fLocal', 'fDesc', 'fTexto'];
hot?.snapshot(() => ({ filtro, aba, c: Object.fromEntries(GUARDAR.map((i) => [i, [$(i).value, $(i).dataset.sujo || '']])), d: $('dlg').open ? { id: editando?.id || '', modo } : null }));
let volta = null;
hot?.ready?.((d) => { if (!d?.c) return; filtro = d.filtro || ''; aba = d.aba || 'analise'; for (const i of GUARDAR) if (d.c[i] && (d.c[i][1] || !CAMPOS_PERFIL.includes(i))) { $(i).value = d.c[i][0]; if (d.c[i][1]) $(i).dataset.sujo = 1; } volta = d.d; pintar(); });

/* ---------- partida ---------- */
(async () => {
  const t0 = local.ler('texto'); document.documentElement.dataset.texto = t0; $('tamanho').value = t0;
  for (const e of document.querySelectorAll('[data-claude],[data-kit]')) e.hidden = !NO_CLAUDE;
  $('bBuscar').hidden = !NO_CLAUDE; if (!NO_CLAUDE) document.querySelector('.acoes [data-a=nova]').classList.add('p');
  $('txDados').textContent = NO_CLAUDE ? 'Ficam na sua conta Claude e aparecem em todos os aparelhos. Quem você convidar para este app também vê o seu currículo.' : 'Ficam só neste aparelho. Para levar a outro, baixe uma cópia aqui e importe lá. Apagar os dados do navegador apaga tudo.';
  mostrarIA(); rota(); verInstalar(); verKit();
  const usar = (n) => NO_CLAUDE ? claude.use(n).catch(() => null) : Promise.resolve(null), fim = (t) => { $('estado').textContent = t; };
  if (NO_CLAUDE) {
    usar('sample').then((s) => { sample = s; pronto.ia = true; pintar(); }); usar('downloads').then((d) => { downloads = d; });
    Promise.all([usar('desktop'), usar('mcp')]).then(([d, m]) => { desktop = d; mcp = m; kit = criarKit({ desktop, mcp }); if (d?.app) d.app.dock.setIcon(icone()).catch(() => {}); verInstalar(); verKit(); notificarNovos(); pintar(); });
  } else { pronto.ia = true; if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {}); }
  const t = setTimeout(() => { if (!pronto.vagas) fim('As vagas não carregaram. Confira a conexão e recarregue a página.'); }, 12000);
  try { db = NO_CLAUDE ? await usar('db') : await (await import('./dados.js')).abrirLocal(); } catch { clearTimeout(t); fim('Este navegador bloqueou o armazenamento. Saia do modo anônimo e tente de novo.'); return; }
  if (!db) { clearTimeout(t); fim('Entre na sua conta do Claude para ver e salvar suas vagas.'); return; }
  const cai = () => { clearTimeout(t); fim('Perdi a conexão com seus dados. Recarregue a página.'); };
  const ouvir = (c, norm, f) => db.collection(c).onSnapshot((s) => { f(s.docs.flatMap((d) => { const x = norm(d.data()); return x ? [{ ...x, id: d.id }] : []; })); if (!s.metadata?.fromCache || s.docs.length) pronto[c] = true; pintar(); }, cai);
  db.doc('config/perfil').onSnapshot((s) => { perfil = U.normPerfil(s.exists ? s.data() : {}); if (!s.metadata?.fromCache || s.exists) pronto.perfil = true; pintarPerfil(); pintar(); }, cai);
  ouvir('vagas', U.normVaga, (l) => { vagas = l; clearTimeout(t); fim(''); if (volta) { const d = volta; volta = null; const v = vagas.find((x) => x.id === d.id), c = GUARDAR.filter((i) => i[0] === 'f').map((i) => [i, $(i).value]); abrirForm(v); trocarModo(d.modo); c.forEach(([i, x]) => { $(i).value = x; }); } });
  ouvir('curriculos', U.normCv, (l) => { cvs = l; }); ouvir('candidaturas', U.normKit, (l) => { kits = Object.fromEntries(l.map((k) => [k.id, k])); }); ouvir('avisos', U.normAviso, (l) => { avisos = l; setTimeout(notificarNovos); });
})();
