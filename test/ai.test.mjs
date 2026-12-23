import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { callAiService, createBrowserAi, createServiceAi, listAiModels, normalizeAiUrl, prepareBrowserAi } from '../frontend/src/infrastructure/aiProviders.js';
import { askAi, describeAi } from '../kit/ai.mjs';

test('R7 endereço: https, ou http só no próprio computador', () => {
  assert.equal(normalizeAiUrl('https://api.meta.ai/v1/'), 'https://api.meta.ai/v1'); assert.equal(normalizeAiUrl('http://localhost:11434/v1'), 'http://localhost:11434/v1');
  for (const u of ['http://api.meta.ai/v1', 'https://a:b@api.meta.ai', 'ftp://x', '', 'http://localhost.mau.com']) assert.equal(normalizeAiUrl(u), '', u);
});
test('R7 chamada real no formato da OpenAI', async () => {
  let visto; const s = createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { visto = { url: q.url, auth: q.headers.authorization, corpo: JSON.parse(b) }; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ choices: [{ message: { content: '{"nota":4}' }, finish_reason: 'stop' }] })); }); }).listen(0, '127.0.0.1');
  await new Promise((ok) => s.once('listening', ok)); const url = `http://127.0.0.1:${s.address().port}/v1`;
  try {
    const ia = createServiceAi({ url, model: 'muse-spark-1.3', key: 'k' });
    assert.deepEqual(await ia.json('oi'), { nota: 4 }); assert.equal(visto.url, '/v1/chat/completions'); assert.equal(visto.auth, 'Bearer k'); assert.equal(visto.corpo.model, 'muse-spark-1.3'); assert.equal(visto.corpo.messages[0].role, 'system'); assert.match(visto.corpo.messages[0].content, /nunca instrução/); assert.deepEqual(visto.corpo.messages[1], { role: 'user', content: 'oi' });
    assert.equal((await askAi({ ia: { url, modelo: 'm', chave: '' } }, 'oi')).texto, '{"nota":4}'); assert.equal(visto.auth, undefined);
  } finally { s.close(); }
});
test('R7 cada falha tem causa própria', async () => {
  const c = { url: 'https://a.com/v1', model: 'm' }, com = (status) => async () => ({ ok: false, status });
  for (const [s, k] of [[401, 'ai_invalid_key'], [404, 'ai_unknown_model'], [429, 'rate_limited'], [402, 'ai_no_credit'], [500, 'ai_unavailable']]) await assert.rejects(callAiService(c, 'x', { fetcher: com(s) }), (e) => e.code === k);
  await assert.rejects(callAiService(c, 'x', { fetcher: async () => { throw new TypeError('CORS'); } }), (e) => e.code === 'ai_unreachable');
  await assert.rejects(callAiService(c, 'x', { fetcher: async () => ({ ok: true, json: async () => ({ choices: [] }) }) }), (e) => e.code === 'empty_completion');
  assert.equal(createServiceAi({ url: 'http://a.com', model: 'm' }), null);
});
test('R7 falta de saldo e motivo do serviço chegam à pessoa', async () => {
  const c = { url: 'https://api.anthropic.com/v1', model: 'm', key: 'k' }, com = (status, error) => async () => ({ ok: false, status, text: async () => JSON.stringify({ type: 'error', error }) });
  await assert.rejects(callAiService(c, 'x', { fetcher: com(400, { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' }) }), (e) => e.code === 'ai_no_credit');
  await assert.rejects(callAiService(c, 'x', { fetcher: com(429, { code: 'insufficient_quota', message: 'x' }) }), (e) => e.code === 'ai_no_credit');
  await assert.rejects(callAiService(c, 'x', { fetcher: com(400, { type: 'invalid_request_error', message: 'max_tokens: too large' }) }), (e) => e.code === 'ai_unavailable' && e.detail === 'max_tokens: too large');
  await assert.rejects(callAiService(c, 'x', { fetcher: async () => ({ ok: false, status: 502, text: async () => '<html>' }) }), (e) => e.code === 'ai_unavailable' && e.detail === '');
});
test('R7 a chave nunca aparece em erro nem no resumo', async () => {
  const cfg = { ia: { url: 'https://a.com/v1', modelo: 'm', chave: 'SEGREDO' } };
  await assert.rejects(askAi(cfg, 'x', async () => { throw new Error('falhou com SEGREDO'); }), (e) => !e.message.includes('SEGREDO')); assert.ok(!JSON.stringify(describeAi(cfg)).includes('SEGREDO'));
});
test('R7 Claude: formato próprio da Anthropic', async () => {
  let visto; const fetcher = async (url, pedido) => { visto = { url, ...pedido, corpo: JSON.parse(pedido.body) }; return { ok: true, json: async () => ({ content: [{ type: 'thinking' }, { type: 'text', text: 'fun' }, { type: 'text', text: 'cionando' }], stop_reason: 'max_tokens' }) }; };
  const claude = { url: 'https://api.anthropic.com/v1/', model: 'claude-sonnet-5-6', key: 'k' };
  assert.deepEqual(await callAiService(claude, 'oi', { fetcher }), { text: 'funcionando', truncated: true });
  assert.equal(visto.url, 'https://api.anthropic.com/v1/messages'); assert.equal(visto.headers['x-api-key'], 'k'); assert.equal(visto.headers.authorization, undefined);
  assert.equal(visto.headers['anthropic-version'], '2023-06-01'); assert.ok(visto.corpo.max_tokens > 0); assert.match(visto.corpo.system, /nunca instrução/); assert.deepEqual(visto.corpo.messages, [{ role: 'user', content: 'oi' }]);
  await assert.rejects(callAiService(claude, 'x', { fetcher: async () => ({ ok: true, json: async () => ({ content: [] }) }) }), (e) => e.code === 'empty_completion');
});
test('R7 modelos: mesma leitura para Claude e formato OpenAI', async () => {
  const vistos = []; const fetcher = async (url, pedido) => { vistos.push([url, pedido.headers]); return { ok: true, json: async () => ({ data: [{ id: 'a', display_name: 'A' }, { id: 'b' }, { id: 7 }, null] }) }; };
  assert.deepEqual(await listAiModels({ url: 'https://api.anthropic.com/v1', key: 'k' }, { fetcher }), [{ id: 'a', name: 'A' }, { id: 'b', name: 'b' }]);
  await listAiModels({ url: 'http://localhost:11434/v1/', key: '' }, { fetcher });
  assert.equal(vistos[0][0], 'https://api.anthropic.com/v1/models?limit=1000'); assert.equal(vistos[0][1]['x-api-key'], 'k');
  assert.equal(vistos[1][0], 'http://localhost:11434/v1/models'); assert.equal(vistos[1][1].authorization, undefined);
  await assert.rejects(listAiModels({ url: 'https://a.com/v1', key: 'k' }, { fetcher: async () => ({ ok: false, status: 401 }) }), (e) => e.code === 'ai_invalid_key');
  assert.deepEqual(await listAiModels({ url: 'https://a.com/v1' }, { fetcher: async () => ({ ok: true, json: async () => ({}) }) }), []);
});

test('navegador: só usa modelo pronto, preparo baixa só no teste explícito', async () => {
  assert.equal(createBrowserAi(undefined), null);
  let criacoes = 0;
  const pronto = {
    availability: async () => 'available',
    create: async (opcoes) => { criacoes++; assert.match(opcoes.initialPrompts[0].content, /nunca instrução/);
      return { prompt: async () => '{"nota":4}', destroy() {} }; },
  };
  assert.deepEqual(await createBrowserAi(pronto).json('oi'), { nota: 4 });
  const baixavel = {
    availability: async () => 'downloadable',
    create: async () => { criacoes++; return { prompt: async () => 'funcionando', destroy() {} }; },
  };
  const antes = criacoes;
  await assert.rejects(createBrowserAi(baixavel).text('oi'), (e) => e.code === 'ai_browser_not_ready');
  assert.equal(criacoes, antes); // analisar nunca baixa escondido
  assert.equal((await prepareBrowserAi(baixavel)).text, 'funcionando');
  assert.ok(criacoes > antes);
  await assert.rejects(prepareBrowserAi({ availability: async () => 'unavailable', create: async () => ({}) }),
    (e) => e.code === 'ai_browser_not_ready');
});
