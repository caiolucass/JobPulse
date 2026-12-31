import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 054, casos de borda: inglês, texto ampliado, alto contraste, dados extremos,
// provedores, larguras de virada, teclado, etapas, menos movimento e cores forçadas.
// Cada teste junta todos os problemas antes de falhar: a mensagem traz tela, texto e medida.

test.describe.configure({ mode: 'parallel', timeout: 180_000 });
test.use({ actionTimeout: 5_000 }); // botão fora da tela vira problema anotado, não teste travado

const TODOS_PROVEDORES = { google: true, personal: true, github: true, linkedin: true };
const CURRICULO = '# Ana Souza\nDev Java\n\n## Experiência\n### Acme\n- APIs com Java, Spring e Kafka para pagamentos';

const preferir = (page, value) =>
  page.context().addCookies([{ name: 'radar-preferencias', value, url: 'http://localhost:4173' }]);

/** Recarrega de verdade: só trocar o # manteria diálogo, menu e aba da tela anterior. */
async function abrir(page, rota, pronto) {
  await page.goto('about:blank');
  await page.goto('/' + rota);
  await expect(page.locator(pronto).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

/** Sem o cargo com <script> do fakeServer: é uma palavra impossível, e palavra longa tem teste próprio. */
const documentosLimpos = () => {
  const documents = createDocuments();
  documents['vagas/v1'].cargo = 'Dev Java Sênior';
  return documents;
};
const comPassoDoTutorial = (passo) => {
  const documents = documentosLimpos();
  Object.assign(documents['config/perfil'], { tutorialPasso: passo, cv: CURRICULO });
  return documents;
};
const clicarAba = (id) => async (page) => {
  await page.locator('#t-' + id).click();
  await expect(page.locator('#t-' + id)).toHaveAttribute('aria-selected', 'true');
};
const abrirMenu = async (page) => {
  await page.locator('.menu-botao').click();
  await expect(page.locator('.menu-overlay')).toBeVisible();
};

const SEM_LOGIN = [
  { nome: 'entrada', rota: '', pronto: '.entrada-aba' },
  {
    nome: 'cadastro',
    rota: '',
    pronto: '.entrada-aba',
    agir: async (page) => {
      await page.locator('#intencao-signup').click();
      await page.locator('#aba-pessoal').click();
      await expect(page.locator('#pessoalNome')).toBeVisible();
    },
  },
  {
    nome: 'esqueci a senha',
    rota: '',
    pronto: '.entrada-aba',
    agir: async (page) => {
      await page.locator('#aba-pessoal').click();
      await page.locator('.entrada-links button').first().click();
      await expect(page.locator('#pessoalSenha')).toHaveCount(0);
    },
  },
  { nome: 'saída', rota: '#saida-conta', pronto: '#h-saida' },
  { nome: 'guia sem login', rota: '#guia', pronto: '#h-guia' },
  { nome: 'menu sem login', rota: '', pronto: '.entrada-aba', agir: abrirMenu },
];
const COM_LOGIN = [
  { nome: 'vagas', rota: '#vagas', pronto: '#lista .cartao .medidor' },
  { nome: 'vaga, análise', rota: '#vaga-v3', pronto: '#tituloVaga' },
  { nome: 'vaga, currículo', rota: '#vaga-v3', pronto: '#tituloVaga', agir: clicarAba('resume') },
  { nome: 'vaga, candidatura', rota: '#vaga-v3', pronto: '#tituloVaga', agir: clicarAba('application') },
  { nome: 'vaga, dados', rota: '#vaga-v3', pronto: '#tituloVaga', agir: clicarAba('job') },
  { nome: 'currículo', rota: '#curriculo', pronto: '#fPerfil' },
  { nome: 'notificações', rota: '#notificacoes', pronto: '.recado-aviso' },
  { nome: 'ajustes', rota: '#ajustes', pronto: '#msgConta' },
  { nome: 'guia', rota: '#guia', pronto: '#h-guia' },
  { nome: 'instalar', rota: '#instalar', pronto: '.instalar-pagina' },
  { nome: 'menu azul', rota: '#vagas', pronto: '#lista .cartao .medidor', agir: abrirMenu },
  {
    nome: 'adicionar vaga',
    rota: '#vagas',
    pronto: '#lista .cartao .medidor',
    agir: async (page) => {
      await page.locator('#bNova').click();
      await expect(page.locator('#fUrl')).toBeVisible();
    },
  },
  {
    nome: 'alerta do LinkedIn',
    rota: '#vagas',
    pronto: '#lista .cartao .medidor',
    agir: async (page) => {
      await page.locator('#bNova').click();
      await page.locator('#dlg .segmento button').nth(1).click();
      await expect(page.locator('#fTexto')).toBeVisible();
    },
  },
  ...[0, 1, 2, 3].map((passo) => ({
    nome: `tutorial, passo ${passo + 1}`,
    rota: '',
    pronto: '#h-tutorial',
    documents: () => comPassoDoTutorial(passo),
  })),
];

/** Passa pelas telas e devolve cada problema achado por `medir` uma vez, com as telas em que aparece. */
async function percorrer(page, telas, medir) {
  const server = await fakeServer(page, { providers: TODOS_PROVEDORES });
  const problemas = new Map();
  for (const tela of telas) {
    server.user = COM_LOGIN.includes(tela) ? ANA : null;
    server.documents = tela.documents ? tela.documents() : documentosLimpos();
    await abrir(page, tela.rota, tela.pronto);
    let achados;
    try {
      await tela.agir?.(page);
      await page.waitForTimeout(150);
      achados = await medir(page, tela);
    } catch (erro) {
      achados = [
        `não deu para usar: ${erro.message.split('\n')[0]} ${erro.message.match(/waiting for .*/)?.[0] ?? ''}`,
      ];
    }
    for (const achado of achados) problemas.set(achado, [...(problemas.get(achado) ?? []), tela.nome]);
  }
  return [...problemas].map(([problema, onde]) => `${problema} [${onde.join('; ')}]`);
}
const TODAS = [...SEM_LOGIN, ...COM_LOGIN];

/**
 * Encaixe: rolagem lateral, texto fora do botão ou da tela, palavra partida e texto sobre texto ou ícone.
 * Fica de fora o que sai da tela de propósito: texto só para leitor de tela, campo-armadilha e faixas decorativas.
 */
const medirEncaixe = (page, area = 'body') =>
  page.evaluate((area) => {
    const largura = document.documentElement.clientWidth;
    const problemas = [];
    const resumo = (texto) => texto.trim().replace(/\s+/g, ' ').slice(0, 40);
    const px = (valor) => Math.round(valor * 10) / 10 + ' px';

    const sobra = document.documentElement.scrollWidth - innerWidth;
    if (sobra > 0) problemas.push(`rolagem lateral de ${px(sobra)}`);

    const IGNORAR =
      '.so-leitor, .pular, .armadilha, .marquee, .porta-passo-titulo, .rodape-logo, [hidden], script, style';
    // Com um diálogo ou o menu aberto, só ele está em uso.
    const raiz =
      document.querySelector('.menu-overlay') || document.querySelector('dialog[open]') || document.querySelector(area);
    const caixas = [];
    /** Barra fixa passa por cima do conteúdo que rola: só se compara o que está na mesma camada. */
    const camada = (item) => {
      for (let pai = item; pai; pai = pai.parentElement)
        if (['fixed', 'sticky'].includes(getComputedStyle(pai).position)) return pai;
      return null;
    };
    const guardar = (item, nome, { left, right, top, bottom, height }) =>
      // Só o miolo da linha: títulos têm entrelinha menor que a altura da fonte.
      caixas.push({
        item,
        nome,
        left,
        right,
        top: top + height / 4,
        bottom: bottom - height / 4,
        camada: camada(item),
      });
    const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    while (andador.nextNode()) {
      const no = andador.currentNode;
      const pai = no.parentElement;
      if (!no.data.trim() || pai.closest(IGNORAR) || !pai.checkVisibility({ visibilityProperty: true })) continue;
      const faixa = document.createRange();
      faixa.selectNodeContents(no);
      const texto = faixa.getBoundingClientRect();
      if (!texto.width) continue;
      for (const linha of faixa.getClientRects()) guardar(pai, resumo(no.data), linha);

      const botao = pai.closest('button, a.btn, [role=tab], [role=radio], .nav-principal a, .menu-overlay a');
      if (botao) {
        const caixa = botao.getBoundingClientRect();
        const vaza = Math.max(caixa.left - texto.left, texto.right - caixa.right);
        if (vaza > 1) problemas.push(`"${resumo(no.data)}" passa ${px(vaza)} da lateral do botão`);
        const altura = Math.max(caixa.top - texto.top, texto.bottom - caixa.bottom);
        if (altura > 4) problemas.push(`"${resumo(no.data)}" passa ${px(altura)} da altura do botão`);
      }

      let rola = false;
      for (let item = pai; item && item !== document.body; item = item.parentElement)
        rola ||= ['auto', 'scroll'].includes(getComputedStyle(item).overflowX) && item.scrollWidth > item.clientWidth;
      const fora = Math.max(-texto.left, texto.right - largura);
      if (fora > 1 && !rola) problemas.push(`"${resumo(no.data)}" fica ${px(fora)} fora da tela`);

      // Com hífen automático a quebra é tipografia; sem ele, é palavra partida.
      if (!pai.closest('h1, h2, h3, button, .btn, nav, .cartao strong')) continue;
      if (getComputedStyle(pai).hyphens === 'auto') continue;
      for (const { 0: palavra, index } of no.data.matchAll(/[\p{L}\p{N}]+/gu)) {
        faixa.setStart(no, index);
        faixa.setEnd(no, index + palavra.length);
        const linhas = new Set([...faixa.getClientRects()].map((linha) => Math.round(linha.top)));
        if (linhas.size > 1) problemas.push(`"${palavra}" partida em ${linhas.size} linhas`);
      }
    }
    for (const icone of raiz.querySelectorAll('button svg, a svg, .marca img')) {
      const caixa = icone.getBoundingClientRect();
      // No anel da nota o número fica dentro do desenho de propósito.
      if (!caixa.width || icone.closest('.medidor, .so-leitor') || !icone.checkVisibility()) continue;
      guardar(icone, 'ícone', caixa);
    }
    for (const [i, a] of caixas.entries())
      for (const b of caixas.slice(i + 1)) {
        if (a.item === b.item || a.camada !== b.camada) continue;
        // O contador de avisos fica sobre o canto do próprio sino.
        if (b.item.matches('.nav-principal svg') && b.item.parentElement.contains(a.item)) continue;
        if (a.item.matches('.nav-principal svg') && a.item.parentElement.contains(b.item)) continue;
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 2 && y > 2) problemas.push(`"${a.nome}" e "${b.nome}" se cobrem em ${px(x)}`);
      }
    return [...new Set(problemas)];
  }, area);

/**
 * Contraste de cada texto visível com o que está pintado atrás dele. `normal` vale para texto comum;
 * `grande`, para 24 px ou 18,66 px em negrito. Botão desligado e logotipo ficam de fora, como na WCAG.
 * Sobre degradê a primeira conta usa a pior cor dele; quem reprova é medido de novo nos pixels.
 */
async function medirContraste(page, limites) {
  const suspeitos = await acharContrasteBaixo(page, limites);
  const problemas = [];
  for (const suspeito of suspeitos) {
    const razao = suspeito.degrade ? await contrasteNosPixels(page, suspeito) : suspeito.razao;
    if (razao < suspeito.minimo - 0.01)
      problemas.push(`${suspeito.nome} com ${razao.toFixed(2)}:1, mínimo ${suspeito.minimo}:1`);
  }
  return [...new Set(problemas)];
}

/** Fotografa só o fundo do texto e devolve o contraste no ponto em que 5% dos pixels são piores. */
async function contrasteNosPixels(page, { indice, cor }) {
  const clip = await page.evaluate((i) => {
    const folha = new CSSStyleSheet();
    folha.replaceSync('* { color: transparent !important; }');
    document.adoptedStyleSheets = [folha];
    const no = window.textosMedidos[i];
    no.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' });
    const faixa = document.createRange();
    faixa.selectNodeContents(no);
    const { x, y, width, height } = faixa.getBoundingClientRect();
    return { x: Math.max(0, x), y: Math.max(0, y), width, height: Math.min(height, innerHeight - Math.max(0, y)) };
  }, indice);
  const foto = await page.screenshot({ clip });
  await page.evaluate(() => (document.adoptedStyleSheets = []));
  return naAbaEmBranco(
    page,
    foto,
    (dados, [r, g, b, a]) => {
      const luz = (canais) => {
        const [x, y, z] = canais.map((canal) => {
          const c = canal / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * x + 0.7152 * y + 0.0722 * z;
      };
      const razoes = [];
      for (let i = 0; i < dados.length; i += 4) {
        const fundo = [dados[i], dados[i + 1], dados[i + 2]];
        const [claro, escuro] = [luz(fundo), luz([r, g, b].map((c, n) => c * a + fundo[n] * (1 - a)))].sort(
          (m, n) => n - m,
        );
        razoes.push((claro + 0.05) / (escuro + 0.05));
      }
      return razoes.sort((m, n) => m - n)[Math.floor(razoes.length * 0.05)];
    },
    cor,
  );
}

/** Lê os pixels de uma captura. Roda numa aba em branco: a CSP do app não deixa abrir a imagem nele. */
async function naAbaEmBranco(page, foto, conta, dado) {
  const aba = await page.context().newPage();
  try {
    return await aba.evaluate(
      async ([base64, codigo, extra]) => {
        const imagem = new Image();
        imagem.src = 'data:image/png;base64,' + base64;
        await imagem.decode();
        const tela = new OffscreenCanvas(imagem.width, imagem.height).getContext('2d');
        tela.drawImage(imagem, 0, 0);
        return new Function('return ' + codigo)()(tela.getImageData(0, 0, imagem.width, imagem.height).data, extra);
      },
      [foto.toString('base64'), conta.toString(), dado],
    );
  } finally {
    await aba.close();
  }
}

const acharContrasteBaixo = (page, { normal, grande }) =>
  page.evaluate(
    ({ normal, grande }) => {
      const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const ler = (cor) => {
        tela.clearRect(0, 0, 1, 1);
        tela.fillStyle = cor;
        tela.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = tela.getImageData(0, 0, 1, 1).data;
        return [r, g, b, a / 255];
      };
      const misturar = ([r, g, b, a], [r2, g2, b2]) => [
        r * a + r2 * (1 - a),
        g * a + g2 * (1 - a),
        b * a + b2 * (1 - a),
        1,
      ];
      const luz = (cor) => {
        const [r, g, b] = cor.slice(0, 3).map((canal) => {
          const c = canal / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const razao = (a, b) => {
        const [claro, escuro] = [luz(a), luz(b)].sort((x, y) => y - x);
        return (claro + 0.05) / (escuro + 0.05);
      };
      /** Cores que podem estar atrás do ponto, da camada de cima até a primeira opaca. */
      const fundos = (camadas) => {
        const [item, ...resto] = camadas;
        if (!item) return [[255, 255, 255, 1]];
        const { backgroundColor, backgroundImage } = getComputedStyle(item);
        const cor = ler(backgroundColor);
        const abaixo = cor[3] === 1 ? [cor] : fundos(resto).map((fundo) => misturar(cor, fundo));
        const paradas = (backgroundImage.match(/(?:rgba?|color|oklab|oklch)\([^()]*\)/g) || []).map(ler);
        return [...abaixo, ...paradas.flatMap((parada) => abaixo.map((fundo) => misturar(parada, fundo)))];
      };

      const suspeitos = [];
      const raiz = document.querySelector('.menu-overlay') || document.querySelector('dialog[open]') || document.body;
      const andador = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
      const nos = [];
      while (andador.nextNode()) nos.push(andador.currentNode);
      window.textosMedidos = nos;
      for (const [indice, no] of nos.entries()) {
        const pai = no.parentElement;
        if (!no.data.trim() || pai.closest('.so-leitor, .pular, .marca, [hidden], :disabled, option, script, style'))
          continue;
        if (!pai.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const faixa = document.createRange();
        faixa.selectNodeContents(no);
        if (!faixa.getClientRects().length) continue;
        pai.scrollIntoView({ block: 'center', behavior: 'instant' });
        const linha = [...faixa.getClientRects()].find(
          ({ left, right, width }) => width && left >= 0 && right <= innerWidth,
        );
        if (!linha) continue;
        const pilha = document.elementsFromPoint(linha.left + linha.width / 2, linha.top + linha.height / 2);
        const inicio = pilha.indexOf(pai);
        if (inicio < 0) continue;
        const atras = fundos(pilha.slice(inicio));
        const estilo = getComputedStyle(pai);
        let opacidade = 1;
        for (let item = pai; item; item = item.parentElement) opacidade *= Number(getComputedStyle(item).opacity);
        const cor = ler(estilo.color);
        cor[3] *= opacidade;
        const pior = Math.min(...atras.map((fundo) => razao(misturar(cor, fundo), fundo)));
        const corpo = parseFloat(estilo.fontSize);
        const ehGrande = corpo >= 24 || (corpo >= 18.66 && Number(estilo.fontWeight) >= 700);
        const minimo = ehGrande ? grande : normal;
        if (pior < minimo - 0.01)
          suspeitos.push({
            indice,
            cor,
            minimo,
            razao: pior,
            nome: `"${no.data.trim().slice(0, 30)}" (${pai.tagName.toLowerCase()}.${pai.className})`,
            degrade: pilha.some((item) => getComputedStyle(item).backgroundImage.includes('gradient')),
          });
      }
      return suspeitos;
    },
    { normal, grande },
  );

/** Quantas cores diferentes aparecem numa captura. */
const contarCores = (page, foto) =>
  naAbaEmBranco(page, foto, (dados) => {
    const cores = new Set();
    for (let i = 0; i < dados.length; i += 4) cores.add((dados[i] << 16) | (dados[i + 1] << 8) | dados[i + 2]);
    return cores.size;
  });

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' })); // medida no meio da animação não conta

// ---------- 1. inglês ----------

for (const width of [1440, 768, 390, 320])
  test(`inglês, ${width} px: textos dentro dos botões e da tela, com o menu azul`, async ({ page }) => {
    await preferir(page, 'language=en');
    await page.setViewportSize({ width, height: 800 });
    expect(await percorrer(page, TODAS, (aba) => medirEncaixe(aba))).toEqual([]);
  });

// ---------- 2. texto ampliado ----------

for (const [idioma, extra] of [
  ['português', ''],
  ['inglês', '&language=en'],
])
  for (const width of [390, 320])
    test(`texto muito grande, ${idioma}, ${width} px: nada sai do botão nem da tela`, async ({ page }) => {
      await preferir(page, 'textSize=gg' + extra);
      await page.setViewportSize({ width, height: 800 });
      expect(await percorrer(page, TODAS, (aba) => medirEncaixe(aba))).toEqual([]);
    });

for (const [variante, preferencias, telas] of [
  ['texto normal', 'theme=claro', ['320x568', '360x640', '390x844', '844x390', '1366x600']],
  ['texto muito grande', 'textSize=gg', ['320x800', '390x844', '844x390', '1366x700']],
])
  test(`menu azul em tela baixa, ${variante}: todo item alcançável e descoberto`, async ({ page }) => {
    await preferir(page, preferencias);
    await fakeServer(page, { user: ANA, documents: documentosLimpos() });
    const problemas = [];
    for (const tela of telas) {
      const [width, height] = tela.split('x').map(Number);
      await page.setViewportSize({ width, height });
      await abrir(page, '#vagas', '#lista .cartao .medidor');
      // Pelo teclado: o botão pode estar fora da tela, e isso tem teste próprio.
      await page.locator('.menu-botao').press('Enter');
      const achados = await page.locator('.menu-overlay a, .menu-overlay button').evaluateAll((itens) =>
        itens.flatMap((item) => {
          item.scrollIntoView({ block: 'center', behavior: 'instant' });
          const alvo = item.querySelector('.menu-nome') || item;
          const { left, right, top, bottom, width: largura } = alvo.getBoundingClientRect();
          const nome = item.getAttribute('aria-label') || alvo.textContent;
          if (top < -1 || bottom > innerHeight + 1 || right > document.documentElement.clientWidth + 1)
            return [`${nome} fora da tela, de ${Math.round(top)} a ${Math.round(bottom)} px`];
          const coberto = [0.1, 0.5, 0.9].some(
            (parte) => !item.contains(document.elementFromPoint(left + largura * parte, (top + bottom) / 2)),
          );
          return coberto ? [`${nome} coberto por outro elemento`] : [];
        }),
      );
      problemas.push(...[...achados, ...(await medirEncaixe(page))].map((problema) => `${tela}: ${problema}`));
    }
    expect(problemas).toEqual([]);
  });

for (const [tela, preferencias] of [
  ['320x568', 'theme=claro'],
  ['360x640', 'theme=claro'],
  ['390x844', 'theme=claro'],
  ['844x390', 'theme=claro'],
  ['320x800', 'textSize=gg'],
  ['1366x700', 'textSize=gg'],
])
  test(`menu azul, ${tela}, ${preferencias}: clicar no X fecha e não troca de tela`, async ({ page }) => {
    const [width, height] = tela.split('x').map(Number);
    await preferir(page, preferencias);
    await page.setViewportSize({ width, height });
    await fakeServer(page, { user: ANA, documents: documentosLimpos() });
    await abrir(page, '#curriculo', '#fPerfil');
    await page.locator('.menu-botao').press('Enter');
    const { x, y, width: largura, height: altura } = await page.locator('.menu-fechar').boundingBox();
    // Clique no ponto, como a pessoa faz: o Playwright esperaria o botão ficar livre.
    await page.mouse.click(x + largura / 2, y + altura / 2);
    await expect(page.locator('.menu-overlay')).toHaveCount(0);
    await expect(page).toHaveURL(/#curriculo$/);
  });

test('celular: botão do menu dentro da tela com qualquer tamanho de texto e idioma', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  const problemas = [];
  for (const preferencias of ['theme=claro', 'textSize=g', 'textSize=gg', 'textSize=gg&language=en'])
    for (const width of [320, 359, 360, 375, 390, 414, 430, 480, 640]) {
      await preferir(page, preferencias);
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vagas', '#lista .cartao .medidor');
      const { left, right, util } = await page.locator('.menu-botao').evaluate((botao) => {
        const caixa = botao.getBoundingClientRect();
        return { left: caixa.left, right: caixa.right, util: document.documentElement.clientWidth };
      });
      if (right > util) problemas.push(`${preferencias}, ${width}: vai de ${left.toFixed(0)} a ${right.toFixed(0)} px`);
    }
  expect(problemas).toEqual([]);
});

test('link Pular para o conteúdo: escondido até receber foco, em qualquer tamanho de texto', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  const problemas = [];
  for (const preferencias of ['theme=claro', 'textSize=g', 'textSize=gg', 'textSize=gg&language=en'])
    for (const width of [1440, 390, 320]) {
      await preferir(page, preferencias);
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vagas', '#lista .cartao .medidor');
      const base = await page.locator('.pular').evaluate((link) => link.getBoundingClientRect().bottom);
      if (base > 0) problemas.push(`${preferencias}, ${width}: ${base.toFixed(1)} px aparecendo no topo`);
      await page.locator('.pular').focus();
      await expect(page.locator('.pular')).toBeInViewport({ ratio: 0.99 });
    }
  expect(problemas).toEqual([]);
});

// ---------- 3. contraste ----------

for (const width of [1440, 768, 390])
  test(`alto contraste, ${width} px: 7:1 em todas as telas`, async ({ page }) => {
    await preferir(page, 'theme=contraste');
    await page.setViewportSize({ width, height: 900 });
    expect(await percorrer(page, TODAS, (aba) => medirContraste(aba, { normal: 7, grande: 4.5 }))).toEqual([]);
  });

for (const tema of ['claro', 'escuro'])
  for (const width of [1440, 390])
    test(`tema ${tema}, ${width} px: contraste AA em todas as telas`, async ({ page }) => {
      await preferir(page, 'theme=' + tema);
      await page.setViewportSize({ width, height: 900 });
      expect(await percorrer(page, TODAS, (aba) => medirContraste(aba, { normal: 4.5, grande: 3 }))).toEqual([]);
    });

// ---------- 4. dados extremos ----------

const ETAPAS = ['nova', 'analisada', 'curriculo', 'enviada', 'entrevista', 'arquivada'];
const PALAVRA_LONGA = 'Pneumoultramicroscopicossilicovulcanoconiose';

/** 40 vagas em todas as etapas; a v0 tem cargo e empresa longos, e só as pares têm nota. */
function muitasVagas() {
  const { 'config/perfil': perfil, 'vagas/v1': modelo } = createDocuments();
  const vagas = Array.from({ length: 40 }, (_, i) => [
    'vagas/v' + i,
    {
      ...modelo,
      url: `https://acme.gupy.io/job/${1000 + i}`,
      cargo: i ? `Dev Java ${i}` : `Especialista em ${PALAVRA_LONGA} e Integrações`,
      empresa: i ? 'Acme' : 'Companhia Fictícia de Desenvolvimento de Sistemas e Integrações do Exemplo '.repeat(2),
      status: ETAPAS[i % ETAPAS.length],
      ...(i % 2 === 0 && {
        analise: { nota: 5 - (i % 5), resumo: 'Boa.', requisitos: [], alertas: [], perguntas: [] },
      }),
    },
  ]);
  return { 'config/perfil': perfil, ...Object.fromEntries(vagas) };
}

for (const width of [1440, 768, 390, 320])
  test(`40 vagas com cargo e empresa longos, ${width} px: nada estoura nem se sobrepõe`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fakeServer(page, { user: ANA, documents: muitasVagas() });
    const problemas = [];
    for (const [rota, pronto] of [
      ['#vagas', '#lista .cartao .medidor'],
      ['#vaga-v0', '#tituloVaga'],
    ]) {
      await abrir(page, rota, pronto);
      const achados = await medirEncaixe(page, 'main');
      // A palavra que não cabe em linha nenhuma tem de quebrar: só ela pode.
      problemas.push(...achados.filter((achado) => !achado.startsWith(`"${PALAVRA_LONGA}" partida`)));
    }
    expect(problemas).toEqual([]);

    await abrir(page, '#vagas', '#lista .cartao .medidor');
    const cruzados = await page.locator('#lista > li').evaluateAll((itens) =>
      itens.flatMap((item) => {
        const partes = ['.tx', '.selo', '.externo', '.etapa-cartao', '.no-cartao']
          .map((seletor) => [seletor, item.querySelector(seletor)?.getBoundingClientRect()])
          .filter(([, caixa]) => caixa?.width);
        return partes.flatMap(([nome, a], i) =>
          partes.slice(i + 1).flatMap(([outro, b]) => {
            const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            return x > 1 && y > 1
              ? [`${item.querySelector('strong').textContent.slice(0, 20)}: ${nome} sobre ${outro}`]
              : [];
          }),
        );
      }),
    );
    expect(cruzados).toEqual([]);
  });

test('todas as etapas: a atual aparece marcada, e a arquivada não marca nenhuma', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: muitasVagas() });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [indice, etapa] of ETAPAS.entries()) {
      await abrir(page, '#vaga-v' + indice, '#tituloVaga');
      const marcadas = page.locator('.etapa-chip[aria-pressed="true"]');
      if (etapa === 'arquivada') {
        await expect(marcadas).toHaveCount(0);
        await expect(page.locator('.etapa-chip.atual')).toHaveCount(0);
        await expect(page.locator('.etapa-arquivada')).toBeVisible();
        await expect(page.locator('.etapas-atual')).toHaveCount(0);
        await expect(page.locator('.etapa-arquivar')).toHaveCount(0);
      } else {
        await expect(marcadas).toHaveCount(1);
        await expect(page.locator('.etapa-chip').nth(indice)).toHaveAttribute('aria-pressed', 'true');
        await expect(page.locator('.etapa-chip').nth(indice)).toHaveClass(/atual/);
      }
    }
  }
});

test('vaga arquivada legível nos três temas', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: muitasVagas() });
  await page.setViewportSize({ width: 390, height: 900 });
  const problemas = [];
  for (const [tema, limites] of [
    ['claro', { normal: 4.5, grande: 3 }],
    ['escuro', { normal: 4.5, grande: 3 }],
    ['contraste', { normal: 7, grande: 4.5 }],
  ]) {
    await preferir(page, 'theme=' + tema);
    await abrir(page, '#vaga-v5', '.etapa-arquivada');
    problemas.push(...(await medirContraste(page, limites)).map((problema) => `${tema}: ${problema}`));
  }
  expect(problemas).toEqual([]);
});

const avisos = (total) =>
  Array.from({ length: total }, (_, i) => ({
    id: 'n' + i,
    title: 'Nova vaga que combina com você',
    body: 'Dev Java · Acme',
    route: 'vaga-v1',
    createdAt: '2026-12-21T10:00:00.000Z',
    read: false,
  }));

for (const total of [98, 1200])
  test(`${total + 1} avisos não lidos: o contador cabe na barra e no menu azul`, async ({ page }) => {
    // O perfil de teste já traz um aviso não lido do próprio app.
    await fakeServer(page, { user: ANA, documents: documentosLimpos(), notifications: avisos(total) });
    const problemas = [];
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vagas', '.nav-principal a b');
      await expect(page.locator('.nav-principal a b')).toContainText(/\d/);
      const barra = await page.locator('.nav-principal a b').evaluate((contador) => {
        const caixa = contador.getBoundingClientRect();
        const vizinhos = [...document.querySelectorAll('.nav-principal a')].filter((link) => !link.contains(contador));
        const cobre = vizinhos
          .flatMap((link) => [...link.querySelectorAll('svg, .nav-curto, .nav-longo')])
          .filter((item) => {
            const outra = item.getBoundingClientRect();
            return (
              outra.width &&
              Math.min(caixa.right, outra.right) - Math.max(caixa.left, outra.left) > 1 &&
              Math.min(caixa.bottom, outra.bottom) - Math.max(caixa.top, outra.top) > 1
            );
          });
        return [
          ...(caixa.right > innerWidth || caixa.top < 0 ? ['contador fora da tela'] : []),
          ...cobre.map((item) => `contador cobre ${item.textContent || 'o ícone vizinho'}`),
        ];
      });
      problemas.push(...barra.map((problema) => `barra ${width}: ${problema}`));
      const doContador = (achados) => achados.filter((achado) => achado.includes(`"${total + 1}"`));
      problemas.push(...doContador(await medirEncaixe(page)).map((problema) => `vagas ${width}: ${problema}`));
      await abrirMenu(page);
      problemas.push(...doContador(await medirEncaixe(page)).map((problema) => `menu ${width}: ${problema}`));
      const contador = await page.locator('.menu-badge').boundingBox();
      const nome = await page.locator('.menu-overlay a:has(.menu-badge) .menu-nome').boundingBox();
      if (contador.x + contador.width > width) problemas.push(`menu ${width}: contador fora da tela`);
      if (contador.x < nome.x + nome.width) problemas.push(`menu ${width}: contador sobre o nome`);
    }
    expect(problemas).toEqual([]);
  });

test('nenhuma vaga: tela inteira, sem painel sobrando, nos três temas', async ({ page }) => {
  const { 'config/perfil': perfil } = createDocuments();
  await fakeServer(page, { user: ANA, documents: { 'config/perfil': perfil } });
  const problemas = [];
  for (const tema of ['claro', 'escuro', 'contraste'])
    for (const width of [1440, 768, 320]) {
      await preferir(page, 'theme=' + tema);
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vagas', '#lista .vazio');
      await expect(page.locator('#detalhe')).toHaveCount(0);
      const limites = tema === 'contraste' ? { normal: 7, grande: 4.5 } : { normal: 4.5, grande: 3 };
      const achados = [...(await medirEncaixe(page, 'main')), ...(await medirContraste(page, limites))];
      problemas.push(...achados.map((problema) => `${tema} ${width}: ${problema}`));
    }
  expect(problemas).toEqual([]);
});

// ---------- 5. provedores ----------

const CONJUNTOS = [
  { google: true },
  { google: true, personal: true },
  { google: true, personal: true, github: true },
  TODOS_PROVEDORES,
];
for (const providers of CONJUNTOS) {
  const total = Object.keys(providers).length;
  test(`${total} provedor(es) de entrada: abas alinhadas, do mesmo tamanho e sem buraco`, async ({ page }) => {
    await fakeServer(page, { providers });
    const problemas = [];
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '', '.entrada-aba');
      await expect(page.locator('.entrada-aba')).toHaveCount(total);
      const { grade, abas } = await page.locator('.entrada-abas').evaluate((lista) => {
        const caixa = lista.getBoundingClientRect();
        const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } = getComputedStyle(lista);
        return {
          grade: {
            left: caixa.left + parseFloat(paddingLeft) + parseFloat(borderLeftWidth),
            right: caixa.right - parseFloat(paddingRight) - parseFloat(borderRightWidth),
          },
          abas: [...lista.children].map((aba) => aba.getBoundingClientRect().toJSON()),
        };
      });
      for (const y of new Set(abas.map((aba) => Math.round(aba.top)))) {
        const linha = abas.filter((aba) => Math.round(aba.top) === y);
        const vao = Math.max(linha[0].left - grade.left, grade.right - linha.at(-1).right);
        if (vao > 2) problemas.push(`${width}: linha com ${linha.length} aba(s) deixa ${Math.round(vao)} px vazios`);
        const alturas = linha.map((aba) => aba.height);
        if (Math.max(...alturas) - Math.min(...alturas) > 1) problemas.push(`${width}: alturas ${alturas}`);
        if (Math.min(...alturas) < 44) problemas.push(`${width}: aba com ${Math.min(...alturas)} px de altura`);
      }
    }
    expect(problemas).toEqual([]);
  });
}

// ---------- 6. larguras de virada ----------

const VIRADAS = [360, 383, 384, 640, 641, 1023, 1024, 1199, 1200];
const NAS_VIRADAS = TODAS.filter(({ nome }) =>
  ['entrada', 'vagas', 'vaga, análise', 'ajustes', 'notificações', 'guia sem login', 'menu azul'].includes(nome),
);

for (const [variante, preferencias] of [
  ['português', ''],
  ['inglês', 'language=en'],
  ['texto muito grande', 'textSize=gg'],
])
  test(`larguras de virada, ${variante}: telas inteiras`, async ({ page }) => {
    if (preferencias) await preferir(page, preferencias);
    const problemas = [];
    for (const width of VIRADAS) {
      await page.setViewportSize({ width, height: 800 });
      const achados = await percorrer(page, NAS_VIRADAS, (aba) => medirEncaixe(aba));
      await page.context().unroute('**/api/**');
      problemas.push(...achados.map((problema) => `${width}, ${problema}`));
    }
    expect(problemas).toEqual([]);
  });

for (const [variante, preferencias, larguras] of [
  ['texto normal', 'theme=claro', [320, ...VIRADAS]],
  ['texto muito grande', 'textSize=gg', [1280, 1366, 1440, 1920]],
])
  test(`barra de navegação, ${variante}: cada rótulo no próprio link, sem cobrir o vizinho`, async ({ page }) => {
    await preferir(page, preferencias);
    await fakeServer(page, { user: ANA, documents: documentosLimpos() });
    const problemas = [];
    for (const width of larguras) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#ajustes', '#msgConta');
      problemas.push(...(await medirEncaixe(page, '.barra')).map((problema) => `${width}: ${problema}`));
    }
    expect(problemas).toEqual([]);
  });

test('larguras de virada: Trocar conta e Sair na barra a partir de 1024 px e sempre em Ajustes', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  for (const width of VIRADAS) {
    await page.setViewportSize({ width, height: 800 });
    await abrir(page, '#ajustes', '#msgConta');
    for (const nome of ['Trocar conta', 'Sair']) {
      const naBarra = page.locator('.barra').getByRole('button', { name: nome, exact: true });
      const emAjustes = page.locator('main').getByRole('button', { name: nome, exact: true });
      if (width >= 1024) await expect(naBarra, `${nome} na barra, ${width}`).toBeInViewport({ ratio: 1 });
      else await expect(naBarra, `${nome} na barra, ${width}`).toHaveCount(0);
      await expect(emAjustes, `${nome} em Ajustes, ${width}`).toBeVisible();
    }
  }
});

test('larguras de virada: cabeçalho encosta na barra e o painel vazio não sobra abaixo de 1024', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  const problemas = [];
  for (const width of VIRADAS) {
    await page.setViewportSize({ width, height: 800 });
    for (const [rota, cabecalho] of [
      ['#vagas', 'header.destaque'],
      ['#curriculo', '.cab, .pagina-cabecalho'],
      ['#notificacoes', '.cab, .pagina-cabecalho'],
      ['#ajustes', '.pagina-cabecalho'],
      ['#guia', '.guia-cabecalho'],
      ['#instalar', '.instalar-pagina'],
    ]) {
      await abrir(page, rota, 'main ' + cabecalho.replace(', ', ', main '));
      const vao = await page.evaluate((seletor) => {
        const barra = document.querySelector('.barra-topo').getBoundingClientRect();
        return document.querySelector(`main :is(${seletor})`).getBoundingClientRect().top - barra.bottom;
      }, cabecalho);
      if (Math.abs(vao) > 1) problemas.push(`${rota}, ${width}: vão de ${vao} px`);
    }
    await abrir(page, '#vagas', '#lista .cartao .medidor');
    if (width < 1024) await expect(page.locator('#detalhe > .vazio'), `painel vazio, ${width}`).toBeHidden();
  }
  expect(problemas).toEqual([]);
});

test('entrada: hero de borda a borda, com o formulário sobre ele no computador', async ({ page }) => {
  await fakeServer(page, {});
  for (const width of [...VIRADAS, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await abrir(page, '', '.entrada-aba');
    const hero = await page.locator('.porta-arte').boundingBox();
    const cartao = await page.locator('.porta-cartao').boundingBox();
    const util = await page.evaluate(() => document.body.clientWidth); // sem a calha da barra de rolagem
    expect(hero.x, `hero, ${width}`).toBeCloseTo(0, 0);
    expect(hero.width, `hero, ${width}`).toBeCloseTo(util, 0);
    if (width >= 1024) {
      expect(cartao.x, `formulário, ${width}`).toBeGreaterThan(hero.x);
      expect(cartao.y + cartao.height, `formulário, ${width}`).toBeLessThanOrEqual(hero.y + hero.height + 1);
      const titulo = await page.locator('.porta-frase-linha').evaluateAll((linhas) =>
        linhas.map((linha) => {
          const faixa = document.createRange();
          faixa.selectNodeContents(linha);
          return faixa.getBoundingClientRect().right;
        }),
      );
      expect(Math.max(...titulo), `título sob o formulário, ${width}`).toBeLessThanOrEqual(cartao.x);
    } else expect(cartao.y, `formulário, ${width}`).toBeGreaterThanOrEqual(hero.y + hero.height - 1);
  }
});

// ---------- 7. teclado, foco e alvo ----------

/** O foco precisa aparecer: contorno de 2 px ou mais, com 3:1 sobre o que está em volta. */
const medirFoco = (page) =>
  page.evaluate(() => {
    const item = document.activeElement;
    const { outlineStyle, outlineWidth, outlineColor, outlineOffset } = getComputedStyle(item);
    const tela = document.createElement('canvas').getContext('2d');
    const luz = (cor) => {
      tela.fillStyle = cor;
      tela.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...tela.getImageData(0, 0, 1, 1).data].slice(0, 3).map((canal) => {
        const c = canal / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    let fundo = parseFloat(outlineOffset) < 0 ? item : item.parentElement;
    while (fundo && /, 0\)$|transparent/.test(getComputedStyle(fundo).backgroundColor)) fundo = fundo.parentElement;
    const [claro, escuro] = [luz(outlineColor), luz(fundo ? getComputedStyle(fundo).backgroundColor : '#fff')].sort(
      (a, b) => b - a,
    );
    const nome = item.getAttribute('aria-label') || item.textContent.trim().slice(0, 30);
    const { width, height } = item.getBoundingClientRect();
    const problemas = [];
    if (!item.matches(':focus-visible')) problemas.push(`${nome}: foco não é :focus-visible`);
    if (outlineStyle === 'none' || parseFloat(outlineWidth) < 2) problemas.push(`${nome}: sem contorno de foco`);
    else if ((claro + 0.05) / (escuro + 0.05) < 3)
      problemas.push(`${nome}: contorno com ${((claro + 0.05) / (escuro + 0.05)).toFixed(2)}:1`);
    if (width < 44 || height < 44) problemas.push(`${nome}: alvo de ${width.toFixed(1)} × ${height.toFixed(1)} px`);
    return problemas;
  });

for (const tema of ['claro', 'escuro', 'contraste'])
  test(`teclado, tema ${tema}: menu azul prende o foco, com contorno e alvo de 44 px`, async ({ page }) => {
    await preferir(page, 'theme=' + tema);
    await fakeServer(page, { user: ANA, documents: documentosLimpos() });
    const problemas = [];
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vagas', '#lista .cartao .medidor');
      await page.locator('.menu-botao').focus();
      await page.keyboard.press('Enter');
      const alvos = page.locator('.menu-overlay a, .menu-overlay button');
      await expect(alvos.first()).toBeFocused();
      const total = await alvos.count();
      for (let i = 0; i < total; i += 1) {
        await expect(alvos.nth(i)).toBeFocused();
        await page.keyboard.press('Shift+Tab'); // vai e volta: garante foco vindo do teclado
        await page.keyboard.press('Tab');
        problemas.push(...(await medirFoco(page)).map((problema) => `${width}: ${problema}`));
        await page.keyboard.press('Tab');
      }
      await expect(alvos.first()).toBeFocused(); // deu a volta sem sair do menu
      await page.keyboard.press('Escape');
      await expect(page.locator('.menu-overlay')).toHaveCount(0);
      await expect(page.locator('.menu-botao')).toBeFocused();
    }
    expect(problemas).toEqual([]);
  });

for (const tema of ['claro', 'escuro', 'contraste'])
  test(`teclado, tema ${tema}: etapas e abas da vaga com foco visível e alvo de 44 px`, async ({ page }) => {
    await preferir(page, 'theme=' + tema);
    await fakeServer(page, { user: ANA, documents: documentosLimpos() });
    const problemas = [];
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vaga-v1', '#tituloVaga');
      const etapas = page.locator('.etapa-chip');
      await etapas.first().focus();
      await page.keyboard.press('Shift+Tab');
      await page.keyboard.press('Tab');
      for (let i = 0; i < 5; i += 1) {
        await expect(etapas.nth(i)).toBeFocused();
        problemas.push(...(await medirFoco(page)).map((problema) => `${width}, etapa ${problema}`));
        await page.keyboard.press('Tab');
      }
      await expect(page.locator('.etapa-arquivar')).toBeFocused();
      problemas.push(...(await medirFoco(page)).map((problema) => `${width}, ${problema}`));

      await page.keyboard.press('Tab');
      const abas = page.locator('#detalhe [role=tab]');
      for (const [tecla, indice] of [
        [null, 0],
        ['ArrowRight', 1],
        ['End', 3],
        ['ArrowRight', 0],
        ['ArrowLeft', 3],
        ['ArrowLeft', 2],
        ['Home', 0],
      ]) {
        if (tecla) await page.keyboard.press(tecla);
        await expect(abas.nth(indice)).toBeFocused();
        await expect(abas.nth(indice)).toHaveAttribute('aria-selected', 'true');
        problemas.push(...(await medirFoco(page)).map((problema) => `${width}, aba ${problema}`));
      }
    }
    expect([...new Set(problemas)]).toEqual([]);
  });

test('teclado: abas de provedores e Entrar/Criar conta com foco visível e alvo de 44 px', async ({ page }) => {
  await fakeServer(page, {});
  const problemas = [];
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await abrir(page, '', '.entrada-aba');
    for (const seletor of ['.entrada-intencao', '.entrada-aba']) {
      const itens = page.locator(seletor);
      await itens.first().focus();
      await page.keyboard.press('End');
      await expect(itens.last()).toBeFocused();
      problemas.push(...(await medirFoco(page)).map((problema) => `${width}, ${problema}`));
      await page.keyboard.press('Home');
      await expect(itens.first()).toBeFocused();
      problemas.push(...(await medirFoco(page)).map((problema) => `${width}, ${problema}`));
    }
  }
  expect(problemas).toEqual([]);
});

// ---------- 8. etapas no celular ----------

for (const [idioma, nomes] of [
  ['', ['Nova', 'Analisada', 'Currículo pronto', 'Enviada', 'Entrevista']],
  ['en', ['New', 'Analyzed', 'Resume ready', 'Applied', 'Interview']],
])
  test(`etapas no celular${idioma && ', inglês'}: o nome acompanha a troca e não se repete no leitor`, async ({
    page,
  }) => {
    if (idioma) await preferir(page, 'language=' + idioma);
    await fakeServer(page, { user: ANA, documents: documentosLimpos() });
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await abrir(page, '#vaga-v1', '#tituloVaga');
      const atual = page.locator('.etapas-atual');
      const etapas = page.locator('.etapa-chip');
      for (const indice of [1, 2, 3, 4, 0]) {
        await etapas.nth(indice).click();
        await expect(atual).toBeVisible();
        await expect(atual).toHaveText(nomes[indice]);
        await expect(etapas.nth(indice)).toHaveAttribute('aria-pressed', 'true');
      }
      for (const [indice, nome] of nomes.entries()) await expect(etapas.nth(indice)).toHaveAccessibleName(nome);

      // Tela aberta de novo, sem a confirmação da troca: cada nome chega ao leitor uma vez só.
      await abrir(page, '#vaga-v1', '#tituloVaga');
      const arvore = await page.locator('.etapas-bloco').ariaSnapshot();
      for (const nome of nomes)
        expect(arvore.match(new RegExp(`\\b${nome}\\b`, 'g')), `${nome} em\n${arvore}`).toHaveLength(1);
    }
  });

test('etapas na virada de 640 para 641 px: o nome aparece em um lugar só', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  for (const [width, noTopo] of [
    [640, true],
    [641, false],
  ]) {
    await page.setViewportSize({ width, height: 800 });
    await abrir(page, '#vaga-v1', '#tituloVaga');
    await expect(page.locator('.etapas-atual')).toBeVisible({ visible: noTopo });
    await expect(page.locator('.etapa-chip.atual .etapa-nome')).toBeVisible({ visible: !noTopo });
  }
});

// ---------- 9. menos movimento e cores forçadas ----------

const textosVisiveis = (page) =>
  page.evaluate(() => {
    const andador = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
    const textos = [];
    while (andador.nextNode()) {
      const pai = andador.currentNode.parentElement;
      // Faixa decorativa pode sumir; a hora do cumprimento e dos avisos não interessa aqui.
      if (!andador.currentNode.data.trim() || pai.closest('.marquee, .so-leitor, .porta-scroll, script')) continue;
      if (pai.checkVisibility({ visibilityProperty: true, opacityProperty: true }))
        textos.push(andador.currentNode.data.trim());
    }
    return textos;
  });

for (const [origem, preferencia, midia] of [
  ['do aparelho', '', 'reduce'],
  ['do app', 'motion=menos', 'no-preference'],
])
  test(`menos movimento ${origem}: nenhum texto some`, async ({ page }) => {
    const telas = TODAS.filter(({ nome }) => !nome.startsWith('menu'));
    const ler = async () => {
      const porTela = {};
      await percorrer(page, telas, async (aba, { nome }) => {
        // Rola até o fim: há conteúdo que entra só quando aparece na tela.
        await aba.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 400) {
            scrollTo(0, y);
            await new Promise((pronto) => setTimeout(pronto, 40));
          }
        });
        await aba.waitForTimeout(700);
        porTela[nome] = await textosVisiveis(aba);
        return [];
      });
      await page.context().unroute('**/api/**');
      return porTela;
    };
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const comMovimento = await ler();
    await page.emulateMedia({ reducedMotion: midia });
    if (preferencia) await preferir(page, preferencia);
    const semMovimento = await ler();
    const sumiu = Object.entries(comMovimento).flatMap(([nome, textos]) =>
      textos.filter((texto) => !semMovimento[nome].includes(texto)).map((texto) => `${nome}: "${texto.slice(0, 40)}"`),
    );
    expect(sumiu).toEqual([]);
  });

for (const colorScheme of ['light', 'dark'])
  for (const width of [1440, 390])
    test(`cores forçadas, ${colorScheme}, ${width} px: todo texto legível`, async ({ page }) => {
      await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce', colorScheme });
      await page.setViewportSize({ width, height: 900 });
      expect(await percorrer(page, TODAS, (aba) => medirContraste(aba, { normal: 4.5, grande: 3 }))).toEqual([]);
    });

test('cores forçadas: botão do menu, etapa atual, aba e vaga escolhidas continuam distintos', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  const marca = (seletor) =>
    page
      .locator(seletor)
      .first()
      .evaluate((item) => {
        const ler = (alvo, pseudo) => {
          const estilo = getComputedStyle(alvo, pseudo);
          return [estilo.backgroundColor, estilo.color, estilo.borderTopStyle, estilo.borderTopWidth]
            .concat(estilo.borderTopColor, estilo.outlineStyle, estilo.outlineWidth, estilo.textDecorationLine)
            .join('|');
        };
        return [item, ...item.querySelectorAll('*')].map((alvo) => ler(alvo)).join('\n');
      });
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await abrir(page, '#vaga-v1', '#tituloVaga');
    // Só a borda e o fundo do botão dariam poucas cores iguais; as duas barras precisam aparecer dentro dele.
    const { x, y, width: largura, height: altura } = await page.locator('.menu-botao').boundingBox();
    const miolo = await page.screenshot({
      clip: { x: x + largura * 0.3, y: y + altura * 0.3, width: largura * 0.4, height: altura * 0.4 },
    });
    expect.soft(await contarCores(page, miolo), `barras do botão de menu, ${width}`).toBeGreaterThan(1);
    expect.soft(await marca('.etapa-chip.atual'), `etapa atual, ${width}`).not.toBe(await marca('.etapa-chip.futura'));
    expect
      .soft(await marca('#detalhe [role=tab][aria-selected=true]'), `aba escolhida, ${width}`)
      .not.toBe(await marca('#detalhe [role=tab][aria-selected=false]'));
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  expect
    .soft(await marca('.cartoes > li:has(.cartao[aria-current])'), 'vaga escolhida')
    .not.toBe(await marca('.cartoes > li:has(#l-v2)'));
});

// ---------- bugs da spec sem teste próprio ----------

test('Ajustes: índice inteiro em 320 px, nos dois idiomas e com texto muito grande', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await fakeServer(page, { user: ANA, documents: documentosLimpos() });
  for (const preferencias of ['theme=claro', 'language=en', 'textSize=gg', 'textSize=gg&language=en']) {
    await preferir(page, preferencias);
    await abrir(page, '#ajustes', '.indice button');
    const fora = await page
      .locator('.indice button')
      .evaluateAll((itens) =>
        itens
          .filter((item) => item.getBoundingClientRect().right > document.documentElement.clientWidth)
          .map((item) => item.textContent),
      );
    expect(fora, preferencias).toEqual([]);
  }
});

test('Currículo: balões de tecnologia separados, mesmo com muitos', async ({ page }) => {
  const documents = createDocuments();
  documents['config/perfil'].tecs =
    'Java, Spring, AWS, Kafka, Redis, Kubernetes, PostgreSQL, Docker, React, Node, Go, C';
  await fakeServer(page, { user: ANA, documents });
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await abrir(page, '#curriculo', '.balao');
    const colados = await page.locator('.balao').evaluateAll((itens) => {
      const caixas = itens.map((item) => [item.textContent, item.getBoundingClientRect()]);
      return caixas.flatMap(([nome, a], i) =>
        caixas.slice(i + 1).flatMap(([outro, b]) => {
          const x = Math.max(a.left, b.left) - Math.min(a.right, b.right);
          const y = Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom);
          return x < 2 && y < 2 ? [`${nome} e ${outro}`] : [];
        }),
      );
    });
    expect(colados, `largura ${width}`).toEqual([]);
  }
});
