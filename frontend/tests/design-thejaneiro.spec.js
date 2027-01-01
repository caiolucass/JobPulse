import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

test('spec 048: paleta, menu overlay azul, cursor rosa e marquee pausável', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, github: true, personal: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Suas vagas começam aqui' })).toBeVisible();

  const cores = await page.evaluate(() => {
    const estilo = getComputedStyle(document.documentElement);
    return ['--preto', '--creme', '--rosa', '--azul', '--amarelo'].map((nome) => estilo.getPropertyValue(nome).trim());
  });
  expect(cores).toEqual(['#090909', '#fff8db', '#f7aae0', '#0069a6', '#ffb81c']);
  await expect(page.locator('.porta-arte')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('.porta-marquee')).toBeVisible();
  await expect(page.locator('.porta-numeros')).toHaveCSS('background-color', 'rgb(0, 105, 166)');

  const pausa = page.locator('.porta-marquee .marquee-pausa');
  await pausa.click();
  await expect(pausa).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.porta-marquee .marquee-trilho')).toHaveCSS('animation-play-state', 'paused');

  await page.mouse.move(300, 300);
  await page.mouse.move(700, 420, { steps: 12 });
  await page.waitForTimeout(250);
  const cursor = page.locator('.cursor-ponto');
  await expect(cursor).toHaveClass(/cursor-visivel/);
  await expect(cursor).toHaveCSS('background-color', 'rgb(247, 170, 224)');
  await page.getByRole('button', { name: 'Abrir menu' }).hover(); // só cresce sobre o que é clicável
  await expect(cursor).toHaveCSS('background-color', 'rgba(247, 170, 224, 0.42)');

  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu principal' });
  await expect(menu).toBeVisible();
  await expect(menu).toHaveCSS('background-color', 'rgb(0, 105, 166)');
  await expect(menu.getByRole('link', { name: 'Guia rápido' })).toBeVisible();
  await menu.click({ position: { x: 20, y: 850 } });
  await page.keyboard.press('Tab');
  await expect(menu.getByRole('button', { name: 'Fechar menu' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused();
});

test('spec 048: menos movimento para marquee e cursor; 320px sem overflow', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 700 });
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Suas vagas começam aqui' })).toBeVisible();
  await expect(page.locator('.cursor-ponto')).toBeHidden();
  await expect(page.locator('.porta-marquee .marquee-trilho')).toHaveCSS('animation-name', 'none');
  const largura = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(largura).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await expect(page.getByRole('dialog', { name: 'Menu principal' })).toBeVisible();
  const larguraMenu = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(larguraMenu).toBeLessThanOrEqual(320);
});

test('spec 048: estrela amarela e Administração só para admin', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await page.goto('/#vagas');
  const favorita = page.locator('.favorita').first();
  await favorita.click();
  await expect(favorita).toHaveAttribute('aria-pressed', 'true');
  const estrela = await favorita.locator('svg').evaluate((item) => getComputedStyle(item).fill);
  expect(estrela).toBe('rgb(255, 193, 7)');
  await page.click('nav a[href="#ajustes"]');
  await expect(page.getByRole('heading', { name: 'Administração' })).toHaveCount(0);
});

test('spec 048 refinamento: menu com ícones em grade uniforme', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, {
    user: ANA,
    documents: createDocuments(),
    notifications: [
      {
        id: 'n1',
        title: 'Vaga compatível',
        body: 'Acme · Remoto',
        route: '#vagas',
        createdAt: '2026-12-21T10:00:00.000Z',
        read: false,
      },
    ],
  });
  await page.goto('/#vagas');
  await expect(page.locator('.barra nav a').first()).toBeVisible();
  const geometria = await page.evaluate(() => {
    const caixas = (seletor) =>
      [...document.querySelectorAll(seletor)].map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
    return {
      itens: caixas('.barra nav a'),
      iconesNav: caixas('.barra nav a svg'),
      atalhos: caixas('.atalhos button, .atalhos a'),
      iconesAtalhos: caixas('.atalhos svg'),
      idioma: caixas('.idioma')[0],
      menu: caixas('.menu-botao')[0],
    };
  });
  const larguras = geometria.itens.map((item) => item.w);
  expect(Math.max(...larguras) - Math.min(...larguras)).toBeLessThanOrEqual(1);
  for (const icone of [...geometria.iconesNav, ...geometria.iconesAtalhos]) {
    expect(icone.w).toBeCloseTo(22, 0);
    expect(icone.h).toBeCloseTo(22, 0);
  }
  const gaps = geometria.atalhos.slice(1).map((item, i) => item.x - (geometria.atalhos[i].x + geometria.atalhos[i].w));
  for (const gap of gaps) expect(gap).toBeCloseTo(8, 0);
  for (const item of geometria.atalhos) {
    expect(item.w).toBeCloseTo(48, 0);
    expect(item.h).toBeCloseTo(48, 0);
  }
  expect(geometria.idioma.h).toBeCloseTo(52, 0);
  expect(geometria.menu.w).toBeCloseTo(48, 0);
  expect(geometria.menu.h).toBeCloseTo(48, 0);
});

test('spec 048 correção: overlay logado sem sobreposição, badge afastado e links vivos', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, {
    user: ANA,
    documents: createDocuments(),
    notifications: [
      {
        id: 'n1',
        title: 'Vaga compatível',
        body: 'Acme · Remoto',
        route: '#vagas',
        createdAt: '2026-12-21T10:00:00.000Z',
        read: false,
      },
    ],
  });
  await page.goto('/#vagas');
  // Spec 051: "Abrir menu" também existe na tela de verificação de
  // sessão; clicar antes de confirmar abre o overlay público, que
  // desmonta quando a tela principal entra. Esperar a navegação
  // principal (só existe logado) antes de clicar.
  await expect(page.locator('.barra nav a').first()).toBeVisible();
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu principal' });
  await expect(menu).toBeVisible();
  const medida = await menu.evaluate((dialogo) => {
    const nav = dialogo.querySelector('.menu-overlay-nav');
    const links = [...nav.querySelectorAll('a')];
    const caixas = links.map((link) => {
      const r = link.getBoundingClientRect();
      const nome = link.querySelector('.menu-nome');
      const nr = nome.getBoundingClientRect();
      const estilo = getComputedStyle(nome);
      return {
        texto: nome.textContent,
        topo: r.top,
        base: r.bottom,
        altura: r.height,
        nomeDireita: nr.right,
        linha: Number.parseFloat(estilo.lineHeight),
        fonte: Number.parseFloat(estilo.fontSize),
        respiroTopo: Number.parseFloat(estilo.paddingTop),
      };
    });
    const badge = nav.querySelector('.menu-badge');
    const br = badge?.getBoundingClientRect();
    return {
      inerte: nav.inert,
      fundoNav: getComputedStyle(nav).backgroundColor,
      nomeOverflow: getComputedStyle(nav.querySelector('.menu-nome')).overflow,
      fundoInerte: ['main', '.nav-principal', '.menu-botao'].map((seletor) => document.querySelector(seletor)?.inert),
      caixas,
      badge: br ? { esquerda: br.left, largura: br.width } : null,
    };
  });
  expect(medida.inerte).toBe(false);
  expect(medida.fundoNav).toBe('rgba(0, 0, 0, 0)');
  expect(medida.nomeOverflow).toBe('visible');
  expect(medida.fundoInerte).toEqual([true, true, true]);
  expect(medida.caixas.map((caixa) => caixa.texto)).toEqual([
    'Vagas',
    'Currículo',
    'Notificações',
    'Ajustes',
    'Guia rápido',
  ]);
  for (let i = 1; i < medida.caixas.length; i += 1) {
    expect(medida.caixas[i].topo).toBeGreaterThanOrEqual(medida.caixas[i - 1].base - 1);
  }
  for (const caixa of medida.caixas) {
    expect(caixa.altura).toBeGreaterThanOrEqual(88);
    expect(caixa.linha).toBeGreaterThanOrEqual(caixa.fonte * 1.03);
    expect(caixa.respiroTopo).toBeGreaterThan(0);
  }
  const notificacoes = medida.caixas[2];
  expect(medida.badge).not.toBeNull();
  expect(medida.badge.esquerda - notificacoes.nomeDireita).toBeGreaterThanOrEqual(8);
  await menu.getByRole('link', { name: 'Currículo' }).click();
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Seu currículo base/ })).toBeVisible();
});

test('spec 048 correção: overlay logado no mobile e em 320px sem corte', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  for (const largura of [390, 320]) {
    await page.setViewportSize({ width: largura, height: 844 });
    await page.goto('/#vagas');
    // Spec 051: idem overlay logado — esperar a tela principal
    // antes de clicar, para não abrir o overlay da verificação.
    await expect(page.locator('.barra nav a').first()).toBeVisible();
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu principal' });
    await expect(menu).toBeVisible();
    const medida = await menu.evaluate((dialogo) => {
      const nav = dialogo.querySelector('.menu-overlay-nav');
      const links = [...nav.querySelectorAll('a')].map((link) => {
        const r = link.getBoundingClientRect();
        return { topo: r.top, base: r.bottom, esquerda: r.left, direita: r.right };
      });
      return {
        inerte: nav.inert,
        posicao: getComputedStyle(nav).position,
        links,
        rolagem: document.documentElement.scrollWidth,
      };
    });
    expect(medida.inerte).toBe(false);
    expect(medida.posicao).toBe('relative');
    expect(medida.rolagem).toBeLessThanOrEqual(largura);
    for (let i = 1; i < medida.links.length; i += 1) {
      expect(medida.links[i].topo).toBeGreaterThanOrEqual(medida.links[i - 1].base - 1);
    }
    for (const link of medida.links) {
      expect(link.esquerda).toBeGreaterThanOrEqual(0);
      expect(link.direita).toBeLessThanOrEqual(largura + 1);
    }
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
  }
});

test('spec 048 correção: lista de vagas no fluxo e métricas longe da arte', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await expect(page.locator('#lista > li')).toHaveCount(3);
  const medida = await page.evaluate(() => {
    const lado = document.querySelector('#v-vagas .lado');
    const terceiro = document.querySelectorAll('#lista > li')[2];
    const arte = document.querySelector('.destaque-arte');
    const numeros = document.querySelector('.destaque-numeros');
    const tr = terceiro.getBoundingClientRect();
    const ar = arte.getBoundingClientRect();
    const nr = numeros.getBoundingClientRect();
    return {
      posicao: getComputedStyle(lado).position,
      overflow: getComputedStyle(lado).overflowY,
      terceiroAltura: tr.height,
      terceiroBase: tr.bottom + scrollY,
      documento: document.documentElement.scrollHeight,
      arteBase: ar.bottom,
      numerosTopo: nr.top,
    };
  });
  expect(medida.posicao).toBe('static');
  expect(medida.overflow).toBe('visible');
  expect(medida.terceiroAltura).toBeGreaterThan(100);
  expect(medida.terceiroBase).toBeLessThan(medida.documento);
  expect(medida.arteBase).toBeLessThanOrEqual(medida.numerosTopo + 4);
});

test('spec 048 correção: mobile sem conteúdo atrás da barra e título sem hífen feio', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await expect(page.locator('#lista > li').first()).toBeVisible();
  const titulo = page.locator('#lista .cartao .tx strong').first();
  await expect(titulo).toHaveCSS('hyphens', 'none');
  const medida = await page.evaluate(async () => {
    const main = document.querySelector('main');
    const nav = document.querySelector('.nav-principal');
    const barra = nav.getBoundingClientRect().height;
    const respiro = Number.parseFloat(getComputedStyle(main).paddingBottom);
    scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const rodape = document.querySelector('.rodape');
    const ultimo = rodape.lastElementChild.getBoundingClientRect();
    return { barra, respiro, ultimoBase: ultimo.bottom, navTopo: nav.getBoundingClientRect().top };
  });
  expect(medida.respiro).toBeGreaterThanOrEqual(medida.barra + 24);
  expect(medida.ultimoBase).toBeLessThanOrEqual(medida.navTopo + 1);
});

test('spec 048 correção: pausa do marquee fora do texto e eco dos passos desvanecido', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fakeServer(page, { providers: { google: true, github: true, personal: true, linkedin: false } });
  await page.goto('/');
  await expect(page.locator('.porta-marquee')).toBeVisible();
  const medida = await page.evaluate(() => {
    const janela = document.querySelector('.porta-marquee .marquee-janela').getBoundingClientRect();
    const pausa = document.querySelector('.porta-marquee .marquee-pausa').getBoundingClientRect();
    const titulo = document.querySelector('.porta-passo-titulo');
    return {
      janelaDireita: janela.right,
      pausaEsquerda: pausa.left,
      mascara: getComputedStyle(titulo).maskImage,
    };
  });
  expect(medida.pausaEsquerda).toBeGreaterThanOrEqual(medida.janelaDireita - 1);
  expect(medida.mascara).not.toBe('none');
});

test('spec 048 correção: celebração do tutorial não cobre a tela de preto', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const documents = createDocuments();
  documents['config/perfil'] = { cv: '', alvo: '', tecs: '', cidade: '', pref: '', minimo: 3 };
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#vagas');
  await page.getByLabel('Cargos que você busca').fill('Dev Java Sênior');
  await page.getByLabel('Suas tecnologias principais').fill('Java, Spring, AWS');
  await page.getByRole('button', { name: 'Salvar e continuar' }).click();
  await page
    .getByLabel('Currículo completo')
    .fill('# Ana Souza\nDesenvolvedora Java com 5 anos de Spring Boot, AWS, Kafka e PostgreSQL em pagamentos.');
  await page.getByRole('button', { name: 'Salvar currículo e continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Busque vagas de verdade' })).toBeVisible();
  const festa = page.locator('.festa');
  if (await festa.count()) {
    await expect(festa).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  }
  await expect(page.locator('.tutorial-cartao')).toBeVisible();
});
