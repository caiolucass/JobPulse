import { expect, test } from '@playwright/test';
import { fakeServer } from './fakeServer.js';

test('entrada tem tela para Google, GitHub e conta pessoal', async ({ page }) => {
  await fakeServer(page, { providers: { google: true, github: true, linkedin: false, personal: true } });
  await page.goto('/');
  await expect(page.getByRole('tab', { name: 'Google' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: /Pare de se candidatar no escuro/ })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Entrar com Google' })).toHaveAttribute('href', '/api/login/google');

  await page.getByRole('tab', { name: 'GitHub' }).click();
  await page.getByRole('radio', { name: 'Criar conta' }).click();
  await expect(page.getByRole('link', { name: 'Criar conta com GitHub' })).toHaveAttribute('href', '/api/login/github');

  await page.getByRole('tab', { name: 'E-mail e senha' }).click();
  await expect(page.getByLabel('Seu e-mail')).toBeVisible();
  await expect(page.getByLabel('Sua senha')).toBeVisible();
});

test('conta pessoal cadastra, confirma código e entra', async ({ page }) => {
  const server = await fakeServer(page, {
    providers: { google: true, github: true, linkedin: false, personal: true },
    documents: {},
  });
  await page.goto('/');
  await page.getByRole('radio', { name: 'Criar conta' }).click();
  await page.getByRole('tab', { name: 'E-mail e senha' }).click();
  await page.getByLabel('Seu nome').fill('Pessoa Teste');
  await page.getByLabel('Seu e-mail').fill('pessoa@exemplo.com');
  await page.getByLabel('Sua senha').fill('senha-bem-longa');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page.getByText('Enviamos um código para o seu e-mail')).toBeVisible();
  expect(server.personalAuth).toEqual([{ action: 'register', email: 'pessoa@exemplo.com' }]);
  await page.getByLabel('Código de 6 dígitos').fill('123456');
  // A senha do cadastro é exigida de novo na confirmação (já vem preenchida do cadastro).
  await expect(page.getByLabel('Sua senha')).toHaveValue('senha-bem-longa');
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click();
  // Conta nova cai no tutorial obrigatório (spec 039), não direto nas vagas.
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
});

test('conta pessoal com senha errada mostra erro genérico', async ({ page }) => {
  await fakeServer(page, { providers: { google: false, github: false, linkedin: false, personal: true } });
  await page.goto('/');
  await page.getByLabel('Seu e-mail').fill('pessoa@exemplo.com');
  await page.getByLabel('Sua senha').fill('senha-errada-123');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('E-mail ou senha não conferem');
});

test('divisão entrar/criar conta não rouba o foco do teclado', async ({ page }) => {
  await fakeServer(page, { providers: { google: true, github: true, linkedin: false, personal: true } });
  await page.goto('/');
  await page.getByRole('tab', { name: 'E-mail e senha' }).click();
  await page.getByRole('radio', { name: 'Entrar', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Criar conta' })).toBeFocused();
  await expect(page.getByLabel('Seu nome')).toBeVisible();
});
