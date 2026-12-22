// Faz o papel do servidor em Java, com as mesmas respostas, para testar as telas sozinhas.
export async function servidor(page, inicial = {}) {
  const s = { usuario: null, docs: {}, cai: false, falha: null, vistos: [], ia: null, ...inicial };
  await page.context().route('**/api/**', async (r) => {
    const q = r.request(), p = new URL(q.url()).pathname.slice(5), json = (corpo, status = 200, headers = {}) => r.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(corpo) });
    if (s.cai) return r.abort();
    s.vistos.push([q.method(), p, q.headers()['x-xsrf-token']]);
    if (p === 'eu') return json({ servidor: true, google: true, linkedin: true, ...(s.usuario ? { usuario: s.usuario, querEmail: !!s.querEmail, email: true, ia: { modelo: 'muse-spark-1.3' } } : {}) }, 200, { 'set-cookie': 'XSRF-TOKEN=tok; Path=/' });
    if (!s.usuario) return json({ erro: 'entre' }, 401);
    if (q.method() !== 'GET' && q.headers()['x-xsrf-token'] !== 'tok') return json({ erro: 'origem' }, 403);
    if (p === 'dados' && q.method() === 'GET') return json({ docs: s.docs, proximo: null });
    if (p === 'dados' && q.method() === 'DELETE') { s.docs = {}; s.usuario = null; return json({ ok: true }); }
    if (p === 'dados') { for (const o of q.postDataJSON().ops) o.op === 'apagar' ? delete s.docs[o.caminho] : s.docs[o.caminho] = o.dados; return json({ ok: true, recusados: 0 }); }
    if (p === 'acessos') return json([{ quando: '2026-12-22T13:00:00Z', provedor: 'google', aparelho: 'Chrome, Windows' }]);
    if (p === 'avisos') { s.querEmail = q.postDataJSON().sim; return json({ querEmail: s.querEmail }); }
    if (p === 'sair' || p === 'sair-de-tudo') { s.usuario = null; return json({ ok: true }); }
    if (p === 'buscar') { s.docs['vagas/g1'] = { url: 'https://acme.gupy.io/job/9', cargo: 'Dev Java da Gupy', empresa: 'Acme', local: 'Remoto', publicada: '2026-12-20', descricao: 'Java, Spring, AWS', status: 'nova', criada: '2026-12-22T10:00:00.000Z' }; return json({ novas: 1, enviadas: 0, falhas: 0, buscas: 1 }); }
    if (p === 'ia') {
      const t = q.postDataJSON().texto;
      return json({ cortado: false, texto: /uma candidatura/.test(t) ? JSON.stringify({ carta: 'Olá <b>time</b>', respostas: [{ pergunta: 'Por que esta vaga?', resposta: 'Porque.' }], confirmar: ['Pretensão salarial'] }) : /Escreva um curr/.test(t) ? '# Ana Souza\n\n## Experiência\n\n### Dev, X\n- Reduziu **77%** com Kafka' : /funcionando/.test(t) ? 'funcionando' : '```json\n{"nota":4.3,"resumo":"Vale <img src=x onerror=window.XSS=1>","requisitos":[{"item":"Java","status":"atende","evidencia":"5 anos"},{"item":"Kafka","status":"falta","evidencia":""}],"alertas":["Só um resumo."],"perguntas":["Qual o time?"]}\n```' });
    }
    return json({ ok: true });
  });
  return s;
}
const vaga = (n, cargo, x = {}) => ({ url: `https://acme.gupy.io/job/${n}`, cargo, empresa: 'Acme', local: 'Remoto', publicada: '2026-12-1' + n, descricao: 'Java, Spring, AWS e Kafka para sistemas de pagamento. '.repeat(12), status: 'nova', criada: `2026-12-1${n}T10:00:00.000Z`, ...x });
export const DOCS = () => ({
  'config/perfil': { cv: 'Dev com 5 anos de Java, Spring e AWS', alvo: 'Dev Java', tecs: 'Java, Spring, AWS', cidade: 'Recife', pref: '', minimo: 3 },
  'vagas/v1': vaga(1, 'Dev Java Sênior <script>window.XSS=1</script>'), 'vagas/v2': vaga(2, 'Dev Python Pleno'), 'vagas/v3': vaga(3, 'Dev Java Pleno', { status: 'enviada', analise: { nota: 3.2, resumo: 'Fraca.', requisitos: [], alertas: [], perguntas: [] } }),
  'avisos/a1': { tipo: 'match', texto: 'Dev Java Sênior · Acme', vagaId: 'v1', criado: '2026-12-21T10:00:00.000Z', lido: false },
});
export const ANA = { email: 'ana@exemplo.com', nome: 'Ana' };
