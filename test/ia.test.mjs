import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { chamarServico, criarIA, urlDaIA } from '../frontend/src/lib/ia.js';
import { perguntarIA, resumoIA } from '../src/ia.mjs';

test('R7 endereço: https, ou http só no próprio computador', () => {
  assert.equal(urlDaIA('https://api.meta.ai/v1/'), 'https://api.meta.ai/v1'); assert.equal(urlDaIA('http://localhost:11434/v1'), 'http://localhost:11434/v1');
  for (const u of ['http://api.meta.ai/v1', 'https://a:b@api.meta.ai', 'ftp://x', '', 'http://localhost.mau.com']) assert.equal(urlDaIA(u), '', u);
});
test('R7 chamada real no formato da OpenAI', async () => {
  let visto; const s = createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { visto = { url: q.url, auth: q.headers.authorization, corpo: JSON.parse(b) }; r.setHeader('content-type', 'application/json'); r.end(JSON.stringify({ choices: [{ message: { content: '{"nota":4}' }, finish_reason: 'stop' }] })); }); }).listen(0, '127.0.0.1');
  await new Promise((ok) => s.once('listening', ok)); const url = `http://127.0.0.1:${s.address().port}/v1`;
  try {
    const ia = criarIA({ cfg: { fonte: 'servico', url, modelo: 'muse-spark-1.3' }, chave: 'k' });
    assert.deepEqual(await ia.json('oi'), { nota: 4 }); assert.equal(visto.url, '/v1/chat/completions'); assert.equal(visto.auth, 'Bearer k'); assert.equal(visto.corpo.model, 'muse-spark-1.3'); assert.equal(visto.corpo.messages[0].content, 'oi');
    assert.equal((await perguntarIA({ ia: { url, modelo: 'm', chave: '' } }, 'oi')).texto, '{"nota":4}'); assert.equal(visto.auth, undefined);
  } finally { s.close(); }
});
test('R7 cada falha tem causa própria', async () => {
  const c = { url: 'https://a.com/v1', modelo: 'm' }, com = (status) => async () => ({ ok: false, status });
  for (const [s, k] of [[401, 'ia_chave'], [404, 'ia_modelo'], [429, 'rate_limited'], [402, 'ia_saldo'], [500, 'ia_erro']]) await assert.rejects(chamarServico(c, 'x', { buscar: com(s) }), (e) => e.code === k);
  await assert.rejects(chamarServico(c, 'x', { buscar: async () => { throw new TypeError('CORS'); } }), (e) => e.code === 'ia_rede');
  await assert.rejects(chamarServico(c, 'x', { buscar: async () => ({ ok: true, json: async () => ({ choices: [] }) }) }), (e) => e.code === 'empty_completion');
  assert.equal(criarIA({ cfg: { fonte: 'kit' }, kit: null }), null);
});
test('R7 a chave nunca aparece em erro nem no resumo', async () => {
  const cfg = { ia: { url: 'https://a.com/v1', modelo: 'm', chave: 'SEGREDO' } };
  await assert.rejects(perguntarIA(cfg, 'x', async () => { throw new Error('falhou com SEGREDO'); }), (e) => !e.message.includes('SEGREDO')); assert.ok(!JSON.stringify(resumoIA(cfg)).includes('SEGREDO'));
});
