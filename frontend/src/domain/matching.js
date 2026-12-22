// O quanto uma vaga combina com a pessoa. Mesma regra de JobMatcher, no back-end.
import catalog from './technologies.json' with { type: 'json' };

/** De { nome: expressão } para uma função que diz quais nomes um texto cita. */
export function createFinder(expressions) {
  // As bordas evitam "Java" em "JavaScript" e "Go" em "Google".
  const patterns = Object.entries(expressions).map(([name, expression]) => [
    name,
    new RegExp('(?<![\\p{L}\\p{N}_])(?:' + expression + ')(?![\\p{L}\\p{N}_])', 'iu'),
  ]);
  return (content) => patterns.filter(([, pattern]) => pattern.test(content || '')).map(([name]) => name);
}

export const findTechnologies = createFinder(catalog.technologies);

export function matchJob(job, known, minimum = 3) {
  const all = findTechnologies(`${job.cargo} ${job.descricao || ''}`);
  const common = all.filter((technology) => known.includes(technology));
  const languages = findTechnologies(job.cargo).filter((technology) => catalog.languages.includes(technology));
  const foreignLanguage = languages.some((language) => known.includes(language)) ? '' : (languages[0] ?? '');
  return { all, common, foreignLanguage, isMatch: !foreignLanguage && common.length >= minimum };
}

/** 1.234 e 1234 são o mesmo número. */
const numbersIn = (content) =>
  new Set((String(content).match(/\d+(?:[.,]\d+)*%?/g) || []).map((n) => n.replace(/[.,](?=\d{3}(?!\d))/g, '')));

/** Números e tecnologias do currículo gerado que não existem no currículo base. */
export function findUnsupportedClaims(resume, baseResume) {
  const baseNumbers = numbersIn(baseResume);
  const baseTechnologies = findTechnologies(baseResume);
  return [
    ...[...numbersIn(resume)].filter((n) => !baseNumbers.has(n)).map((n) => 'número ' + n),
    ...findTechnologies(resume).filter((technology) => !baseTechnologies.includes(technology)),
  ];
}
