import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

async function openJob(page) {
  const server = await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  return server;
}

test('sem chave: o career-ops analisa, gera o PDF e prepara a candidatura, sem copiar e colar', async ({ page }) => {
  const server = await openJob(page);
  await expect(page.getByRole('heading', { name: 'Textos mais elaborados (opcional)' })).toBeVisible();
  await expect(page.locator('#caminhoCareerOps')).toBeChecked();
  await expect(page.locator('#iaFonte')).toHaveCount(0); // o caminho com chave começa recolhido
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await expect(page.locator('#painel')).toContainText('Sem conectar nada, quem trabalha é o JobPulse');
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
  // o PDF entregue é o compilado do LaTeX pelo servidor, não o padrão do navegador
  await expect(page.locator('#msgCv')).toContainText('PDF em LaTeX baixado');
  expect(server.latexRequests).toHaveLength(1);
  expect(server.latexRequests[0]).toContain('\\documentclass');
  const fs = await import('node:fs/promises');
  expect(await fs.readFile(await download.path(), 'utf8')).toContain('compilado do LaTeX pelo servidor');
  await page.click('#t-application');
  await page.click('#bKit');
  await expect(page.locator('#carta')).toHaveValue(/Olá, time da Acme!/);
});

const FAILURES = {
  'sem saldo': [400, 'invalid_request_error', 'Your credit balance is too low.', 'está sem saldo'],
  'com chave recusada': [401, 'authentication_error', 'invalid x-api-key', 'serviço conectado recusou o código salvo'],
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

test('sem chave do Muse: nada é exigido, e o career-ops faz o trabalho', async ({ page }) => {
  await openJob(page);
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'muse');
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toContainText('Falta a sua chave');
  await expect(page.locator('#msgIA')).toContainText('quem trabalha é o JobPulse');
  await expect(page.locator('#msgIA')).not.toHaveClass(/erro/);
  await page.locator('#fIA button.p').click();
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await page.click('#t-resume');
  // sem copiar e colar para outro assistente: o botão do app resolve
  await expect(page.locator('#bCopiarPedido')).toHaveCount(0);
  await expect(page.getByText('Usar o assistente que já tenho')).toHaveCount(0);
  await page.click('#bGerar');
  const resume = page.getByRole('region', { name: 'Currículo gerado' });
  await expect(resume).toContainText('Java');
  await expect(page.locator('#painel')).not.toContainText('número 99%'); // nenhum fato inventado entra
});

test('meu assistente: career-ops sem chave é o padrão, chave recolhida e validação guiada', async ({ page }) => {
  await openJob(page);
  const panel = page.locator('#ia');
  await expect(panel).toContainText('Você não precisa conectar nada');
  await expect(panel.getByText('Deixar como está — grátis, sem conectar nada')).toBeVisible();
  await expect(panel.getByText('Conectar um serviço de textos — avançado')).toBeVisible();
  await expect(panel.getByText('Usar o assistente que já tenho')).toHaveCount(0);
  // nenhum jargão exposto na seção
  await expect(panel).not.toContainText(/\bIA\b|agente|RAG|LLM|\.env|JSON|cache|API|modelo/);
  await expect(page.locator('#iaChave')).toHaveCount(0);
  // o limite do site está dito na tela, sem jargão
  await expect(panel).toContainText('não alcança os arquivos do seu computador');
  await expect(page.locator('#kit')).toContainText('O que só roda no seu computador');
  await expect(page.locator('#bSinc')).toHaveCount(0); // sem botão que não funciona no site

  // salvar o caminho sem chave não pede nada e continua marcado
  await page.locator('#fIA button.p').click();
  await expect(page.locator('#msgIA')).toContainText('quem trabalha é o JobPulse');
  await page.reload();
  await expect(page.locator('#caminhoCareerOps')).toBeChecked();

  // caminho avançado: abre os campos, e endereço errado ganha saída simples
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'anthropic');
  await expect(page.locator('#iaChave')).toBeVisible();
  await page.fill('#iaUrl', 'endereco-errado');
  await page.locator('#fIA button.p').click();
  await expect(page.locator('#msgIA')).toContainText('precisa começar com https://');
  await expect(page.locator('#msgIA')).toContainText('Deixar como está');
  // voltar para o sem chave sempre funciona
  await page.check('#caminhoCareerOps');
  await page.locator('#fIA button.p').click();
  await expect(page.locator('#msgIA')).toContainText('quem trabalha é o JobPulse');
});

test('escolha antiga salva cai no career-ops sem a pessoa fazer nada', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.addInitScript(() => localStorage.setItem('radar-ai', JSON.stringify({ source: 'offline', path: 'own' })));
  await page.goto('/#ajustes');
  await expect(page.locator('#caminhoCareerOps')).toBeChecked();
});

test('se o LaTeX não compila, baixa o PDF padrão e avisa sem fingir', async ({ page }) => {
  const server = await openJob(page);
  server.latexFails = true;
  await page.click('nav a[href="#vagas"]');
  await page.click('#l-v1');
  await page.click('#t-resume');
  await page.click('#bGerar');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#bPdf')]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  await expect(page.locator('#msgCv')).toContainText('Não consegui compilar o LaTeX agora');
  await expect(page.locator('#msgCv')).toContainText('baixei o PDF padrão');
});

test('assistente do navegador: sem chave, preparo só no teste e nada sai do aparelho', async ({ page }) => {
  await page.addInitScript(() => {
    window.LanguageModel = {
      availability: async () => 'available',
      create: async () => ({ prompt: async () => 'funcionando', destroy() {} }),
    };
  });
  await openJob(page);
  await page.check('#caminhoChave');
  await page.selectOption('#iaFonte', 'navegador');
  await expect(page.locator('#ia')).toContainText('Sem conectar nada e sem enviar nada para fora');
  await expect(page.locator('#iaChave')).toHaveCount(0);
  await page.click('#bTestarIA');
  await expect(page.locator('#msgIA')).toContainText('assistente do navegador respondeu');
  await expect(page.locator('#msgIA')).toContainText('Nada sai deste aparelho');
});
