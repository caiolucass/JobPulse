import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 047: no escuro, legenda legível no verde, rodapé separado do
// fundo e folha do currículo escura.
test('dark: aba ativa, rodapé e currículo legíveis (spec 047)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await fakeServer(page, { providers: { google: true, github: true, personal: true, linkedin: false } });
  await page.goto('/');
  const ativa = page.locator('.entrada-aba.ativa');
  await expect(ativa).toBeVisible();
  const cores = await ativa.evaluate((item) => {
    const estilo = getComputedStyle(item);
    return { fundo: estilo.backgroundColor, texto: estilo.color };
  });
  expect(cores.fundo).toBe('rgb(255, 184, 28)');
  expect(cores.texto).toBe('rgb(9, 9, 9)');
  const rodape = await page.locator('.rodape').evaluate((item) => ({
    fundo: getComputedStyle(item).backgroundColor,
    pagina: getComputedStyle(document.body).backgroundColor,
    borda: getComputedStyle(item).borderTopWidth,
  }));
  expect(rodape.fundo).not.toBe(rodape.pagina);
  expect(rodape.borda).toBe('1px');
  if (process.env.SCREENSHOTS) {
    await ativa.screenshot({ path: `${process.env.SCREENSHOTS}/botoes-dark.png` });
    await page.locator('.rodape').screenshot({ path: `${process.env.SCREENSHOTS}/rodape-dark.png` });
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/login-dark-pagina.png`, fullPage: true });
  }
});

test('dark: currículo escuro (spec 047)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const documents = createDocuments();
  documents['config/perfil'] = {
    ...documents['config/perfil'],
    cv: '# Ana Souza\nDev Java Sênior · Recife\n\n## Resumo\nBackend com Java e Spring.',
  };
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#curriculo');
  const folha = page.locator('.cv');
  await expect(folha).toBeVisible();
  const cv = await folha.evaluate((item) => {
    const estilo = getComputedStyle(item);
    return { fundo: estilo.backgroundColor, texto: estilo.color };
  });
  expect(cv.fundo).toBe('rgb(20, 20, 20)');
  expect(cv.texto).toBe('rgb(255, 248, 219)');
  if (process.env.SCREENSHOTS) {
    await folha.screenshot({ path: `${process.env.SCREENSHOTS}/curriculo-dark.png` });
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/curriculo-dark-pagina.png` });
  }
});
