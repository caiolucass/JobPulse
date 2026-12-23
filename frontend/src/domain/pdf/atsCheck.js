// Conferência ATS do currículo em Markdown, sem IA: o que um sistema de
// triagem precisa achar no texto. Não inventa nem corrige fato — aponta a
// lacuna para a pessoa decidir. A forma do PDF (coluna única, texto de
// verdade, metadados) é garantida por quem gera; aqui é o conteúdo.
import { readResume } from '../offline/resumeStructure.js';
import { parseResumeBlocks } from './resumeText.js';

const MIN_CHARS = 300;
const STANDARD_KINDS = ['summary', 'skills', 'experience', 'education', 'certifications', 'languages', 'contact'];

/**
 * { aprovado, problemas, avisos } em pt-BR simples.
 * Problema = o ATS provavelmente não lê ou não acha. Aviso = vale conferir.
 */
export function checkResumeAts(markdown) {
  const text = String(markdown ?? '');
  const problemas = [];
  const avisos = [];
  const resume = readResume(text);
  const blocks = parseResumeBlocks(text);

  if (!blocks.some((block) => block.kind === 'name') || !resume.name)
    problemas.push('Falta o nome como título principal (# Nome) no começo.');
  if (!resume.contact.length)
    problemas.push(
      'Não achei contato em texto puro (e-mail, telefone, LinkedIn ou GitHub). O ATS procura isso no corpo do currículo.',
    );
  else if (!resume.contact.some((item) => item.includes('@')))
    avisos.push('Achei contato, mas nenhum e-mail. A maioria dos sistemas de triagem pede e-mail.');

  const kinds = new Set(resume.sections.map((section) => section.kind));
  const standard = STANDARD_KINDS.filter((kind) => kinds.has(kind));
  if (!kinds.has('experience'))
    problemas.push('Não achei a seção de experiência com título padrão (## Experiência profissional).');
  if (standard.length < 3)
    problemas.push(
      'Poucas seções com título padrão. Use títulos como Resumo profissional, Competências técnicas, Experiência profissional e Formação acadêmica.',
    );
  for (const section of resume.sections)
    if (section.kind === 'other')
      avisos.push(`A seção "${section.title}" tem título fora do padrão; o sistema de triagem pode não reconhecê-la.`);

  if (/^\|.*\|$/m.test(text) || /^\|[\s:|-]+\|$/m.test(text))
    avisos.push('Tem tabela no texto. No PDF ela vira linhas de texto, mas conferir a ordem vale a pena.');
  if (/!\[[^\]]*\]\(/.test(text))
    avisos.push('Tem imagem no texto. O sistema de triagem não lê imagem; só o texto alternativo entra.');
  if (/<\/?[a-zA-Z][^>]*>/.test(text.replace(/<https?:\/\/[^>]+>/g, '')))
    avisos.push('Tem HTML no texto. Ele sai no PDF, mantendo as palavras.');
  if (blocks.map((block) => block.text).join(' ').length < MIN_CHARS)
    problemas.push('O currículo está muito curto para o sistema de triagem ler com confiança.');

  return { aprovado: problemas.length === 0, problemas, avisos };
}
