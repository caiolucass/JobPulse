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

const findSmallTargets = () =>
  [...document.querySelectorAll('button,a,select,input:not([type=checkbox])')]
    .filter((element) => {
      const { width, height } = element.getBoundingClientRect();
      return width && (height < 44 || width < 24) && !element.matches('.pular');
    })
    .map((element) => element.outerHTML.slice(0, 80));
const findOverflow = () => document.documentElement.scrollWidth - innerWidth;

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
