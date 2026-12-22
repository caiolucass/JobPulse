const toDate = (text) => {
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)/.exec(text || '') || [];
  return year ? new Date(+year, month - 1, +day) : null;
};

export function formatDate(text) {
  const date = toDate(text);
  if (!date) return '';
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'short',
    year: isThisYear ? undefined : 'numeric',
  });
}

const DAY = 24 * 60 * 60 * 1000;
const RECENT_DAYS = 30;
const relative = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });

/** "hoje", "ontem", "há 9 dias"; depois de um mês, a data. */
export function formatAge(text, now = new Date()) {
  const date = toDate(text);
  if (!date) return '';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((date - today) / DAY);
  return days <= 0 && days >= -RECENT_DAYS ? relative.format(days, 'day') : formatDate(text);
}

export function formatDateTime(text) {
  const date = new Date(text);
  if (isNaN(date)) return '';
  return date.toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export const formatScore = (score) => score.toFixed(1).replace('.', ',');
export const joinParts = (...parts) => parts.filter(Boolean).join(' · ');

/** "Boa tarde, Caio"; sem conta, só o cumprimento. */
export function formatGreeting(fullName = '', hour = new Date().getHours()) {
  const greeting = hour >= 5 && hour < 12 ? 'Bom dia' : hour >= 12 && hour < 18 ? 'Boa tarde' : 'Boa noite';
  const [firstName] = fullName.trim().split(/\s+/);
  return firstName ? `${greeting}, ${firstName}` : greeting;
}
