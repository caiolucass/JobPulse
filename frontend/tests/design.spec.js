import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Padrão visual da referência: coluna centralizada, navegação no topo,
// rodapé inteiro visível e guia como documento.
test('design: login, guia e currículo na mesma coluna, sem menu lateral', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entre para ver suas vagas' })).toBeVisible();
  const porta = await page.locator('main.porta').boundingBox();
  expect(porta.width).toBeLessThanOrEqual(1216 + 1);
  expect(porta.x).toBeGreaterThan(80);
  const radar = await page.locator('.porta-arte .radar').boundingBox();
  expect(radar.width).toBeLessThanOrEqual(180);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/login.png` });

  await page.getByRole('link', { name: 'Ver como funciona: guia rápido' }).click();
  await expect(page.getByRole('heading', { name: 'Guia rápido', level: 1 })).toBeVisible();
  const indice = await page.locator('.guia-indice').boundingBox();
  const secao = await page.locator('.guia-secao').first().boundingBox();
  expect(indice.x + indice.width).toBeLessThanOrEqual(secao.x);
  expect(secao.width).toBeLessThan(900);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia.png` });
});

test('design: currículo alinhado e rodapé inteiro na tela', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  // navegação na barra superior, sem menu lateral
  const nav = await page.getByRole('navigation', { name: 'Principal' }).boundingBox();
  expect(nav.y).toBeLessThan(64);
  await page.click('nav a[href="#curriculo"]');
  await expect(page.getByRole('heading', { name: 'Seu currículo base' })).toBeVisible();
  await expect(page.locator('.cv-fluxo')).toBeVisible();
  await expect(page.locator('.cv-fluxo')).toContainText('Comparação com a vaga');
  const main = await page.locator('main').boundingBox();
  expect(main.width).toBeLessThanOrEqual(1216 + 1);
  expect(main.x).toBeGreaterThan(80);
  const rodape = await page.locator('.rodape-marca').boundingBox();
  expect(rodape.x).toBeGreaterThanOrEqual(main.x);
  await expect(page.getByText('Prepara cada candidatura. Quem envia é você.')).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/curriculo.png` });
});

test('design: roxo, preto e verde, rodapé e ícones alinhados, etapas em uma linha', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');

  const cores = await page.evaluate(() => {
    const estilo = getComputedStyle(document.documentElement);
    return ['--bg', '--cor', '--lima'].map((nome) => estilo.getPropertyValue(nome).trim());
  });
  expect(cores).toEqual(['#050308', '#a78bfa', '#4ade80']);

  const marca = await page.locator('.barra-topo .marca').boundingBox();
  const main = await page.locator('main').boundingBox();
  expect(marca.x).toBeLessThanOrEqual(25); // barra como a referência: marca junto da borda
  for (const seletor of ['.atalhos button', '.atalhos .cores']) {
    const caixas = await page.locator(seletor).evaluateAll((itens) =>
      itens.map((item) => {
        const caixa = item.getBoundingClientRect();
        return { largura: caixa.width, altura: caixa.height, y: caixa.y };
      }),
    );
    for (const caixa of caixas) {
      expect(caixa.largura).toBeGreaterThanOrEqual(44);
      expect(caixa.altura).toBeGreaterThanOrEqual(44);
      expect(Math.abs(caixa.y - caixas[0].y)).toBeLessThanOrEqual(1);
    }
  }

  const rodapeMarca = await page.locator('.rodape-marca').boundingBox();
  const rodapeNav = await page.locator('.rodape nav').boundingBox();
  const rodapeAno = await page.locator('.rodape-ano').boundingBox();
  expect(Math.abs(rodapeMarca.x - main.x)).toBeLessThanOrEqual(25);
  expect(rodapeNav.x).toBeGreaterThan(rodapeMarca.x + rodapeMarca.width);
  expect(Math.abs(rodapeNav.y - rodapeMarca.y)).toBeLessThanOrEqual(8);
  expect(rodapeAno.y).toBeGreaterThan(rodapeMarca.y + rodapeMarca.height);

  await page.click('nav a[href="#vagas"]');
  await page.locator('.cartao').first().click();
  const etapas = await page.locator('.etapa-chip').evaluateAll((itens) =>
    itens.map((item) => {
      const caixa = item.getBoundingClientRect();
      return { y: caixa.y, altura: caixa.height };
    }),
  );
  expect(etapas).toHaveLength(6);
  for (const etapa of etapas) expect(Math.abs(etapa.y - etapas[0].y)).toBeLessThanOrEqual(1);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/vagas-roxo.png` });
});

test('design: bandeira no idioma, ícone do tema escolhido e GitHub com ícone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');

  await expect(page.locator('.idioma [data-icon="flagBr"]')).toBeVisible();
  await expect(page.locator('.idioma [data-icon="flagUs"]')).toBeVisible();
  await expect(page.locator('.rodape a[href*="github.com"] [data-icon="github"]')).toBeVisible();

  const tema = page.locator('.atalhos .cores');
  await expect(tema).toHaveAttribute('data-tema', 'automatico');
  await expect(tema.locator('[data-icon="themeAuto"]')).toBeVisible();
  await page.locator('#coresAtalho').click();
  await expect(tema).toHaveAttribute('data-tema', 'claro');
  await expect(tema.locator('[data-icon="themeLight"]')).toBeVisible();
  await page.locator('#coresAtalho').click();
  await expect(tema.locator('[data-icon="themeDark"]')).toBeVisible();
  await page.locator('#coresAtalho').click();
  await expect(page.locator('#coresAtalho')).toHaveText('');
  await expect(tema.locator('[data-icon="themeContrast"]')).toBeVisible();

  await page.click('nav a[href="#ajustes"]');
  await expect(page.locator('.cores-ajustes [data-icon="themeContrast"]')).toBeVisible();
  await expect(page.locator('.referencia-git [data-icon="github"]')).toBeVisible();
  await expect(page.locator('a[href*="github.com/caiolucass/JobPulse/issues"] [data-icon="github"]')).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/icones.png` });
});

test('design: rodapé no fim em Avisos e menu sem quebrar com os modos de tela', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.click('nav a[href="#avisos"]');
  await expect(page.getByRole('heading', { name: 'Avisos', level: 1 })).toBeVisible();

  const rodape = await page.locator('.rodape').boundingBox();
  expect(rodape.y + rodape.height).toBeGreaterThanOrEqual(899);
  const barra = await page.locator('.barra-topo').boundingBox();
  expect(barra.height).toBeLessThanOrEqual(72);
  const tema = await page.locator('.atalhos .cores').boundingBox();
  expect(tema.width).toBeLessThanOrEqual(45);
  const links = await page
    .locator('.barra nav a')
    .evaluateAll((itens) => itens.map((item) => item.getBoundingClientRect().y));
  for (const y of links) expect(Math.abs(y - links[0])).toBeLessThanOrEqual(1);

  await page.setViewportSize({ width: 360, height: 740 });
  const idioma = await page.locator('.barra-topo .idioma').boundingBox();
  expect(idioma.y).toBeLessThan(24);
  expect(idioma.x + idioma.width).toBeLessThanOrEqual(360);
  const larguraPagina = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(larguraPagina).toBeLessThanOrEqual(360);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/avisos-celular.png` });
});

test('design: barra compacta, cookie em pop-up e frase inicial em destaque', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entre para ver suas vagas' })).toBeVisible();

  // frase de destaque com a parte impactante em roxo
  const frase = page.locator('.porta-frase');
  await expect(frase).toContainText('Pare de se candidatar no escuro.');
  await expect(frase).toContainText('Comece a escolher onde vale entrar.');
  const corDestaque = await page.locator('.porta-frase-destaque').evaluate((item) => getComputedStyle(item).color);
  const corAcao = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--cor').trim(),
  );
  expect(corDestaque).not.toBe('rgb(0, 0, 0)');
  expect(corAcao).toBeTruthy();

  // cookie como pop-up flutuante no canto, fora do fluxo do cartão
  const cookie = page.locator('.aviso-cookies');
  await expect(cookie).toBeVisible();
  await expect(cookie).toContainText('Cookies necessários');
  const posicao = await cookie.evaluate((item) => getComputedStyle(item).position);
  expect(posicao).toBe('fixed');
  const caixaCookie = await cookie.boundingBox();
  expect(caixaCookie.x + caixaCookie.width).toBeGreaterThan(1440 - 40);
  expect(caixaCookie.y + caixaCookie.height).toBeGreaterThan(900 - 40);
  await cookie.getByRole('button', { name: 'Entendi' }).click();
  await expect(cookie).toHaveCount(0);

  // barra fina e compacta, marca com frase e ações agrupadas à direita
  const barra = await page.locator('.barra-topo').boundingBox();
  expect(barra.height).toBeLessThanOrEqual(64);
  await expect(page.locator('.barra-topo .marca-frase')).toBeVisible();
  const idioma = await page.locator('.barra-topo .idioma').boundingBox();
  expect(idioma.x + idioma.width).toBeGreaterThan(1440 - 40);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/hero.png` });
});

test('design: ícone do Google no login e mobile sem quebra', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entre para ver suas vagas' })).toBeVisible();
  await expect(page.locator('.btn-google .icone-google svg')).toBeVisible();
  const cookie = await page.locator('.aviso-cookies').boundingBox();
  expect(cookie.height).toBeLessThan(210);
  expect(cookie.x).toBeGreaterThanOrEqual(0);
  expect(cookie.x + cookie.width).toBeLessThanOrEqual(360);
  await page.locator('.aviso-cookies').getByRole('button', { name: 'Entendi' }).click();
  await page.locator('.btn-google').scrollIntoViewIfNeeded();
  await page.waitForTimeout(1300);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/mobile-entrar-google.png` });
});

test('design: menu inferior e filtros inteiros no celular', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  // menu inferior inteiro: nenhum item cortado na borda
  const itens = await page
    .locator('.barra nav a')
    .evaluateAll((links) => links.map((link) => link.getBoundingClientRect().toJSON()));
  expect(itens).toHaveLength(5);
  for (const item of itens) {
    expect(item.x).toBeGreaterThanOrEqual(0);
    expect(item.x + item.width).toBeLessThanOrEqual(360);
  }
  const guia = itens[itens.length - 1];
  expect(guia.width).toBeGreaterThan(60);
  await page.click('nav a[href="#vagas"]');
  await expect(page.locator('#funil')).toBeVisible();
  // filtros quebram linha em vez de cortar
  const funil = await page.locator('#funil').evaluate((item) => ({
    largura: item.scrollWidth,
    cliente: item.clientWidth,
  }));
  expect(funil.largura).toBeLessThanOrEqual(funil.cliente + 1);
  const larguraPagina = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(larguraPagina).toBeLessThanOrEqual(360);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/mobile-vagas.png` });
});
