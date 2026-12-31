import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Padrão visual da referência: coluna centralizada, navegação no topo,
// rodapé inteiro visível e guia como documento.
test('design: entrada editorial em tela cheia e guia alinhado (spec 048)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, github: true, personal: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Suas vagas começam aqui' })).toBeVisible();
  const porta = await page.locator('main.porta').boundingBox();
  expect(porta.width).toBeGreaterThanOrEqual(1420); // hero em tela cheia (spec 048)
  expect(porta.x).toBe(0);
  const arte = await page.locator('.porta-arte .arte-horizonte').boundingBox();
  expect(arte.width).toBeGreaterThanOrEqual(1420); // arte de borda a borda (spec 054)
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/login.png` });

  // sem botões de guia/instalação no login; opções alinhadas em grade
  await expect(page.getByRole('button', { name: /Instalar/ })).toHaveCount(0);
  await expect(page.locator('.porta-cartao').getByRole('link', { name: /Ver como funciona/ })).toHaveCount(0);
  const abas = await page.locator('.entrada-aba').evaluateAll((itens) =>
    itens.map((item) => {
      const caixa = item.getBoundingClientRect();
      const estilo = getComputedStyle(item);
      return {
        largura: caixa.width,
        altura: caixa.height,
        y: caixa.y,
        borda: estilo.borderTopWidth,
        fundo: estilo.backgroundColor,
        ativa: item.classList.contains('ativa'),
      };
    }),
  );
  expect(abas.length).toBeGreaterThan(1);
  for (const aba of abas) {
    expect(Math.abs(aba.largura - abas[0].largura)).toBeLessThanOrEqual(1);
    expect(Math.abs(aba.altura - abas[0].altura)).toBeLessThanOrEqual(1);
    expect(Math.abs(aba.y - abas[0].y)).toBeLessThanOrEqual(1);
    // pill retangular (spec 043): bem mais larga que alta, borda de 2px
    expect(aba.largura).toBeGreaterThan(aba.altura * 1.4);
    expect(aba.borda).toBe('2px');
  }
  // a ativa é o amarelo da referência (spec 048)
  expect(abas.find((aba) => aba.ativa).fundo).toBe('rgb(255, 184, 28)');
  // logo (spec 036): selo legível como marca principal + nome limpo,
  // sem pulso-rabisco sobre o P; o pulso verde mora no selo
  await expect(page.locator('.barra-topo .marca-nome')).toHaveText('JobPulse');
  await expect(page.locator('.barra-topo .marca-pulso')).toHaveCount(0);
  await expect(page.locator('.barra-topo .marca-simbolo')).toBeVisible();
  const selo = await page.locator('.barra-topo .marca-simbolo').boundingBox();
  expect(selo.width).toBeGreaterThanOrEqual(30);
  const tamanhoNome = await page
    .locator('.barra-topo .marca-nome')
    .evaluate((item) => parseFloat(getComputedStyle(item).fontSize));
  expect(tamanhoNome).toBeGreaterThanOrEqual(23);
  await expect(page.locator('.marca-ponto-final')).toHaveCount(0);
  const icone = await page.evaluate(async () => (await fetch('icons/icon.svg')).text());
  expect(icone).toContain('#090909');
  expect(icone).toContain('#f7aae0');
  expect(icone).not.toContain('<circle');
  await page.getByRole('link', { name: 'Guia rápido', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Guia rápido', level: 1 })).toBeVisible();
  const indice = await page.locator('.guia-indice').boundingBox();
  const secao = await page.locator('.guia-secao').first().boundingBox();
  expect(indice.x + indice.width).toBeLessThanOrEqual(secao.x);
  expect(secao.width).toBeLessThan(900);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia.png` });
  // em 320 px o nome sai e quem assina é o selo (ícone 5)
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(page.locator('.barra-topo .marca-simbolo')).toBeVisible();
  await expect(page.locator('.barra-topo .marca-nome')).toBeHidden();
});

test('design: currículo alinhado e rodapé inteiro na tela', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  // navbar branca no topo no computador (spec 042, referência My-Portfy)
  const nav = await page.getByRole('navigation', { name: 'Principal' }).boundingBox();
  expect(nav.y).toBeLessThan(80);
  expect(nav.x).toBeGreaterThan(200);
  await page.click('nav a[href="#curriculo"]');
  await expect(page.getByRole('heading', { name: 'Seu currículo base' })).toBeVisible();
  const main = await page.locator('main').boundingBox();
  expect(main.width).toBeLessThanOrEqual(1472 + 1);
  expect(main.x).toBeGreaterThanOrEqual(0);
  const rodape = await page.locator('.rodape-marca').boundingBox();
  expect(rodape.x).toBeGreaterThanOrEqual(main.x);
  await expect(page.getByText('Prepara cada candidatura. Quem envia é você.')).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/curriculo.png` });
});

test('design: preto, creme e rosa (spec 048), rodapé e ícones alinhados, etapas em uma linha', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');

  const cores = await page.evaluate(() => {
    const estilo = getComputedStyle(document.documentElement);
    return ['--bg', '--cor', '--lima'].map((nome) => estilo.getPropertyValue(nome).trim());
  });
  expect(cores).toEqual(['#090909', '#f7aae0', '#f7aae0']);

  const marca = await page.locator('.barra-topo .marca').boundingBox();
  expect(marca.x).toBeGreaterThanOrEqual(47); // margem do header editorial (spec 048)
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
    }
  }

  const rodapeMarca = await page.locator('.rodape-marca').boundingBox();
  const rodapeNav = await page.locator('.rodape nav').boundingBox();
  const rodapeAno = await page.locator('.rodape-ano').boundingBox();
  expect(rodapeMarca.x).toBeGreaterThanOrEqual(47);
  expect(rodapeNav.x).toBeGreaterThan(rodapeMarca.x + rodapeMarca.width);
  expect(Math.abs(rodapeNav.y - rodapeMarca.y)).toBeLessThanOrEqual(8);
  expect(rodapeAno.y).toBeGreaterThan(rodapeMarca.y + rodapeMarca.height);

  await page.click('nav a[href="#vagas"]');
  await page.locator('.cartoes > li').first().click();
  const etapas = await page.locator('.etapa-chip').evaluateAll((itens) =>
    itens.map((item) => {
      const caixa = item.getBoundingClientRect();
      return { y: caixa.y, altura: caixa.height };
    }),
  );
  expect(etapas).toHaveLength(5); // stepper; Arquivar é saída separada (spec 037)
  for (const etapa of etapas) expect(Math.abs(etapa.y - etapas[0].y)).toBeLessThanOrEqual(1);
  await expect(page.getByRole('button', { name: 'Arquivar vaga' })).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/vagas-roxo.png` });
});

test('design: idioma só em texto, ícone do tema escolhido e GitHub com ícone', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');

  await expect(page.locator('.idioma')).toHaveText('PT-BREN'); // sem bandeira, como na referência (spec 054)
  await expect(page.locator('.idioma svg')).toHaveCount(0);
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
  await expect(page.locator('#coresAtalho')).toHaveText('Alto contraste');
  await expect(tema.locator('[data-icon="themeContrast"]')).toBeVisible();

  await page.click('nav a[href="#ajustes"]');
  await expect(page.locator('.cores-ajustes [data-icon="themeContrast"]')).toBeVisible();
  await expect(page.locator('p [data-icon="github"]')).toHaveCount(0);
  await expect(page.locator('a[href*="github.com/caiolucass/JobPulse/issues"] [data-icon="github"]')).toBeVisible();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/icones.png` });
});

test('design: rodapé no fim em Notificações e menu sem quebrar com os modos de tela', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.click('nav a[href="#notificacoes"]');
  await expect(page.getByRole('heading', { name: 'Notificações', level: 1 })).toBeVisible();

  const rodape = await page.locator('.rodape').boundingBox();
  expect(rodape.y + rodape.height).toBeGreaterThanOrEqual(899);
  const barra = await page.locator('.barra-topo').boundingBox();
  expect(barra.width).toBeGreaterThanOrEqual(1000); // navbar no topo, largura inteira (spec 042)
  expect(barra.height).toBeLessThanOrEqual(79); // header de 78px da referência (spec 048)
  const tema = await page.locator('.atalhos .cores').boundingBox();
  // O botão de tema mostra o nome do modo escolhido, não é só ícone:
  // cabe o rótulo mais longo sem quebrar a barra (conferido pelos links abaixo).
  expect(tema.width).toBeLessThanOrEqual(260);
  expect(tema.height).toBeLessThanOrEqual(48);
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

test('design: barra compacta, cookie no fluxo e frase inicial em destaque', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Suas vagas começam aqui' })).toBeVisible();

  // frase de destaque com sublinhado menta (spec 043, sem gradiente)
  const frase = page.locator('.porta-frase');
  await expect(frase).toContainText('Pare de se candidatar no escuro.');
  await expect(frase).toContainText('Comece a escolher onde vale entrar.');
  // o destaque menta fica só sob o texto, sem vazar pela largura do bloco
  const destaque = await page
    .locator('.porta-frase-destaque')
    .last()
    .evaluate((item) => {
      const caixa = item.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(item);
      const texto = range.getBoundingClientRect();
      return {
        texto: item.textContent,
        display: getComputedStyle(item).display,
        largura: caixa.width,
        larguraTexto: texto.width,
        larguraFrase: item.closest('.porta-frase').getBoundingClientRect().width,
      };
    });
  expect(destaque.texto).toBe('onde vale entrar.');
  expect(destaque.display).toBe('block');
  expect(destaque.larguraTexto).toBeLessThanOrEqual(destaque.larguraFrase);
  const corDestaque = await page
    .locator('.porta-frase-destaque')
    .last()
    .evaluate((item) => getComputedStyle(item).color);
  const corAcao = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--cor').trim(),
  );
  expect(corDestaque).toBe('rgb(247, 170, 224)');
  expect(corAcao).toBeTruthy();

  // cookie no fluxo, no fim do cartão: nunca sobre a ação (spec 037)
  const cookie = page.locator('.aviso-cookies');
  await expect(cookie).toBeVisible();
  await expect(cookie).toContainText('Cookies necessários');
  const posicao = await cookie.evaluate((item) => getComputedStyle(item).position);
  expect(posicao).toBe('static');
  const caixaCookie = await cookie.boundingBox();
  const caixaGoogle = await page.locator('.btn-google').boundingBox();
  const cruza =
    caixaCookie.x < caixaGoogle.x + caixaGoogle.width &&
    caixaCookie.x + caixaCookie.width > caixaGoogle.x &&
    caixaCookie.y < caixaGoogle.y + caixaGoogle.height &&
    caixaCookie.y + caixaCookie.height > caixaGoogle.y;
  expect(cruza).toBe(false);
  await cookie.getByRole('button', { name: 'Entendi' }).click();
  await expect(cookie).toHaveCount(0);

  // barra fina e compacta, marca com frase e ações agrupadas à direita
  const barra = await page.locator('.barra-topo').boundingBox();
  expect(barra.height).toBeLessThanOrEqual(79);
  await expect(page.locator('.barra-topo .marca-frase')).toBeHidden(); // header limpo, só logo e nome (spec 048)
  const idioma = await page.locator('.barra-topo .idioma').boundingBox();
  expect(idioma.x + idioma.width).toBeLessThanOrEqual(1440 - 48); // margem do header editorial
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/hero.png` });
});

test('design: ícone do Google no login e mobile sem quebra', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Suas vagas começam aqui' })).toBeVisible();
  await expect(page.locator('.btn-google .icone-google svg')).toBeVisible();
  // hero compacto: provedor acima da dobra mesmo com cookie presente
  const google = await page.locator('.btn-google').boundingBox();
  expect(google.y + google.height).toBeLessThan(740);
  const cookie = await page.locator('.aviso-cookies').boundingBox();
  expect(cookie.x).toBeGreaterThanOrEqual(0);
  expect(cookie.x + cookie.width).toBeLessThanOrEqual(360);
  expect(cookie.y).toBeGreaterThanOrEqual(google.y + google.height);
  await page.locator('.aviso-cookies').getByRole('button', { name: 'Entendi' }).click();
  await page.waitForTimeout(1300);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/mobile-entrar-google.png` });
});

test('design: menu inferior e filtros inteiros no celular', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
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

test('design: navbar fixa no topo, dicas de ícone, LinkedIn e guia alinhado', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, {
    user: ANA,
    documents: {
      ...createDocuments(),
      'config/perfil': {
        cv:
          'Ana Souza\nEngenheira\nResumo profissional\nTexto longo em\nduas linhas.\n' +
          'Competências técnicas\n• Backend: Java, Spring, Clean\nArchitecture\n' +
          '## Experiência profissional\n\n### Banco Azul | Dev\n\n- Migrei filas\npara Kafka.',
        alvo: 'Dev Java',
        tecs: 'Java, Spring',
        cidade: 'Recife',
        pref: '',
        minimo: 3,
        tutorialVisto: true,
        tutorialPasso: 4,
      },
    },
  });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.getByRole('button', { name: 'Entendi' }).click();

  // navbar fixa no topo: rola a página e a barra continua no lugar
  await page.click('nav a[href="#guia"]');
  await expect(page.getByRole('heading', { name: 'Guia rápido', level: 1 })).toBeVisible();
  await expect(page.locator('.guia-fluxo')).toBeVisible();
  await expect(page.locator('.guia-fluxo')).toContainText('Você envia');
  // animação do guia: versão anterior (vagas, comparação, PDF pronto)
  await expect(page.locator('.guia-fluxo')).toContainText('Comparação com a vaga');
  await expect(page.locator('.guia-fluxo')).toContainText('PDF pronto');
  await expect(page.locator('.guia-vaga')).toHaveCount(3);
  const tituloGuia = await page.locator('#h-guia').boundingBox();
  const secaoGuia = await page.locator('.guia-secao').first().boundingBox();
  // cabeçalho editorial de borda a borda; seção alinhada à coluna do índice
  expect(secaoGuia.x - tituloGuia.x).toBeGreaterThan(200);
  expect(secaoGuia.x - tituloGuia.x).toBeLessThanOrEqual(450);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia-topo.png` });
  await page.evaluate(() => scrollTo(0, 900));
  await page.waitForTimeout(250);
  const barra = await page.locator('.barra-topo').boundingBox();
  expect(Math.abs(barra.y)).toBeLessThanOrEqual(1);
  const posicaoBarra = await page.locator('.barra').evaluate((item) => getComputedStyle(item).position);
  expect(posicaoBarra).toBe('sticky');
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia-animado.png` });

  // dica ao passar o mouse no botão só com ícone
  await page.locator('#coresAtalho').hover();
  await page.waitForTimeout(300);
  const dica = await page.locator('#coresAtalho').evaluate((item) => getComputedStyle(item, '::after').opacity);
  expect(dica).toBe('1');
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/dica-hover.png` });
  await expect(page.locator('#coresAtalho')).toHaveAttribute('data-dica', /Cores:/);
  await expect(page.locator('.idioma button').first()).toHaveAttribute('data-dica', 'Português (Brasil)');

  // LinkedIn no rodapé, com ícone, ao lado do GitHub
  const linkedin = page.locator('.rodape-coluna a[href*="linkedin.com/in/"]');
  await expect(linkedin).toBeVisible();
  await expect(page.locator('.rodape-redes [data-icon="linkedin"]')).toBeVisible();
  await expect(linkedin).toContainText('LinkedIn');
  await linkedin.scrollIntoViewIfNeeded();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/rodape-linkedin.png` });

  // currículo: Salvar e Editar alinhados; editar mostra Markdown gerado
  await page.click('nav a[href="#curriculo"]');
  await expect(page.getByRole('heading', { name: 'Seu currículo base' })).toBeVisible();
  await expect
    .poll(async () => {
      const salvar = await page.getByRole('button', { name: 'Salvar currículo' }).boundingBox();
      const editar = await page.getByRole('button', { name: 'Editar texto' }).boundingBox();
      return Math.max(Math.abs(salvar.y - editar.y), Math.abs(salvar.height - editar.height));
    })
    .toBeLessThanOrEqual(1);
  await page.getByRole('button', { name: 'Editar texto' }).click();
  await expect(page.locator('#cv')).toHaveValue(/## Resumo profissional\n\nTexto longo em duas linhas\./);
  await expect(page.locator('#cv')).toHaveValue(
    /## Competências técnicas\n\n- Backend: Java, Spring, Clean Architecture/,
  );
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/curriculo-markdown.png` });

  // mobile: barra fixa no topo e menu inferior inteiro, sem quebra
  await page.setViewportSize({ width: 360, height: 740 });
  await page.click('nav a[href="#guia"]');
  await expect(page.locator('.guia-fluxo')).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(250);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia-mobile-topo.png` });
  await page.evaluate(() => scrollTo(0, 700));
  await page.waitForTimeout(250);
  const barraMobile = await page.locator('.barra-topo').boundingBox();
  expect(Math.abs(barraMobile.y)).toBeLessThanOrEqual(1);
  const larguraPagina = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(larguraPagina).toBeLessThanOrEqual(360);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/guia-mobile.png` });
});

test('design: fidelidade The Janeiro — header, botões, campos, footer (spec 048)', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#vagas');
  await expect(page.getByRole('heading', { name: 'Vagas', level: 1 })).toBeVisible();

  // header 78px, ícone sobre o rótulo, sem pill de ativo
  const barra = await page.locator('.barra-topo').boundingBox();
  expect(Math.abs(barra.height - 78)).toBeLessThanOrEqual(1);
  const ativo = page.locator('.barra nav a[aria-current="page"]');
  const geometria = await ativo.evaluate((link) => {
    const icone = link.querySelector('svg').getBoundingClientRect();
    const rotulo = link.querySelector('.nav-longo').getBoundingClientRect();
    const estilo = getComputedStyle(link);
    return {
      iconeY: icone.y,
      rotuloY: rotulo.y,
      icone: icone.width,
      fundo: estilo.backgroundColor,
      fonte: estilo.fontSize,
    };
  });
  expect(geometria.iconeY).toBeLessThan(geometria.rotuloY);
  expect(geometria.icone).toBeGreaterThanOrEqual(21);
  expect(geometria.fundo).toBe('rgba(0, 0, 0, 0)');
  expect(geometria.fonte).toBe('13px');

  // botão primário amarelo, neutro creme, ambos com borda preta
  const botoes = await page.evaluate(() => {
    const primario = getComputedStyle(document.querySelector('button.p'));
    const neutro = getComputedStyle(
      [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Adicionar'),
    );
    return [primario.backgroundColor, neutro.backgroundColor, primario.borderTopWidth, primario.borderRadius];
  });
  expect(botoes).toEqual(['rgb(255, 184, 28)', 'rgb(255, 253, 240)', '2px', '10px']);

  // busca e Ordenar: raio editorial com borda 2px preta
  const campos = await page.evaluate(() =>
    ['.campo-busca input', '.ordem select'].map((seletor) => {
      const estilo = getComputedStyle(document.querySelector(seletor));
      return [estilo.borderTopWidth, estilo.borderTopColor, estilo.borderRadius];
    }),
  );
  expect(campos).toEqual([
    ['2px', 'rgb(9, 9, 9)', '14px'],
    ['2px', 'rgb(9, 9, 9)', '14px'],
  ]);

  // lista numerada editorial, sem card; footer preto com colunas
  const card = await page
    .locator('.cartoes > li:not(:has([aria-current]))')
    .first()
    .evaluate((item) => {
      const estilo = getComputedStyle(item);
      return [estilo.borderRadius, estilo.boxShadow, estilo.backgroundColor];
    });
  expect(card).toEqual(['0px', 'none', 'rgba(0, 0, 0, 0)']);
  const rodape = await page.locator('.rodape').evaluate((item) => getComputedStyle(item).backgroundColor);
  expect(rodape).toBe('rgb(9, 9, 9)');
  await expect(page.locator('.rodape-coluna')).toHaveCount(3);
  await expect(page.locator('.rodape-marca')).toBeVisible();

  // ajustes sem jargão no chip
  await page.click('nav a[href="#ajustes"]');
  await expect(page.getByRole('button', { name: 'Já funciona, sem conectar nada' })).toBeVisible();
  await expect(page.getByText('Sem chave, já funciona')).toHaveCount(0);
});
