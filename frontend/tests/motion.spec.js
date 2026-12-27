import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const findRunningAnimations = () =>
  document.getAnimations().filter((animation) => animation.playState === 'running').length;

async function openJobs(page) {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/');
  await expect(page.locator('#l-v3')).toBeVisible();
  return server;
}

test('o destaque diz quantas vagas combinam', async ({ page }) => {
  await openJobs(page);
  await expect(page.locator('.destaque')).toContainText('Ana');
  await expect(page.locator('.destaque')).toContainText('2 vagas combinam com o seu perfil.');
  await expect(page.locator('.achado')).toHaveCount(2);
});

test('nada fica se mexendo sozinho por mais de 5 segundos', async ({ page }) => {
  await openJobs(page);
  await page.waitForTimeout(5000);
  expect(await page.evaluate(findRunningAnimations)).toBe(0);
});

test('menos movimento: a escolha vale na hora e continua depois de recarregar', async ({ page }) => {
  await openJobs(page);
  await page.click('nav a[href="#ajustes"]');
  await page.selectOption('#movimento', 'menos');
  await page.reload();
  await expect(page.locator('#movimento')).toHaveValue('menos');
  await page.click('nav a[href="#vagas"]');
  expect(await page.evaluate(findRunningAnimations)).toBe(0);
  await expect(page.locator('.cartoes li').first()).toHaveCSS('opacity', '1');
});

test('a tela larga usa a coluna central da referência', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await openJobs(page);
  for (const name of ['vagas', 'curriculo', 'notificacoes', 'ajustes']) {
    await page.click(`nav a[href="#${name}"]`);
    await page.waitForTimeout(600);
    const { width } = await page.locator('main section').first().boundingBox();
    expect(width, name).toBeGreaterThan(1000);
    expect(width, name).toBeLessThanOrEqual(1216);
    if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/larga-${name}.png` });
  }
});

test('match, não match, currículo e envio têm a própria animação, que some sozinha', async ({ page }) => {
  const jobs = createDocuments();
  jobs['vagas/v2'] = { ...jobs['vagas/v2'], descricao: 'Python, Django, Docker, PHP e Ruby. '.repeat(20) };
  // sem Kafka, que falta no currículo, a nota passa de 4
  jobs['vagas/v1'] = { ...jobs['vagas/v1'], descricao: 'Java, Spring e AWS para sistemas de pagamento. '.repeat(12) };
  await fakeServer(page, { user: ANA, documents: jobs });
  await page.goto('/');
  const scene = page.locator('.festa');
  const shot = async (name) => {
    if (!process.env.SCREENSHOTS) return;
    await page.waitForTimeout(1100);
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/festa-${name}.png` });
  };
  const steps = [
    ['#l-v2', '#bAnalisar', 'Combina pouco'],
    ['#l-v1', '#bAnalisar', 'Combina com você'],
    ['#t-resume', '#bGerar', 'Currículo pronto'],
  ];
  for (const [open, action, text] of steps) {
    await page.click(open);
    await page.click(action);
    await expect(scene).toHaveText(text);
    await shot(text);
    await expect(scene).toHaveCount(0);
  }
  await page.click('#t-analysis');
  await page.click('#bAnalisar'); // de novo
  await expect(scene).toHaveText('Combina com você');
  await expect(scene).toHaveCount(0);
  await page.getByRole('button', { name: 'Enviada', exact: true }).click();
  await expect(scene).toHaveText('Candidatura enviada');
  await shot('enviada');
  await expect(scene).toHaveCount(0);
  await page.click('nav a[href="#curriculo"]');
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(scene).toHaveText('Currículo salvo');
  await shot('salvo');
  await expect(scene).toHaveCount(0);
});

test('menos movimento: nenhuma animação de resultado, só o aviso', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openJobs(page);
  await page.click('#l-v1');
  await page.click('#bAnalisar');
  await expect(page.locator('#recado')).toHaveText('Análise pronta.');
  await expect(page.locator('.festa')).toHaveCount(0);
});

test('baixar PDF e copiar têm o próprio pop', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openJobs(page);
  const scene = page.locator('.festa');
  await page.click('#l-v1');
  await page.click('#t-resume');
  await page.click('#bGerar');
  await expect(scene).toHaveText('Currículo pronto');
  for (const [button, text] of [
    ['Baixar PDF pronto', 'PDF baixado'],
    ['Copiar', 'Copiado'],
  ]) {
    await page.locator('#painel').getByRole('button', { name: button, exact: true }).click();
    await expect(scene.last()).toHaveText(text);
    if (process.env.SCREENSHOTS) {
      await page.waitForTimeout(1100);
      await page.screenshot({ path: `${process.env.SCREENSHOTS}/festa-${text}.png` });
    }
    await expect(scene).toHaveCount(0);
  }
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Dev com 5 anos de Java');
  expect(copied).not.toContain('Destaques para esta vaga');
});

test('etapa: selecionar anima o destaque, o progresso e confirma o novo estado', async ({ page }) => {
  await openJobs(page);
  await page.click('#l-v1');
  const entrevista = page.getByRole('button', { name: 'Entrevista', exact: true });
  await entrevista.click();
  await expect(page.locator('.festa')).toHaveText('Etapa: Entrevista');
  await expect(entrevista).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.etapa-confirmacao')).toHaveText('✓ Etapa: Entrevista');
  await expect(entrevista.locator('.marcador-atual')).toHaveCount(1);
  const progresso = await page.locator('.etapas-progresso').evaluate((el) => el.style.transform);
  expect(progresso).toBe('scaleX(1)');
  await page.waitForTimeout(700);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/etapa-entrevista.png` });
});

test('etapa com menos movimento: muda sem animação', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openJobs(page);
  await page.click('#l-v1');
  await page.getByRole('button', { name: 'Enviada', exact: true }).click();
  await expect(page.locator('.festa')).toHaveCount(0);
  await expect(page.locator('.etapa-confirmacao')).toHaveText('✓ Etapa: Enviada');
  const duracao = await page.locator('.etapas-progresso').evaluate((el) => getComputedStyle(el).transitionDuration);
  expect(duracao).toBe('0s');
});
