// Instala o career-ops ao lado desta pasta e deixa o kit pronto.
// Pode rodar de novo sem medo: não sobrescreve arquivos seus.
import { spawnSync } from 'node:child_process';
import { constants, copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const VERSAO = 'career-ops-v2.0.0';
// O instalador do career-ops roda programas: só seguimos se o código baixado for exatamente este.
const COMMIT = '540be9dd85a55de85a0855c60cbfeefb35552bab';
const passo = (t) => console.log(`\n> ${t}`);
const parar = (t) => { console.error(`\nParei: ${t}`); process.exit(1); };
// No Windows npm é um .cmd e só abre pelo shell; os argumentos aqui são todos fixos.
const rodar = (cmd, args, cwd, shell = false) => spawnSync(cmd, args, { cwd, stdio: 'inherit', shell }).status === 0;

// Criação exclusiva: conferir antes e escrever depois abriria uma janela para
// trocarem o caminho no meio (alerta js/file-system-race). Se já existe, mantém.
export function copyIfMissing(de, para) {
  mkdirSync(dirname(para), { recursive: true });
  try {
    copyFileSync(de, para, constants.COPYFILE_EXCL);
    return true;
  } catch (erro) {
    if (erro.code === 'EEXIST') return false;
    throw erro;
  }
}

export function writeIfMissing(para, conteudo) {
  try {
    // O .env pode ganhar chave depois: nasce legível só pela pessoa (0600 onde o sistema respeita).
    writeFileSync(para, conteudo, { flag: 'wx', mode: 0o600 });
    return true;
  } catch (erro) {
    if (erro.code === 'EEXIST') return false;
    throw erro;
  }
}

function principal() {
  const [a, b] = process.versions.node.split('.').map(Number);
  if (a < 22 || (a === 22 && b < 19) || (a === 23 && b < 4)) parar(`o Node ${process.versions.node} é antigo. Instale o 22.19 ou mais novo: winget install OpenJS.NodeJS.LTS`);

  const home = resolve(AQUI, '..', 'career-ops');
  if (existsSync(join(home, 'AGENTS.md'))) passo(`career-ops já está em ${home}`);
  else {
    if (existsSync(home)) parar(`a pasta ${home} já existe e não é o career-ops. Renomeie e rode de novo.`);
    passo('Baixando o career-ops');
    if (!rodar('git', ['clone', '--depth', '1', '--branch', VERSAO, 'https://github.com/career-ops-hq/career-ops', home], AQUI)) parar('o git não conseguiu baixar. Confira a internet e se o git está instalado.');
    const baixado = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: home, encoding: 'utf8' }).stdout?.trim();
    if (baixado !== COMMIT) parar(`o career-ops baixado (${baixado}) não é a versão conferida. Não vou instalar as dependências dele.`);
  }
  if (!existsSync(join(home, 'node_modules', 'js-yaml'))) {
    passo('Instalando as dependências e o navegador que gera os PDFs (alguns minutos)');
    if (!rodar('npm', ['install', '--no-audit', '--no-fund'], home, process.platform === 'win32')) parar('o npm install falhou. A causa está logo acima.');
  }

  passo('Colocando os arquivos iniciais');
  // dados/ é só seu e fica fora do git. Sem ele, só os portais têm modelo.
  for (const [de, para] of [['cv.md', ['cv.md']], ['profile.yml', ['config', 'profile.yml']], ['portals.yml', ['portals.yml']], ['_profile.md', ['modes', '_profile.md']]]) {
    const origem = [join(AQUI, 'dados', de), join(AQUI, 'templates', de)].find(existsSync), nome = para.join('/');
    console.log(!origem ? `  falta criar: ${nome}` : copyIfMissing(origem, join(home, ...para)) ? `  criado: ${nome}` : `  mantido o seu: ${nome}`);
  }

  writeIfMissing(join(AQUI, '.env'), `CAREER_OPS_HOME=${home}\nRADAR_NOTA_MINIMA=4\nRADAR_DIAS=7\nRADAR_DESKTOP=1\n`);

  passo('Conferindo a instalação');
  const completo = rodar(process.execPath, ['kit/daily-scan.mjs', 'doctor'], AQUI);
  console.log(completo
    ? '\nPronto. No JobPulse instalado no computador, abra Ajustes e toque em Sincronizar.'
    : `\nFalta o seu perfil. Abra o Claude Code em ${home} e diga "quero começar": ele cria os arquivos conversando.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) principal();
