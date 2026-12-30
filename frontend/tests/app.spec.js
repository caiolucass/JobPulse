import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { renderResumePdf } from '../src/domain/pdf/resumePdf.js';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const errors = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const isNetwork = /Failed to load resource|ERR_/.test(message.text());
    if (message.type() === 'error' && !isNetwork) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const goTo = (page, name) => page.click(`nav a[href="#${name}"]`);
async function signIn(page, documents = createDocuments()) {
  const server = await fakeServer(page, { user: ANA, documents });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  return server;
}
const loginHeading = (page) => page.getByRole('heading', { name: 'Suas vagas começam aqui' });

test('sem login só aparece a porta, explicando o app e o próximo passo', async ({ page }) => {
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(loginHeading(page)).toBeVisible();
  await expect(page.getByText('separa vagas que combinam com você')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Pare de se candidatar no escuro/ })).toBeVisible();
  await expect(page.getByText('Você revisa e envia. Nada sai sem você.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pedir acesso' })).toHaveCount(0);
  await expect(page.getByText(/Pedir acesso|liberado/)).toHaveCount(0);
  await expect(page.getByText(/recebemos só seu nome e seu e-mail confirmado/)).toBeVisible();
  await expect(page.getByRole('link', { name: /Entrar com LinkedIn/ })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Criar conta' }).click();
  await expect(page.getByText(/entre direto, sem esperar liberação/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Criar conta com Google' })).toHaveAttribute('href', '/api/login/google');
  // guia e instalação fora do login: só pelo rodapé, em telas separadas
  await expect(page.getByRole('button', { name: /Instalar/ })).toHaveCount(0);
  await expect(page.locator('.porta-cartao').getByRole('link', { name: /Ver como funciona/ })).toHaveCount(0);
  await expect(page.locator('.rodape').getByRole('link', { name: /Ver como funciona/ })).toHaveCount(1);
  await expect(page.getByText(/Só para manter sua entrada/)).toBeVisible();
  await page.getByRole('link', { name: 'Instalar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Instalar o JobPulse', level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Voltar para a tela de entrada' }).click();
  await expect(loginHeading(page)).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
});

test('abertura sem sessão não pisca a tela de vagas', async ({ page }) => {
  await fakeServer(page);
  let releaseMe;
  const held = new Promise((resolve) => (releaseMe = resolve));
  await page.route('**/api/me', async (route) => {
    await held;
    await route.fallback();
  });
  await page.goto('/');
  await expect(page.getByText('Verificando se você já entrou…')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
  await expect(page.getByText(/servidor/i)).toHaveCount(0);
  releaseMe();
  await expect(loginHeading(page)).toBeVisible();
});

async function rememberedAccount(page, initial = {}) {
  const server = await fakeServer(page, {
    user: { ...ANA, owner: true, role: 'admin' },
    documents: createDocuments(),
    ...initial,
  });
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await expect(page.getByText('Você entrou como Ana, ana@exemplo.com.')).toBeVisible();
  return server;
}

async function holdMe(page) {
  let release;
  const held = new Promise((resolve) => (release = resolve));
  await page.route('**/api/me', async (route) => {
    await held;
    await route.fallback();
  });
  return release;
}

test('conta lembrada não mostra dados antes de confirmar a mesma sessão', async ({ page }) => {
  await rememberedAccount(page);
  const releaseMe = await holdMe(page);
  await page.reload();
  await expect(page.getByText('Verificando se você já entrou…')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
  await expect(page.getByText('Administração')).toHaveCount(0);
  releaseMe();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  await expect(page.getByText('Você entrou como Ana, ana@exemplo.com.')).toBeVisible();
});

test('conta lembrada com sessão encerrada cai na entrada sem mostrar a cópia local', async ({ page }) => {
  const server = await rememberedAccount(page);
  server.user = null;
  const releaseMe = await holdMe(page);
  await page.goto('/#vagas');
  await page.reload();
  await expect(page.getByText('Verificando se você já entrou…')).toBeVisible();
  await expect(page.getByText(/Dev Java Sênior/)).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
  releaseMe();
  await expect(loginHeading(page)).toBeVisible();
  await expect(page.getByText(/Sua sessão acabou/)).toBeVisible();
  await expect(page.getByText(/Dev Java Sênior/)).toHaveCount(0);
  server.user = { ...ANA, owner: true, role: 'admin' };
  await page.reload();
  await expect(page.getByText(/Dev Java Sênior/)).not.toHaveCount(0);
});

test('conta lembrada com sessão de outra pessoa não mostra a cópia anterior', async ({ page }) => {
  const server = await rememberedAccount(page);
  server.user = { email: 'bia@exemplo.com', name: 'Bia', owner: false, role: 'user' };
  const releaseMe = await holdMe(page);
  await page.reload();
  await expect(page.getByText('Verificando se você já entrou…')).toBeVisible();
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
  await expect(page.getByText(/Dev Java Sênior/)).toHaveCount(0);
  await expect(page.getByText('Administração')).toHaveCount(0);
  releaseMe();
  await expect(page.getByText('Você entrou como Bia, bia@exemplo.com.')).toBeVisible();
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
  await expect(page.getByText('Administração')).toHaveCount(0);
});

test('conta lembrada sem resposta do servidor mantém a cópia local escondida', async ({ page }) => {
  const server = await rememberedAccount(page);
  server.isDown = true;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Não conseguimos falar com o JobPulse agora');
  await expect(page.getByRole('button', { name: 'Tentar de novo' })).toBeVisible();
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
});

test('guia público abre sem confirmar a conta lembrada e sem dados dela', async ({ page }) => {
  await rememberedAccount(page);
  await holdMe(page);
  await page.goto('/#guia');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Guia rápido' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
});

test('aba antiga não sincroniza na conta de outra pessoa', async ({ page }) => {
  const server = await rememberedAccount(page);
  const writesBefore = server.writes.length;
  server.user = { email: 'bia@exemplo.com', name: 'Bia', owner: false, role: 'user' };
  await page.evaluate(() => dispatchEvent(new Event('online')));
  await expect(page.getByText(/Sua sessão acabou/)).toBeVisible();
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
  expect(server.writes.length).toBe(writesBefore);
});

test('tutorial de revisão fecha quando a sessão cai', async ({ page }) => {
  const server = await rememberedAccount(page);
  await page.goto('/#guia');
  await page.getByRole('button', { name: 'Rever tutorial' }).click();
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
  server.user = null;
  await page.evaluate(() => dispatchEvent(new Event('online')));
  // Trava e cai no guia público, sem os dados do tutorial de revisão.
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Guia rápido' })).toBeVisible();
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
});

test('conta lembrada antiga é migrada para só o e-mail', async ({ page }) => {
  const server = await rememberedAccount(page);
  await page.evaluate(() =>
    localStorage.setItem(
      'radar-account',
      JSON.stringify({ user: { email: 'ana@exemplo.com', name: 'Ana', role: 'admin', owner: true }, providers: {} }),
    ),
  );
  server.user = null;
  await page.reload();
  await expect(page.getByText(/Sua sessão acabou/)).toBeVisible();
  const stored = await page.evaluate(() => localStorage.getItem('radar-account'));
  expect(JSON.parse(stored)).toEqual({ user: { email: 'ana@exemplo.com' } });
});

test('foco durante a verificação pousa no título ao entrar', async ({ page }) => {
  await rememberedAccount(page);
  const releaseMe = await holdMe(page);
  await page.reload();
  await expect(page.getByText('Verificando se você já entrou…')).toBeVisible();
  await page.keyboard.press('Tab');
  releaseMe();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  await expect(page.locator('#h-ajustes')).toBeFocused();
});

test('servidor fora do ar no primeiro acesso', async ({ page }) => {
  await fakeServer(page, { isDown: true });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('Não conseguimos falar com o JobPulse agora');
});

test('administrador vê Administração aberta, sem lista de usuários nem pedidos', async ({ page }) => {
  await fakeServer(page, {
    user: { ...ANA, owner: true, role: 'admin' },
    documents: createDocuments(),
  });
  await page.goto('/#ajustes');
  const panel = page.locator('#acesso');
  await expect(panel.getByRole('heading', { name: 'Administração' })).toBeVisible();
  await expect(page.getByText('Administrador', { exact: true })).toBeVisible();
  await expect(panel.getByText(/A entrada está aberta/)).toBeVisible();
  await expect(panel.getByText(/bia@exemplo.com|E-mails liberados|Pedidos esperando/)).toHaveCount(0);
  await expect(panel.getByRole('button', { name: /Liberar|Remover|Aprovar|Recusar/ })).toHaveCount(0);
  await expect(panel.locator('details.lista-usuarios')).toHaveCount(0);
});

test('usuário comum não vê administração nem a lista de usuários', async ({ page }) => {
  await fakeServer(page, {
    user: { email: 'bia@exemplo.com', name: 'Bia', owner: false, role: 'user' },
    documents: createDocuments(),
  });
  await page.goto('/#ajustes');
  await expect(page.getByText('Usuário', { exact: true })).toBeVisible();
  await expect(page.locator('#acesso')).toHaveCount(0);
  await expect(page.getByText('Administração')).toHaveCount(0);
  await expect(page.getByText('ana@exemplo.com')).toHaveCount(0);
  await expect(page.getByText('E-mails liberados')).toHaveCount(0);
});

test('sem ser dono, a Administração não aparece', async ({ page }) => {
  await signIn(page);
  await page.goto('/#ajustes');
  await expect(page.locator('#acesso')).toHaveCount(0);
});

test('conta: IA do servidor, acessos e e-mail diário', async ({ page }) => {
  const server = await signIn(page);
  await page.getByText('Últimos acessos', { exact: true }).click();
  await expect(page.getByText('Chrome, Windows, com Google')).toBeVisible();
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'account');
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toHaveText(
    'Pronto: Assistente da conta respondeu “funcionando”. Pode salvar a escolha.',
  );
  await page.goto('/#notificacoes');
  await page.check('#emailAvisos');
  await expect.poll(() => server.digestActive).toBe(true);
});

/** O navegador de teste não fala com o serviço de push do Google: esta parte é de mentira, o resto é o app de verdade. */
function fakePushService() {
  let current = null;
  const createSubscription = () => ({
    endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
    toJSON: () => ({ endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: 'x', auth: 'y' } }),
    unsubscribe: async () => {
      current = null;
      return true;
    },
  });
  PushManager.prototype.getSubscription = async () => current;
  PushManager.prototype.subscribe = async ({ applicationServerKey }) => {
    if (applicationServerKey.length !== 65) throw new Error('chave');
    current = createSubscription();
    return current;
  };
  Notification.requestPermission = async () => 'granted';
}

test('notificação neste aparelho: ligar, testar e desligar', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await page.addInitScript(fakePushService);
  const server = await signIn(page);
  await page.goto('/#notificacoes');
  await page.click('#pushAvisos');
  await expect(page.locator('#msgNotificacoes')).toHaveText('Notificações ligadas neste aparelho.');
  await expect(page.locator('#pushAvisos')).toBeChecked();
  expect(server.pushEndpoints.size).toBe(1);
  await page.click('#bTestarAviso');
  await expect(page.locator('#msgNotificacoes')).toHaveText('Enviado: notificação.');
  expect(server.tests).toEqual(['push']);
  await page.click('#pushAvisos');
  await expect(page.locator('#pushAvisos')).not.toBeChecked();
  await expect.poll(() => server.pushEndpoints.size).toBe(0);
});

test('push que chega vira notificação do sistema', async ({ page, context, baseURL }) => {
  await context.grantPermissions(['notifications']);
  await signIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const devtools = await context.newCDPSession(page);
  const registered = new Promise((resolve) =>
    devtools.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
      if (registrations.length) resolve(registrations[0].registrationId);
    }),
  );
  await devtools.send('ServiceWorker.enable');
  await devtools.send('ServiceWorker.deliverPushMessage', {
    origin: baseURL,
    registrationId: await registered,
    data: JSON.stringify({ title: 'Vaga compatível: Dev Java', body: 'Acme · Remoto', route: 'vaga-v1' }),
  });
  const read = () =>
    page.evaluate(async () => {
      const list = await (await navigator.serviceWorker.ready).getNotifications();
      return list.map(({ title, body, data }) => [title, body, data.route]);
    });
  await expect.poll(read).toEqual([['Vaga compatível: Dev Java', 'Acme · Remoto', 'vaga-v1']]);
});

test('central de notificações: sino com número, histórico e marcar lidas', async ({ page }) => {
  const server = await fakeServer(page, {
    user: ANA,
    documents: createDocuments(),
    notifications: [
      {
        id: 'n1',
        title: 'Vaga compatível: Dev Java Sênior',
        body: 'Acme · Remoto',
        route: 'vaga-v1',
        createdAt: '2026-12-22T10:00:00.000Z',
        read: false,
      },
      {
        id: 'n2',
        title: 'Funcionou',
        body: 'É por aqui que chegam as vagas compatíveis com você.',
        route: 'avisos',
        createdAt: '2026-12-21T10:00:00.000Z',
        read: false,
      },
    ],
  });
  await page.goto('/#login-ok');
  // 1 aviso do app + 2 do servidor, no sino do menu.
  await expect(page.locator('nav a[href="#notificacoes"] b')).toHaveText(/3/);
  await goTo(page, 'notificacoes');
  await expect(page.getByText('Vaga compatível: Dev Java Sênior', { exact: true })).toBeVisible();
  await expect(page.getByText('Funcionou', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Marcar como lido.*Funcionou/ }).click();
  await expect.poll(() => server.notifications[1].read).toBe(true);
  await expect(page.locator('nav a[href="#notificacoes"] b')).toHaveText(/2/);
  await page.getByRole('button', { name: 'Marcar todos como lidos' }).click();
  await expect.poll(() => server.notifications.every((item) => item.read)).toBe(true);
  await expect(page.locator('nav a[href="#notificacoes"] b')).toHaveCount(0);
  // limpar pede confirmação e apaga das duas fontes, sem tocar nas vagas
  await page.getByRole('button', { name: 'Limpar avisos', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Limpar os avisos?' })).toBeVisible();
  await page.locator('#okSim').click();
  await expect(page.getByRole('heading', { name: 'Nenhum aviso ainda' })).toBeVisible();
  await expect.poll(() => server.notifications).toEqual([]);
  await expect.poll(() => Object.keys(server.documents).filter((path) => path.startsWith('avisos/'))).toEqual([]);
  expect(Object.keys(server.documents).some((path) => path.startsWith('vagas/'))).toBe(true);
  await expect(page.locator('.rodape')).toBeVisible();
});

test('som de aviso liga e desliga em Notificações', async ({ page }) => {
  await signIn(page);
  await page.goto('/#notificacoes');
  const sound = page.locator('#somAvisos');
  await expect(sound).toBeChecked();
  await sound.uncheck();
  await expect(sound).not.toBeChecked();
  await page.reload();
  await expect(page.locator('#somAvisos')).not.toBeChecked();
  await page.locator('#somAvisos').check();
  await expect(page.locator('#somAvisos')).toBeChecked();
});

test('sincronizar agora mostra animação e respeita menos movimento', async ({ page }) => {
  await signIn(page);
  const button = page.getByRole('button', { name: /Sincronizar agora/ });
  await expect(button).toBeVisible();
  const animation = await button.evaluate((element) => {
    element.classList.add('girando');
    return getComputedStyle(element.querySelector('svg')).animationName;
  });
  expect(animation).toBe('girar');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await button.evaluate((element) => getComputedStyle(element.querySelector('svg')).animationName);
  expect(reduced).toBe('none');
});

test('análise, currículo em PDF e candidatura', async ({ page }) => {
  const server = await signIn(page);
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'account');
  await page.locator('#fIA button.p').click();
  await goTo(page, 'vagas');
  await page.click('#l-v1');

  await page.click('#bAnalisar');
  await expect(page.locator('.nota b')).toContainText('4,3');

  await page.click('#t-resume');
  await page.click('#bGerar');
  await expect(page.locator('#painel .aviso', { hasText: 'Confira antes de usar' })).toContainText('número 77%, Kafka');
  const downloadPromise = page.waitForEvent('download');
  await page.click('#bPdf');
  await page.getByRole('button', { name: 'Baixar mesmo assim' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^curriculo-ana-souza-acme-.*\.pdf$/);
  expect((await readFile(await download.path())).subarray(0, 5).toString()).toBe('%PDF-');

  await page.click('#t-application');
  await page.click('#bKit');
  await page.fill('#carta', 'minha carta');
  await page.click('#t-job');
  await page.click('#t-application');
  await expect(page.locator('#carta')).toHaveValue('minha carta');
  await expect.poll(() => server.documents['candidaturas/v1']?.carta).toBe('minha carta');

  await page.click('#bEnviei');
  await page.getByRole('button', { name: 'Já enviei mesmo assim', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Enviada', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('button', { name: 'Currículo pronto', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  expect(server.writes.every(({ token }) => token === 'token')).toBe(true);
  expect(await page.evaluate(() => window.XSS)).toBeUndefined();
});

test('busca vagas novas no servidor', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.click('#bBuscar');
  await expect(page.locator('#msgBusca')).toContainText('1 vaga nova.');
  await page.locator('.detalhes-busca summary').click();
  await expect(page.locator('.detalhes-busca')).toContainText('42 encontradas');
  await expect(page.locator('.detalhes-busca')).toContainText('20 já estavam aqui');
  await expect(page.locator('.detalhes-busca')).toContainText('ficaram para a próxima busca');
  await expect(page.locator('strong', { hasText: 'Senior Java Developer' })).toBeVisible();
  await expect(page.locator('#lista')).toContainText('Himalayas');
});

test('sem internet esconde a cópia lembrada, e a fila envia quando volta', async ({ page }) => {
  const server = await signIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(1);
  await page.goto('/#vagas');
  await page.click('#l-v2');
  await expect(page.locator('#tituloVaga')).toHaveText('Dev Python Pleno');
  server.isDown = true;
  await page.context().setOffline(true);
  await page.getByRole('button', { name: 'Arquivar vaga', exact: true }).click();
  await expect(page.locator('#recado')).toContainText('Arquivada');
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Não conseguimos falar com o JobPulse agora');
  await expect(page.getByText('Dev Python')).toHaveCount(0);

  server.isDown = false;
  await page.context().setOffline(false);
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect.poll(() => server.documents['vagas/v2'].status, { timeout: 15_000 }).toBe('arquivada');
});

test('sessão vencida fecha a tela', async ({ page }) => {
  const server = await signIn(page);
  server.user = null;
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('sessão acabou');
  await expect(page.getByText('Dev Python')).toHaveCount(0);
});

test('sair apaga o que estava no aparelho', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // cor no meio de uma animação não conta
  await signIn(page);
  await page.locator('#conta').getByRole('button', { name: 'Sair', exact: true }).click();
  const heading = page.getByRole('heading', { name: 'Você saiu' });
  await expect(heading).toBeFocused();
  await expect(page.getByText('continuam guardados na conta')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrar de novo com Google' })).toHaveAttribute(
    'href',
    '/api/login/google',
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name));
  expect(databases.filter((name) => name.startsWith('radar-account'))).toEqual([]);
  await page.reload();
  await expect(loginHeading(page)).toBeVisible();
});

test('sair pelo menu, de todos os aparelhos e apagar a conta têm a própria despedida', async ({ page }) => {
  const leave = [
    ['Você saiu', () => page.locator('.barra').getByRole('button', { name: 'Sair' }).click()],
    [
      'Você saiu de todos os aparelhos',
      async () => {
        await page.getByRole('button', { name: 'Sair de todos os aparelhos' }).click();
        await page.click('#okSim');
      },
    ],
    [
      'Conta apagada',
      async () => {
        await page.getByText('Encerrar a conta').click();
        await page.getByRole('button', { name: 'Apagar conta' }).click();
        await page.click('#okSim');
      },
    ],
  ];
  const server = await signIn(page);
  for (const [title, act] of leave) {
    await act();
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/saida-${title}.png` });
    server.user = ANA;
    await page.goto('/#ajustes');
    await page.reload();
    await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  }
});

test('vagas: validar, adicionar e apagar', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.click('#bNova');
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#msgVaga')).toContainText('https');
  await expect(page.locator('#fUrl')).toBeFocused();
  await expect(page.locator('#fUrl')).toHaveAttribute('aria-invalid', 'true');
  await page.fill('#fUrl', 'https://a.gupy.io/7');
  await page.fill('#fCargo', 'Nova vaga');
  await page.fill('#fEmpresa', 'Beta');
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#tituloVaga')).toHaveText('Nova vaga');

  await page.focus('#t-analysis');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#t-job')).toBeFocused();
  await page.click('#bApagar');
  await expect(page.locator('#okNao')).toBeFocused();
  await page.click('#okSim');
  await expect(page.locator('#lista').getByText('Nova vaga')).toHaveCount(0);
});

test('currículo base: editar, salvar e ler PDF', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'curriculo');
  await expect(page.getByText(/Valendo agora na busca e na análise/)).toBeVisible();
  await expect(page.getByText(/fica salvo na sua conta/)).toBeVisible();
  await page.fill('#cidade', 'Olinda');
  await expect(page.locator('#msgPerfil')).toHaveText('Alterações não salvas.');
  await expect(page.locator('#msgPerfil')).toHaveClass(/atencao/); // warning, não verde (spec 035)
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(page.locator('#msgPerfil')).toHaveText('Salvo.');

  const resume = '# Ana Souza\n\n## Experiência\n\n- Conduziu a migração de sistemas para Kubernetes na empresa Beta';
  const buffer = Buffer.from(renderResumePdf(resume));
  await page.setInputFiles('#pdf', { name: 'x.pdf', mimeType: 'application/pdf', buffer });
  await expect(page.locator('#msgPerfil')).toContainText('substituir o atual');
  await expect(page.getByRole('region', { name: 'Currículo completo' })).toContainText('migração de sistemas');
  await page.getByRole('button', { name: 'Editar texto' }).click();
  await expect(page.locator('#cv')).toHaveValue(/migração de sistemas para Kubernetes/);
  // Importar substitui: o texto antigo não fica colado no fim do novo.
  await expect(page.locator('#cv')).not.toHaveValue(/5 anos de Java, Spring e AWS/);
});

test('preferências ficam num cookie e sobrevivem à saída', async ({ page, context }) => {
  await signIn(page);
  await page.getByRole('button', { name: 'Entendi' }).click();
  await page.locator('#tema button[data-tema="escuro"]').click();
  await page.locator('.barra').getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('heading', { name: 'Você saiu' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await expect(page.getByRole('button', { name: 'Entendi' })).toHaveCount(0);
  const cookie = (await context.cookies()).find(({ name }) => name === 'radar-preferencias');
  expect(cookie).toMatchObject({ value: 'theme=escuro&noticeSeen=1', sameSite: 'Lax', path: '/' });
});

test('limpar o cache mantém as vagas', async ({ page }) => {
  await signIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.click('#bLimparCache');
  await page.waitForLoadState();
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await goTo(page, 'vagas');
  await expect(page.locator('strong', { hasText: 'Dev Python Pleno' })).toBeVisible();
});

test('Claude vem preenchido e chama a API da Anthropic', async ({ page, context }) => {
  await signIn(page);
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'anthropic');
  await expect(page.locator('#iaModelo')).toHaveValue('claude-sonnet-5-6');
  let request;
  await context.route('https://api.anthropic.com/v1/messages', (route) => {
    request = route.request();
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    return route.fulfill({
      headers,
      json: { content: [{ type: 'text', text: 'funcionando' }], stop_reason: 'end_turn' },
    });
  });
  await page.fill('#iaChave', 'chave-de-teste');
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toHaveText(
    'Pronto: Claude (Anthropic) respondeu “funcionando”. Pode salvar a escolha.',
  );
  expect(request.headers()['x-api-key']).toBe('chave-de-teste');
});

test('currículo tirado de PDF aparece organizado e continua editável', async ({ page }) => {
  await signIn(page, {
    'config/perfil': {
      alvo: 'Dev',
      tutorialVisto: true,
      tutorialPasso: 4,
      cv: 'Ana\nDev\nResumo\nTrabalho com pagamentos em\nJava.\nExperiência\nBanco Azul\nDev pleno\njaneiro de 2023 - Present (3 anos)\n• Migrei filas\npara Kafka.',
    },
  });
  await goTo(page, 'curriculo');
  const resume = page.getByRole('region', { name: 'Currículo completo' });
  await expect(resume.getByRole('heading', { name: 'Banco Azul | Dev pleno' })).toBeVisible();
  await expect(resume.getByRole('listitem')).toHaveText('Migrei filas para Kafka.');
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/cv.png` });
  // Salvar grava a versão formatada: ao recarregar e editar, o campo mostra
  // exatamente ela, sem reescrever nem duplicar.
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(page.locator('#msgPerfil')).toHaveText('Salvo.');
  await page.reload();
  await goTo(page, 'curriculo');
  await page.getByRole('button', { name: 'Editar texto' }).click();
  await expect(page.locator('#cv')).toHaveValue(/## Resumo\n\nTrabalho com pagamentos em Java\./);
  await expect(page.locator('#cv')).toHaveValue(/- Migrei filas para Kafka\./);
  const savedOnce = await page.locator('#cv').inputValue();
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(page.locator('#msgPerfil')).toHaveText('Salvo.');
  await page.getByRole('button', { name: 'Ver formatado' }).click();
  await page.getByRole('button', { name: 'Editar texto' }).click();
  await expect(page.locator('#cv')).toHaveValue(savedOnce);
});

test('vagas: logotipo da empresa e link para o site de origem', async ({ page }) => {
  const logo = 'https://attachments.gupy.io/production/logo.png';
  const pixel = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  const himalayasLogo = 'https://cdn-images.himalayas.app/acme-logo';
  const leverLogo = 'https://lever-client-logos.s3.amazonaws.com/ciandt-logo.png';
  for (const url of [logo, himalayasLogo, leverLogo]) {
    await page.context().route(url, (route) => route.fulfill({ contentType: 'image/png', body: pixel }));
  }
  const job = { cargo: 'Dev Java', empresa: 'Banco Azul', status: 'nova', descricao: 'Java' };
  await signIn(page, {
    'config/perfil': createDocuments()['config/perfil'],
    'vagas/v1': { ...job, url: 'https://acme.gupy.io/1', logo },
    'vagas/v2': { ...job, url: 'https://www.linkedin.com/jobs/view/4012345678', logo: 'https://mau.com/x.png' },
    'vagas/v3': { ...job, url: 'https://himalayas.app/companies/acme/jobs/dev-java', logo: himalayasLogo },
    'vagas/v4': { ...job, url: 'https://jobs.lever.co/ciandt/1', logo: leverLogo },
  });
  await goTo(page, 'vagas');
  const list = page.locator('#lista');
  await expect(list.locator('.logo img')).toHaveCount(3);
  await expect(list.locator('.logo', { hasText: 'BA' })).toHaveCount(1);
  await expect(list.getByRole('link', { name: 'Abrir na Gupy' })).toHaveAttribute('href', 'https://acme.gupy.io/1');
  await expect(list.getByRole('link', { name: 'Abrir no LinkedIn' })).toHaveAttribute('target', '_blank');
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/logos.png` });
});

test('favoritas: marcar no cartão, filtrar e continuar depois de recarregar', async ({ page }) => {
  const server = await signIn(page);
  await goTo(page, 'vagas');
  const list = page.locator('#lista');
  const filter = page.getByRole('group', { name: 'Filtrar vagas' }).getByRole('button', { name: 'Favoritas' });
  // spec 037/042: Favoritas sempre visível, mesmo zerado (contador 0 nunca aparece)
  await expect(filter).toBeVisible();
  await expect(filter).not.toContainText('0');
  await expect(page.locator('#funil')).not.toContainText(' 0');
  const total = await list.locator('.cartao').count();
  const star = list
    .locator('li', { has: page.locator('#l-v2') })
    .getByRole('button', { name: /Guardar nos favoritos/ });
  await star.hover();
  // A dica abre para cima, dentro do cartão, e o cartão fica acima do seguinte.
  await expect
    .poll(() =>
      star.evaluate((button) => {
        const tip = getComputedStyle(button, '::after');
        return [tip.opacity, tip.bottom, getComputedStyle(button.closest('li')).zIndex].join('|');
      }),
    )
    .toMatch(/^1\|[^|]+\|5$/);
  await star.click();
  // o nome muda para a ação inversa e o aria-pressed acende a estrela amarela (spec 042)
  const estrela = list
    .locator('li', { has: page.locator('#l-v2') })
    .getByRole('button', { name: /Tirar dos favoritos/ });
  await expect(estrela).toBeVisible();
  await expect(estrela).toHaveAttribute('aria-pressed', 'true');
  const preenchimento = await estrela.locator('svg[data-icon]').evaluate((svg) => getComputedStyle(svg).fill);
  expect(preenchimento).toBe('rgb(255, 193, 7)'); // amarelo #ffc107
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/favoritas.png` });
  await filter.click();
  await expect(list.locator('.cartao')).toHaveCount(1);
  await expect.poll(() => server.documents['vagas/v2'].favorita).toBe(true);
  await page.reload();
  await expect(filter).toContainText('1');
  // desmarcar pela tela da vaga
  await page.click('#l-v2');
  await page
    .locator('#detalhe')
    .getByRole('button', { name: /Tirar dos favoritos/ })
    .click();
  // selecionado e zerado: o filtro fica, mas sem contador 0
  await expect(filter).toBeVisible();
  await expect(filter).not.toContainText('0');
  await expect(list.locator('.cartao')).toHaveCount(total);
});

test('primeiros passos guiam quem está começando', async ({ page }) => {
  await fakeServer(page, {
    user: ANA,
    documents: {
      'config/perfil': {
        cv: '',
        alvo: '',
        tecs: '',
        cidade: '',
        pref: '',
        minimo: 3,
        tutorialVisto: true,
        tutorialPasso: 4,
      },
    },
  });
  await page.goto('/#vagas');
  const guide = page.getByRole('region', { name: 'Primeiros passos' });
  await expect(guide).toContainText('0 de 3 prontos');
  await expect(guide).toContainText('Textos mais elaborados (opcional)');
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/comeco.png` });
  await guide.getByRole('link', { name: 'Incluir' }).click();
  await page.locator('#alvo').pressSequentially('Dev Java');
  await page.keyboard.press('Enter');
  await page.fill('#cv', 'Dev Java');
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await goTo(page, 'vagas');
  await expect(guide).toContainText('2 de 3 prontos');
  await guide.getByRole('button', { name: 'Adicionar' }).click();
  await page.fill('#fUrl', 'https://a.gupy.io/7');
  await page.fill('#fCargo', 'Dev');
  await page.fill('#fEmpresa', 'Beta');
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#tituloVaga')).toHaveText('Dev');
  await expect(guide).toHaveCount(0);
});

test('dá para instalar: o próprio Chrome confere', async ({ page, context }) => {
  await signIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  const devtools = await context.newCDPSession(page);
  const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors');
  // Os testes rodam em janela anônima, onde o Chrome nunca instala nada.
  expect(installabilityErrors.map(({ errorId }) => errorId).filter((id) => id !== 'in-incognito')).toEqual([]);
  const { errors } = await devtools.send('Page.getAppManifest');
  expect(errors).toEqual([]);
});

test('o botão Instalar ensina o caminho, e instala quando o navegador oferece', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  const button = page.getByRole('banner').getByRole('button', { name: /Instalar no aparelho/ });
  await button.click();
  const guide = page.getByRole('dialog', { name: 'Instalar o JobPulse' });
  await expect(guide).toContainText('Sem internet, você ainda vê o que já estava salvo neste aparelho');
  await expect(guide).toContainText('passos abaixo são para este navegador e este aparelho');
  await expect(guide.getByRole('listitem')).toHaveCount(3);
  await guide.getByRole('button', { name: 'Entendi' }).click();
  await page.evaluate(() => {
    const offer = new Event('beforeinstallprompt', { cancelable: true });
    offer.prompt = () => (window.prompted = true);
    offer.userChoice = Promise.resolve({ outcome: 'accepted' });
    dispatchEvent(offer);
  });
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/instalar.png` });
  await button.click();
  expect(await page.evaluate(() => window.prompted)).toBe(true);
  await expect(button).toHaveCount(0);
});

const AGENTS = {
  'Firefox no Windows': [
    'Windows NT 10.0; Win64; x64; rv:148.0) Gecko/20100101 Firefox/148.0',
    'barra de tarefas',
    true,
  ],
  'Claude no Windows': ['Windows NT 10.0) AppleWebKit/537.36 Claude/19 Chrome/156.0 Safari/537.36', 'Edge', true],
  'Opera no Windows': ['Windows NT 10.0) AppleWebKit/537.36 Chrome/156.0 Safari/537.36 OPR/120', 'Edge', true],
  'Edge no Windows': ['Windows NT 10.0) AppleWebKit/537.36 Chrome/156.0 Safari/537.36 Edg/156.0', 'Aplicativos', false],
  'Firefox no Linux': ['X11; Linux x86_64; rv:148.0) Gecko/20100101 Firefox/148.0', 'não instala sites', false],
  'Firefox no Android': ['Android 16; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0', 'tela inicial', false],
  'Chrome no iPhone': [
    'iPhone; CPU iPhone OS 26_0 like Mac OS X) CriOS/156.0 Mobile Safari/604.1',
    'Tela de Início',
    false,
  ],
};
for (const [name, [agent, expected, opensEdge]] of Object.entries(AGENTS)) {
  test(`instalar, ${name}: ensina o caminho deste navegador`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ userAgent: 'Mozilla/5.0 (' + agent, baseURL });
    const page = await context.newPage();
    await fakeServer(page);
    await page.goto('/#instalar');
    await expect(page.getByRole('heading', { name: 'Instalar o JobPulse', level: 1 })).toBeVisible();
    await expect(page.getByRole('list')).toContainText(expected);
    const link = page.getByRole('link', { name: 'Abrir no Edge' });
    await expect(link).toHaveCount(opensEdge ? 1 : 0);
    if (opensEdge) await expect(link).toHaveAttribute('href', `microsoft-edge:${baseURL}/`);
    await context.close();
  });
}

test('trocar de conta sai e cai na tela de login', async ({ page }) => {
  await signIn(page);
  await page.setViewportSize({ width: 360, height: 740 });
  // topo mobile é marca + idioma; conta vive rotulada em Ajustes (spec 037)
  await expect(page.locator('.barra .atalhos')).toBeHidden();
  await page.click('nav a[href="#ajustes"]');
  await page.getByRole('button', { name: 'Trocar conta' }).click();
  await expect(page.getByRole('heading', { name: 'Suas vagas começam aqui' })).toBeVisible();
});

test('versões: a lista vem do serviço, com a chave da pessoa', async ({ page, context }) => {
  await signIn(page);
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'anthropic');
  await page.click('#bModelos');
  await expect(page.locator('#msgIA')).toContainText('quem trabalha é o JobPulse');
  let key;
  await context.route('https://api.anthropic.com/v1/models**', (route) => {
    key = route.request().headers()['x-api-key'];
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
    const data = [
      { id: 'claude-opus-5-6', display_name: 'Claude Opus 5.6' },
      { id: 'claude-sonnet-5-6', display_name: 'Claude Sonnet 5.6' },
    ];
    return route.fulfill({ headers, json: { data } });
  });
  await page.fill('#iaChave', 'chave-de-teste');
  await page.click('#bModelos');
  await expect(page.locator('#msgIA')).toHaveText('2 opções disponíveis.');
  expect(key).toBe('chave-de-teste');
  await expect(page.locator('#iaModelo')).toHaveValue('claude-sonnet-5-6');
  if (process.env.SCREENSHOTS) await page.locator('#ia').screenshot({ path: `${process.env.SCREENSHOTS}/modelos.png` });
  await page.selectOption('#iaModelo', 'claude-opus-5-6');
  await page.locator('#fIA button.p').click();
  await page.reload();
  await expect(page.locator('#iaModelo')).toHaveValue('claude-opus-5-6');
});

test('cores mudam pelo atalho, em qualquer tela', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.locator('#coresAtalho').click();
  await page.locator('#coresAtalho').click();
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'escuro');
  await goTo(page, 'ajustes');
  await expect(page.locator('#tema button[data-tema="escuro"]')).toHaveAttribute('aria-pressed', 'true');
});

test('a marca volta para as vagas de qualquer tela', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'ajustes');
  await page.getByRole('link', { name: 'JobPulse — voltar para as vagas' }).click();
  await expect(page).toHaveURL(/#vagas$/);
  await expect(page.getByRole('heading', { name: 'Vagas' })).toBeVisible();
});

test('endereço desconhecido avisa e mostra as vagas', async ({ page }) => {
  await signIn(page);
  await page.goto('/#endereco-que-nao-existe');
  await expect(page.getByRole('status').filter({ hasText: 'Esse endereço não existe' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Vagas' })).toBeVisible();
});

test('adicionar vaga: colar o link preenche os outros campos', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.click('#bNova');
  const notice = page.locator('#fVaga [role=status]');
  await page.fill('#fLocal', 'BH');
  await page.fill('#fUrl', 'https://acme.gupy.io/job/1');
  await expect(notice).toContainText('Preenchi os campos');
  await expect(page.locator('#fCargo')).toHaveValue('Dev Kotlin');
  await expect(page.locator('#fEmpresa')).toHaveValue('Acme');
  await expect(page.locator('#fDesc')).toHaveValue('Kotlin e Kafka.');
  await expect(page.locator('#fLocal')).toHaveValue('BH'); // o que a pessoa escreveu fica
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/adicionar.png` });
  await page.fill('#fUrl', 'https://outra.gupy.io/job/2');
  await expect(notice).toContainText('Não consegui ler');
  await page.fill('#fUrl', 'https://exemplo.com/vaga/3');
  await expect(notice).toContainText('ainda não lê vagas deste site');
});

test('idioma: botão PT-BR/EN na entrada, guia sem login e escolha salva', async ({ page }) => {
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(loginHeading(page)).toBeVisible();
  // seletor de idioma: um só, compacto, na barra do topo e no canto direito, fora do cartão
  await expect(page.locator('.idioma')).toHaveCount(1);
  await expect(page.locator('.porta-cartao .idioma')).toHaveCount(0);
  const idioma = page.locator('.barra-topo .idioma');
  const caixa = await idioma.boundingBox();
  const cartao = await page.locator('.porta-cartao').boundingBox();
  const titulo = await loginHeading(page).boundingBox();
  expect(caixa.width).toBeLessThan(cartao.width * 0.6);
  expect(caixa.height).toBeLessThanOrEqual(56);
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(titulo.y);
  // no canto direito da barra, como na referência
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(1280 - 80); // dentro do container de 1100px (spec 043)
  await expect(page.locator('.barra-topo .marca')).toHaveText(/JobPulse/);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Your jobs start here' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('button', { name: /Ask for access/ })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Create account' }).click();
  await expect(page.getByText(/get in right away, with no approval to wait for/)).toBeVisible();
  await page.getByRole('link', { name: 'Quick guide', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Quick guide', level: 1 })).toBeVisible();
  // guia sem login é tela apartada: sem menu do app nem caminho para telas internas
  await expect(page.locator('.guia-publico')).toBeVisible();
  await expect(page.locator('nav a[href="#vagas"]')).toHaveCount(0);
  await expect(page.locator('nav a[href="#ajustes"]')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Back to the sign-in screen' })).toBeVisible();
  await expect(page.locator('.rodape')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'First steps' })).toBeVisible();
  await expect(page.getByText('JobPulse stops before sending')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Quick guide', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Português (Brasil)' }).first().click();
  await expect(page.getByRole('heading', { name: 'Guia rápido', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
});

test('idioma no app: menu e guia em inglês, dados da vaga intactos', async ({ page }) => {
  await signIn(page);
  // no celular, o seletor fica no topo, no canto direito, sem cobrir o título da tela
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.locator('.idioma')).toHaveCount(1);
  const caixa = await page.locator('.barra-topo .idioma').boundingBox();
  const titulo = await page.getByRole('heading', { level: 1 }).first().boundingBox();
  expect(caixa.y).toBeLessThan(24);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(360); // idioma antes do menu overlay (spec 048)
  expect(caixa.y + caixa.height).toBeLessThanOrEqual(titulo.y);
  await page.getByRole('button', { name: 'English' }).click();
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Guide', exact: true }),
  ).toBeVisible();
  await goTo(page, 'guia');
  await expect(page.getByRole('heading', { name: 'Resume PDF', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Common questions' })).toBeVisible();
  await expect(page.locator('.idioma')).toHaveCount(1);
  await goTo(page, 'ajustes');
  // Ajustes não duplica o seletor: só o da barra do topo
  await expect(page.locator('#idioma')).toHaveCount(0);
  await expect(page.locator('.idioma')).toHaveCount(1);
  await expect(page.locator('.barra-topo .idioma')).toBeVisible();
  await goTo(page, 'vagas');
  await expect(page.getByRole('heading', { name: 'Jobs', level: 1 })).toBeVisible();
});

test('instalar logado também é tela separada', async ({ page }) => {
  await signIn(page);
  await page.goto('/#instalar');
  await expect(page.getByRole('heading', { name: 'Instalar o JobPulse', level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
});
