// O que uma vaga pede, lido da descrição.

const OPTIONAL = /diferencia|desej[aá]ve|ser[aá] um plus|nice to have|b[oô]nus/i;
const REQUIRED = /obrigat[oó]ri|essencia|imprescind[ií]ve|must[ -]?have|\brequired\b|requisito m[ií]nimo/i;
const ALTERNATIVE_LIST = /\b(?:como|especialmente|preferencialmente|such as|like)\b:?(.+)$/i;
// "Não exigimos Kafka" e "Kafka não é necessário" não são requisito: são o
// contrário. Sem isto, a análise punia a pessoa pelo que a vaga dispensou.
const NEGATED_BEFORE =
  /\b(n[ãa]o|sem|dispens[aá]ve\w*|no|not|without)\b[^,;]{0,40}\b(exig\w*|necess[aá]ri\w*|precis\w*|requer\w*|pedimos|obrigat[oó]ri\w*|experi[êe]ncia pr[eé]via|required|requirement)\b/i;
const NEGATED_AFTER =
  /\b(n[ãa]o [eé]|isn'?t|is not|not)\b[^,;]{0,20}\b(necess[aá]ri\w*|obrigat[oó]ri\w*|requisito|required|a requirement)\b/i;

export const shorten = (text, max) => (text.length > max ? text.slice(0, max - 1).trimEnd() + '…' : text);
export const sentencesOf = (text) => text.split(/\n|(?<=[.;!?])\s+|•/).filter((sentence) => sentence.trim());

/** A parte da frase que fala deste nome: "Não exigimos Kafka, mas Java é obrigatório" tem duas. */
function clauseOf(sentence, name, find) {
  const clauses = sentence.split(/[,;]|\bmas\b|\bpor[eé]m\b|\bbut\b/i);
  return clauses.find((clause) => find(clause).includes(name)) ?? sentence;
}

const isNegated = (clause) => NEGATED_BEFORE.test(clause) || NEGATED_AFTER.test(clause);

/** "ferramentas como Datadog, Grafana ou Kibana": basta uma, então contam como um requisito só. */
function findAlternatives(sentence, find) {
  const list = ALTERNATIVE_LIST.exec(sentence)?.[1] ?? sentence;
  return /\b(ou|or)\b/i.test(list) ? find(list) : [];
}

/** [{ options, isOptional, isRequired }]: find diz quais dos nomes conhecidos um texto cita. */
export function groupRequirements(names, sentences, find) {
  const groups = [];
  const seen = new Set();
  for (const name of names) {
    if (seen.has(name)) continue;
    // A frase que qualifica o requisito (obrigatório, diferencial, negado)
    // vale mais que a primeira menção solta, como o cargo no título.
    const mentions = sentences.filter((text) => find(text).includes(name));
    const marked = mentions.filter((text) => {
      const clause = clauseOf(text, name, find);
      return REQUIRED.test(clause) || OPTIONAL.test(clause) || isNegated(clause);
    });
    const sentence = marked.at(-1) ?? mentions[0] ?? '';
    const clause = clauseOf(sentence, name, find);
    // Requisito negado sai da conta, mas o nome fica marcado para não
    // reaparecer por outra frase solta da mesma descrição.
    seen.add(name);
    if (isNegated(clause)) continue;
    const alternatives = findAlternatives(sentence, find).filter(
      (option) => !isNegated(clauseOf(sentence, option, find)),
    );
    const options = alternatives.includes(name)
      ? alternatives.filter((option) => option === name || !seen.has(option))
      : [name];
    options.forEach((option) => seen.add(option));
    const isOptional = OPTIONAL.test(clause);
    groups.push({ options, isOptional, isRequired: !isOptional && REQUIRED.test(clause) });
  }
  return groups;
}
