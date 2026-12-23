import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const RULES = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice'];
const SCREENS = [
  ['computador', { viewport: { width: 1280, height: 860 } }],
  ['computador escuro', { viewport: { width: 1280, height: 860 }, colorScheme: 'dark' }],
  ['tablet', { viewport: { width: 940, height: 800 } }],
  ['celular', devices['Pixel 7']],
  [
    'celular estreito escuro',
    { viewport: { width: 320, height: 640 }, colorScheme: 'dark', isMobile: true, hasTouch: true },
  ],
];

// Caixa de marcar e rádio vivem dentro do rótulo clicável: o alvo é o rótulo inteiro, não o quadradinho.
const findSmallTargets = () =>
  [...document.querySelectorAll('button,a,select,input:not([type=checkbox]):not([type=radio])')]
    .filter((element) => {
      const { width, height } = element.getBoundingClientRect();
      return width && (height < 44 || width < 24) && !element.matches('.pular');
    })
    .map((element) => element.outerHTML.slice(0, 80));
const findOverflow = () => document.documentElement.scrollWidth - innerWidth;

/** WCAG 1.4.12: com o espaçamento que a norma manda suportar, nenhum texto pode ficar cortado. */
const WIDE_SPACING = '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}';
const findClippedText = () =>
  [...document.querySelectorAll('button,a,label,h1,h2,h3,p,dt,dd')]
    .filter((element) => {
      const { overflow, clipPath } = getComputedStyle(element);
      return overflow === 'hidden' && clipPath === 'none' && element.scrollWidth > element.clientWidth + 1;
    })
    .map((element) => element.outerHTML.slice(0, 80));

async function openSignedIn(context) {
  const page = await context.newPage();
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  return page;
}

async function check(page, screen, step) {
  await page.waitForTimeout(150);
  const { violations } = await new AxeBuilder({ page }).withTags(RULES).analyze();
  expect(violations.map(({ id, nodes }) => [step, id, nodes[0].html.slice(0, 120), nodes[0].failureSummary])).toEqual(
    [],
  );
  expect(await page.evaluate(findOverflow), step).toBeLessThanOrEqual(0);
  expect(await page.evaluate(findSmallTargets), step).toEqual([]);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/${screen}-${step}.png` });
}

for (const [screen, options] of SCREENS) {
  test(`acessibilidade e encaixe: ${screen}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ ...options, reducedMotion: 'reduce', baseURL });
    const page = await context.newPage();
    const server = await fakeServer(page);
    await page.goto('/');
    await page.getByText('Entrar com Google').waitFor();
    await check(page, screen, 'entrar');

    Object.assign(server, { user: ANA, documents: createDocuments() });
    await page.goto('/#ajustes');
    await page.reload();
    await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
    await check(page, screen, 'ajustes');
    for (const name of ['curriculo', 'avisos', 'vagas']) {
      await page.click(`nav a[href="#${name}"]`);
      await check(page, screen, name);
    }
    await page.click('#l-v3');
    await check(page, screen, 'detalhe');
    await page.click('#t-job');
    await check(page, screen, 'dados');
    await page.click('#bEditar');
    await check(page, screen, 'formulario');
    await page.keyboard.press('Escape');
    if (options.isMobile) {
      await page.click('.volta');
      await expect(page.locator('#l-v3')).toBeFocused();
    }
    await context.close();
  });
}

test('alto contraste cumpre 7:1 em todas as telas', async ({ context }) => {
  const page = await openSignedIn(context);
  await page.emulateMedia({ reducedMotion: 'reduce' }); // cor no meio de uma transição não conta
  await page.locator('#tema button[data-tema="contraste"]').click();
  for (const name of ['ajustes', 'curriculo', 'avisos', 'vagas']) {
    await page.click(`nav a[href="#${name}"]`);
    await page.waitForTimeout(200);
    const { violations } = await new AxeBuilder({ page })
      .withRules(['color-contrast', 'color-contrast-enhanced'])
      .analyze();
    expect(violations.flatMap(({ nodes }) => nodes.map(({ html }) => [name, html.slice(0, 120)]))).toEqual([]);
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/contraste-${name}.png` });
  }
});

test('texto muito grande e espaçado continua inteiro, no celular estreito', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    viewport: { width: 320, height: 640 },
    isMobile: true,
    hasTouch: true,
    baseURL,
  });
  const page = await openSignedIn(context);
  await page.selectOption('#tamanho', 'gg');
  await page.evaluate((css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [sheet];
  }, WIDE_SPACING);
  for (const name of ['ajustes', 'curriculo', 'avisos', 'vagas']) {
    await page.click(`nav a[href="#${name}"]`);
    expect(await page.evaluate(findOverflow), name).toBeLessThanOrEqual(0);
    expect(await page.evaluate(findClippedText), name).toEqual([]);
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/grande-${name}.png` });
  }
  await context.close();
});

test('só com o teclado: o foco passa por tudo, sempre visível e descoberto', async ({ context }) => {
  const page = await openSignedIn(context);
  await page.locator('body').press('Tab');
  await expect(page.locator('.pular')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#conteudo')).toBeFocused();
  const visited = new Set();
  for (let step = 0; step < 60; step++) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(() => {
      if (document.activeElement === document.body) return null;
      // No campo de arquivo, quem mostra o foco é a caixa inteira.
      const focused = document.activeElement;
      const element = focused.closest('.arquivo') ?? focused;
      const { left, top, width, height } = element.getBoundingClientRect();
      const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
      return {
        key: focused.id || element.textContent.trim().slice(0, 40),
        hasOutline: getComputedStyle(element).outlineStyle !== 'none',
        isVisible: !!onTop && (element.contains(onTop) || onTop.contains(element)),
      };
    });
    if (!focused) break;
    expect(focused, focused.key).toMatchObject({ hasOutline: true, isVisible: true });
    visited.add(focused.key);
  }
  for (const id of ['pushAvisos', 'emailAvisos', 'caminhoCareerOps', 'bExportar', 'bLimparCache'])
    expect([...visited]).toContain(id);
});
