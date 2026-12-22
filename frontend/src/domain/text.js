// Funções puras de texto e link.
export const nowIso = () => new Date().toISOString();
export const safeUrl = (u) => {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && !x.username && !x.password ? x.href : '';
  } catch {
    return '';
  }
};
export const slug = (t) =>
  String(t)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
export const hash = (u) => {
  let a = 5381,
    b = 52711;
  for (const c of u) {
    a = ((a * 33) ^ c.charCodeAt(0)) >>> 0;
    b = ((b * 31) ^ c.charCodeAt(0)) >>> 0;
  }
  return a.toString(36) + b.toString(36);
};
