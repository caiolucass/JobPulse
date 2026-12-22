import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const PAGE = [
  'Acme',
  'Compartilhar',
  'Dev Java Sênior',
  'Brasil · há 3 dias · 20 candidaturas',
  'Remoto',
  'Sobre a vaga',
  'Java, Spring e AWS.',
  'Sobre a empresa',
].join('\n');
const LINK = 'https://www.linkedin.com/jobs/view/4012345678';

async function open(page, address = '/#ajustes') {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto(address);
  return server;
}
const paste = (page, text, html) =>
  page.locator('#fPagina').evaluate(
    (field, data) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', data.text);
      clipboardData.setData('text/html', data.html);
      field.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
    },
    { text, html },
  );

test('LinkedIn: cola a página, confere, salva e já gera o currículo em PDF', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // cor no meio de uma animação não conta
  await open(page);
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.selectOption('#iaFonte', 'account');
  await page.locator('#fIA button.p').click();
  await page.click('nav a[href="#vagas"]');
  await page.click('#bNova');
  await page.getByRole('button', { name: 'Vaga do LinkedIn' }).click();
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#msgVaga')).toContainText('Sobre a vaga');
  await expect(page.locator('#fPagina')).toBeFocused();

  const { violations } = await new AxeBuilder({ page }).include('#dlg').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await paste(page, PAGE, `<a href="${LINK}/?trk=1">Dev Java Sênior</a>`);

  await expect(page.locator('#fUrl')).toHaveValue(LINK);
  await expect(page.locator('#fCargo')).toHaveValue('Dev Java Sênior');
  await expect(page.locator('#fEmpresa')).toHaveValue('Acme');
  await expect(page.locator('#fLocal')).toHaveValue('Remoto · Brasil');
  await expect(page.locator('#fDesc')).toHaveValue('Java, Spring e AWS.');
  await page.click('#bSalvarGerar');

  await expect(page.locator('#tituloVaga')).toHaveText('Dev Java Sênior');
  await expect(page.locator('#t-resume')).toHaveAttribute('aria-selected', 'true');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
});

test('LinkedIn: link compartilhado pelo celular abre o formulário, sem salvar nada', async ({ page }) => {
  const server = await open(page, '/?title=Vaga&text=' + encodeURIComponent('Veja esta vaga: ' + LINK + '?utm=x'));
  await expect(page.locator('#fLink')).toHaveValue(LINK);
  expect(new URL(page.url()).search).toBe('');
  expect(Object.keys(server.documents).filter((path) => path.startsWith('vagas/'))).toHaveLength(
    Object.keys(createDocuments()).filter((path) => path.startsWith('vagas/')).length,
  );
});

async function openForm(page) {
  await open(page, '/#vagas');
  await page.click('#bNova');
}
const slugLink = (slug) => `https://www.linkedin.com/jobs/view/${slug}-4012345678/?trk=x`;

test('LinkedIn: colar o link preenche tudo quando a mesma vaga está na Gupy', async ({ page }) => {
  await openForm(page);
  await page.fill('#fUrl', slugLink('dev-java-senior-at-beta'));
  await expect(page.locator('#fDesc')).toHaveValue('Java, Spring e AWS.');
  await expect(page.locator('#fCargo')).toHaveValue('Dev Java Sênior');
  await expect(page.locator('#fEmpresa')).toHaveValue('Beta');
  await expect(page.locator('#fLocal')).toHaveValue('Remoto');
  // outro link troca o que o app preencheu, mas não o que a pessoa escreveu
  await page.fill('#fLocal', 'BH');
  await page.fill('#fUrl', slugLink('analista-de-dados-at-gama'));
  await expect(page.locator('#fCargo')).toHaveValue('Analista de dados');
  await expect(page.locator('#fEmpresa')).toHaveValue('Gama');
  await expect(page.locator('#fDesc')).toHaveValue('');
  await expect(page.locator('#fLocal')).toHaveValue('BH');
});

test('LinkedIn: link só com número leva a colar a página, sem perder o link', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // cor no meio de uma animação não conta
  await openForm(page);
  await page.fill('#fUrl', LINK);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/link.png` });
  const { violations } = await new AxeBuilder({ page }).include('#dlg').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  await page.click('#bColarPagina');
  await expect(page.locator('#fPagina')).toBeFocused();
  await paste(page, PAGE, '');
  await expect(page.locator('#fUrl')).toHaveValue(LINK);
  await expect(page.locator('#fDesc')).toHaveValue('Java, Spring e AWS.');
});
