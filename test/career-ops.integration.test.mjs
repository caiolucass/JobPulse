// Roda contra um checkout real do career-ops. Sem CAREER_OPS_HOME instalado, é pulado.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { config, ROOT } from '../kit/config.mjs';

const home = config().home;
const pular = !existsSync(join(home, 'node_modules')) && 'career-ops não instalado';

function preparar() {
  const d = mkdtempSync(join(tmpdir(), 'radar-dados-'));
  mkdirSync(join(d, 'config'));
  cpSync(join(home, 'examples', 'cv-example.md'), join(d, 'cv.md'));
  cpSync(join(home, 'config', 'profile.example.yml'), join(d, 'config', 'profile.yml'));
  return d;
}
function cliente(dados) {
  const p = spawn(process.execPath, [join(ROOT, 'mcp', 'server.mjs')], { env: { ...process.env, CAREER_OPS_HOME: home, CAREER_OPS_ROOT: dados, RADAR_DESKTOP: '0', RADAR_NTFY_TOPICO: '', RADAR_IA_URL: '', RADAR_IA_MODELO: '', RADAR_ESTADO: join(dados, 'e.json'), JOBPULSE_MCP_ESCOPO: 'leitura,curriculo,escrita,ia' }, stdio: ['pipe', 'pipe', 'inherit'] });
  const espera = new Map(); let n = 0, resto = '';
  p.stdout.on('data', (b) => { const l = (resto + b).split('\n'); resto = l.pop(); for (const x of l) { const m = JSON.parse(x); espera.get(m.id)?.(m); } });
  const pedir = (method, params) => new Promise((ok) => { const id = ++n; espera.set(id, ok); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  return { pedir, usar: async (name, args = {}) => (await pedir('tools/call', { name, arguments: args })).result, fim: () => p.kill() };
}

test('R1 R2 R3 servidor MCP contra o career-ops real', { skip: pular, timeout: 120_000 }, async () => {
  const dados = preparar(), c = cliente(dados);
  try {
    assert.equal((await c.pedir('initialize', { protocolVersion: '2025-06-18' })).result.serverInfo.name, 'radar-vagas');
    assert.equal((await c.pedir('tools/list')).result.tools.length, 15);
    const s = (await c.usar('status')).structuredContent;
    assert.ok(s.instalado && s.curriculo);
    const v = { url: 'https://acme.gupy.io/job/1', empresa: 'Acme | SA', cargo: 'Senior AI Engineer', local: 'Remoto' };
    assert.equal((await c.usar('adicionar_vagas', { vagas: [v, v] })).structuredContent.adicionadas, 1);
    assert.equal((await c.usar('adicionar_vagas', { vagas: [v] })).structuredContent.adicionadas, 0);
    const lista = (await c.usar('listar_pipeline')).structuredContent.vagas;
    assert.deepEqual([lista.length, lista[0].empresa, lista[0].cargo], [1, 'Acme SA', 'Senior AI Engineer']);
    const li = (await c.usar('importar_linkedin', { texto: 'Java Developer\nhttps://www.linkedin.com/comm/jobs/view/4012345678?trk=x' })).structuredContent;
    assert.equal(li.novas[0].url, 'https://www.linkedin.com/jobs/view/4012345678');
    const cv = readFileSync(join(dados, 'cv.md'), 'utf8');
    const bom = (await c.usar('salvar_curriculo', { empresa: 'Acme', cargo: 'AI Engineer', markdown: cv })).structuredContent;
    assert.equal(bom.fatos, 'ok'); assert.ok(existsSync(join(dados, bom.arquivo)));
    const mau = (await c.usar('salvar_curriculo', { empresa: 'Acme', cargo: 'AI Engineer', markdown: cv + '\n- Reduced costs by 87% and led 45 engineers\n' })).structuredContent;
    assert.equal(mau.fatos, 'reprovado'); assert.notEqual(mau.arquivo, bom.arquivo);
    const nota = (await c.usar('pontuar_vaga', { cargo: 'Senior AI Engineer', empresa: 'Acme', descricao: 'Python e LLMs em produção.' })).structuredContent;
    assert.ok(nota.nota === null || (nota.nota >= 0 && nota.nota <= 5));
    assert.ok((await c.usar('varrer_portais')).isError, 'sem portals.yml deve explicar o erro');
    assert.ok((await c.usar('salvar_curriculo', {})).isError);
    assert.match((await c.usar('perguntar_ia', { texto: 'oi' })).content[0].text, /RADAR_IA_URL/);
    assert.ok((await c.usar('status', { extra: 1 })).isError);
    const fuga = (await c.usar('salvar_curriculo', { empresa: '../../..', cargo: '/etc/passwd', markdown: cv })).structuredContent;
    assert.match(fuga.arquivo, /^output[\\/]radar[\\/][a-z0-9-]+\.pdf$/);
  } finally { c.fim(); }
});
