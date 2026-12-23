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
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.goto('/#ajustes');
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

test('avisos: vibração liga e desliga em Ajustes e fica guardada', async ({ page }) => {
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
  await expect(page.locator('#horaResumo')).toHaveValue('8');
  await page.check('#tipoCurriculo');
  await page.check('#tipoResumo');
  await page.selectOption('#horaResumo', '19');
  await expect
    .poll(() => server.notificationPreferences)
    .toMatchObject({
      matchedJobs: true,
      resumeReady: true,
      dailySummary: true,
      digestHour: 19,
    });
  expect(server.notificationPreferences.timezone).toBeTruthy();
  await expect(page.getByText(/Perto das 19h, dentro daquela hora, no seu fuso/)).toBeVisible();
  await page.reload();
  await expect(page.locator('#tipoCurriculo')).toBeChecked();
  await expect(page.locator('#horaResumo')).toHaveValue('19');
});
