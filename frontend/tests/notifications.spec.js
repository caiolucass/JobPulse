import { expect, test } from '@playwright/test';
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

async function signIn(page) {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.goto('/#notificacoes');
  return server;
}

test('avisos: diagnóstico diz o que falta e o próximo passo, sem jargão', async ({ page }) => {
  await signIn(page);
  const diagnosis = page.locator('#diagnosticoAvisos');
  await expect(diagnosis.getByText('A notificação neste aparelho está desligada.')).toBeVisible();
  await expect(diagnosis.getByText(/Nenhum aviso sai do app/)).toBeVisible();
  await expect(diagnosis.getByText(/palavra final do som e da vibração é do aparelho/)).toBeVisible();
  await page.check('#emailAvisos');
  await expect(diagnosis.getByText(/Nenhum aviso sai do app/)).toHaveCount(0);
  await expect(diagnosis.getByText(/O e-mail diário está desligado/)).toHaveCount(0);
});

test('avisos: vibração liga e desliga em Notificações e fica guardada', async ({ page }) => {
  await signIn(page);
  const vibration = page.locator('#vibracaoAvisos');
  await expect(vibration).toBeChecked();
  await vibration.uncheck();
  await expect(page.locator('#diagnosticoAvisos').getByText('A vibração de aviso está desligada.')).toBeVisible();
  await page.reload();
  await expect(page.locator('#vibracaoAvisos')).not.toBeChecked();
  await page.locator('#vibracaoAvisos').check();
  await expect(page.locator('#vibracaoAvisos')).toBeChecked();
});

/** Entrega um push de verdade ao service worker, como o servidor faria com o app fechado. */
async function deliverPush(page, context, baseURL, route) {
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
    data: JSON.stringify({ title: 'Vaga compatível: Dev Java', body: 'Acme · Remoto', route }),
  });
}

const shownNotifications = (page) =>
  page.evaluate(async () => {
    const list = await (await navigator.serviceWorker.ready).getNotifications();
    return list.map(({ data, silent, vibrate }) => [data.route, silent, [...vibrate]]);
  });

test('avisos: som e vibração desligados valem também para o aviso com o app fechado', async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(['notifications']);
  await signIn(page);
  await deliverPush(page, context, baseURL, 'avisos-som');
  await expect.poll(() => shownNotifications(page)).toEqual([['avisos-som', false, [200, 100, 200]]]);

  await page.uncheck('#somAvisos');
  await page.uncheck('#vibracaoAvisos');
  // A escolha precisa chegar ao espelho que o service worker lê.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise((resolve) => {
            const opening = indexedDB.open('jobpulse-avisos', 1);
            opening.onsuccess = () => {
              const request = opening.result
                .transaction('preferencias')
                .objectStore('preferencias')
                .get('som-vibracao');
              request.onsuccess = () => resolve(request.result ?? null);
              request.onerror = () => resolve(null);
            };
            opening.onerror = () => resolve(null);
          }),
      ),
    )
    .toEqual({ sound: false, vibration: false });

  await deliverPush(page, context, baseURL, 'avisos-silencio');
  await expect.poll(() => shownNotifications(page)).toContainEqual(['avisos-silencio', true, []]);
});

test('avisos: tipos e horário do resumo ficam guardados na conta', async ({ page }) => {
  const server = await signIn(page);
  await expect(page.locator('#tipoVaga')).toBeChecked();
  await expect(page.locator('#tipoCurriculo')).not.toBeChecked();
  await expect(page.locator('#tipoResumo')).not.toBeChecked();
  await expect(page.getByRole('spinbutton', { name: 'Hora do resumo nos dias úteis' })).toHaveValue('8');
  await page.check('#tipoCurriculo');
  await page.check('#tipoResumo');
  // Campo digitável continua valendo.
  const typedHour = page.getByRole('spinbutton', { name: 'Hora do resumo nos dias úteis' });
  await typedHour.click();
  await typedHour.press('ControlOrMeta+A');
  await typedHour.pressSequentially('7');
  await typedHour.press('Tab');
  await expect.poll(() => server.notificationPreferences.digestHour).toBe(7);
  // Relógio clicável: tocar no número escolhe e salva a hora.
  await page.getByRole('button', { name: 'Abrir relógio' }).click();
  await expect(page.locator('#painelRelogioResumo .react-clock')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Escolher 7h' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '12h–23h' }).click();
  await page.getByRole('button', { name: 'Escolher 19h' }).click();
  await expect(page.getByRole('button', { name: 'Escolher 19h' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Pronto' }).click();
  await expect(page.locator('#painelRelogioResumo')).toHaveCount(0);
  await expect(page.getByRole('spinbutton', { name: 'Hora do resumo nos dias úteis' })).toHaveValue('19');
  await expect
    .poll(() => server.notificationPreferences)
    .toMatchObject({
      matchedJobs: true,
      resumeReady: true,
      dailySummary: true,
      digestHour: 19,
    });
  expect(server.notificationPreferences.timezone).toBeTruthy();
  await expect(page.getByText(/Só a hora conta: sai perto das 19h, dentro daquela hora/)).toBeVisible();
  // Minuto é só exibição: digitar 45 não muda a hora guardada nem salva de novo.
  const minuteInput = page.getByRole('spinbutton', { name: 'Minutos' });
  await minuteInput.click();
  await minuteInput.press('ControlOrMeta+A');
  await minuteInput.pressSequentially('45');
  await expect.poll(() => server.notificationPreferences.digestHour).toBe(19);
  await page.reload();
  await expect(page.locator('#tipoCurriculo')).toBeChecked();
  await expect(page.getByRole('spinbutton', { name: 'Hora do resumo nos dias úteis' })).toHaveValue('19');
});

/* ---------- correções de fluxo: avisos, saída, erros e sincronização ---------- */

const serverNotification = (extra = {}) => ({
  id: 'n1',
  title: 'Funcionou',
  body: 'É por aqui que chegam as vagas compatíveis com você.',
  route: 'avisos',
  createdAt: '2026-12-22T10:00:00.000Z',
  read: false,
  ...extra,
});

async function signInWith(page, initial = {}) {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments(), ...initial });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  return server;
}

test('avisos: limpar com o servidor recusando mostra o erro e não apaga nada', async ({ page }) => {
  const server = await signInWith(page, { notifications: [serverNotification()] });
  await page.route('**/api/notifications', (route) =>
    route.request().method() === 'DELETE'
      ? route.fulfill({ status: 500, json: { error: 'server_unavailable' } })
      : route.fallback(),
  );
  await page.goto('/#notificacoes');
  await expect(page.getByText('Funcionou', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Limpar avisos', exact: true }).click();
  await page.locator('#okSim').click();
  await expect(page.locator('#recado')).toContainText('não respondeu');
  await expect(page.locator('#recado')).not.toContainText('Avisos apagados.');
  await expect(page.getByText('Funcionou', { exact: true })).toBeVisible();
  expect(server.notifications).toHaveLength(1);
  expect(server.documents['avisos/a1']).toBeTruthy();
});

test('avisos: limpar fica escondido quando a lista está vazia', async ({ page }) => {
  const documents = createDocuments();
  delete documents['avisos/a1'];
  await signInWith(page, { documents, notifications: [] });
  let deletes = 0;
  await page.route('**/api/notifications', async (route) => {
    if (route.request().method() === 'DELETE') deletes++;
    await route.fallback();
  });
  await page.goto('/#notificacoes');
  await expect(page.getByRole('heading', { name: 'Nenhum aviso ainda' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Limpar avisos', exact: true })).toHaveCount(0);
  expect(deletes).toBe(0);
});

test('avisos: marcar como lido e apagar só valem depois que o servidor confirma', async ({ page }) => {
  const server = await signInWith(page, { notifications: [serverNotification()] });
  await page.route('**/api/notifications/n1/read', (route) =>
    route.fulfill({ status: 500, json: { error: 'server_unavailable' } }),
  );
  await page.route('**/api/notifications/n1', (route) =>
    route.fulfill({ status: 500, json: { error: 'server_unavailable' } }),
  );
  await page.goto('/#notificacoes');
  await page.getByRole('button', { name: /Marcar como lido.*Funcionou/ }).click();
  await expect(page.locator('#recado')).toContainText('não respondeu');
  await expect(page.getByRole('button', { name: /Marcar como lido.*Funcionou/ })).toBeVisible();
  expect(server.notifications[0].read).toBe(false);
  await page.getByRole('button', { name: /Apagar.*Funcionou/ }).click();
  await expect(page.locator('#recado')).toContainText('não respondeu');
  await expect(page.getByText('Funcionou', { exact: true })).toBeVisible();
  expect(server.notifications).toHaveLength(1);
});

test('avisos: pedido de acesso na central leva para Ajustes', async ({ page }) => {
  const server = await signInWith(page, {
    notifications: [
      serverNotification({
        title: 'Pedido de acesso novo',
        body: 'Novo (novo@exemplo.com) pediu para entrar. Veja em Ajustes → Quem pode entrar.',
        route: 'ajustes',
      }),
    ],
  });
  await page.goto('/#notificacoes');
  const link = page.getByRole('link', { name: /Ver em Ajustes/ });
  await expect(link).toHaveAttribute('href', '#ajustes');
  await link.click();
  await expect(page.getByRole('heading', { name: 'Ajustes', level: 1 })).toBeVisible();
  await expect.poll(() => server.notifications[0].read).toBe(true);
});

async function generateResume(page) {
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'account');
  await page.locator('#fIA button.p').click();
  await page.goto('/#vagas');
  await page.click('#l-v1');
  await page.click('#t-resume');
  await page.click('#bGerar');
  await expect(page.locator('#painel .aviso', { hasText: 'Confira antes de usar' })).toBeVisible();
}

test('currículo pronto ligado: um aviso só, o do servidor, sem duplicar no sino', async ({ page }) => {
  const server = await signInWith(page, {
    notificationPreferences: {
      matchedJobs: true,
      resumeReady: true,
      dailySummary: false,
      digestHour: 8,
      timezone: 'America/Sao_Paulo',
    },
  });
  const notices = [];
  await page.route('**/api/notifications/resume-ready', async (route) => {
    notices.push(route.request().postDataJSON().jobId);
    server.notifications.push(
      serverNotification({
        id: 'cv1',
        title: 'Currículo pronto',
        body: 'Seu currículo para a vaga ficou pronto para revisar.',
        route: 'vaga-v1',
        createdAt: new Date().toISOString(),
      }),
    );
    await route.fulfill({ status: 204 });
  });
  await page.goto('/#ajustes');
  await generateResume(page);
  await expect.poll(() => notices).toEqual(['v1']);
  await page.goto('/#notificacoes');
  await expect(page.locator('#avisos').getByText('Currículo pronto', { exact: true })).toHaveCount(1);
  await expect(page.getByText('Novo currículo', { exact: true })).toHaveCount(0);
  // 1 aviso do app (match) + 1 do servidor (currículo): o sino não conta o currículo duas vezes.
  await expect(page.locator('nav a[href="#notificacoes"] b')).toHaveText(/2/);
  await expect
    .poll(() => Object.keys(server.documents).filter((path) => path.startsWith('avisos/')))
    .toEqual(['avisos/a1']);
});

test('currículo pronto desligado: nenhum aviso nasce', async ({ page }) => {
  const server = await signInWith(page);
  await page.goto('/#ajustes');
  await generateResume(page);
  expect(server.resumeReadyNotices).toEqual([]);
  await page.goto('/#notificacoes');
  await expect(page.getByText('Novo currículo', { exact: true })).toHaveCount(0);
  await expect(page.locator('#avisos').getByText('Currículo pronto', { exact: true })).toHaveCount(0);
  await expect(page.locator('nav a[href="#notificacoes"] b')).toHaveText(/1/);
  await expect
    .poll(() => Object.keys(server.documents).filter((path) => path.startsWith('avisos/')))
    .toEqual(['avisos/a1']);
});

const plantAiSettings = (page) =>
  page.evaluate(() => {
    localStorage.setItem('radar-ai', JSON.stringify({ source: 'anthropic', model: 'x' }));
    localStorage.setItem('radar-ai-key', 'chave-da-pessoa');
    sessionStorage.setItem('radar-ai-key', 'chave-da-pessoa');
  });
const aiSettingsLeft = (page) =>
  page.evaluate(() => [
    localStorage.getItem('radar-ai'),
    localStorage.getItem('radar-ai-key'),
    sessionStorage.getItem('radar-ai-key'),
  ]);

test('sair e apagar a conta limpam a chave e a escolha de IA do aparelho', async ({ page }) => {
  const server = await signIn(page);
  await plantAiSettings(page);
  await page.goto('/#ajustes');
  await page.locator('#conta').getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Você saiu' })).toBeVisible();
  expect(await aiSettingsLeft(page)).toEqual([null, null, null]);

  server.user = ANA;
  await page.goto('/#ajustes');
  await page.reload();
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await plantAiSettings(page);
  await page.getByText('Encerrar a conta').click();
  await page.getByRole('button', { name: 'Apagar conta' }).click();
  await page.locator('#okSim').click();
  await expect(page.getByRole('heading', { name: 'Conta apagada' })).toBeVisible();
  expect(await aiSettingsLeft(page)).toEqual([null, null, null]);
});

/** O navegador de teste não fala com o serviço de push do Google: esta parte é de mentira. */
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

test('sair tira a inscrição push do servidor antes de encerrar a sessão', async ({ page, context }) => {
  await context.grantPermissions(['notifications']);
  await page.addInitScript(fakePushService);
  const server = await signIn(page);
  await page.click('#pushAvisos');
  await expect(page.locator('#msgNotificacoes')).toHaveText('Notificações ligadas neste aparelho.');
  expect(server.pushEndpoints.size).toBe(1);
  await page.click('nav a[href="#ajustes"]');

  const order = [];
  for (const path of ['push/unsubscribe', 'logout']) {
    await page.route('**/api/' + path, async (route) => {
      order.push(path);
      await route.fallback();
    });
  }
  await page.locator('#conta').getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Você saiu' })).toBeVisible();
  expect(order).toEqual(['push/unsubscribe', 'logout']);
  expect(server.pushEndpoints.size).toBe(0);
});

test('erros genéricos, sem revelar função nem mensagem bruta; escolha guardada em inglês', async ({ page }) => {
  await signIn(page);
  let code = null;
  await page.route('**/api/notifications/preferences', (route) =>
    code ? route.fulfill({ status: 400, json: { error: code, message: 'detalhe interno secreto' } }) : route.fallback(),
  );
  const cases = [
    ['forbidden', 'Você não tem permissão para fazer isso.'],
    ['access_forbidden', 'Você não tem permissão para fazer isso.'],
    ['invalid_request', 'Confira os dados e tente de novo.'],
    ['invalid_body', 'Confira os dados e tente de novo.'],
    ['kit_failed', 'Não consegui falar com o kit neste computador. Confira se ele está ligado e tente de novo.'],
    ['tool_error', 'Não consegui concluir isso. Tente de novo.'],
  ];
  for (const [errorCode, text] of cases) {
    code = errorCode;
    await page.click('#tipoCurriculo');
    await expect(page.locator('#msgNotificacoes')).toHaveText(text);
    await expect(page.locator('#msgNotificacoes')).not.toContainText('secreto');
    await expect(page.locator('#msgNotificacoes')).not.toContainText('gerenciar quem entra');
    await expect(page.locator('#tipoCurriculo')).not.toBeChecked();
  }
  code = null;
  await page.getByRole('button', { name: 'English' }).click();
  await page.click('#tipoCurriculo');
  await expect(page.locator('#msgNotificacoes')).toHaveText('Choice saved.');
});

test('sincronização: mudança recusada fica na fila e o erro aparece', async ({ page }) => {
  const server = await signIn(page);
  let rejecting = true;
  let attempts = 0;
  await page.route('**/api/documents*', async (route) => {
    if (rejecting && route.request().method() === 'POST') {
      attempts++;
      return route.fulfill({ status: 200, json: { rejected: 1 } });
    }
    return route.fallback();
  });
  await page.goto('/#notificacoes');
  await page.getByRole('button', { name: 'Marcar todos como lidos' }).click();
  await expect.poll(() => attempts).toBeGreaterThan(0);
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toContainText('não foram aceitas pelo servidor');
  expect(server.documents['avisos/a1'].lido).toBeFalsy();

  rejecting = false;
  await page.getByRole('button', { name: /Sincronizar agora/ }).click();
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await expect.poll(() => server.documents['avisos/a1'].lido).toBe(true);
});

test('sincronização: falha ao ler do servidor agenda nova tentativa sozinha', async ({ page }) => {
  await signIn(page);
  let pullFails = false;
  await page.route('**/api/documents*', async (route) => {
    if (pullFails && route.request().method() === 'GET')
      return route.fulfill({ status: 500, json: { error: 'server_unavailable' } });
    return route.fallback();
  });
  pullFails = true;
  await page.click('nav a[href="#ajustes"]');
  await page.getByRole('button', { name: /Sincronizar agora/ }).click();
  await expect(page.locator('#msgConta')).toContainText('não respondeu');
  pullFails = false;
  // Sem tocar em nada: a nova tentativa agendada traz a tela de volta ao sincronizado.
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.', { timeout: 15_000 });
});

test('avisos: WhatsApp só liga com permissão marcada e código confirmado, e para em um toque', async ({ page }) => {
  const server = await signIn(page);
  await expect(page.getByRole('heading', { name: 'WhatsApp' })).toBeVisible();
  await page.fill('#numeroWhatsApp', '(11) 98765-4321');
  // Sem marcar a permissão, o botão nem libera.
  await expect(page.locator('#bLigarWhatsApp')).toBeDisabled();
  await page.check('#consentimentoWhatsApp');
  await page.click('#bLigarWhatsApp');
  await expect(page.locator('#codigoWhatsApp')).toBeVisible();
  await expect.poll(() => server.whatsapp.status).toBe('pending');
  // Código errado não liga.
  await page.fill('#codigoWhatsApp', '000000');
  await page.click('#bConfirmarWhatsApp');
  await expect(page.locator('#msgNotificacoes')).toContainText('O código não confere');
  await expect.poll(() => server.whatsapp.status).toBe('pending');
  await page.fill('#codigoWhatsApp', '123456');
  await page.click('#bConfirmarWhatsApp');
  await expect(page.getByText(/Ligado para \+55/)).toBeVisible();
  await expect.poll(() => server.whatsapp.status).toBe('active');
  await page.click('#bPararWhatsApp');
  await expect(page.locator('#numeroWhatsApp')).toBeVisible();
  await expect.poll(() => server.whatsapp.status).toBe('revoked');
});
