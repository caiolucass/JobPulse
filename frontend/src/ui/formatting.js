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

export function formatDateTime(text) {
  const date = new Date(text);
  if (isNaN(date)) return '';
  return date.toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export const formatScore = (score) => score.toFixed(1).replace('.', ',');
export const joinParts = (...parts) => parts.filter(Boolean).join(' · ');
