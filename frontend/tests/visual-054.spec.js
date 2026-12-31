import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 054: linguagem da referência e os bugs achados na varredura.

const tema = (page, value) =>
  page.context().addCookies([{ name: 'radar-preferencias', value, url: 'http://localhost:4173' }]);

const cores = (locator) =>
  locator.evaluate((item) => {
    let fundo = item;
    while (fundo && /rgba\(.*, 0\)|transparent/.test(getComputedStyle(fundo).backgroundColor))
      fundo = fundo.parentElement;
    return { texto: getComputedStyle(item).color, fundo: getComputedStyle(fundo).backgroundColor };
  });

test('fontes da referência carregam: título em Work Sans, apoio em Newsreader', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await expect(page.getByRole('heading', { name: 'Vagas', level: 1 })).toBeVisible();
  const fontes = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((fonte) => fonte.status === 'loaded').map((fonte) => fonte.family);
  });
  expect(fontes.join()).toContain('Work Sans');
  expect(fontes.join()).toContain('Newsreader');
});

test('etapa atual legível no claro (era preto sobre preto)', async ({ page }) => {
  await tema(page, 'theme=claro');
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vaga-v1');
  const { texto, fundo } = await cores(page.locator('.etapa-chip.atual .etapa-nome'));
  expect(texto).toBe('rgb(255, 248, 219)');
  expect(fundo).toBe('rgb(9, 9, 9)');
});

test('vaga selecionada fica marcada nos dois temas', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const [valor, fundo] of [
    ['claro', 'rgb(255, 227, 243)'],
    ['escuro', 'rgb(58, 36, 51)'],
  ]) {
    await tema(page, 'theme=' + valor);
    await page.goto('/#vaga-v2');
    await page.reload();
    await expect(page.locator('.cartoes > li:has(#l-v2)')).toHaveCSS('background-color', fundo);
  }
});

test('tablet: nada da barra fica fora da tela', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const width of [768, 900, 1023, 1024, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#vagas');
    await expect(page.locator('.menu-botao')).toBeVisible();
    const fora = await page
      .locator('.barra-topo button, .barra-topo a')
      .evaluateAll((itens) =>
        itens
          .map((item) => item.getBoundingClientRect())
          .filter((caixa) => caixa.width && (caixa.right > document.documentElement.clientWidth || caixa.left < 0)),
      );
    expect(fora, `largura ${width}`).toEqual([]);
  }
});

test('celular: rótulos dentro dos botões de entrada e da barra inferior', async ({ page }) => {
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const server = await fakeServer(page, {});
    await page.goto('/');
    await expect(page.locator('.entrada-aba')).toHaveCount(4);
    const medir = (seletor) =>
      page.locator(seletor).evaluateAll((itens) =>
        itens
          .filter((item) => item.getBoundingClientRect().width)
          .map((item) => {
            const faixa = document.createRange();
            faixa.selectNodeContents(item);
            const texto = faixa.getBoundingClientRect();
            const caixa = item.getBoundingClientRect();
            return Math.max(caixa.left - texto.left, texto.right - caixa.right);
          })
          .filter((sobra) => sobra > 1),
      );
    expect(await medir('.entrada-aba, .entrada-intencao'), `entrada ${width}`).toEqual([]);

    server.user = ANA;
    server.documents = createDocuments();
    await page.goto('/#vagas');
    await page.reload();
    await expect(page.locator('.nav-principal')).toBeVisible();
    const nomes = await page
      .locator('.nav-principal .nav-curto')
      .evaluateAll((itens) =>
        itens.map((item) => item.getBoundingClientRect()).map(({ left, right }) => [left, right]),
      );
    for (let i = 1; i < nomes.length; i += 1) expect(nomes[i][0]).toBeGreaterThan(nomes[i - 1][1]);
    await expect(page.locator('.nav-principal')).toHaveCSS('background-color', 'rgb(9, 9, 9)');
    const menu = await page.locator('.menu-botao').boundingBox();
    expect(menu.x + menu.width).toBeLessThanOrEqual(width);
    await page.unroute('**/api/**');
  }
});

test('celular: título da vaga não parte palavra e etapas têm nome e alvo de 44 px', async ({ page }) => {
  const documents = createDocuments();
  documents['vagas/v1'].cargo = 'Engenheiro de Software Backend Java Sênior (Pagamentos)';
  await fakeServer(page, { user: ANA, documents });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#vaga-v1');
    const titulo = page.locator('#tituloVaga');
    await expect(titulo).toBeVisible();
    // Uma palavra em mais de um retângulo é uma palavra partida em duas linhas.
    const partidas = await titulo.evaluate((item) => {
      const no = document.createTreeWalker(item, NodeFilter.SHOW_TEXT).nextNode();
      return [...no.data.matchAll(/\S+/g)]
        .filter(({ 0: palavra, index }) => {
          const faixa = document.createRange();
          faixa.setStart(no, index);
          faixa.setEnd(no, index + palavra.length);
          return faixa.getClientRects().length > 1;
        })
        .map(([palavra]) => palavra);
    });
    expect(partidas).toEqual([]);
    await expect(page.locator('.etapas-atual')).toHaveText('Nova');
    const chips = await page
      .locator('.etapa-chip')
      .evaluateAll((itens) => itens.map((item) => item.getBoundingClientRect()).map((c) => [c.width, c.height, c.y]));
    for (const [largura, altura, y] of chips) {
      expect(largura).toBeGreaterThanOrEqual(44);
      expect(altura).toBeGreaterThanOrEqual(44);
      expect(y).toBe(chips[0][2]);
    }
  }
});

test('tutorial no celular: cabeçalho em uma linha, sem cobrir o cartão', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#guia');
    await page.getByRole('button', { name: 'Rever tutorial' }).click();
    const voltar = await page.getByRole('button', { name: 'Voltar ao guia' }).boundingBox();
    const cartao = await page.locator('.tutorial-cartao').boundingBox();
    expect(voltar.y + voltar.height).toBeLessThanOrEqual(cartao.y);
    expect(voltar.x + voltar.width).toBeLessThanOrEqual(width);
    await page.getByRole('button', { name: 'Voltar ao guia' }).click();
  }
});

test('adicionar vaga: cabeçalho do diálogo sem o fundo do cabeçalho de página', async ({ page }) => {
  await tema(page, 'theme=claro');
  await page.setViewportSize({ width: 390, height: 800 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await page.locator('#bNova').click();
  await expect(page.locator('.cab-dialogo')).toHaveCSS('background-image', 'none');
  const { texto, fundo } = await cores(page.locator('#dlgT'));
  expect(texto).toBe('rgb(9, 9, 9)');
  expect(fundo).toBe('rgb(255, 253, 240)');
});

test('guia e instalação sem login: topo em uma linha no celular', async ({ page }) => {
  await fakeServer(page, {});
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#instalar');
    await expect(page.locator('.guia-entrar')).toBeVisible();
    const topo = await page.locator('.barra-topo').boundingBox();
    for (const item of ['.guia-entrar', '.idioma', '.menu-botao']) {
      const caixa = await page.locator('.barra-topo ' + item).boundingBox();
      expect(caixa.y + caixa.height, item).toBeLessThanOrEqual(topo.y + topo.height);
      expect(caixa.x + caixa.width, item).toBeLessThanOrEqual(width);
    }
  }
});

// Regressões achadas na validação independente da spec 054.

test('vaga arquivada no celular: toda etapa mostra o nome', async ({ page }) => {
  const documents = createDocuments();
  documents['vagas/v1'].status = 'arquivada';
  await fakeServer(page, { user: ANA, documents });
  for (const width of [640, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/#vaga-v1');
    await expect(page.locator('.etapa-chip .etapa-nome')).toHaveCount(5);
    for (const nome of await page.locator('.etapa-chip .etapa-nome').all()) await expect(nome).toBeVisible();
  }
});

test('alto contraste: cabeçalho de Instalar sem degradê', async ({ page }) => {
  await tema(page, 'theme=contraste');
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#instalar');
  await expect(page.locator('.instalar-pagina')).toHaveCSS('background-image', 'none');
  await expect(page.locator('.instalar-pagina')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});

test('Limpar avisos legível mesmo no ponto mais claro da luz do cabeçalho', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#notificacoes');
  const razao = await page.locator('.cab button.perigo').evaluate((item) => {
    const luz = (cor) =>
      cor
        .map((canal) => canal / 255)
        .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        .reduce((soma, c, i) => soma + c * [0.2126, 0.7152, 0.0722][i], 0);
    const texto = getComputedStyle(item)
      .color.match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number);
    // Pior fundo possível: rosa a 36% sobre o preto do cabeçalho.
    const fundo = [247, 170, 224].map((canal) => canal * 0.36 + 9 * 0.64);
    return (luz(texto) + 0.05) / (luz(fundo) + 0.05);
  });
  expect(razao).toBeGreaterThanOrEqual(4.5);
});

test('marca com alvo de 44 px em telas estreitas', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  const marca = await page.locator('.barra-topo a.marca').boundingBox();
  expect(marca.width).toBeGreaterThanOrEqual(44);
  expect(marca.height).toBeGreaterThanOrEqual(44);
});

test('primeiros passos em 320 px: texto não entra por baixo do botão', async ({ page }) => {
  const documents = createDocuments();
  for (const caminho of Object.keys(documents)) if (caminho.startsWith('vagas/')) delete documents[caminho];
  await page.setViewportSize({ width: 320, height: 800 });
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#vagas');
  const titulo = page.locator('.guia strong', { hasText: 'Adicione a primeira vaga' });
  await expect(titulo).toBeVisible();
  const sobra = await titulo.evaluate((item) => {
    const faixa = document.createRange();
    faixa.selectNodeContents(item);
    const texto = faixa.getBoundingClientRect();
    const botao = item.closest('li').querySelector('button, .btn').getBoundingClientRect();
    const junto = Math.min(texto.bottom, botao.bottom) - Math.max(texto.top, botao.top) > 1;
    return junto ? texto.right - botao.left : 0;
  });
  expect(sobra).toBeLessThanOrEqual(0);
});

test('texto ampliado nunca deixa o título da página menor que no tamanho normal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const [rota, titulo] of [
    ['/#vagas', '#h-vagas'],
    ['/#notificacoes', '#h-notificacoes'],
    ['/#ajustes', '#h-ajustes'],
  ]) {
    const medidas = [];
    for (const valor of ['theme=claro', 'theme=claro&textSize=gg']) {
      await tema(page, valor);
      await page.goto(rota);
      await page.reload();
      medidas.push(await page.locator(titulo).evaluate((item) => parseFloat(getComputedStyle(item).fontSize)));
    }
    // Um px de folga: no celular o tamanho grande já parte do teto da largura.
    expect(medidas[1], rota).toBeGreaterThanOrEqual(medidas[0] - 1);
  }
});

test('navegador sem notificação: passos de instalação legíveis em Avisos', async ({ browser }) => {
  // No iPhone antes de instalar, e em navegador sem push, a tela troca o botão pelos passos.
  const context = await browser.newContext({
    baseURL: 'http://localhost:4173',
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.addInitScript(() => delete window.PushManager);
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const [valor, preto] of [
    ['theme=claro', 'rgb(9, 9, 9)'],
    ['theme=escuro', 'rgb(20, 20, 20)'],
  ]) {
    await tema(page, valor);
    await page.goto('/#notificacoes');
    await page.reload();
    const passo = page.locator('#preferencias-avisos .passos li').first();
    await expect(passo).toBeVisible();
    const { texto, fundo } = await cores(passo);
    expect(fundo).toBe(preto);
    expect(texto).toBe('rgb(243, 236, 210)');
  }
  await context.close();
});
