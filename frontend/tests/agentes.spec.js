import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 024 — avaliação dos agentes: comportamento corrigido, tela a tela.

test('pós-login: primeiro acesso cai em Currículo, retorno cai em Vagas', async ({ page }) => {
  const documents = createDocuments();
  documents['config/perfil'] = { cv: '', alvo: '', tecs: '', cidade: '', pref: '', minimo: 3, tutorialVisto: true };
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#login-ok');
  await expect(page.getByRole('heading', { name: 'Seu currículo base' })).toBeVisible();
  await expect(page).toHaveURL(/#curriculo$/);
});

test('pós-login: quem já tem currículo cai em Vagas, métrica do cartão sem legenda', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  await expect(page.getByRole('heading', { name: 'Vagas', level: 1 })).toBeVisible();
  await expect(page.locator('.legenda-cartao')).toHaveCount(0);
  await expect(page.locator('.selo .unidade').first()).toContainText(/nota de 5|em comum/);
});

test('currículo: verdade sobre cidade, limite de 4 cargos e balão anunciado', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#curriculo');
  await expect(page.locator('#d-alvo')).toContainText('até 4 cargos');
  await expect(page.locator('#d-cidade')).toContainText('perto de você');
  await expect(page.locator('#d-cidade')).not.toContainText('Indeed');
  await page.getByRole('button', { name: 'Editar texto' }).click();
  await expect(page.locator('#d-cv')).toContainText('Cole seu currículo como texto.');
  await page.locator('#alvo').pressSequentially('Tech Lead');
  await page.keyboard.press('Enter');
  await expect(page.locator('.baloes [role="status"]').first()).toContainText('Tech Lead incluído.');
});

test('avisos: nova vaga que combina, limpar escondido quando vazio e foco após apagar', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#avisos');
  await expect(page.getByText('Nova vaga que combina com você').first()).toBeVisible();
  await expect(page.getByText('Possível match')).toHaveCount(0);
  await page
    .getByRole('button', { name: /^Apagar/ })
    .first()
    .click();
  await expect(page.locator('#h-notificacoes')).toBeFocused();
  await expect(page.getByText('Nenhum aviso ainda')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Limpar avisos' })).toHaveCount(0);
});

test('toast tem × sempre e fecha', async ({ page }) => {
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#login-ok');
  const toast = page.locator('#recado');
  await expect(toast).toContainText('Você entrou');
  await toast.getByRole('button', { name: 'Fechar aviso' }).click();
  await expect(toast).toHaveClass(/some/);
});

test('candidatura em sequência numerada, Já enviei secundário com confirmação', async ({ page }) => {
  const documents = createDocuments();
  documents['candidaturas/v1'] = {
    carta: 'Olá, time.',
    respostas: [{ pergunta: 'Por que esta vaga?', resposta: 'Porque combina.' }],
    confirmar: ['Pretensão salarial'],
    alertas: [],
    criado: '2026-12-23T10:00:00.000Z',
  };
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#vaga-v1');
  await page.getByRole('tab', { name: 'Candidatura' }).click();
  await expect(page.getByRole('button', { name: 'Gerar o currículo da vaga', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copiar carta e respostas', exact: true })).toBeVisible();
  await expect(page.getByText('Abra o site da vaga, cole os textos, revise e envie você.')).toBeVisible();
  const sent = page.getByRole('button', { name: 'Já enviei', exact: true });
  await expect(sent).not.toHaveClass(/p/);
  await sent.click();
  await expect(page.getByRole('dialog', { name: 'Ainda falta responder' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('pedir acesso: foco no nome e ajuda ligada aos campos', async ({ page }) => {
  await fakeServer(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Ainda não tem acesso? Pedir acesso' }).click();
  await expect(page.locator('#pedidoNome')).toBeFocused();
  await expect(page.locator('#pedidoNome')).toHaveAttribute('aria-describedby', 'd-pedidoNome');
  await expect(page.locator('#pedidoEmail')).toHaveAttribute('aria-describedby', 'd-pedidoEmail');
  await expect(page.locator('#pedidoMotivo')).toHaveAttribute('aria-describedby', 'd-pedidoMotivo');
});

test('guia alinhado à tela: Buscar novas e nota × em comum', async ({ page }) => {
  await fakeServer(page);
  await page.goto('/#guia');
  await expect(page.getByText('Buscar novas').first()).toBeVisible();
  await expect(page.getByText(/nota de 5 quando a vaga já foi analisada/)).toBeVisible();
  await expect(page.getByText(/Sincronizar agora para buscar/)).toHaveCount(0);
});

test('topo mobile em uma linha: marca e idioma; tema e conta em Ajustes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await fakeServer(page, { user: ANA, documents: createDocuments() });
  await page.goto('/#vagas');
  await expect(page.locator('.barra .atalhos')).toBeHidden();
  const barra = await page.locator('.barra .barra-topo').boundingBox();
  expect(barra.height).toBeLessThanOrEqual(57);
  await expect(page.locator('.barra-topo .marca-nome')).toBeVisible();
  await page.click('nav a[href="#ajustes"]');
  await expect(page.getByRole('button', { name: 'Sair', exact: true })).toBeVisible();
});
