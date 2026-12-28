// Faz o papel do servidor em Java, com as mesmas respostas, para testar as telas sozinhas.
const TOKEN = 'token';
const PUSH_KEY = 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4';

const AI_ANALYSIS = {
  nota: 4.3,
  resumo: 'Vale <img src=x onerror=window.XSS=1>',
  requisitos: [
    { item: 'Java', status: 'atende', evidencia: '5 anos' },
    { item: 'Kafka', status: 'falta', evidencia: '' },
  ],
  alertas: ['Só um resumo.'],
  perguntas: ['Qual o time?'],
};
const AI_APPLICATION = {
  carta: 'Olá <b>time</b>',
  respostas: [{ pergunta: 'Por que esta vaga?', resposta: 'Porque.' }],
  confirmar: ['Pretensão salarial'],
};
const AI_RESUME = '# Ana Souza\n\n## Experiência\n\n### Dev, X\n- Reduziu **77%** com Kafka';

function answerPrompt(prompt) {
  if (/funcionando/.test(prompt)) return 'funcionando';
  if (/uma candidatura/.test(prompt)) return JSON.stringify(AI_APPLICATION);
  if (/Escreva um curr/.test(prompt)) return AI_RESUME;
  return '```json\n' + JSON.stringify(AI_ANALYSIS) + '\n```';
}

const createJob = (number, cargo, extra = {}) => ({
  url: `https://acme.gupy.io/job/${number}`,
  cargo,
  empresa: 'Acme',
  local: 'Remoto',
  publicada: '2026-12-1' + number,
  descricao: 'Java, Spring, AWS e Kafka para sistemas de pagamento. '.repeat(12),
  status: 'nova',
  criada: `2026-12-1${number}T10:00:00.000Z`,
  ...extra,
});

export const ANA = { email: 'ana@exemplo.com', name: 'Ana' };
export const createDocuments = () => ({
  'config/perfil': {
    cv: 'Dev com 5 anos de Java, Spring e AWS',
    alvo: 'Dev Java',
    tecs: 'Java, Spring, AWS',
    cidade: 'Recife',
    pref: '',
    minimo: 3,
    tutorialVisto: true,
  },
  'vagas/v1': createJob(1, 'Dev Java Sênior <script>window.XSS=1</script>'),
  'vagas/v2': createJob(2, 'Dev Python Pleno'),
  'vagas/v3': createJob(3, 'Dev Java Pleno', {
    status: 'enviada',
    analise: { nota: 3.2, resumo: 'Fraca.', requisitos: [], alertas: [], perguntas: [] },
  }),
  'avisos/a1': {
    tipo: 'match',
    texto: 'Dev Java Sênior · Acme',
    vagaId: 'v1',
    criado: '2026-12-21T10:00:00.000Z',
    lido: false,
  },
});

/** Devolve o estado do servidor, que o teste pode ler e mudar. */
export async function fakeServer(page, initial = {}) {
  const server = {
    user: null,
    documents: {},
    digestActive: false,
    whatsapp: { available: true, status: 'off', maskedPhone: '' },
    notificationPreferences: {
      matchedJobs: true,
      resumeReady: false,
      dailySummary: false,
      digestHour: 8,
      timezone: 'America/Sao_Paulo',
    },
    resumeReadyNotices: [],
    pushEndpoints: new Set(),
    tests: [],
    notifications: [],
    isDown: false,
    writes: [],
    latexRequests: [],
    latexFails: false,
    accessRequests: [],
    allowedEmails: [
      { email: 'ana@exemplo.com', removable: false, owner: true },
      { email: 'bia@exemplo.com', removable: true, owner: false },
    ],
    ...initial,
  };

  const features = { email: true, whatsapp: true, assistantModel: 'muse-spark-1.3' };
  const me = () => ({
    providers: server.providers || { google: true, github: true, linkedin: true, personal: true },
    ...(server.user && {
      user: server.user,
      digestActive: server.digestActive,
      features,
      notificationPreferences: server.notificationPreferences,
    }),
  });
  const signOut = () => {
    server.user = null;
  };
  const routes = {
    'GET documents': () => ({ documents: server.documents, next: null }),
    'POST documents': ({ changes }) => {
      for (const { action, path, data } of changes) {
        if (action === 'delete') delete server.documents[path];
        else server.documents[path] = data;
      }
      return { rejected: 0 };
    },
    'POST access-requests': (body) => {
      if (!body.website)
        server.accessRequests.push({
          id: 'pedido-' + (server.accessRequests.length + 1),
          ...body,
          createdAt: '2026-12-23T10:00:00.000Z',
        });
      return { status: 'received' };
    },
    'POST auth/register': (body) => {
      server.personalAuth = [...(server.personalAuth || []), { action: 'register', email: body.email }];
      return { status: 'code_sent' };
    },
    'POST auth/verify': (body) => {
      if (body.code !== '123456' || body.password !== 'senha-bem-longa')
        return { error: 'invalid_code_or_password', status: 400 };
      server.user = { email: body.email, name: 'Pessoa', owner: false, role: 'user' };
      return { status: 'signed_in' };
    },
    'POST auth/login': (body) => {
      if (body.password !== 'senha-bem-longa') return { error: 'invalid_credentials', status: 401 };
      server.user = { email: body.email, name: 'Pessoa', owner: false, role: 'user' };
      return { status: 'signed_in' };
    },
    'POST auth/resend': () => ({ status: 'code_sent' }),
    'POST auth/reset': () => ({ status: 'code_sent' }),
    'POST auth/reset/confirm': (body) => {
      if (body.code !== '123456') return { error: 'invalid_code', status: 400 };
      server.user = { email: body.email, name: 'Pessoa', owner: false, role: 'user' };
      return { status: 'signed_in' };
    },
    'GET account/access-requests': () => server.accessRequests,
    'GET account/allowed-emails': () => server.allowedEmails,
    'POST account/allowed-emails': ({ email }) => {
      const entry = { email: email.trim().toLowerCase(), removable: true, owner: false };
      server.allowedEmails.push(entry);
      return entry;
    },
    'GET account/sign-ins': () => [{ at: '2026-12-22T13:00:00Z', provider: 'google', device: 'Chrome, Windows' }],
    'PUT digest/subscription': ({ active }) => {
      server.digestActive = active;
    },
    'PUT notifications/preferences': (preferences) => {
      server.notificationPreferences = preferences;
    },
    'POST notifications/resume-ready': ({ jobId }) => {
      server.resumeReadyNotices.push(jobId);
    },
    'GET notifications/whatsapp': () => server.whatsapp,
    'POST notifications/whatsapp/opt-in': ({ phone, consent }) => {
      if (!consent) return { error: 'whatsapp_consent_required', status: 400 };
      server.whatsapp = {
        available: true,
        status: 'pending',
        maskedPhone: '+55 •• •••••-' + phone.replace(/\D/g, '').slice(-4),
      };
      return server.whatsapp;
    },
    'POST notifications/whatsapp/resend': () => server.whatsapp,
    'POST notifications/whatsapp/verify': ({ code }) => {
      if (code !== '123456') return { error: 'whatsapp_code_invalid', status: 400 };
      server.whatsapp = { ...server.whatsapp, status: 'active' };
      return server.whatsapp;
    },
    'DELETE notifications/whatsapp': () => {
      server.whatsapp = { ...server.whatsapp, status: 'revoked' };
      return server.whatsapp;
    },
    'POST digest/test': () => {
      server.tests.push('email');
    },
    'GET push/key': () => ({ publicKey: PUSH_KEY }),
    'POST push/subscribe': ({ endpoint }) => {
      server.pushEndpoints.add(endpoint);
    },
    'POST push/unsubscribe': ({ endpoint }) => {
      server.pushEndpoints.delete(endpoint);
    },
    'POST push/test': () => {
      server.tests.push('push');
    },
    'GET notifications': () => ({
      notifications: server.notifications,
      unread: server.notifications.filter((item) => !item.read).length,
    }),
    'POST notifications/read-all': () => {
      server.notifications.forEach((item) => (item.read = true));
    },
    'DELETE notifications': () => {
      server.notifications = [];
    },
    'POST logout': signOut,
    'POST account/sign-out-everywhere': signOut,
    'DELETE account': signOut,
    'POST assistant': ({ prompt }) => ({ text: answerPrompt(prompt), truncated: false }),
    'POST jobs/read': ({ url }) =>
      url.includes('acme')
        ? { title: 'Dev Kotlin', company: 'Acme', location: 'Remoto', description: 'Kotlin e Kafka.', logo: '' }
        : undefined,
    'POST jobs/lookup': ({ company }) =>
      company === 'Beta'
        ? { title: 'Dev Java Sênior', company, location: 'Remoto', description: 'Java, Spring e AWS.' }
        : undefined,
    'POST jobs/discover': () => {
      server.documents['vagas/h1'] = createJob(9, 'Senior Java Developer', {
        url: 'https://himalayas.app/companies/acme/jobs/senior-java?utm_source=api',
        local: 'Remoto · Brasil',
        expira: '2027-01-22',
        descricao: 'Fonte: Himalayas\n\nJava, Spring, AWS e Kafka.',
      });
      return {
        newJobs: 1,
        searches: 4,
        failedSearches: 0,
        found: 42,
        alreadyKnown: 20,
        tooOld: 12,
        outsideProfile: 9,
        removedExpired: 1,
        capped: 2,
      };
    },
  };

  await page.context().route('**/api/**', async (route) => {
    if (server.isDown) return route.abort();
    const request = route.request();
    const method = request.method();
    const path = new URL(request.url()).pathname.slice('/api/'.length);
    const token = request.headers()['x-xsrf-token'];
    const reply = (status, body, headers) =>
      body === undefined ? route.fulfill({ status: 204 }) : route.fulfill({ status, json: body, headers });

    if (path === 'me') return reply(200, me(), { 'set-cookie': `XSRF-TOKEN=${TOKEN}; Path=/` });
    if (method !== 'GET') server.writes.push({ path, token });
    if (method !== 'GET' && token !== TOKEN) return reply(403, { error: 'forbidden' });
    if (method === 'POST' && path === 'access-requests')
      return reply(202, routes['POST access-requests'](request.postDataJSON()));
    if (!server.user && !path.startsWith('auth/')) return reply(401, { error: 'sign_in_required' });
    const decide = method === 'POST' && path.match(/^account\/access-requests\/(.+)\/(approve|reject)$/);
    if (decide) {
      const found = server.accessRequests.find((entry) => entry.id === decide[1]);
      server.accessRequests = server.accessRequests.filter((entry) => entry.id !== decide[1]);
      if (!found) return reply(404, { error: 'access_request_not_found' });
      if (decide[2] === 'reject') return reply(204);
      const entry = { email: found.email.trim().toLowerCase(), removable: true, owner: false };
      server.allowedEmails.push(entry);
      return reply(200, entry);
    }
    if (method === 'DELETE' && path.startsWith('account/allowed-emails/')) {
      const email = decodeURIComponent(path.slice('account/allowed-emails/'.length));
      server.allowedEmails = server.allowedEmails.filter((entry) => entry.email !== email);
      return reply(204);
    }
    const deleteOne = method === 'DELETE' && path !== 'notifications/whatsapp' && path.match(/^notifications\/(.+)$/);
    if (deleteOne) {
      const before = server.notifications.length;
      server.notifications = server.notifications.filter((entry) => entry.id !== deleteOne[1]);
      return server.notifications.length < before ? reply(204) : reply(404, { error: 'not_found' });
    }
    const readOne = method === 'POST' && path.match(/^notifications\/(.+)\/read$/);
    if (readOne) {
      const item = server.notifications.find((entry) => entry.id === readOne[1]);
      if (item) item.read = true;
      return item ? reply(204) : reply(404, { error: 'not_found' });
    }
    if (method === 'POST' && path === 'resume/pdf') {
      const { latex } = request.postDataJSON();
      server.latexRequests.push(latex);
      if (server.latexFails) return reply(502, { error: 'latex_failed' });
      return route.fulfill({
        status: 200,
        contentType: 'application/pdf',
        body: Buffer.from('%PDF-1.7\n% compilado do LaTeX pelo servidor\n%%EOF'),
      });
    }
    const handler = routes[`${method} ${path}`];
    if (!handler) return reply(404, { error: 'invalid_request' });
    const result = handler(request.postDataJSON());
    return result?.error ? reply(result.status || 400, { error: result.error }) : reply(200, result);
  });
  return server;
}
