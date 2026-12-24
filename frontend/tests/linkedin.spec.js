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
const paste = (page, text, html, field = '#fUrl') =>
  page.locator(field).evaluate(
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
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'account');
  await page.locator('#fIA button.p').click();
  await page.click('nav a[href="#vagas"]');
  await page.click('#bNova');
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
  const downloadPromise = page.waitForEvent('download');
  await page.click('#bPdf');
  // Trecho sem prova no currículo base pede confirmação explícita (spec 024).
  const confirmDownload = page.getByRole('button', { name: 'Baixar mesmo assim' });
  if (await confirmDownload.count()) await confirmDownload.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
});

test('LinkedIn: link compartilhado pelo celular abre o formulário, sem salvar nada', async ({ page }) => {
  const server = await open(page, '/?title=Vaga&text=' + encodeURIComponent('Veja esta vaga: ' + LINK + '?utm=x'));
  await expect(page.locator('#fUrl')).toHaveValue(LINK);
  await expect(page.locator('#bPreencher')).toBeVisible();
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

test('LinkedIn: link só com número, um clique traz a vaga copiada', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // cor no meio de uma animação não conta
  await openForm(page);
  await page.fill('#fUrl', LINK + '/');
  const guide = page.locator('.guia-linkedin');
  await expect(guide.getByRole('link', { name: 'Abrir a vaga' })).toHaveAttribute('href', LINK + '/');
  // trocar de aba e voltar não apaga a explicação
  await page.getByRole('button', { name: 'Alerta do LinkedIn' }).click();
  await page.getByRole('button', { name: 'Uma vaga' }).click();
  await expect(page.locator('#fVaga [role=status]')).toContainText('não deixa nenhum app');
  await page.locator('#fVaga button.p', { hasText: 'Salvar' }).click();
  await expect(page.locator('#msgVaga')).toContainText('siga os 3 passos');
  await expect(page.locator('#bPreencher')).toBeFocused();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/link.png` });
  const { violations } = await new AxeBuilder({ page }).include('#dlg').analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await page.evaluate(() => navigator.clipboard.writeText('outra coisa'));
  await page.click('#bPreencher');
  await expect(page.locator('#msgVaga')).toContainText('não é a página da vaga');
  await page.evaluate((text) => navigator.clipboard.writeText(text), PAGE);
  await page.click('#bPreencher');
  await expect(page.locator('#fCargo')).toHaveValue('Dev Java Sênior');
  await expect(page.locator('#fEmpresa')).toHaveValue('Acme');
  await expect(page.locator('#fLocal')).toHaveValue('Remoto · Brasil');
  await expect(page.locator('#fDesc')).toHaveValue('Java, Spring e AWS.');
  await expect(guide).toHaveCount(0);
});

test('LinkedIn: sem permissão para ler o que foi copiado, aparece o campo para colar', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.read = () => Promise.reject(new DOMException('negado', 'NotAllowedError'));
  });
  await openForm(page);
  await page.fill('#fUrl', LINK);
  await page.click('#bPreencher');
  await expect(page.locator('#fPagina')).toBeFocused();
  await paste(page, PAGE, '', '#fPagina');
  await expect(page.locator('#fDesc')).toHaveValue('Java, Spring e AWS.');
  await expect(page.locator('#fUrl')).toHaveValue(LINK);
});
