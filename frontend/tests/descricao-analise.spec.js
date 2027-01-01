import { expect, test } from '@playwright/test';
import { formatJobDescription } from '../src/domain/jobDescription.js';
import { ANA, createDocuments, fakeServer } from './fakeServer.js';

// Spec 044 — capturas do Caio: "AtendeJava" colado na Análise e descrição
// da vaga num bloco único sem seções na aba Vaga.

const DESCRICAO =
  'Fonte: Himalayas #VemSerIntersite Estamos há 25 anos no mercado sempre com foco na qualidade. ' +
  'A Intersite visa manter os clientes com alto índice de satisfação. ' +
  'Vem ser Intersite e conhecer mais sobre o desafio no time de Tecnologia. ' +
  'Responsabilidades e Atribuições Desenvolvimento Desenvolver, manter e evoluir aplicações Java com Spring; ' +
  'Projetar e manter APIs REST, SOAP e gRPC escaláveis; Integrar sistemas internos e serviços de terceiros; ' +
  'Modelar dados relacionais e não relacionais.';

test('formatador: fonte, seção colada e enumeração viram blocos', () => {
  const blocks = formatJobDescription(DESCRICAO);
  expect(blocks[0]).toEqual({ type: 'meta', text: 'Fonte: Himalayas #VemSerIntersite' });
  expect(blocks).toContainEqual({ type: 'heading', text: 'Responsabilidades e Atribuições' });
  const list = blocks.find((block) => block.type === 'list');
  expect(list.items).toHaveLength(4);
  expect(list.items[1]).toContain('APIs REST');
  expect(formatJobDescription('')).toEqual([]);
  expect(formatJobDescription('Requisitos:\n- Java\n- Spring')).toEqual([
    { type: 'heading', text: 'Requisitos' },
    { type: 'list', items: ['Java', 'Spring'] },
  ]);
});

test('análise: status, título e evidência separados; vaga: descrição em seções', async ({ page }) => {
  const documents = createDocuments();
  documents['vagas/v1'] = {
    ...documents['vagas/v1'],
    descricao: DESCRICAO,
    analise: {
      nota: 4.1,
      resumo: 'Combina bem.',
      requisitos: [
        { item: 'Java', status: 'atende', evidencia: 'Serviços de investimentos e cartão em Java, Kotlin e Spring.' },
        { item: 'TypeScript', status: 'falta', evidencia: '' },
        { item: 'Kubernetes', status: 'parcial', evidencia: 'Cloud e infraestrutura: AWS, Kubernetes, Terraform.' },
      ],
      alertas: [],
      perguntas: [],
      em: '2026-12-29T10:00:00.000Z',
    },
  };
  await fakeServer(page, { user: ANA, documents });
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/#vaga-v1');

  // aba Vaga: seção vira título, enumeração vira lista, fonte separada
  await page.getByRole('tab', { name: 'Vaga' }).click();
  await expect(page.locator('.descricao-fonte')).toHaveText('Fonte: Himalayas #VemSerIntersite');
  await expect(page.getByRole('heading', { name: 'Responsabilidades e Atribuições', level: 4 })).toBeVisible();
  await expect(page.locator('.descricao-lista li')).toHaveCount(4);
  await page.locator('.descricao').scrollIntoViewIfNeeded();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/vaga-descricao.png` });

  // aba Análise: nada colado — chip, título e evidência em blocos próprios
  await page.getByRole('tab', { name: 'Análise' }).click();
  const primeiro = page.locator('.req-item').first();
  await expect(primeiro.locator('.req-status')).toHaveText('Atende:');
  await expect(primeiro.locator('.req-titulo')).toHaveText('Java');
  await expect(primeiro.locator('.req-evidencia')).toContainText('Serviços de investimentos');
  // tudo lido no mesmo instante: a entrada é animada, e em leituras separadas o texto ainda subia
  const { chip, titulo, evidencia } = await primeiro.evaluate((item) => {
    const caixa = (seletor) => item.querySelector(seletor).getBoundingClientRect().toJSON();
    return { chip: caixa('.req-status'), titulo: caixa('.req-titulo'), evidencia: caixa('.req-evidencia') };
  });
  expect(titulo.x).toBeGreaterThanOrEqual(chip.right + 8);
  expect(evidencia.y).toBeGreaterThanOrEqual(titulo.bottom - 4);
  await expect(page.locator('.req-status.falta')).toHaveText('Falta:');
  await expect(page.locator('.req-status.parcial')).toHaveText('Parcial:');
  await page.locator('.req').scrollIntoViewIfNeeded();
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/analise-requisitos.png` });

  // 320px sem rolagem horizontal
  await page.setViewportSize({ width: 320, height: 800 });
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  if (process.env.SCREENSHOTS) await page.screenshot({ path: `${process.env.SCREENSHOTS}/analise-320.png` });
});
