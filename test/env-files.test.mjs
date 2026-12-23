import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (p) => readFileSync(join(ROOT, p), 'utf8');

test('gitignore: segredo, dado pessoal e artefato local ficam fora; exemplo fica dentro', (t) => {
  if (!existsSync(join(ROOT, '.git'))) return t.skip('sem .git neste checkout');
  const fora = [
    '.env', '.env.local', 'frontend/.env.production', 'deploy/.env', 'prod.env',
    'dados/cv.md', 'cv.pdf', 'curriculo.pdf', 'output/curriculo.pdf', 'outputs/vaga.pdf',
    'chave.pem', 'certificado.p12', 'id_ed25519', 'credentials.json',
    'service-account-exemplo.json', '.vercel/project.json', '.radar/estado.json',
    'diagnostico.json', 'agentes-locais/ferramenta/config.json',
    'ferramentas-pessoais/notas.txt', 'backend/target/x.class', 'frontend/dist/x.js',
  ];
  const dentro = ['.env.example', 'deploy/.env.example', 'README.md', 'templates/portals.yml'];
  let saida = '';
  try {
    saida = execFileSync('git', ['check-ignore', '--', ...fora, ...dentro], { cwd: ROOT, encoding: 'utf8' });
  } catch (erro) {
    saida = erro.stdout?.toString() ?? '';
  }
  assert.deepEqual(saida.trim().split('\n').filter(Boolean).sort(), [...fora].sort());
});

test('env.example: toda variável usada está documentada, sem valor real de segredo', () => {
  const usadas = new Set();
  for (const fonte of ['backend/src/main/resources/application.yml', 'deploy/docker-compose.yml'])
    for (const m of ler(fonte).matchAll(/\$\{([A-Z][A-Z0-9_]*)/g)) usadas.add(m[1]);
  for (const m of ler('kit/config.mjs').matchAll(/\be\.([A-Z][A-Z0-9_]*)/g)) usadas.add(m[1]);

  const exemplos = ler('.env.example') + ler('deploy/.env.example');
  const documentadas = new Set([...exemplos.matchAll(/^#?\s*([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]));
  assert.deepEqual([...usadas].filter((v) => !documentadas.has(v)), []);

  for (const linha of exemplos.split('\n')) {
    const m = linha.match(/^([A-Z][A-Z0-9_]*(?:SECRET|PASSWORD|_KEY|CHAVE|TOKEN)[A-Z0-9_]*)=(.*)$/);
    if (m) assert.equal(m[2].trim(), '', `${m[1]} precisa estar vazio no exemplo`);
  }
});

test('dockerignore: segredo e dado pessoal fora do contexto da imagem', () => {
  const linhas = ler('.dockerignore').split('\n').map((l) => l.trim());
  for (const padrao of ['**/.env', '**/.env.*', '!**/.env.example', 'dados', '**/*.pem', '**/*.key'])
    assert.ok(linhas.includes(padrao), `falta ${padrao} no .dockerignore`);
  // O back-end tem contexto próprio (deploy e Vercel): o .dockerignore da raiz não vale lá.
  const back = ler('backend/.dockerignore').split('\n').map((l) => l.trim());
  for (const padrao of ['.env', '.env.*', '!.env.example', '*.env', '*.pem', '*.key'])
    assert.ok(back.includes(padrao), `falta ${padrao} no backend/.dockerignore`);
});

test('vercelignore: deploy pela CLI não sobe ambiente nem dado pessoal', () => {
  const linhas = ler('.vercelignore').split('\n').map((l) => l.trim());
  for (const padrao of ['.env', '.env.*', '!.env.example', '**/.env', '**/.env.*', '!**/.env.example', 'dados/'])
    assert.ok(linhas.includes(padrao), `falta ${padrao} no .vercelignore`);
});
