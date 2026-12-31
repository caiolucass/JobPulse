import { getLanguage } from '../application/i18n.js';

const toDate = (text) => {
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)/.exec(text || '') || [];
  return year ? new Date(+year, month - 1, +day) : null;
};

export function formatDate(text) {
  const date = toDate(text);
  if (!date) return '';
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString(getLanguage(), {
    day: 'numeric',
    month: 'short',
    year: isThisYear ? undefined : 'numeric',
  });
}

const DAY = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 30;
const RELATIVE = {};
const relativeFormat = () => {
  const language = getLanguage();
  RELATIVE[language] ??= new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  return RELATIVE[language];
};

/** "hoje"/"today", "ontem"/"yesterday", "há 9 dias"/"9 days ago"; depois de um mês, a data. */
export function formatAge(text, now = new Date()) {
  const date = toDate(text);
  if (!date) return '';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((date - today) / DAY);
  return days <= 0 && days >= -RECENT_DAYS ? relativeFormat().format(days, 'day') : formatDate(text);
}

export function formatDateTime(text) {
  const date = new Date(text);
  if (isNaN(date)) return '';
  return date.toLocaleString(getLanguage(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Nota com uma casa: "8,5" em PT-BR, "8.5" em EN. */
export const formatScore = (score) => (getLanguage() === 'en' ? score.toFixed(1) : score.toFixed(1).replace('.', ','));
export const joinParts = (...parts) => parts.filter(Boolean).join(' · ');

const GREETINGS = {
  'pt-BR': ['Bom dia', 'Boa tarde', 'Boa noite'],
  en: ['Good morning', 'Good afternoon', 'Good evening'],
};

/** "Boa tarde, Caio" / "Good afternoon, Caio"; sem conta, só o cumprimento. */
export function formatGreeting(fullName = '', hour = new Date().getHours()) {
  const [morning, afternoon, evening] = GREETINGS[getLanguage()];
  const greeting = hour >= 5 && hour < 12 ? morning : hour >= 12 && hour < 18 ? afternoon : evening;
  const [firstName] = fullName.trim().split(/\s+/);
  return firstName ? `${greeting}, ${firstName}` : greeting;
}

/** Contador curto: o selo não cresce por cima do ícone e do menu ao lado. */
export const formatCount = (total) => (total > 99 ? '99+' : String(total));
