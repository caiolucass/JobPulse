// Tudo o que o app faz. Sem HTML: as telas só mostram o estado e chamam estas funções.
import { criarIA } from './lib/ia.js';
import { criarKit } from './lib/kit.js';
import { abrirLocal } from './lib/dados.js';
import { abrirConta, api, quemSou } from './lib/conta.js';
import { pdfDoMarkdown } from './lib/pdf.js';
import * as U from './lib/util.js';
import { LARGO, NO_CLAUDE, ler, local, msg, por, sessao } from './estado.js';
import { ERROS, plural, textoErro, virg } from './textos.js';

const { agora } = U;
export const TELAS = ['vagas', 'curriculo', 'avisos', 'ajustes'];
export const CAMPOS_PERFIL = ['cv', 'alvo', 'tecs', 'cidade', 'pref', 'minimo'];
let db, sample, mcp, downloads, desktop, kit = criarKit({}), convite = null;
const parar = {};

/* ---------- leitura ---------- */
export const temConta = () => !!ler().conta?.usuario;
export function ia() {
  const { cfgIA, chaveIA, conta } = ler();
  if (!NO_CLAUDE && cfgIA.servico === 'conta') return conta?.usuario && conta.ia ? criarIA({ cfg: { fonte: 'kit' }, kit: (_, x) => api('ia', x, 'POST', 290_000) }) : null;
  return criarIA({ cfg: cfgIA, sample, kit: kit.direto ? kit.chamar : null, chave: chaveIA });
}
let memoria = { chave: null };
export function combina(v) {
  const p = ler().perfil, chave = (p?.tecs || '') + '|' + (p?.cv || '') + '|' + (p?.minimo || 3);
  if (memoria.chave !== chave) memoria = { chave, mapa: new Map(), minhas: [...new Set([...U.tecnologias(p?.tecs), ...U.tecnologias(p?.cv)])] };
  const k = v.cargo + '\n' + v.descricao; let r = memoria.mapa.get(k);
  if (!r) memoria.mapa.set(k, r = U.combina(v, memoria.minhas, p?.minimo || 3));
  return r;
}
export const nota = (v) => v.analise?.nota;
export const doVaga = (id) => ler().cvs.filter((c) => c.vagaId === id).sort((a, b) => b.criado.localeCompare(a.criado));
export const vagaSel = () => ler().vagas.find((v) => v.id === ler().sel);
export function visiveis() {
  const { vagas, busca, filtro, ordem } = ler(), q = busca.trim().toLowerCase();
  return vagas.filter((v) => (filtro ? v.status === filtro : v.status !== 'arquivada') && (!q || [v.cargo, v.empresa, v.local, v.descricao].join(' ').toLowerCase().includes(q))).map((v) => ({ v, k: combina(v) }))
    .sort((a, b) => ordem === 'data' ? (b.v.publicada || b.v.criada).localeCompare(a.v.publicada || a.v.criada) : (nota(b.v) ?? -1) - (nota(a.v) ?? -1) || b.k.match - a.k.match || !!a.k.outra - !!b.k.outra || b.k.comuns.length - a.k.comuns.length || b.v.publicada.localeCompare(a.v.publicada));
}

/* ---------- mensagens ---------- */
export const recado = (texto, desfazer) => por({ recado: { texto, desfazer, n: Math.random() } });
export const perguntar = (titulo, texto, sim) => new Promise((ok) => por({ pergunta: { titulo, texto, sim, responder: (r) => { por({ pergunta: null }); ok(r); } } }));
/** Para botões: qualquer falha vira recado, nunca silêncio. */
export const tentar = (f) => async (...a) => { try { return await f(...a); } catch (e) { recado(textoErro(e)); } };

/* ---------- navegação ---------- */
export const VOLTA = { ok: 'Você entrou. Seus dados agora acompanham você em qualquer aparelho.', venceu: 'Sua sessão acabou. Entre de novo; o que você mudou continua neste aparelho.', expirou: 'A entrada demorou demais. Tente de novo.', cancelada: 'Você cancelou a entrada.', falhou: 'O login não respondeu. Tente de novo.', 'sem-email': 'Essa conta não tem um e-mail confirmado.', 'sem-permissao': 'Este e-mail não tem acesso a este app. Quem administra pode liberar em EMAILS_PERMITIDOS.' };
let acabouDeEntrar = false;
export function rota() {
  const h = location.hash.slice(1);
  if (h === 'conteudo') return;
  if (h.startsWith('conta-')) { acabouDeEntrar = h === 'conta-ok'; por({ aviso: h === 'conta-ok' ? '' : VOLTA[h.slice(6)] || '' }); if (acabouDeEntrar) recado(VOLTA.ok); history.replaceState(null, '', '#ajustes'); return rota(); }
  const v = h.startsWith('vaga-') ? h.slice(5) : null, tela = v ? 'vagas' : TELAS.includes(h) ? h : 'vagas';
  por((s) => ({ tela, aba: v && v !== s.sel ? 'analise' : s.aba, sel: v || (tela === 'vagas' && !s.largo ? null : s.sel) }));
}
export const ir = (h) => { if (location.hash.slice(1) === h) rota(); else location.hash = h; };
let escolheu = false;
/** No computador, abre na vaga que mais combina, depois de saber o perfil. */
function escolherPrimeira() { const s = ler(); if (escolheu || !s.pronto.vagas || !s.pronto.perfil) return; escolheu = true; if (!s.sel && s.largo) por({ sel: visiveis()[0]?.v.id ?? null }); }

/* ---------- gravação ---------- */
const doc = (p) => { if (!db) throw { code: 'nao_carregou' }; return db.doc(p); };
const mudar = (v, x) => doc('vagas/' + v.id).update(x);
async function avisar(tipo, texto, vagaId) { const i = U.hash(tipo + vagaId + (tipo === 'cv' ? agora() : '')); await doc('avisos/' + i).set({ tipo, texto, vagaId, criado: agora(), lido: false }); }
export async function incluir(novas) {
  const { pronto, vagas } = ler(); if (!db || !pronto.vagas || !pronto.perfil) throw { code: 'nao_carregou' };
  let n = 0, m = 0, ult = ''; const vistos = new Set(vagas.map((v) => v.id));
  for (const x of novas) {
    const v = U.normVaga({ ...x, status: 'nova', analise: null, criada: agora() }); if (!v) continue;
    const i = U.idVaga(v); if (vistos.has(i)) continue; vistos.add(i);
    await doc('vagas/' + i).set(v); n++; ult = i;
    if (combina(v).match) { m++; await avisar('match', `${v.cargo} · ${v.empresa}`, i); }
  }
  return { n, m, id: ult, texto: n ? `${plural(n, 'vaga adicionada', 'vagas adicionadas')}${m ? `, ${m} com possível match` : ''}.` : 'Nenhuma vaga nova: todas já estavam aqui.' };
}
export async function etapa(v, status) { const antes = v.status; if (antes === status) return; await mudar(v, { status, ...(status === 'enviada' ? { enviadaEm: agora() } : {}) }); recado(`Movida para ${U.ETAPAS.find(([k]) => k === status)[1]}.`, () => mudar(v, { status: antes })); }
const sem = (o, k) => { const r = { ...o }; delete r[k]; return r; };
async function tarefa(v, nome, f) {
  if (ler().ocup[v.id]) return;
  por((s) => ({ falha: sem(s.falha, v.id), ocup: { ...s.ocup, [v.id]: nome } }));
  try { await f(); recado({ analise: 'Análise pronta.', cv: 'Currículo pronto.', kit: 'Candidatura preparada.' }[nome]); } catch (e) { if (e?.code !== 'cancelled') por((s) => ({ falha: { ...s.falha, [v.id]: textoErro(e, e?.code ? 'A resposta foi interrompida. Tente de novo.' : undefined) } })); } finally { delete parar[v.id]; por((s) => ({ ocup: sem(s.ocup, v.id), parcial: sem(s.parcial, v.id) })); }
}
/** Marca o botão como ocupado enquanto a ação roda. */
async function ocupando(nome, f) { if (ler().ocupado[nome]) return; por((s) => ({ ocupado: { ...s.ocupado, [nome]: true } })); try { await f(); } finally { por((s) => ({ ocupado: sem(s.ocupado, nome) })); } }

/* ---------- vaga ---------- */
export const analisar = (v) => tarefa(v, 'analise', async () => {
  const a = U.normAnalise({ ...(await ia().json(U.pedidoAnalise(v, ler().perfil))), em: agora() }); if (!a) throw { code: 'invalid_json' };
  await mudar(v, { analise: a, ...(v.status === 'nova' ? { status: 'analisada' } : {}) });
  if (a.nota >= 4 && !ler().avisos.some((x) => x.tipo === 'match' && x.vagaId === v.id)) await avisar('match', `${v.cargo} · ${v.empresa} (nota ${virg(a.nota)})`, v.id);
});
export const gerar = (v) => tarefa(v, 'cv', async () => {
  const c = parar[v.id] = new AbortController(), { perfil } = ler();
  const r = await ia().texto(U.pedidoCurriculo(v, perfil), { signal: c.signal, onText: ({ text }) => por((s) => ({ parcial: { ...s.parcial, [v.id]: text } })) });
  if (r.truncated) throw { code: 'invalid_json' };
  const t = r.text.replace(/^```(?:markdown)?\n?|\n?```\s*$/g, '').trim();
  await doc('curriculos/' + U.hash(v.id + agora())).set({ vagaId: v.id, markdown: t, conferir: U.conferir(t, perfil.cv).slice(0, 20), criado: agora() });
  if (['nova', 'analisada'].includes(v.status)) await mudar(v, { status: 'curriculo' });
  await avisar('cv', `${v.cargo} · ${v.empresa}`, v.id);
});
export const pararGeracao = (v) => parar[v.id]?.abort();
export const candidatar = (v) => tarefa(v, 'kit', async () => { const k = U.normKit({ ...(await ia().json(U.pedidoCandidatura(v, ler().perfil))), criado: agora() }); if (!k.carta) throw { code: 'invalid_json' }; await doc('candidaturas/' + v.id).set(k); });
export async function salvarKit(v, muda) { const k = sem(ler().kits[v.id], 'id'); await doc('candidaturas/' + v.id).set({ ...k, ...muda }); }
export async function apagarVaga(v) {
  if (!await perguntar('Apagar esta vaga?', `${v.cargo}, ${v.empresa}. Os currículos e textos feitos para ela também serão apagados. Não dá para desfazer.`, 'Apagar')) return;
  const a = ler().avisos.filter((x) => x.vagaId === v.id), k = ler().kits[v.id];
  for (const x of doVaga(v.id)) await doc('curriculos/' + x.id).delete(); for (const x of a) await doc('avisos/' + x.id).delete(); if (k) await doc('candidaturas/' + v.id).delete();
  await doc('vagas/' + v.id).delete(); por({ sel: null }); ir('vagas'); recado('Vaga apagada.');
}
export async function copiar(t) { try { await navigator.clipboard.writeText(t); recado('Copiado.'); } catch { recado('O navegador bloqueou a cópia. Selecione o texto e copie.'); } }
export async function baixarPdf(v) {
  const t = doVaga(v.id)[0].markdown, nome = /^#\s+(.+)/m.exec(t)?.[1].replace(/\*/g, '').trim() || '';
  try { await baixarArquivo(`curriculo-${U.slug([nome, v.empresa, v.cargo].join(' ')).slice(0, 80)}.pdf`, pdfDoMarkdown(t, { titulo: nome ? 'Currículo de ' + nome : 'Currículo', autor: nome }), 'application/pdf'); msg('cv', 'PDF baixado.'); } catch (e) { if (e?.code !== 'declined') msg('cv', 'Não consegui baixar aqui. Use Copiar.', true); }
}
export async function salvarNoCareerOps(v) { msg('cv', 'Salvando no career-ops…'); try { const r = await chamar('salvar_curriculo', { empresa: v.empresa, cargo: v.cargo, markdown: doVaga(v.id)[0].markdown }); msg('cv', r.fatos === 'reprovado' ? `Salvo em ${r.arquivo}, mas a conferência achou problemas: ${r.detalhe}` : `Salvo em ${r.arquivo}.`, r.fatos === 'reprovado'); } catch (e) { msg('cv', textoErro(e, 'O career-ops não respondeu.'), true); } }

/* ---------- formulário de vaga ---------- */
const CAMPOS_VAGA = ['url', 'cargo', 'empresa', 'local', 'descricao'];
export const abrirForm = (v) => por({ form: { id: v?.id || '', modo: 'uma', texto: '', erro: null, ...Object.fromEntries(CAMPOS_VAGA.map((k) => [k, v?.[k] || ''])) } });
export const mudarForm = (x) => por((s) => ({ form: s.form && { ...s.form, ...x } }));
export const fecharForm = () => por({ form: null });
export async function salvarForm() {
  const f = ler().form, erro = (t, campo) => mudarForm({ erro: { t, campo, n: Math.random() } });
  try {
    if (f.modo === 'alerta') { const l = U.lerLinkedin(f.texto); if (!l.length) return erro('Não achei links de vagas. Copie o e-mail inteiro, com os links.', 'fTexto'); const r = await incluir(l); fecharForm(); recado(r.texto + (r.n ? ' Confira cargo e empresa.' : '')); return; }
    const x = { cargo: f.cargo.trim(), empresa: f.empresa.trim(), local: f.local.trim(), descricao: f.descricao.trim().slice(0, 20000) }, url = U.https(f.url.trim());
    if (!url) return erro('Use um link que comece com https://', 'fUrl'); if (!x.cargo) return erro('Escreva o cargo.', 'fCargo'); if (!x.empresa) return erro('Escreva a empresa.', 'fEmpresa');
    if (f.id) { await mudar({ id: f.id }, x); fecharForm(); recado('Vaga atualizada.'); return; }
    const r = await incluir([{ url, ...x }]); if (!r.n) return erro('Essa vaga já está no radar.', 'fUrl'); fecharForm(); ir('vaga-' + r.id);
  } catch (x) { erro(textoErro(x)); }
}

/* ---------- busca ---------- */
async function indeed(tool, input) { mcp ??= await window.claude.use('mcp'); if (!mcp) throw { code: 'server_not_connected' }; const r = await mcp.callTool('Indeed', tool, input); return (r.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('\n') || String(r.payload?.result ?? r.payload ?? ''); }
async function buscarIndeed() {
  const { perfil, vagas } = ler(), cargos = perfil.alvo.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 3);
  const locais = [perfil.cidade.trim(), 'remote'].filter(Boolean), vistos = new Set(vagas.map((v) => v.id)), novas = []; let falhas = 0, fora = 0, ult;
  busca: for (const c of cargos) for (const l of locais) {
    msg('busca', `Buscando ${c}, ${l === 'remote' ? 'remoto' : l}…`); let lista;
    try { lista = U.lerIndeed(await indeed('search_jobs', { search: c, location: l, country_code: 'BR' })); } catch (e) { if (['server_not_connected', 'needs_reauth', 'not_granted', 'approval_required', 'blocked_by_policy', 'rate_limited'].includes(e?.code)) { if (novas.length) { falhas++; break busca; } throw e; } falhas++; ult = e; continue; }
    for (const x of lista) {
      const i = U.idVaga(x); if (vistos.has(i)) continue; vistos.add(i);
      if (combina({ ...x, descricao: '' }).outra) { fora++; continue; }
      x.descricao = ''; if (novas.length < 20) { msg('busca', `Lendo ${x.cargo}, ${x.empresa}…`); try { x.descricao = (await indeed('get_job_details', { job_id: x.jid })).replace(/^[\s\S]*?\*\*Compensation:\*\*.*\n/, '').replace(/^[ \t]+/gm, '').trim(); } catch { /* fica com o resumo */ } }
      if (x.descricao && !combina(x).comuns.length) { fora++; continue; } novas.push(x);
    }
  }
  if (falhas === cargos.length * locais.length) throw ult;
  const r = await incluir(novas);
  msg('busca', r.texto + (fora ? ` ${plural(fora, 'fora do seu perfil ficou', 'fora do seu perfil ficaram')} de lado.` : '') + (falhas ? ' Uma parte da busca falhou; tente de novo mais tarde.' : ''));
}
async function buscarConta() {
  msg('busca', 'Buscando na Gupy…'); if (!await db.sincronizar()) throw { code: 'sem_rede' };
  const r = await api('buscar', {}, 'POST', 120_000); if (r.buscas && r.falhas === r.buscas) throw { code: 'server_unavailable' };
  await db.sincronizar(); msg('busca', r.pulou ? 'Já há uma busca em andamento.' : (r.novas ? `${plural(r.novas, 'vaga nova', 'vagas novas')} da Gupy.` : 'Nenhuma vaga nova na Gupy.') + (r.falhas ? ' Uma parte da busca falhou.' : ''));
}
export const buscarNovas = () => ocupando('busca', async () => {
  if (!ler().pronto.perfil) return;
  if (!ler().perfil.alvo.trim()) return msg('busca', 'Preencha os cargos que você busca, em Currículo.', true);
  try { await (NO_CLAUDE ? buscarIndeed() : buscarConta()); } catch (e) { msg('busca', NO_CLAUDE && e?.code === 'server_not_connected' ? 'O Indeed não está ligado na sua conta Claude. Ligue em Conectores e tente de novo.' : textoErro(e, 'A busca falhou. Tente de novo em alguns minutos.'), true); }
});

/* ---------- currículo base ---------- */
export const rascunho = (x) => { por((s) => ({ rascunho: { ...(s.rascunho || Object.fromEntries(CAMPOS_PERFIL.map((c) => [c, s.perfil?.[c] ?? '']))), ...x } })); msg('perfil', 'Alterações não salvas.'); };
export async function salvarPerfil() { const s = ler(); try { await doc('config/perfil').set(U.normPerfil({ ...s.perfil, ...s.rascunho })); por({ rascunho: null }); msg('perfil', 'Salvo.'); } catch { msg('perfil', 'Não consegui salvar. Seu texto continua aqui; tente de novo.'); } }
export async function trazerCv() { msg('perfil', 'Lendo cv.md…'); try { const r = await chamar('ler_curriculo'); rascunho({ cv: r.markdown }); msg('perfil', 'Trazido do career-ops. Revise e salve.'); } catch (e) { msg('perfil', textoErro(e, 'O career-ops não respondeu.')); } }
export async function lerArquivoCv(f) {
  msg('perfil', 'Lendo o arquivo…');
  try {
    if (f.size > 15e6) throw 0; const t = /\.pdf$/i.test(f.name) ? await (await import('./lib/lerPdf.js')).lerPdf(f) : await f.text(); if (t.trim().length < 80) throw 0;
    const s = ler(), tinha = (s.rascunho?.cv ?? s.perfil?.cv ?? '').trim(); rascunho({ cv: (tinha ? tinha + '\n\n---\n\n' : '') + t }); msg('perfil', tinha ? 'Texto incluído no fim. Apague o que repetir e salve.' : 'Texto lido. Revise e salve.');
  } catch { msg('perfil', 'Não consegui ler esse arquivo. Se for escaneado, cole o texto.'); }
}

/* ---------- avisos ---------- */
export const lerAviso = (a) => { if (!a.lido) Promise.resolve(doc('avisos/' + a.id).update({ lido: true })).catch(() => {}); };
export async function lerTodos() { for (const a of ler().avisos.filter((x) => !x.lido)) await doc('avisos/' + a.id).update({ lido: true }); }

/* ---------- cópia dos dados ---------- */
async function baixarArquivo(nome, dados, tipo = 'application/json') {
  if (downloads) { await downloads.save({ filename: nome, data: dados }); return; }
  if (NO_CLAUDE) throw { code: 'unavailable' };
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([dados], { type: tipo })); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const mapa = (l) => Object.fromEntries(l.map(({ id, ...x }) => [id, x]));
const copia = () => { const s = ler(); return JSON.stringify({ formato: 'radar-vagas/copia-1', criada: agora(), perfil: s.perfil, vagas: mapa(s.vagas), curriculos: mapa(s.cvs), candidaturas: mapa(Object.values(s.kits)), avisos: mapa(s.avisos) }, null, 1); };
export async function exportar() { try { await baixarArquivo(`radar-de-vagas-${agora().slice(0, 10)}.json`, copia()); msg('dados', 'Cópia baixada. Ela tem seu currículo: guarde em lugar seguro.'); } catch (e) { if (e?.code !== 'declined') msg('dados', 'Não consegui baixar aqui. Use Copiar como texto.', true); } }
export const copiarTudo = () => copiar(copia());
const quem = () => { const s = ler(); return { vagas: new Set(s.vagas.map((x) => x.id)), curriculos: new Set(s.cvs.map((x) => x.id)), candidaturas: new Set(Object.keys(s.kits)), avisos: new Set(s.avisos.map((x) => x.id)) }; };
async function importar(t) {
  if (!/^\s*[{[]/.test(t)) return incluir(U.lerPipeline(t));
  const c = U.lerCopia(t), { pronto: p, perfil } = ler();
  if (!c) { const j = JSON.parse(t); return incluir(Array.isArray(j) ? j : j.vagas || []); }
  if (!['vagas', 'curriculos', 'candidaturas', 'avisos', 'perfil'].every((k) => p[k])) throw { code: 'nao_carregou' };
  let n = 0; const tem = quem();
  for (const k of Object.keys(tem)) for (const [i, d] of c[k]) if (!tem[k].has(i)) { await doc(k + '/' + i).set(d); n++; }
  let x = ''; if (c.perfil?.cv && !perfil.cv) { await doc('config/perfil').set(c.perfil); x = ' Seu currículo base também veio.'; }
  return { texto: `${plural(n, 'item importado', 'itens importados')}.${x}` };
}
export async function importarArquivo(f) { try { if (f.size > 30e6) throw { code: 'tool_error', message: 'Arquivo grande demais.' }; msg('dados', 'Importando…'); msg('dados', (await importar(await f.text())).texto); } catch (x) { msg('dados', x instanceof SyntaxError ? 'Não consegui ler esse arquivo.' : textoErro(x), true); } }

/* ---------- conta ---------- */
const lembrar = (c) => local.por('conta', JSON.stringify({ email: c.usuario.email, nome: c.usuario.nome, servidor: { google: c.google, linkedin: c.linkedin, email: c.email, ia: c.ia, querEmail: c.querEmail } }));
const lembrada = () => { try { return JSON.parse(local.ler('conta') || 'null'); } catch { return null; } };
const recarregar = () => { history.replaceState(null, '', '#ajustes'); location.reload(); };
/** Abre na hora o que está no aparelho; o servidor, que pode estar acordando, é consultado em seguida. */
async function abrirDados() {
  const antes = lembrada(); let c = null;
  if (!antes?.email) {
    // Com servidor, nada aparece antes do login. Sem servidor (desenvolvimento), os dados ficam só no aparelho.
    por({ estado: acabouDeEntrar ? 'Entrando…' : 'Conectando ao servidor…' }); c = await quemSou();
    if (!c) return abrirLocal();
    if (!c.usuario) { por({ conta: c, porta: true, estado: '' }); return null; }
    lembrar(c);
  }
  const email = c?.usuario.email ?? antes.email; por({ conta: c ?? { ...antes.servidor, usuario: antes } });
  const d = await abrirConta(email, { aoMudar: (s) => { if (s === 'conta_expirou') por((x) => ({ porta: true, conta: { ...x.conta, venceu: true } })); s === 'indo' ? msg('conta', 'Sincronizando…') : s === 'ok' ? msg('conta', 'Tudo sincronizado.') : msg('conta', textoErro({ code: s }, ERROS.servidor_erro), true); } });
  const l = await abrirLocal(); por({ levar: Object.keys(l.tudo()).length > 0 }); l.fechar();
  if (c) await d.sincronizar(); else quemSou().then((x) => {
    if (x?.usuario && x.usuario.email !== email) { lembrar(x); return recarregar(); }
    if (x?.usuario) { lembrar(x); por({ conta: x }); } else por((s) => ({ conta: { ...s.conta, ...(x?.servidor ? { ...x, usuario: s.conta.usuario, venceu: true } : {}) }, porta: !!x?.servidor }));
    if (!x?.servidor || x.usuario) d.sincronizar();
  });
  return d;
}
export const sincronizarConta = () => ocupando('conta', () => db.sincronizar());
export async function levarConta() {
  const l = await abrirLocal(), x = l.tudo(); l.fechar(); const tem = quem(), { perfil } = ler(); let n = 0;
  for (const [k, d] of Object.entries(x)) { const [c, i] = k.split('/'); if (k === 'config/perfil' ? !perfil.cv : tem[c] && !tem[c].has(i)) { await doc(k).set(d); n++; } }
  recado(n ? plural(n, 'item trazido para a conta', 'itens trazidos para a conta') + '.' : 'A conta já tem tudo o que está neste aparelho.');
}
export async function ligarEmail(sim) { const marcar = (querEmail) => por((s) => ({ conta: { ...s.conta, querEmail } })); marcar(sim); try { await api('avisos', { sim }); msg('conta', sim ? 'E-mails ligados.' : 'E-mails desligados.'); } catch (x) { marcar(!sim); msg('conta', textoErro(x), true); } }
export const testarEmail = () => ocupando('email', async () => { msg('conta', 'Enviando…'); try { await api('email', {}); msg('conta', `Enviado para ${ler().conta.usuario.email}. Veja também o spam.`); } catch (e) { msg('conta', textoErro(e, ERROS.servidor_erro), true); } });
export async function sair() {
  const { conta } = ler(); if (!conta.venceu) await db.sincronizar(); const p = db.pendentes();
  if (p && !await perguntar('Sair sem sincronizar?', `${plural(p, 'mudança ainda não foi enviada', 'mudanças ainda não foram enviadas')} para a conta e ${p === 1 ? 'será perdida' : 'serão perdidas'}.`, 'Sair mesmo assim')) return;
  if (!conta.venceu) try { await api('sair', {}); } catch (e) { return msg('conta', textoErro(e), true); }
  await db.esquecer(); local.por('conta', ''); recarregar();
}
export async function sairDeTudo() {
  if (!await perguntar('Sair de todos os aparelhos?', 'Todas as sessões abertas acabam agora, inclusive esta. Use se perdeu um aparelho ou não reconhece um acesso.', 'Sair de todos')) return;
  await db.sincronizar(); try { await api('sair-de-tudo', {}); } catch (e) { return msg('conta', textoErro(e, ERROS.servidor_erro), true); }
  await db.esquecer(); local.por('conta', ''); recarregar();
}
export const verAcessos = () => api('acessos').then((acessos) => por({ acessos })).catch(() => {});
export async function apagarConta() {
  if (!await perguntar('Apagar sua conta?', 'Vagas, currículos, textos e avisos serão apagados do servidor e deste aparelho. Não dá para desfazer. Se quiser guardar, cancele e baixe uma cópia antes.', 'Apagar tudo')) return;
  try { await api('dados', undefined, 'DELETE'); } catch (e) { return msg('conta', textoErro(e, ERROS.servidor_erro), true); }
  await db.esquecer(); local.por('conta', ''); recarregar();
}

/* ---------- career-ops, pelo kit ---------- */
// Resultado técnico da última tentativa, para achar a causa de uma falha. Sem dados pessoais.
async function chamar(tool, input) { try { const r = await kit.chamar(tool, input); if (!r) throw { code: 'falha_kit', message: 'Resposta vazia.' }; return r; } catch (e) { if (NO_CLAUDE && db) db.doc('diagnostico/chamada').set({ ferramenta: tool, ok: false, codigo: String(e?.code || 'erro').slice(0, 60), mensagem: String(e?.message || '').slice(0, 300), em: agora() }).catch(() => {}); throw e; } }
export async function verKit() { const s = await kit.permissao(); por({ perm: s === 'denied', kitSt: !kit.direto ? 'Funciona no Radar de vagas instalado no computador, com o kit radar-vagas.' : s === 'granted' ? 'Pronto neste computador.' : 'Na primeira vez, o Claude pede acesso total ao computador. Este app usa esse acesso só para abrir o kit em Projects\\radar-vagas.' }); }
export const sincronizarKit = () => ocupando('kit', async () => {
  msg('co', 'Conversando com o career-ops…');
  try {
    const s = await chamar('status'); if (!s.instalado) throw { code: 'tool_error', message: `O kit respondeu, mas não achou o career-ops em ${s.pasta}.` };
    const l = await chamar('listar_pipeline', { limite: 500 }), la = new Set(l.vagas.map((v) => U.idVaga(v))), antes = ler().vagas, r = await incluir(l.vagas);
    const levar = antes.filter((v) => v.status !== 'arquivada' && !la.has(v.id)).slice(0, 200).map(({ url, empresa, cargo, local: lo }) => ({ url, empresa, cargo, local: lo }));
    const e = levar.length ? (await chamar('adicionar_vagas', { vagas: levar })).adicionadas : 0;
    msg('co', `Sincronizado com o career-ops ${s.versao}: ${plural(la.size + e, 'vaga', 'vagas')} lá. ${r.n ? r.texto : ''} ${e ? plural(e, 'enviada agora', 'enviadas agora') + '.' : ''}`.trim());
  } catch (e) { msg('co', textoErro(e, 'O career-ops não respondeu.'), true); } finally { verKit(); }
});
export const varrer = () => ocupando('kit', async () => { msg('co', 'Varrendo os portais. Pode levar alguns minutos…'); try { const r = await chamar('varrer_portais'); msg('co', (await incluir(r.vagas)).texto + (r.incompleta ? ' Alguns portais não responderam.' : '')); } catch (e) { msg('co', textoErro(e, 'A varredura falhou.') + ' Se ela demorou, pode ter terminado: sincronize em alguns minutos.', true); } });
export const buscarGupy = (termo, modalidade) => ocupando('gupy', async () => { msg('gupy', 'Buscando…'); try { const r = await chamar('buscar_gupy', { termo, limite: 30, ...(modalidade ? { modalidade } : {}) }); msg('gupy', r.vagas.length ? (await incluir(r.vagas)).texto : 'Nenhuma vaga com esse termo. Tente um título mais curto.'); } catch (x) { msg('gupy', textoErro(x, 'A Gupy não respondeu.'), true); } });
export async function permissoes() { try { await desktop.permissions.manage(); } catch { /* a pessoa fechou */ } verKit(); }

/* ---------- IA ---------- */
export function salvarIA(cfg, chave, guardar) {
  if (!NO_CLAUDE && cfg.servico !== 'conta' && (!cfg.url || !cfg.modelo)) return msg('ia', 'Preencha o endereço, com https, e o modelo.', true);
  por({ cfgIA: cfg, chaveIA: chave }); local.por('ia', JSON.stringify(cfg)); if (!NO_CLAUDE) { sessao.por('chave', chave); local.por('chave', guardar ? chave : ''); } msg('ia', 'Salvo.');
}
export const testarIA = (cfg, chave) => ocupando('ia', async () => {
  por({ cfgIA: cfg, chaveIA: chave }); msg('ia', 'Testando…'); const x = ia();
  if (!x) return msg('ia', cfg.servico === 'conta' ? 'Entre na sua conta para usar esta IA.' : cfg.fonte === 'kit' ? 'O kit só responde no app instalado no computador.' : cfg.fonte === 'claude' ? 'O Claude não está disponível nesta janela.' : 'Preencha o endereço (https) e o modelo.', true);
  try { const r = await x.texto('Responda só com a palavra: funcionando'); msg('ia', `${x.nome} respondeu: ${r.text.trim().slice(0, 80)}`); } catch (e) { msg('ia', textoErro(e, 'A IA não respondeu.'), true); }
});

/* ---------- instalar e notificar ---------- */
export async function verInstalar() {
  const instalado = matchMedia('(display-mode: standalone)').matches || navigator.standalone, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let t, inst = false, not = false;
  if (NO_CLAUDE) {
    try { if (desktop?.notification) { not = await desktop.permissions.state('notifications') !== 'granted'; t = 'Você está no app instalado. Com as notificações ligadas, ele avisa de vagas e currículos novos enquanto estiver aberto.'; } else inst = await desktop?.install?.state() === 'available'; } catch { /* janela sem suporte */ }
    t ??= inst ? 'Instale no computador para abrir pelo menu Iniciar e receber avisos.' : 'No celular, este app abre dentro do Claude, em Artefatos. Para ter um ícone próprio na tela inicial, use a versão do site.';
  } else t = instalado ? 'Este app já está instalado.' : convite ? (inst = true, 'Instale para abrir direto da tela inicial, mesmo sem internet.') : ios ? 'No iPhone ou iPad, abra no Safari, toque em Compartilhar e em Adicionar à Tela de Início.' : 'No menu do navegador, escolha Instalar app ou Adicionar à tela inicial.';
  por({ inst: { t, inst, not } });
}
export async function instalar() {
  if (convite) { convite.prompt(); const r = await convite.userChoice; convite = null; msg('inst', r.outcome === 'accepted' ? 'Instalando…' : 'Instalação cancelada.'); return verInstalar(); }
  try { const r = await desktop.install.request(); msg('inst', { installed: 'Instalando. Depois, abra o Radar de vagas pelo menu Iniciar.', cancelled: 'Instalação cancelada.' }[r] || 'Não foi possível instalar aqui.'); } catch { msg('inst', 'Não foi possível instalar aqui.', true); } verInstalar();
}
export async function ligarNotificacoes() { try { const s = await desktop.permissions.state('notifications'); if (s === 'denied') await desktop.permissions.manage(); else await desktop.permissions.request(['notifications']); if (await desktop.permissions.state('notifications') === 'granted') { await desktop.notification.show({ body: 'Notificações ligadas.' }); msg('inst', 'Notificações ligadas.'); } else msg('inst', 'As notificações continuam desligadas.'); } catch { msg('inst', 'O sistema bloqueou as notificações neste computador.', true); } verInstalar(); }
function icone() { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#2f54eb'; x.beginPath(); x.roundRect(12, 12, 232, 232, 52); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 16; for (const r of [34, 72]) { x.beginPath(); x.arc(128, 128, r, 0, 7); x.stroke(); } x.lineCap = 'round'; x.beginPath(); x.moveTo(128, 128); x.lineTo(186, 70); x.stroke(); x.fillStyle = '#c6f24e'; x.beginPath(); x.arc(186, 70, 20, 0, 7); x.fill(); return c.toDataURL('image/png'); }
let ultimaVez = '', avisando = false;
async function notificarNovos() {
  const { pronto, avisos } = ler(); if (!desktop?.notification || !pronto.avisos || avisando) return; avisando = true;
  try {
    ultimaVez ||= local.ler('visto'); const maior = avisos.reduce((m, a) => a.criado > m ? a.criado : m, '');
    if (!ultimaVez) ultimaVez = maior || agora(); else {
      const n = avisos.filter((a) => !a.lido && a.criado > ultimaVez); if (!n.length || await desktop.permissions.state('notifications') !== 'granted') return;
      ultimaVez = maior; const c = n.filter((a) => a.tipo === 'cv').length, m = n.length - c;
      await desktop.notification.show({ body: n.length === 1 ? `${n[0].tipo === 'cv' ? 'Novo currículo' : 'Possível match'}: ${n[0].texto}`.slice(0, 300) : [m && plural(m, 'possível match', 'possíveis matches'), c && plural(c, 'currículo novo', 'currículos novos')].filter(Boolean).join(' e ') });
    } local.por('visto', ultimaVez);
  } catch { /* o sistema recusou */ } finally { avisando = false; }
}
export function tamanhoTexto(t) { local.por('texto', t); document.documentElement.dataset.texto = t; por({ texto: t }); }

/* ---------- partida ---------- */
export async function iniciar() {
  document.documentElement.dataset.texto = ler().texto;
  addEventListener('hashchange', rota);
  LARGO.addEventListener('change', () => { por({ largo: LARGO.matches }); if (LARGO.matches && !ler().sel) por({ sel: visiveis()[0]?.v.id ?? null }); });
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; verInstalar(); });
  addEventListener('appinstalled', () => { convite = null; verInstalar(); });
  addEventListener('claude:export', (e) => e.detail.setRows?.('#lista', ler().vagas.map((v) => ({ Cargo: v.cargo, Empresa: v.empresa, Local: v.local, Etapa: v.status, Nota: nota(v) ?? '', Link: v.url }))));
  // Atualização da página dentro do Claude sem perder o que foi digitado.
  const hot = window.claude?.hot;
  hot?.snapshot(() => { const { filtro, aba, busca, rascunho: r, form } = ler(); return { filtro, aba, busca, rascunho: r, form }; });
  hot?.ready?.((d) => { if (d && typeof d === 'object') por({ filtro: d.filtro || '', aba: d.aba || 'analise', busca: d.busca || '', rascunho: d.rascunho || null, form: d.form || null }); });
  rota(); verInstalar(); verKit();
  const usar = (n) => NO_CLAUDE ? window.claude.use(n).catch(() => null) : Promise.resolve(null), pronto = (k) => por((s) => ({ pronto: { ...s.pronto, [k]: true } }));
  if (NO_CLAUDE) {
    usar('sample').then((s) => { sample = s; pronto('ia'); }); usar('downloads').then((d) => { downloads = d; });
    Promise.all([usar('desktop'), usar('mcp')]).then(([d, m]) => { desktop = d; mcp = m; kit = criarKit({ desktop, mcp }); if (d?.app) d.app.dock.setIcon(icone()).catch(() => {}); verInstalar(); verKit(); notificarNovos(); });
  } else { pronto('ia'); if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.storage?.persist?.().catch(() => {}); }
  const fim = (estado) => por({ estado }), t = setTimeout(() => { if (!ler().pronto.vagas) fim('As vagas não carregaram. Confira a conexão e recarregue a página.'); }, NO_CLAUDE ? 12000 : 60000);
  try { db = NO_CLAUDE ? await usar('db') : await abrirDados(); } catch { clearTimeout(t); return fim('Este navegador bloqueou o armazenamento. Saia do modo anônimo e tente de novo.'); }
  if (!db) { clearTimeout(t); if (ler().porta) return; return fim('Entre na sua conta do Claude para ver e salvar suas vagas.'); }
  const cai = () => { clearTimeout(t); fim('Perdi a conexão com seus dados. Recarregue a página.'); };
  const ouvir = (c, norm, f) => db.collection(c).onSnapshot((s) => { f(s.docs.flatMap((d) => { const x = norm(d.data()); return x ? [{ ...x, id: d.id }] : []; })); if (!s.metadata?.fromCache || s.docs.length) pronto(c); escolherPrimeira(); }, cai);
  db.doc('config/perfil').onSnapshot((s) => { por({ perfil: U.normPerfil(s.exists ? s.data() : {}) }); if (!s.metadata?.fromCache || s.exists) pronto('perfil'); escolherPrimeira(); }, cai);
  ouvir('vagas', U.normVaga, (vagas) => { clearTimeout(t); por({ vagas, estado: '' }); }); ouvir('curriculos', U.normCv, (cvs) => por({ cvs })); ouvir('candidaturas', U.normKit, (l) => por({ kits: Object.fromEntries(l.map((k) => [k.id, k])) })); ouvir('avisos', U.normAviso, (avisos) => { por({ avisos }); setTimeout(notificarNovos); });
}
