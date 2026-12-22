// O que uma vaga pede, lido da descrição.

const OPTIONAL = /diferencia|desej[aá]ve|ser[aá] um plus|nice to have|b[oô]nus/i;
const ALTERNATIVE_LIST = /\b(?:como|especialmente|preferencialmente|such as|like)\b:?(.+)$/i;

export const shorten = (text, max) => (text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text);
export const sentencesOf = (text) => text.split(/\n|(?<=[.;!?])\s+|•/).filter((sentence) => sentence.trim());

/** "ferramentas como Datadog, Grafana ou Kibana": basta uma, então contam como um requisito só. */
function findAlternatives(sentence, find) {
  const list = ALTERNATIVE_LIST.exec(sentence)?.[1] ?? sentence;
  return /\b(ou|or)\b/i.test(list) ? find(list) : [];
}

/** [{ options, isOptional }]: find diz quais dos nomes conhecidos um texto cita. */
export function groupRequirements(names, sentences, find) {
  const groups = [];
  const seen = new Set();
  for (const name of names) {
    if (seen.has(name)) continue;
    const sentence = sentences.find((text) => find(text).includes(name)) ?? '';
    const alternatives = findAlternatives(sentence, find);
    const options = alternatives.includes(name) ? alternatives.filter((option) => !seen.has(option)) : [name];
    options.forEach((option) => seen.add(option));
    groups.push({ options, isOptional: OPTIONAL.test(sentence) });
  }
  return groups;
}
