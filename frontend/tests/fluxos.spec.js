import { expect, test } from '@playwright/test';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

const errors = [];
test.beforeEach(({ page }) => {
  errors.length = 0;
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    const isNetwork = /Failed to load resource|ERR_/.test(message.text());
    if (message.type() === 'error' && !isNetwork) errors.push(message.text());
  });
});
test.afterEach(() => expect(errors).toEqual([]));

const goTo = (page, name) => page.click(`nav a[href="#${name}"]`);
async function signIn(page, documents = createDocuments()) {
  const server = await fakeServer(page, { user: ANA, documents });
  await page.goto('/#login-ok');
  await page.goto('/#ajustes');
  await expect(page.locator('#msgConta')).toHaveText('Tudo sincronizado.');
  return server;
}
const paste = (page, selector, text) =>
  page.evaluate(
    ([sel, txt]) => {
      const element = document.querySelector(sel);
      const data = new DataTransfer();
      data.setData('text/plain', txt);
      element.focus();
      element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    },
    [selector, text],
  );

test('currículo: cargos, tecnologias e cidade viram balões e salvam como texto com vírgula', async ({ page }) => {
  const documents = createDocuments();
  documents['config/perfil'] = {
    cv: 'Dev com 5 anos de Java, Spring e AWS',
    alvo: 'Dev Java, dev java, , Backend',
    tecs: 'Java, Spring, Kafka',
    cidade: 'Recife, PE',
    pref: 'Remoto',
    minimo: 3,
    tutorialVisto: true,
    tutorialPasso: 4,
  };
  const server = await signIn(page, documents);
  await goTo(page, 'curriculo');

  // "Valendo agora": sem balão vazio, sem duplicado e com a cidade inteira num balão só.
  const valendo = page.locator('.perfil-valendo');
  await expect(valendo.locator('.etiquetas li')).toHaveText([
    'Dev Java',
    'Backend',
    'Java',
    'Spring',
    'Kafka',
    'Recife, PE',
    'Remoto',
  ]);
  await expect(page.getByRole('button', { name: 'Remover Recife, PE' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remover Dev Java' })).toHaveCount(1);

  // Enter cria o balão sem salvar o formulário.
  await page.locator('#alvo').pressSequentially('Tech Lead');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remover Tech Lead' })).toBeVisible();
  await expect(page.locator('#alvo')).toHaveValue('');
  await expect(page.locator('#msgPerfil')).toHaveText('Alterações não salvas.');
  expect(server.documents['config/perfil'].alvo).toBe('Dev Java, dev java, , Backend');

  // Vírgula também confirma, sair do campo confirma o pendente e duplicado não repete.
  await page.locator('#alvo').pressSequentially('Arquiteto,');
  await expect(page.getByRole('button', { name: 'Remover Arquiteto' })).toBeVisible();
  await page.locator('#alvo').pressSequentially('Staff');
  await page.locator('#pref').click();
  await expect(page.getByRole('button', { name: 'Remover Staff' })).toBeVisible();
  await page.locator('#alvo').pressSequentially('tech lead');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remover Tech Lead' })).toHaveCount(1);

  // Colar lista separa, filtra vazio e duplicado; × remove e Backspace vazio não apaga balão.
  await paste(page, '#tecs', 'Kafka, Docker,, kafka');
  await expect(page.getByRole('button', { name: 'Remover Kafka' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remover Docker' })).toBeVisible();
  const removeBox = await page.getByRole('button', { name: 'Remover Docker' }).boundingBox();
  expect(removeBox.width).toBeGreaterThanOrEqual(44);
  expect(removeBox.height).toBeGreaterThanOrEqual(44);
  await page.getByRole('button', { name: 'Remover Docker' }).click();
  await expect(page.getByRole('button', { name: 'Remover Docker' })).toHaveCount(0);
  await page.locator('#tecs').focus();
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('button', { name: 'Remover Kafka' })).toBeVisible();

  // Cidade é um balão só: a vírgula dela não separa, e o novo substitui o antigo.
  await page.locator('#cidade').pressSequentially('Olinda, PE');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remover Olinda, PE' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remover Recife, PE' })).toHaveCount(0);

  // Remover devolve o foco ao campo.
  await page.getByRole('button', { name: 'Remover Backend' }).click();
  await expect(page.locator('#alvo')).toBeFocused();

  // Preferências também viram balões com Enter, sem vírgula.
  await page.locator('#pref').pressSequentially('Inglês');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Remover Inglês' })).toBeVisible();

  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(page.locator('#msgPerfil')).toHaveText('Salvo.');
  await expect
    .poll(() => server.documents['config/perfil'])
    .toMatchObject({
      alvo: 'Dev Java, Tech Lead, Arquiteto, Staff',
      tecs: 'Java, Spring, Kafka',
      cidade: 'Olinda, PE',
      pref: 'Remoto, Inglês',
    });
  await expect(valendo.locator('.etiquetas li')).toContainText(['Olinda, PE']);
});

test('currículo em 320 px: cargo longo quebra dentro do balão', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const documents = createDocuments();
  documents['config/perfil'].alvo =
    'Desenvolvedora Backend Java Sênior Especialista em Sistemas Distribuídos de Pagamentos';
  await signIn(page, documents);
  await goTo(page, 'curriculo');
  const chip = page.locator('.balao').first();
  await expect(chip).toBeVisible();
  const box = await chip.boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await expect(page.locator('#alvo')).toBeVisible();
});

test('perfil ainda não carregado: salvar e buscar avisam em vez de apagar ou ignorar', async ({ page }) => {
  await page.addInitScript(() => {
    window.__writes = [];
    const doc = (path) => ({
      onSnapshot: (listener) =>
        queueMicrotask(() => listener({ exists: false, metadata: { fromCache: true }, data: () => undefined })),
      set: async (data) => window.__writes.push([path, data]),
      update: async () => {},
      delete: async () => {},
    });
    const db = {
      doc,
      collection: () => ({
        onSnapshot: (listener) => queueMicrotask(() => listener({ docs: [], metadata: { fromCache: true } })),
      }),
    };
    window.claude = { use: async (name) => (name === 'db' ? db : null), hot: { snapshot() {}, ready() {} } };
  });
  await page.goto('/#curriculo');
  await page.getByRole('button', { name: 'Salvar currículo' }).click();
  await expect(page.locator('#msgPerfil')).toHaveText('Espere seu currículo carregar e tente de novo.');
  expect(await page.evaluate(() => window.__writes.filter(([path]) => path === 'config/perfil'))).toEqual([]);

  await goTo(page, 'vagas');
  await page.click('#bBuscar');
  await expect(page.locator('#msgBusca')).toHaveText('Espere seu perfil carregar e tente de novo.');
});

test('em inglês, a entrada é aberta e sem pedir acesso', async ({ page }) => {
  await fakeServer(page, { providers: { google: true, linkedin: false } });
  await page.goto('/');
  await page.getByRole('button', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Your jobs start here' })).toBeVisible();
  await page.getByRole('radio', { name: 'Create account' }).click();
  await expect(page.getByText(/get in right away, with no approval to wait for/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ask for access' })).toHaveCount(0);
});

test('link de vaga inexistente limpa a seleção e avisa, carregando ou já carregado', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.evaluate(() => {
    location.hash = 'vaga-inexistente';
  });
  await expect(page.locator('#recado')).toContainText('Essa vaga não está mais aqui. Mostramos suas vagas.');
  await expect(page).toHaveURL(/#vagas$/);
  await expect(page.locator('#lista')).toContainText('Dev Python Pleno');

  await page.evaluate(() => history.replaceState(null, '', '#vaga-inexistente'));
  await page.reload();
  await expect(page.locator('#recado')).toContainText('Essa vaga não está mais aqui. Mostramos suas vagas.');
  await expect(page).toHaveURL(/#vagas$/);
  await expect(page.locator('#lista')).toContainText('Dev Python Pleno');
});

test('adicionar vaga: empresa é obrigatória', async ({ page }) => {
  await signIn(page);
  await goTo(page, 'vagas');
  await page.click('#bNova');
  const empresa = page.getByLabel('Empresa (obrigatório)');
  await expect(empresa).toBeVisible();
  expect(await empresa.evaluate((element) => element.required)).toBe(true);
  await page.fill('#fUrl', 'https://exemplo.com/vaga/1');
  await page.fill('#fCargo', 'Dev');
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#msgVaga')).toHaveText('Escreva a empresa.');
  await expect(empresa).toBeFocused();
  await empresa.fill('Acme');
  await page.locator('#fVaga button.p').click();
  await expect(page.locator('#tituloVaga')).toHaveText('Dev');
});

test('busca da lista ignora acento', async ({ page }) => {
  const documents = createDocuments();
  documents['vagas/v1'] = { ...documents['vagas/v1'], cargo: 'Dev Sênior', empresa: 'Açúcar Tech' };
  documents['vagas/v2'] = { ...documents['vagas/v2'], cargo: 'Dev Python', empresa: 'Beta' };
  await signIn(page, documents);
  await goTo(page, 'vagas');
  const list = page.locator('#lista');
  await page.fill('#busca', 'senior');
  await expect(list).toContainText('Dev Sênior');
  await expect(list).not.toContainText('Dev Python');
  await page.fill('#busca', 'acucar');
  await expect(list).toContainText('Açúcar Tech');
  await expect(list).not.toContainText('Dev Python');
  await page.fill('#busca', 'SÊNIOR');
  await expect(list).toContainText('Dev Sênior');
});

test('primeiro acesso: tutorial obrigatório por ação, com progresso salvo e retomada', async ({ page }) => {
  const documents = createDocuments();
  documents['config/perfil'] = { cv: '', alvo: '', tecs: '', cidade: '', pref: '', minimo: 3 };
  const server = await fakeServer(page, { user: ANA, documents });
  await page.goto('/#vagas');
  // Gate: sem menu nem vagas antes de concluir, mesmo pedindo a rota.
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Principal' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Pular tutorial' })).toHaveCount(0);
  await expect(page.locator('.tutorial-destaque')).toBeVisible(); // área da ação destacada
  const salvar = page.getByRole('button', { name: 'Salvar e continuar' });
  await expect(salvar).toBeDisabled();
  // Refinamento UI/UX: progresso legível e requisito explícito, sem adivinhar por que travou.
  await expect(page.getByRole('progressbar', { name: 'Progresso do tutorial' })).toHaveAttribute('aria-valuenow', '1');
  await expect(page.getByText('Falta preencher cargos e tecnologias para continuar.')).toBeVisible();
  await expect(salvar).toHaveAttribute('aria-describedby', 'tutorial-falta');
  await page.getByLabel('Cargos que você busca').fill('Dev Java Sênior');
  await page.getByLabel('Suas tecnologias principais').fill('Java, Spring, AWS');
  await salvar.click();
  await expect(page.getByRole('heading', { name: 'Inclua seu currículo' })).toBeVisible();
  await expect.poll(() => server.documents['config/perfil'].tutorialPasso).toBe(1);
  await expect.poll(() => server.documents['config/perfil'].alvo).toContain('Dev Java');

  // Recarregar retoma no passo salvo.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Inclua seu currículo' })).toBeVisible();
  await page
    .getByLabel('Currículo completo')
    .fill(
      '# Ana Souza\nDesenvolvedora Java com 5 anos de Spring Boot, AWS, Kafka e PostgreSQL em sistemas de pagamento.',
    );
  await page.getByRole('button', { name: 'Salvar currículo e continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Busque vagas de verdade' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuar' })).toBeDisabled();
  await page.getByRole('button', { name: 'Buscar vagas agora' }).click();
  await expect(page.getByText(/vagas na lista para revisar/)).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Revise antes de enviar' })).toBeVisible();
  const concluir = page.getByRole('button', { name: 'Concluir e entrar' });
  await expect(concluir).toBeDisabled();
  await expect(page.getByRole('progressbar', { name: 'Progresso do tutorial' })).toHaveAttribute('aria-valuenow', '4');
  await expect(page.locator('.tutorial-checklist')).toContainText('Favoritar uma vaga');
  await expect(page.locator('.tutorial-checklist')).toContainText('Confirmar quem envia sou eu');
  await page
    .getByRole('button', { name: /Guardar nos favoritos/ })
    .first()
    .click();
  await page.getByLabel(/quem envia a candidatura sou eu/).check();
  await concluir.click();
  await expect(page.getByRole('heading', { name: 'Vagas', level: 1 })).toBeVisible();
  await expect.poll(() => server.documents['config/perfil'].tutorialVisto).toBe(true);
  await expect.poll(() => server.documents['config/perfil'].tutorialPasso).toBe(4);

  // Rever no guia volta ao guia, sem travar de novo.
  await goTo(page, 'guia');
  await page.getByRole('button', { name: 'Rever tutorial' }).click();
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
  await page.getByRole('button', { name: 'Voltar ao guia' }).click();
  await expect(page.getByRole('heading', { name: 'Guia rápido', level: 1 })).toBeVisible();
});

test('tutorial também vale para o administrador; quem já concluiu não trava', async ({ page }) => {
  const documents = createDocuments();
  delete documents['config/perfil'].tutorialVisto;
  delete documents['config/perfil'].tutorialPasso;
  await fakeServer(page, { user: { ...ANA, owner: true, role: 'admin' }, documents });
  await page.goto('/#ajustes');
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
  await expect(page.getByText('Administração')).toHaveCount(0);
});

test('tutorial em 320 px não estoura a tela', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const documents = createDocuments();
  delete documents['config/perfil'].tutorialVisto;
  delete documents['config/perfil'].tutorialPasso;
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await expect(page.getByRole('button', { name: 'Salvar e continuar' })).toBeVisible();
  // Rótulos curtos do stepper cabem em 320 px e a ação tem alvo de toque de 44 px.
  await expect(page.locator('.tutorial-progresso-nome').first()).toBeVisible();
  const alvo = await page.getByRole('button', { name: 'Sair' }).boundingBox();
  expect(alvo.height).toBeGreaterThanOrEqual(44);
});

test('tutorial interativo: quem só viu os slides antigos faz uma vez; quem concluiu não trava', async ({ page }) => {
  const documents = createDocuments();
  delete documents['config/perfil'].tutorialPasso; // tutorialVisto dos slides (spec 023)
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/#vagas');
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
});

test('tutorial interativo: conta nova sem documento de perfil cai no tutorial', async ({ page }) => {
  const documents = createDocuments();
  delete documents['config/perfil'];
  await fakeServer(page, { user: ANA, documents });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Conte quem você é' })).toBeVisible();
});
