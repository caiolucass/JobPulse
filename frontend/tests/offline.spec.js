import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

async function openJob(page) {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
}

test('sem chave nem conta de IA: analisa, gera o PDF e prepara a candidatura', async ({ page }) => {
  await openJob(page);
  await expect(page.getByRole('heading', { name: 'Meu assistente (opcional)' })).toBeVisible();
  await expect(page.locator('#caminhoSolo')).toBeChecked();
  await expect(page.locator('#iaFonte')).toHaveCount(0); // o caminho com chave começa recolhido
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await expect(page.locator('#painel')).toContainText('Só o JobPulse, grátis');
  const skills = page.getByRole('region', { name: 'O que a vaga pede' });
  await expect(skills).toContainText('Dá para destacar');
  await expect(skills.getByRole('list').last()).toHaveText('Kafka');
  await page.click('#bAnalisar');
  await expect(page.locator('.nota')).toContainText('requisitos técnicos');
  if (process.env.SCREENSHOTS)
    await skills.screenshot({ path: `${process.env.SCREENSHOTS}/habilidades.png`, animations: 'disabled' });
  await page.click('#t-resume');
  await expect(page.locator('#painel .aviso')).toContainText('Kafka');
  await page.click('#bGerar');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  await page.click('#t-application');
  await page.click('#bKit');
  await expect(page.locator('#carta')).toHaveValue(/Olá, time da Acme!/);
});

const FAILURES = {
  'sem saldo': [400, 'invalid_request_error', 'Your credit balance is too low.', 'está sem saldo'],
  'com chave recusada': [401, 'authentication_error', 'invalid x-api-key', 'chave do assistente foi recusada'],
  'fora do ar': [529, 'overloaded_error', 'Overloaded', 'não respondeu'],
};
for (const [name, [status, type, message, reason]] of Object.entries(FAILURES)) {
  test(`IA ${name}: o currículo sai do mesmo jeito, sem erro na tela`, async ({ page, context }) => {
    await openJob(page);
    let calls = 0;
    await context.route('https://api.anthropic.com/v1/messages', (route) => {
      calls++;
      return route.fulfill({
        status,
        headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
        json: { type: 'error', error: { type, message } },
      });
    });
    await page.check('#caminhoChave');
    await page.selectOption('#iaFonte', 'anthropic');
    await page.fill('#iaChave', 'chave-de-teste');
    await page.locator('#fIA button.p').click();
    await page.click('nav a[href="#vagas"]');
    await page.click('#l-v1');
    await page.click('#t-resume');
    await page.click('#bGerar');
    await expect(page.getByRole('region', { name: 'Currículo gerado' })).toContainText('Java');
    await expect(page.locator('#painel')).toContainText(reason);
    await expect(page.locator('#painel')).not.toContainText('Adicione créditos');
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/);
    // o que só a pessoa resolve não é tentado de novo a cada vaga
    const before = calls;
    await page.click('#t-analysis');
    await page.click('#bAnalisar');
    await expect(page.locator('.nota')).toContainText('requisitos técnicos');
    if (status !== 529) expect(calls).toBe(before);
  });
}

test('Muse sem chave: nada é exigido, e dá para usar a IA pelo site dela', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await openJob(page);
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'muse');
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toContainText('Falta a sua chave');
  await expect(page.locator('#msgIA')).toContainText('o próprio app faz tudo, de graça');
  await expect(page.locator('#msgIA')).not.toHaveClass(/erro/);
  await page.locator('#fIA button.p').click();
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await page.click('#t-resume');
  await page.click('#bGerar');
  const resume = page.getByRole('region', { name: 'Currículo gerado' });
  await expect(resume).toContainText('Java');
  await page.getByText('Usar o assistente que já tenho, sem chave').click();
  await page.click('#bCopiarPedido');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('Java');
  await page.click('#bUsarResposta');
  await expect(page.locator('#fResposta')).toBeFocused();
  await expect(page.locator('.minha-ia .erro')).toHaveText(
    'Cole a resposta inteira do assistente. Se não der, feche isto e deixe o JobPulse fazer, de graça.',
  );
  await page.fill('#fResposta', '# Ana\n\n## Resumo profissional\n\nResposta do Muse com 99% de Java. '.repeat(5));
  await expect(page.locator('.festa')).toHaveCount(0);
  if (process.env.SCREENSHOTS)
    await page.screenshot({ path: `${process.env.SCREENSHOTS}/minha-ia.png`, fullPage: true });
  await page.click('#bUsarResposta');
  await expect(resume).toContainText('Resposta do Muse');
  await expect(page.locator('#painel')).toContainText('número 99%'); // o que não está no currículo base é apontado
});

test('meu assistente: três caminhos pelo efeito, chave recolhida e validação guiada', async ({ page }) => {
  await openJob(page);
  const panel = page.locator('#ia');
  await expect(panel).toContainText('Você não precisa conectar nada');
  await expect(panel.getByText('Só o JobPulse — grátis')).toBeVisible();
  await expect(panel.getByText('Usar o assistente que já tenho — sem chave')).toBeVisible();
  await expect(panel.getByText('Conectar com uma chave — avançado')).toBeVisible();
  // nenhum jargão exposto na seção
  await expect(panel).not.toContainText(/\bIA\b|agente|RAG|LLM|\.env|JSON|cache|API|modelo/);
  await expect(page.locator('#iaChave')).toHaveCount(0);

  // caminho sem chave: explica o copiar/colar e salva sem pedir nada
  await page.check('#caminhoProprio');
  await expect(panel).toContainText('Nada para preencher aqui');
  await page.locator('#fIA button.p').click();
  await expect(page.locator('#msgIA')).toContainText('Salvo. Em cada vaga');
  await page.reload();
  await expect(page.locator('#caminhoProprio')).toBeChecked();

  // caminho avançado: abre os campos, e endereço errado ganha saída simples
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'anthropic');
  await expect(page.locator('#iaChave')).toBeVisible();
  await page.fill('#iaUrl', 'endereco-errado');
  await page.locator('#fIA button.p').click();
  await expect(page.locator('#msgIA')).toContainText('precisa começar com https://');
  await expect(page.locator('#msgIA')).toContainText('Só o JobPulse');
  // voltar para o grátis sempre funciona
  await page.check('#caminhoSolo');
  await page.locator('#fIA button.p').click();
  await expect(page.locator('#msgIA')).toContainText('Salvo. Só o JobPulse, de graça');
});
