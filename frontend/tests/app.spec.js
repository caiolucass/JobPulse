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
async function signIn(page) {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  return server;
}
const loginHeading = (page) => page.getByRole('heading', { name: 'Entre para ver suas vagas' });

test('sem login só aparece a porta', async ({ page }) => {
  await fakeServer(page);
  await page.goto('/#login-not-allowed');
  await expect(loginHeading(page)).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('não tem acesso');
  await expect(page.getByRole('link', { name: 'Entrar com Google' })).toHaveAttribute('href', '/api/login/google');
  await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('servidor fora do ar no primeiro acesso', async ({ page }) => {
  await fakeServer(page, { isDown: true });
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('não respondeu');
});

test('conta: IA do servidor, acessos e e-mail diário', async ({ page }) => {
  const server = await signIn(page);
  await expect(page.getByText('Chrome, Windows, com Google')).toBeVisible();
  await page.selectOption('#iaFonte', 'account');
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toHaveText('IA da conta respondeu: funcionando');
  await page.check('#emailAvisos');
  await expect.poll(() => server.digestActive).toBe(true);
});

test('análise, currículo em PDF e candidatura', async ({ page }) => {
  const server = await signIn(page);
  await page.selectOption('#iaFonte', 'account');
  await page.locator('#fIA button.p').click();
  await goTo(page, 'vagas');
  await page.click('#l-v1');

  await page.click('#bAnalisar');
  await expect(page.locator('.nota b')).toContainText('4,3');

  await page.click('#t-resume');
  await page.click('#bGerar');
  await expect(page.locator('#painel .aviso')).toContainText('número 77%, Kafka');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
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
  await expect(page.locator('#etapa')).toHaveValue('enviada');
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.locator('#etapa')).toHaveValue('curriculo');

  expect(server.writes.every(({ token }) => token === 'token')).toBe(true);
  expect(await page.evaluate(() => window.XSS)).toBeUndefined();
});

test('busca vagas novas no servidor', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.click('#bBuscar');
  await expect(page.locator('#msgBusca')).toHaveText('1 vaga nova da Gupy.');
  await expect(page.getByText('Dev Java da Gupy')).toBeVisible();
});

test('sem internet continua, e envia quando volta', async ({ page }) => {
  const server = await signIn(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBe(1);
  server.isDown = true;
  await page.context().setOffline(true);
  await page.goto('/#vagas');
  await page.reload();
  await page.click('#l-v2');
  await expect(page.locator('#tituloVaga')).toHaveText('Dev Python Pleno');
  await page.selectOption('#etapa', 'arquivada');
  await expect(page.locator('#recado')).toContainText('Arquivada');

  server.isDown = false;
  await page.context().setOffline(false);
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
  await signIn(page);
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(loginHeading(page)).toBeVisible();
  const databases = await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name));
  expect(databases.filter((name) => name.startsWith('radar-account'))).toEqual([]);
});

test('vagas: validar, adicionar e apagar', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.click('#bNova');
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#msgVaga')).toContainText('https');
  await expect(page.locator('#fUrl')).toBeFocused();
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
  await page.fill('#cidade', 'Olinda');
  await expect(page.locator('#msgPerfil')).toHaveText('Alterações não salvas.');
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(page.locator('#msgPerfil')).toHaveText('Salvo.');

  const resume = '# Ana Souza\n\n## Experiência\n\n- Conduziu a migração de sistemas para Kubernetes na empresa Beta';
  const buffer = Buffer.from(renderResumePdf(resume));
  await page.setInputFiles('#pdf', { name: 'x.pdf', mimeType: 'application/pdf', buffer });
  await expect(page.locator('#msgPerfil')).toContainText('Texto incluído');
  await expect(page.locator('#cv')).toHaveValue(/migração de sistemas para Kubernetes/);
});
