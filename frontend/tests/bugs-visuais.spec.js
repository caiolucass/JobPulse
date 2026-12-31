import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 052: bugs das capturas de 2026-12-31 (avisos espremidos, mensagem
// creme sobre creme, toast sobre conteúdo, relógio cortado, atalhos
// escuros, cursor fragmentado e overflow no detalhe).

const tema = (page, value) =>
  page.context().addCookies([{ name: 'radar-preferencias', value, url: 'http://localhost:4173' }]);

const contraste = (page, selector) =>
  page
    .locator(selector)
    .first()
    .evaluate((element) => {
      const rgb = (value) =>
        value
          .match(/[\d.]+/g)
          .slice(0, 3)
          .map(Number);
      const luminancia = ([r, g, b]) =>
        [r, g, b]
          .map((canal) => {
            const c = canal / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          })
          .reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
      const estilo = getComputedStyle(element);
      const [claro, escuro] = [luminancia(rgb(estilo.color)), luminancia(rgb(estilo.backgroundColor))].sort(
        (a, b) => b - a,
      );
      return (claro + 0.05) / (escuro + 0.05);
    });

const semOverflow = async (page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

test('aviso lido e não lido usam a largura toda, sem espremer o texto', async ({ page }) => {
  const documents = createDocuments();
  documents['avisos/a1'] = { ...documents['avisos/a1'], lido: true };
  await fakeServer(page, {
    user: ANA,
    documents,
    notifications: [
      {
        id: 'n1',
        title: '18 vagas compatíveis com você',
        body: 'Desenvolvedor Java Pleno na Exemplo, Desenvolvedor Kotlin Sênior na Exemplo, Desenvolvedor Node Pleno na Exemplo',
        createdAt: '2026-12-20T12:00:00.000Z',
        read: true,
        route: 'notificacoes',
      },
    ],
  });
  for (const width of [1440, 700, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#notificacoes');
    await expect(page.locator('.recado-aviso')).toHaveCount(2);
    const medidas = await page.evaluate(() =>
      [...document.querySelectorAll('.recado-aviso')].map((li) => {
        const texto = li.querySelector(':scope > div').getBoundingClientRect();
        const caixa = li.getBoundingClientRect();
        return { texto: texto.width, caixa: caixa.width };
      }),
    );
    for (const { texto, caixa } of medidas) expect(texto).toBeGreaterThan(caixa * 0.45);
    await semOverflow(page);
  }
});

test('estado vazio de avisos não mostra número contador', async ({ page }) => {
  const documents = createDocuments();
  delete documents['avisos/a1'];
  await fakeServer(page, { user: ANA, documents, notifications: [] });
  await page.goto('/#notificacoes');
  await expect(page.locator('#avisos .vazio')).toBeVisible();
  const antes = await page.evaluate(
    () => getComputedStyle(document.querySelector('#avisos .vazio'), '::before').content,
  );
  expect(antes).toBe('none');
});

test('mensagem de notificações legível nos três temas', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const value of ['theme=claro', 'theme=escuro', 'theme=contraste']) {
    await tema(page, value);
    await page.goto('/#notificacoes');
    await expect(page.locator('#msgNotificacoes')).toHaveCount(1);
    await page.evaluate(() => {
      document.querySelector('#msgNotificacoes').textContent = 'Notificações ligadas neste aparelho.';
    });
    await expect(page.locator('#msgNotificacoes')).toBeVisible();
    expect(await contraste(page, '#msgNotificacoes')).toBeGreaterThanOrEqual(4.5);
  }
});

test('relógio do resumo mostra os quatro dígitos sem corte', async ({ page }) => {
  await tema(page, 'theme=escuro&textSize=gg');
  await page.setViewportSize({ width: 320, height: 800 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#notificacoes');
  const relogio = page.locator('.relogio-resumo');
  await expect(relogio).toBeVisible();
  const dados = await relogio.evaluate((elemento) => {
    const entradas = [...elemento.querySelectorAll('input.react-time-picker__inputGroup__input')];
    const zero = elemento.querySelector('.react-time-picker__inputGroup__leadingZero');
    const divisor = elemento.querySelector('.react-time-picker__inputGroup__divider');
    return {
      valores: entradas.map((entrada) => entrada.value),
      cortado: entradas.some((entrada) => entrada.scrollWidth > entrada.clientWidth + 1),
      corEntrada: getComputedStyle(entradas[0]).color,
      corZero: zero ? getComputedStyle(zero).color : null,
      corDivisor: divisor ? getComputedStyle(divisor).color : null,
    };
  });
  expect(dados.valores).toEqual(['8', '0']);
  expect(dados.cortado).toBe(false);
  expect(dados.corZero).toBe(dados.corEntrada);
  expect(dados.corDivisor).toBe(dados.corEntrada);
  await semOverflow(page);
});

test('atalhos do topo visíveis e com alvo de 44px no escuro', async ({ page }) => {
  await tema(page, 'theme=escuro');
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  const botoes = page.locator('.barra .atalhos button, .barra .atalhos a');
  await expect(botoes.first()).toBeVisible();
  const medidas = await botoes.evaluateAll((elementos) =>
    elementos.map((elemento) => {
      const caixa = elemento.getBoundingClientRect();
      return { largura: caixa.width, altura: caixa.height, cor: getComputedStyle(elemento).color };
    }),
  );
  for (const medida of medidas) {
    expect(medida.largura).toBeGreaterThanOrEqual(44);
    expect(medida.altura).toBeGreaterThanOrEqual(44);
    expect(medida.cor).toBe('rgb(255, 248, 219)');
  }
});

test('toast com Desfazer reserva respiro e cabe em 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vaga-v2');
  await page.getByRole('button', { name: 'Arquivar vaga', exact: true }).click();
  const toast = page.locator('#recado');
  await expect(toast).toContainText('Arquivada');
  await expect(page.getByRole('button', { name: 'Desfazer' })).toBeVisible();
  const caixa = await toast.boundingBox();
  expect(caixa.x).toBeGreaterThanOrEqual(0);
  expect(caixa.x + caixa.width).toBeLessThanOrEqual(320);
  const respiro = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('main')).paddingBottom));
  expect(respiro).toBeGreaterThanOrEqual(caixa.height);
  expect(await contraste(page, '#recado')).toBeGreaterThanOrEqual(4.5);
});

test('cursor é um elemento só, com escala interpolada, e some com menos movimento', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await page.mouse.move(200, 200);
  await page.mouse.move(900, 500, { steps: 12 });
  await expect(page.locator('.cursor-ponto')).toHaveCount(1);
  const transicao = await page.evaluate(
    () => getComputedStyle(document.querySelector('.cursor-ponto')).transitionProperty,
  );
  expect(transicao).toContain('--cursor-escala');
  const paginaCalma = await page.context().newPage();
  await paginaCalma.emulateMedia({ reducedMotion: 'reduce' });
  await paginaCalma.goto('/#vagas');
  await paginaCalma.mouse.move(300, 300);
  await expect(paginaCalma.locator('.cursor-ponto')).toHaveCount(0);
});

test('detalhe da vaga sem overflow em 320px com texto grande', async ({ page }) => {
  await tema(page, 'textSize=gg');
  await page.setViewportSize({ width: 320, height: 800 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vaga-v1');
  await expect(page.locator('#detalhe')).toBeVisible();
  await semOverflow(page);
  const estourados = await page.evaluate(() =>
    [...document.querySelectorAll('#detalhe *')]
      .filter(
        (elemento) =>
          elemento.scrollWidth > elemento.clientWidth + 1 && getComputedStyle(elemento).overflowX === 'visible',
      )
      .map(
        (elemento) =>
          elemento.tagName +
          '.' +
          elemento.className +
          ' [' +
          elemento.textContent.trim().slice(0, 40) +
          '] ' +
          elemento.scrollWidth +
          '/' +
          elemento.clientWidth,
      ),
  );
  expect(estourados).toEqual([]);
});

test('botões do cabeçalho de avisos legíveis no claro e abas da entrada intactas', async ({ page }) => {
  await tema(page, 'theme=claro');
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#notificacoes');
  const botao = page.getByRole('button', { name: 'Ligar ou mudar os avisos' });
  await expect(botao).toBeVisible();
  const cores = await botao.evaluate((elemento) => {
    const estilo = getComputedStyle(elemento);
    return { cor: estilo.color, fundo: estilo.backgroundColor };
  });
  expect(cores.cor).not.toBe(cores.fundo);
  expect(await contraste(page, '.cab button')).toBeGreaterThanOrEqual(4.5);

  const entrada = await page.context().newPage();
  await entrada.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(entrada, { user: null, documents: {} });
  await entrada.goto('/');
  const abas = entrada.locator('.entrada-abas [role="tab"]');
  await expect(abas.first()).toBeVisible();
  const larguras = await abas.evaluateAll((elementos) =>
    elementos.map((elemento) => elemento.getBoundingClientRect().width),
  );
  const total = await entrada.evaluate(() => document.querySelector('.entrada-abas').getBoundingClientRect().width);
  expect(larguras.reduce((soma, largura) => soma + largura, 0)).toBeGreaterThan(total * 0.8);
});
