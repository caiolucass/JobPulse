// Idioma da interface: PT-BR é o padrão e a fonte dos textos; EN traduz pela chave.
// Só texto do app passa por aqui. Dado da pessoa, vaga e texto gerado nunca são traduzidos.
import { EN } from './locales/en.js';
import { getState } from './store.js';

export const getLanguage = () => (getState().preferences.language === 'en' ? 'en' : 'pt-BR');
export const isEnglish = () => getLanguage() === 'en';

/** t('Vagas') / t('Olá, {name}', { name }). Sem tradução, mostra o PT-BR. */
export function t(text, values) {
  const translated = isEnglish() ? (EN[text] ?? text) : text;
  if (!values) return translated;
  return translated.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
}
