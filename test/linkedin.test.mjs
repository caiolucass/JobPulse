import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findCompanyLogo, findLinkedinUrl, normalizeLinkedinUrl, parseLinkedinLink, parseLinkedinPage } from '../frontend/src/domain/importers.js';

const URL_7 = 'https://www.linkedin.com/jobs/view/4012345678';
const PAGE = `0 notificações
Início
Logo da empresa Acme
Acme
Compartilhar
Exibir mais opções
Desenvolvedor Java Sênior
Brasil · há 2 semanas · Mais de 100 pessoas clicaram em Candidatar-se
Promovida por recrutador
Remoto
Tempo integral
Candidatar-se
Salvar
Sobre a vaga
Buscamos quem domine Java 17 e Spring.

Requisitos:
Kafka e AWS
… mais
Definir alerta para vagas similares
Sobre a empresa
Acme
10.000 seguidores`;

test('LinkedIn: separa cargo, empresa, local e descrição da página colada', () => {
  assert.deepEqual(parseLinkedinPage(PAGE), {
    cargo: 'Desenvolvedor Java Sênior', empresa: 'Acme', local: 'Remoto · Brasil',
    descricao: 'Buscamos quem domine Java 17 e Spring.\n\nRequisitos:\nKafka e AWS',
  });
});
test('LinkedIn: página em inglês', () => {
  const job = parseLinkedinPage('Acme\nShare\nShow more options\nSenior Java Developer\nSão Paulo, Brazil · Reposted 3 days ago · Over 100 applicants\nHybrid\nEasy Apply\nAbout the job\nBuild things\nShow less\nSimilar jobs');
  assert.deepEqual(job, { cargo: 'Senior Java Developer', empresa: 'Acme', local: 'Híbrido · São Paulo, Brazil', descricao: 'Build things' });
});
test('LinkedIn: o que não aparece volta vazio, sem chute', () => {
  assert.deepEqual(parseLinkedinPage('oi'), { cargo: '', empresa: '', local: '', descricao: '' });
  assert.deepEqual(parseLinkedinPage('Sobre a vaga\nTexto'), { cargo: '', empresa: '', local: '', descricao: 'Texto' });
  assert.equal(parseLinkedinPage('x'.repeat(250)).descricao.length, 250);
});
test('LinkedIn: link limpo, e só quando é mesmo do LinkedIn', () => {
  assert.equal(normalizeLinkedinUrl('https://br.linkedin.com/jobs/view/dev-java-4012345678?trk=abc'), URL_7);
  assert.equal(normalizeLinkedinUrl('https://www.linkedin.com/jobs/search/?currentJobId=4012345678&geoId=1'), URL_7);
  for (const link of ['https://linkedin.com.mau.com/jobs/view/4012345678', 'https://www.linkedin.com/in/ana', 'x', '']) assert.equal(normalizeLinkedinUrl(link), '');
});
test('LinkedIn: acha o link da vaga aberta, não o de outra citada', () => {
  const other = '<a href="https://www.linkedin.com/jobs/view/4099999999/">Outra</a>';
  const mine = '<a class="x" href="https://www.linkedin.com/jobs/view/4012345678/?a=1&amp;b=2"><b>Dev Java</b></a>';
  assert.equal(findLinkedinUrl(other + mine, 'Dev Java'), URL_7);
  assert.equal(findLinkedinUrl(mine, 'Título diferente'), URL_7);
  assert.equal(findLinkedinUrl(other + mine, 'Nada'), '');
});

test('link: cargo e empresa saem do endereço, e só de um endereço do LinkedIn', () => {
  const url = 'https://www.linkedin.com/jobs/view/4012345678';
  assert.deepEqual(parseLinkedinLink('https://br.linkedin.com/jobs/view/dev-at-scale-at-acme-brasil-4012345678?x=1'), { url, cargo: 'Dev at scale', empresa: 'Acme brasil' });
  assert.deepEqual(parseLinkedinLink(url), { url, cargo: '', empresa: '' });
  assert.equal(parseLinkedinLink('https://linkedin.com.mau.com/jobs/view/dev-at-acme-4012345678'), null);
  assert.equal(parseLinkedinLink('texto'), null);
});

test('página: logotipo só da empresa da vaga, e só do LinkedIn', () => {
  const image = (src, alt) => `<img alt="${alt}" src="${src}">`;
  const logo = 'https://media.licdn.com/dms/image/v2/x/company-logo_100_100/a?e=1&amp;v=beta';
  const html = image(logo.replace('/x/', '/outra/'), 'Logo da empresa Outra') + image(logo, 'Logo da empresa Acme');
  assert.equal(findCompanyLogo(html, 'Acme'), logo.replace('&amp;', '&'));
  assert.equal(findCompanyLogo(html, 'Beta'), '');
  assert.equal(findCompanyLogo(html, ''), '');
  assert.equal(findCompanyLogo(image('https://mau.com/company-logo.png', 'Acme'), 'Acme'), '');
});
