import AxeBuilder from '@axe-core/playwright';
import { devices, expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ANA, DOCS, servidor } from './servidor.js';

test.beforeEach(({ page }) => {
  page.erros = [];
  page.on('pageerror', (e) => page.erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) page.erros.push(m.text()); });
});
test.afterEach(({ page }) => { expect(page.erros).toEqual([]); });

test('sem login só aparece a porta', async ({ page }) => {
  await servidor(page); await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Entre para ver suas vagas' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrar com Google' })).toHaveAttribute('href', '/api/entrar/google');
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await page.goto('/#conta-sem-permissao'); await page.reload(); await page.goto('/#conta-sem-permissao');
  await expect(page.getByRole('alert')).toContainText('não tem acesso');
});
test('servidor fora do ar no primeiro acesso', async ({ page }) => { const s = await servidor(page, { cai: true }); await page.goto('/'); await expect(page.getByRole('alert')).toContainText('não respondeu'); s.cai = false; });

test('login, análise, currículo em PDF e candidatura', async ({ page }) => {
  const s = await servidor(page, { usuario: ANA, docs: DOCS() });
  await page.goto('/#conta-ok'); await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.'); await expect(page.getByText('Chrome, Windows, com Google')).toBeVisible();
  await page.locator('#iaFonte').selectOption('conta'); await page.locator('#ia').getByRole('button', { name: 'Salvar' }).click(); await page.locator('#bTestarIA').click(); await expect(page.locator('#msgIA')).toContainText('funcionando');
  await page.click('nav a[href="#vagas"]'); await page.click('#l-v1'); await page.click('#bAnalisar'); await expect(page.locator('.nota b')).toContainText('4,3');
  await page.click('#t-cv'); await page.click('#bGerar'); await expect(page.locator('#painel .aviso')).toContainText('número 77%, Kafka');
  const [d] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]); expect(d.suggestedFilename()).toMatch(/^curriculo-ana-souza-acme-.*\.pdf$/); expect(readFileSync(await d.path()).subarray(0, 5).toString()).toBe('%PDF-');
  await page.click('#t-kit'); await page.click('#bKit'); await page.fill('#carta', 'minha carta'); await page.click('#t-vaga'); await page.click('#t-kit'); await expect(page.locator('#carta')).toHaveValue('minha carta');
  await page.click('#bEnviei'); await expect(page.locator('#etapa')).toHaveValue('enviada'); await page.getByRole('button', { name: 'Desfazer' }).click(); await expect(page.locator('#etapa')).toHaveValue('curriculo');
  await page.focus('#t-kit'); await page.keyboard.press('ArrowRight'); await expect(page.locator('#t-vaga')).toBeFocused();
  await expect.poll(() => Object.values(s.docs).some((x) => x.carta === 'minha carta')).toBe(true);
  expect(s.vistos.filter(([m]) => m !== 'GET').every(([, , t]) => t === 'tok')).toBe(true);
  expect(await page.evaluate(() => window.XSS)).toBeUndefined();
  await page.click('#bBuscar'); await expect(page.locator('#msgBusca')).toHaveText('1 vaga nova da Gupy.'); await expect(page.getByText('Dev Java da Gupy')).toBeVisible();
});
test('sem internet continua, e envia quando volta', async ({ page }) => {
  const s = await servidor(page, { usuario: ANA, docs: DOCS() }); await page.goto('/#conta-ok'); await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(500);
  s.cai = true; await page.context().setOffline(true); await page.goto('/#vagas'); await page.reload(); await page.click('#l-v2'); await page.selectOption('#etapa', 'arquivada'); await expect(page.locator('#recado')).toContainText('Arquivada');
  s.cai = false; s.vistos = []; await page.context().setOffline(false);
  await expect.poll(async () => s.docs['vagas/v2'].status === 'arquivada' || JSON.stringify([s.vistos, await page.evaluate(async () => [navigator.onLine, document.visibilityState, document.cookie, (await fetch('/api/eu').then((r) => r.status + ' ' + r.headers.get('content-type'), (e) => String(e)))]), await page.locator('#recado').textContent()]), { timeout: 15_000 }).toBe(true);
});
test('sessão vencida fecha a tela; sair apaga o que estava no aparelho', async ({ page }) => {
  const s = await servidor(page, { usuario: ANA, docs: DOCS() }); await page.goto('/#conta-ok'); await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  s.usuario = null; await page.reload(); await expect(page.getByRole('alert')).toContainText('sessão acabou'); await expect(page.getByText('Dev Python')).toHaveCount(0);
  s.usuario = ANA; await page.reload(); await page.click('nav a[href="#ajustes"]'); await page.locator('#emailAvisos').check(); await expect.poll(() => s.querEmail).toBe(true);
  await page.getByRole('button', { name: 'Sair', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Entre para ver suas vagas' })).toBeVisible();
  expect((await page.evaluate(() => indexedDB.databases())).filter((d) => d.name.startsWith('radar-conta'))).toEqual([]);
});
test('vagas: adicionar, validar, apagar; perfil e PDF enviado', async ({ page }) => {
  await servidor(page, { usuario: ANA, docs: DOCS() }); await page.goto('/#conta-ok'); await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.'); await page.click('nav a[href="#vagas"]');
  await page.click('#bNova'); await page.locator('#fVaga button.p').click(); await expect(page.locator('#msgVaga')).toContainText('https'); await expect(page.locator('#fUrl')).toBeFocused();
  await page.fill('#fUrl', 'https://a.gupy.io/7'); await page.fill('#fCargo', 'Nova vaga'); await page.fill('#fEmpresa', 'Beta'); await page.locator('#fVaga button.p').click(); await expect(page.locator('#tituloVaga')).toHaveText('Nova vaga');
  await page.click('#t-vaga'); await page.click('#bApagar'); await expect(page.locator('#okNao')).toBeFocused(); await page.click('#okSim'); await expect(page.locator('#lista').getByText('Nova vaga')).toHaveCount(0);
  await page.click('nav a[href="#curriculo"]'); await page.fill('#cidade', 'Olinda'); await expect(page.locator('#msgPerfil')).toHaveText('Alterações não salvas.'); await page.getByRole('button', { name: 'Salvar currículo' }).click(); await expect(page.locator('#msgPerfil')).toHaveText('Salvo.');
  const { pdfDoMarkdown } = await import('../src/lib/pdf.js'); await page.setInputFiles('#pdf', { name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdfDoMarkdown('# Ana Souza\n\n## Experiência\n\n- Conduziu a migração de sistemas para Kubernetes na empresa Beta\n- Reduziu custos')) });
  await expect(page.locator('#msgPerfil')).toContainText('Texto incluído'); await expect(page.locator('#cv')).toHaveValue(/migração de sistemas para Kubernetes/);
});
for (const [nome, o] of [['computador', { viewport: { width: 1280, height: 860 } }], ['computador escuro', { viewport: { width: 1280, height: 860 }, colorScheme: 'dark' }], ['tablet', { viewport: { width: 940, height: 800 } }], ['celular', devices['Pixel 7']], ['celular estreito escuro', { viewport: { width: 320, height: 640 }, colorScheme: 'dark', isMobile: true, hasTouch: true }]]) test(`acessibilidade e encaixe: ${nome}`, async ({ browser }) => {
  const c = await browser.newContext({ ...o, reducedMotion: 'reduce', baseURL: 'http://localhost:4173' }), page = await c.newPage(); page.erros = [];
  const ver = async (tela) => {
    await page.waitForTimeout(150); const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    expect(r.violations.map((v) => [tela, v.id, v.nodes[0].html.slice(0, 120), v.nodes[0].failureSummary.slice(0, 200)])).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), tela).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => [...document.querySelectorAll('button,a,select,input')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.height < 44 || b.width < 24) && !e.matches('.pular,[type=checkbox]'); }).map((e) => e.outerHTML.slice(0, 80))), tela).toEqual([]);
    if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/${nome}-${tela}.png` });
  };
  const s = await servidor(page); await page.goto('/'); await page.getByText('Entrar com Google').waitFor(); await ver('entrar');
  s.usuario = ANA; s.docs = DOCS(); await page.goto('/#conta-ok'); await page.reload(); await page.goto('/#ajustes'); await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.'); await ver('ajustes');
  for (const t of ['curriculo', 'avisos', 'vagas']) { await page.click(`nav a[href="#${t}"]`); await ver(t); }
  await page.click('#l-v3'); await ver('detalhe'); await page.click('#t-vaga'); await ver('dados'); await page.click('#bEditar'); await ver('formulario'); await page.keyboard.press('Escape');
  if (nome.startsWith('celular')) { await page.click('.volta'); await expect(page.locator('#l-v3')).toBeFocused(); }
  await c.close();
});
