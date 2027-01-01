import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 055: o que só aparece depois de clicar também precisa ser legível e caber.

const TEMAS = ['claro', 'escuro', 'contraste'];

async function abrir(page, { tema = 'claro', largura = 1440, rota = 'vagas', documents = createDocuments() } = {}) {
  await page
    .context()
    .addCookies([{ name: 'radar-preferencias', value: 'theme=' + tema, url: 'http://localhost:4173' }]);
  await page.setViewportSize({ width: largura, height: 900 });
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#' + rota);
  await expect(page.locator('main:not(.porta)')).toBeVisible();
}

const contraste = (locator) =>
  locator.evaluate((item) => {
    const canais = (cor) => cor.match(/[\d.]+/g).map(Number);
    const luz = (cor) => {
      const [r, g, b] = canais(cor).map((c) =>
        c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4,
      );
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    let fundo = item;
    while (canais(getComputedStyle(fundo).backgroundColor)[3] === 0) fundo = fundo.parentElement;
    const [claro, escuro] = [getComputedStyle(item).color, getComputedStyle(fundo).backgroundColor]
      .map(luz)
      .sort((a, b) => b - a);
    return (claro + 0.05) / (escuro + 0.05);
  });

const minimo = (tema) => (tema === 'contraste' ? 7 : 4.5);

const semVagas = () =>
  Object.fromEntries(Object.entries(createDocuments()).filter(([caminho]) => !caminho.startsWith('vagas/')));

for (const tema of TEMAS) {
  test(`resultado e detalhes da busca legíveis no ${tema}`, async ({ page }) => {
    await abrir(page, { tema });
    await page.getByRole('button', { name: 'Buscar novas' }).click();
    const mensagem = page.locator('#msgBusca');
    await expect(mensagem).toContainText(/vaga/);
    const resumo = page.locator('.detalhes-busca summary');
    await resumo.click();
    for (const alvo of [mensagem, resumo, page.locator('.detalhes-busca p').first()])
      await expect.poll(() => contraste(alvo)).toBeGreaterThanOrEqual(minimo(tema));
  });

  test(`mensagem que nasce em qualquer bloco fica legível no ${tema}`, async ({ page }) => {
    const ilegiveis = new Set();
    await abrir(page, { tema });
    await expect(page.locator('html')).toHaveAttribute('data-tema', tema);
    for (const rota of ['vagas', 'curriculo', 'notificacoes', 'ajustes', 'guia', 'instalar']) {
      await page.goto('/#' + rota);
      await expect(page.locator('main:not(.porta) h1').first()).toBeVisible();
      await page.evaluate(() => {
        const blocos = 'main header, main section, .bloco, .cab, .instalar-pagina, .perfil-valendo';
        for (const bloco of document.querySelectorAll(blocos))
          for (const tipo of ['msg', 'msg ruim', 'msg atencao', 'aviso']) {
            const caixa = document.createElement('p');
            caixa.className = tipo + ' caixa-de-teste';
            caixa.textContent = 'Mensagem de teste';
            bloco.append(caixa);
          }
      });
      const caixas = await page.locator('.caixa-de-teste').all();
      expect(caixas.length).toBeGreaterThan(0);
      for (const caixa of caixas)
        if ((await contraste(caixa)) < minimo(tema))
          ilegiveis.add(`${tema} ${rota} ${await caixa.getAttribute('class')}`);
    }
    expect([...ilegiveis]).toEqual([]);
  });

  test(`relógio legível, com a escolha marcada e "Pronto" firme no mouse, no ${tema}`, async ({ page }) => {
    await abrir(page, { tema, rota: 'notificacoes' });
    await page
      .getByRole('button', { name: /Abrir relógio/ })
      .first()
      .click();
    const ajuda = page.locator('.relogio-painel p').first();
    await expect.poll(() => contraste(ajuda)).toBeGreaterThanOrEqual(minimo(tema));
    for (const escolhido of await page.locator('.relogio-painel button[aria-pressed="true"]').all())
      await expect(escolhido).toHaveCSS('background-color', 'rgb(255, 184, 28)');
    const pronto = page.locator('.relogio-pronto').first();
    await expect.poll(() => contraste(pronto)).toBeGreaterThanOrEqual(minimo(tema));
    await pronto.hover();
    await expect(pronto).toHaveCSS('color', 'rgb(9, 9, 9)');
  });
}

test('no claro: aviso do perfil e confirmação da etapa legíveis', async ({ page }) => {
  await abrir(page, { rota: 'curriculo' });
  await page.locator('.perfil-valendo').evaluate((bloco) => {
    const aviso = document.createElement('p');
    aviso.className = 'perfil-alerta';
    aviso.textContent = 'Suas alterações na tela ainda não valem.';
    bloco.append(aviso);
  });
  expect(await contraste(page.locator('.perfil-alerta').last())).toBeGreaterThanOrEqual(4.5);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#vaga-v1');
  await page.locator('.etapa-chip').nth(1).click();
  const confirmacao = page.locator('.etapa-confirmacao');
  await expect(confirmacao).toBeVisible();
  await expect.poll(() => contraste(confirmacao)).toBeGreaterThanOrEqual(4.5);
});

test('diálogo de instalar aberto pela barra segue o tema e não espreme o botão', async ({ page }) => {
  await abrir(page);
  const abrirDialogo = page.locator('.barra-topo').getByRole('button', { name: /Instalar/ });
  await abrirDialogo.click();
  const dialogo = page.locator('#dlgInstalar');
  await expect(dialogo).toBeVisible();
  await expect(dialogo).toHaveCSS('background-color', 'rgb(255, 253, 240)');
  const entendi = dialogo.getByRole('button', { name: 'Entendi' });
  expect(await entendi.evaluate((botao) => botao.scrollWidth <= botao.clientWidth)).toBe(true);
  expect((await entendi.boundingBox()).width).toBeGreaterThan(80);
  await entendi.click();
  await expect(dialogo).toBeHidden();
  await expect(abrirDialogo).toBeFocused();
});

test('diálogo de instalar abre no título em janela baixa', async ({ page }) => {
  await abrir(page);
  await page.setViewportSize({ width: 1280, height: 420 });
  await page
    .locator('.barra-topo')
    .getByRole('button', { name: /Instalar/ })
    .click();
  const dialogo = page.locator('#dlgInstalar');
  await expect(dialogo.getByRole('heading')).toBeInViewport();
  expect(await dialogo.evaluate((item) => item.scrollHeight > item.clientHeight)).toBe(true);
  expect(await dialogo.evaluate((item) => item.scrollTop)).toBe(0);
});

test('lista vazia não mostra o número 01', async ({ page }) => {
  await abrir(page, { documents: semVagas() });
  const vazio = page.locator('#lista .vazio');
  await expect(vazio).toBeVisible();
  expect(await vazio.evaluate((item) => getComputedStyle(item, '::before').content)).toBe('none');
});

test('primeiros passos no celular: texto com a linha inteira, botão embaixo', async ({ page }) => {
  await abrir(page, { largura: 390, documents: semVagas() });
  const passo = page.locator('.guia li').filter({ has: page.getByRole('button', { name: 'Adicionar' }) });
  const texto = await passo.getByText('Adicione a primeira vaga').first().boundingBox();
  const botao = await passo.getByRole('button').boundingBox();
  expect(botao.y).toBeGreaterThanOrEqual(texto.y + texto.height);
  expect(texto.height).toBeLessThan(40);
});

for (const largura of [390, 1440])
  test(`análise e candidatura alinhadas em ${largura} px`, async ({ page }) => {
    await abrir(page, { largura, rota: 'vaga-v1' });
    await page.locator('#bAnalisar').click();
    const etiqueta = page.locator('.req-status').first();
    await expect(etiqueta).toBeVisible();
    expect((await etiqueta.boundingBox()).width).toBeLessThan(120);

    await page.locator('#t-application').click();
    await page.locator('#bKit').click();
    const passos = page.locator('.passos-candidatura > li');
    await expect(passos).toHaveCount(4);
    for (const passo of await passos.all()) {
      const numero = await passo.locator('.passo-numero').boundingBox();
      const acao = await passo.locator('.passo-acao').locator('button, a').first().boundingBox();
      expect(numero.x + numero.width).toBeLessThan(acao.x);
      expect(numero.y).toBeGreaterThanOrEqual(acao.y);
    }
  });
