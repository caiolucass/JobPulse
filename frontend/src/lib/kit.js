// Conversa com o kit no computador. No app instalado pelo Claude, abre o servidor direto;
// fora dele, tenta o servidor registrado no Claude para desktop.
const KIT = '~/Projects/radar-vagas/mcp/server.mjs', HOST = 'host:radar-vagas';

export function criarKit({ desktop, mcp }) {
  let p = null;
  async function abrir() {
    if (await desktop.permissions.state('full-access') === 'denied') throw { code: 'sem_acesso' };
    let casa, win;
    try { if (!await desktop.fs.exists(KIT)) throw { code: 'sem_kit' }; casa = await desktop.os.homedir(); win = await desktop.os.platform() === 'win32'; } catch (e) { throw e?.code === 'sem_kit' ? e : { code: /^EPERM/.test(e?.message || '') ? 'sem_acesso' : 'falha_kit', message: e?.message }; }
    const arq = casa + (win ? KIT.slice(1).replaceAll('/', '\\') : KIT.slice(1));
    let ult;
    for (const no of win ? ['node', 'C:\\Program Files\\nodejs\\node.exe'] : ['node', '/usr/local/bin/node', '/opt/homebrew/bin/node']) try { return await iniciar(no, arq); } catch (e) { ult = e; }
    throw { code: 'falha_kit', message: String(ult?.message || '') };
  }
  async function iniciar(no, arq) {
    const proc = desktop.childProcess.spawn(no, [arq]), espera = new Map();
    let n = 0, resto = '', erros = '', morto = null;
    const cair = (m) => { if (morto) return; morto = m; p = null; for (const x of espera.values()) x.no({ code: 'falha_kit', message: m }); espera.clear(); };
    proc.stderr.on('data', (d) => { erros = (erros + d).slice(-400); });
    proc.on('error', (e) => cair(e.message));
    proc.on('exit', (c) => cair(`O kit fechou (${c}). ${erros}`));
    proc.stdout.on('data', (d) => { const l = (resto + d).split('\n'); resto = l.pop(); for (const x of l) { let m; try { m = JSON.parse(x); } catch { continue; } const e = espera.get(m.id); if (!e) continue; espera.delete(m.id); m.error ? e.no({ code: 'tool_error', message: m.error.message }) : e.ok(m.result); } });
    const pedir = (method, params) => new Promise((ok, no2) => { if (morto) return no2({ code: 'falha_kit', message: morto }); const i = ++n; espera.set(i, { ok, no: no2 }); proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: i, method, params }) + '\n').catch((e) => cair(e.message)); });
    await pedir('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'app', version: '1' } });
    return async (name, args) => { const r = await pedir('tools/call', { name, arguments: args }); if (r.isError) throw { code: 'tool_error', message: r.content?.[0]?.text || 'O kit recusou o pedido.' }; return r.structuredContent; };
  }
  return {
    direto: !!desktop?.childProcess,
    async permissao() { return desktop?.childProcess ? desktop.permissions.state('full-access').catch(() => '') : ''; },
    async chamar(tool, input = {}) {
      if (desktop?.childProcess) { p ??= abrir().catch((e) => { p = null; throw e; }); return (await p)(tool, input); }
      if (!mcp) throw { code: 'server_not_connected' };
      const r = await mcp.callTool(HOST, tool, input);
      return typeof r.payload === 'string' ? JSON.parse(r.payload) : r.payload;
    },
  };
}
