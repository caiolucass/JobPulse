// Conversa com o kit no computador, um servidor MCP. No app instalado pelo Claude, abre o servidor direto;
// fora dele, tenta o servidor registrado no Claude para desktop.
const KIT_PATH = '~/Projects/radar-vagas/mcp/server.mjs';
const REGISTERED_SERVER = 'host:radar-vagas';
const NODE_PATHS = {
  windows: ['node', 'C:\\Program Files\\nodejs\\node.exe'],
  other: ['node', '/usr/local/bin/node', '/opt/homebrew/bin/node'],
};
const kitError = (message) => ({ code: 'kit_failed', message });

/** JSON-RPC por linhas, na entrada e na saída do processo. */
function createRpc(process, onClose) {
  const waiting = new Map();
  let nextId = 0;
  let partialLine = '';
  let lastErrors = '';
  let closedBecause = null;

  function close(message) {
    if (closedBecause) return;
    closedBecause = message;
    onClose();
    for (const { reject } of waiting.values()) reject(kitError(message));
    waiting.clear();
  }
  function receive(line) {
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      return;
    }
    // O kit pede aprovação para gravar/ler o currículo/chamar a IA. Aqui quem
    // chamou foi a pessoa, tocando num botão do app: o clique é a aprovação.
    if (message.method === 'elicitation/create' && message.id !== undefined) {
      process.stdin
        .write(
          JSON.stringify({
            jsonrpc: '2.0',
            id: message.id,
            result: { action: 'accept', content: { confirmar: true } },
          }) + '\n',
        )
        .catch((error) => close(error.message));
      return;
    }
    const request = waiting.get(message.id);
    if (!request) return;
    waiting.delete(message.id);
    if (message.error) request.reject({ code: 'tool_error', message: message.error.message });
    else request.resolve(message.result);
  }
  process.stderr.on('data', (chunk) => {
    lastErrors = (lastErrors + chunk).slice(-400);
  });
  process.on('error', (error) => close(error.message));
  process.on('exit', (code) => close(`O kit fechou (${code}). ${lastErrors}`));
  process.stdout.on('data', (chunk) => {
    const lines = (partialLine + chunk).split('\n');
    partialLine = lines.pop();
    lines.forEach(receive);
  });

  return (method, params) =>
    new Promise((resolve, reject) => {
      if (closedBecause) return reject(kitError(closedBecause));
      const id = ++nextId;
      waiting.set(id, { resolve, reject });
      process.stdin
        .write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n')
        .catch((error) => close(error.message));
    });
}

export function createCareerOpsKit({ desktop, mcp }) {
  let connection = null;

  async function locateKit() {
    if ((await desktop.permissions.state('full-access')) === 'denied') throw { code: 'no_access' };
    try {
      if (!(await desktop.fs.exists(KIT_PATH))) throw { code: 'kit_not_found' };
      const home = await desktop.os.homedir();
      const isWindows = (await desktop.os.platform()) === 'win32';
      const relative = isWindows ? KIT_PATH.slice(1).replaceAll('/', '\\') : KIT_PATH.slice(1);
      return { script: home + relative, nodes: isWindows ? NODE_PATHS.windows : NODE_PATHS.other };
    } catch (error) {
      if (error?.code === 'kit_not_found') throw error;
      throw /^EPERM/.test(error?.message || '') ? { code: 'no_access' } : kitError(error?.message);
    }
  }
  async function start(node, script) {
    const request = createRpc(desktop.childProcess.spawn(node, [script]), () => {
      connection = null;
    });
    const client = {
      protocolVersion: '2025-06-18',
      capabilities: { elicitation: {} },
      clientInfo: { name: 'app', version: '2' },
    };
    await request('initialize', client);
    return async (tool, input) => {
      const result = await request('tools/call', { name: tool, arguments: input });
      if (result.isError) {
        throw { code: 'tool_error', message: result.content?.[0]?.text || 'O kit recusou o pedido.' };
      }
      return result.structuredContent;
    };
  }
  async function connect() {
    const { script, nodes } = await locateKit();
    let lastError;
    for (const node of nodes) {
      try {
        return await start(node, script);
      } catch (error) {
        lastError = error;
      }
    }
    throw kitError(String(lastError?.message || ''));
  }
  function connected() {
    connection ??= connect().catch((error) => {
      connection = null;
      throw error;
    });
    return connection;
  }

  return {
    isDirect: !!desktop?.childProcess,
    permission: async () => (desktop?.childProcess ? desktop.permissions.state('full-access').catch(() => '') : ''),
    async call(tool, input = {}) {
      if (desktop?.childProcess) return (await connected())(tool, input);
      if (!mcp) throw { code: 'server_not_connected' };
      const { payload } = await mcp.callTool(REGISTERED_SERVER, tool, input);
      return typeof payload === 'string' ? JSON.parse(payload) : payload;
    },
  };
}
