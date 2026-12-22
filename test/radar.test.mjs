import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { config, lerEnv } from '../src/config.mjs';
import { interpretarPipeline, slug, urlSegura } from '../src/career-ops.mjs';
import { buscarGupy, converter } from '../src/gupy.mjs';
import { avisoDeMatch, comandoDesktop, notificar } from '../src/notificar.mjs';
import { rodada } from '../src/radar.mjs';

const novoCfg = (extra) => ({ notaMinima: 4, dias: 7, desktop: true, ntfyTopico: '', estado: join(mkdtempSync(join(tmpdir(), 'radar-t-')), 'e.json'), ...extra });
const vaga = (n) => ({ url: `https://x.gupy.io/job/${n}`, empresa: 'Acme', cargo: `Java ${n}` });

test('R1 pipeline: lê pendentes, ignora feitas e links inseguros', () => {
  const v = interpretarPipeline('## Pending\n- [ ] https://a.gupy.io/job/1 | Acme | Java Sr | Remoto | posted: 2026-12-01\n- [x] https://b.io/2 | B | C\n- [ ] javascript:alert(1) | X | Y\n- [ ] https://c.io/3');
  assert.equal(v.length, 2);
  assert.deepEqual([v[0].empresa, v[0].cargo, v[0].local, v[0].publicada, v[0].fonte], ['Acme', 'Java Sr', 'Remoto', '2026-12-01', 'Gupy']);
});
test('R1 urls: só https', () => { assert.equal(urlSegura('http://a.com'), ''); assert.equal(urlSegura('https://a.com/x'), 'https://a.com/x'); });
test('R1 gupy: converte e recusa domínio estranho', () => {
  assert.equal(converter({ jobUrl: 'https://evilgupy.io/job/1', name: 'x' }), null);
  const v = converter({ jobUrl: 'https://acme.gupy.io/job/1', name: 'Dev', careerPageName: 'Acme', workplaceType: 'hybrid', city: 'BH', state: 'MG', description: '<p>Java</p>', publishedDate: '2026-12-02T10:00:00Z' });
  assert.equal(v.local, 'Híbrido · BH, MG'); assert.equal(v.descricao, 'Java'); assert.equal(v.publicada, '2026-12-02');
});
test('R1 gupy: erro HTTP vira mensagem clara', async () => {
  await assert.rejects(buscarGupy({ termo: 'java' }, async () => ({ ok: false, status: 503 })), /503/);
});
test('R4 rodada: avisa só acima da nota e não repete', async () => {
  const cfg = novoCfg(); const env = [];
  const dep = { varrer: async () => ({ novas: [vaga(1), vaga(2)] }), pontuar: async (_, v) => ({ nota: v.cargo.endsWith('1') ? 4.5 : 3 }), listar: () => [], enviar: async (_, a) => { env.push(a); return { enviados: ['x'], falhas: [] }; } };
  assert.equal((await rodada(cfg, dep)).matches.length, 1);
  await rodada(cfg, dep);
  assert.equal(env.length, 1); assert.match(env[0].corpo, /Java 1/);
});
test('R4 rodada: aviso que falhou é tentado de novo', async () => {
  const cfg = novoCfg(); let n = 0;
  const base = { pontuar: async () => ({ nota: 5 }), listar: () => [], enviar: async () => { n++; return n === 1 ? { enviados: [], falhas: ['desktop: caiu'] } : { enviados: ['x'], falhas: [] }; } };
  await rodada(cfg, { ...base, varrer: async () => ({ novas: [vaga(1)] }) });
  const r = await rodada(cfg, { ...base, varrer: async () => ({ novas: [] }) });
  assert.equal(r.matches.length, 1); assert.equal(n, 2);
});
test('R4 rodada: currículo novo avisa; os antigos da primeira rodada não', async () => {
  const cfg = novoCfg(); const env = []; let arquivos = ['velho.pdf'];
  const dep = { varrer: async () => ({ novas: [] }), listar: () => arquivos, enviar: async (_, a) => { env.push(a.corpo); return { enviados: ['x'], falhas: [] }; } };
  await rodada(cfg, dep); assert.equal(env.length, 0);
  arquivos = ['velho.pdf', 'novo.md']; await rodada(cfg, dep); await rodada(cfg, dep);
  assert.deepEqual(env, ['novo.md']);
});
test('R4 rodada: varredura quebrada ainda avisa currículo', async () => {
  const r = await rodada(novoCfg(), { varrer: async () => { throw new Error('sem rede'); }, listar: () => [] });
  assert.equal(r.erroVarredura, 'sem rede');
});
test('R4 notificar: um canal cair não derruba o outro', async () => {
  const pedidos = [];
  const r = await notificar(novoCfg({ ntfyTopico: 't', ntfyServidor: 'https://ntfy.sh' }), { titulo: 'Olá', corpo: 'ção' }, { mostrar: async () => { throw new Error('sem tela'); }, buscar: async (u, o) => { pedidos.push(JSON.parse(o.body)); return { ok: true }; } });
  assert.deepEqual(r.enviados, ['ntfy']); assert.equal(r.falhas.length, 1); assert.equal(pedidos[0].topic, 't');
});
test('R4 notificar: texto da vaga nunca entra no script', () => {
  const mau = '"; rm -rf ~ #';
  for (const p of ['darwin', 'linux', 'win32']) { const c = comandoDesktop(p, mau, mau); assert.ok(!c.args.some((a) => a.includes(mau) && a !== mau), p); }
});
test('avisos, slug e config', () => {
  assert.equal(avisoDeMatch([{ ...vaga(1), nota: 4.2 }]).titulo, 'Possível match');
  assert.equal(slug('Engenharia & Ção / ../x'), 'engenharia-cao-x');
  assert.deepEqual(lerEnv('A=1\n#B=2\nC="x y"'), { A: '1', C: 'x y' });
  assert.equal(config({ CAREER_OPS_HOME: '/tmp/co', RADAR_NOTA_MINIMA: '' }, '/nao-existe').notaMinima, 4);
});
test('R4 rodada: estado corrompido não derruba nem repete avisos antigos', async () => {
  const cfg = novoCfg(); writeFileSync(cfg.estado, '{"avisa'); const env = [];
  const r = await rodada(cfg, { varrer: async () => ({ novas: [] }), listar: () => ['antigo.pdf'], enviar: async (_, a) => { env.push(a); return { enviados: ['x'], falhas: [] }; } });
  assert.equal(env.length, 0); assert.equal(r.erroVarredura, '');
});
test('S3 ntfy: servidor sem https é ignorado', () => { assert.equal(config({ RADAR_NTFY_SERVIDOR: 'http://mau' }, '/x').ntfyServidor, 'https://ntfy.sh'); });
