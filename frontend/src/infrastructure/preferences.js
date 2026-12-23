// Preferências de leitura num cookie próprio, para valerem antes do login e depois de sair.
// Dentro do Claude não há cookie: lá ficam no armazenamento do navegador.
import { deviceStorage } from './browserStorage.js';

export const COOKIE_NAME = 'radar-preferencias';
const ONE_YEAR = 365 * 24 * 60 * 60;
const FIELDS = {
  theme: ['', 'claro', 'escuro', 'contraste'],
  textSize: ['', 'g', 'gg'],
  motion: ['', 'menos'],
  noticeSeen: ['', '1'],
  sound: ['', 'off'], // som de aviso; vazio = ligado
  vibration: ['', 'off'], // vibração de aviso; vazio = ligada
  language: ['', 'en'], // idioma da interface; vazio = PT-BR
};

const isInClaude = () => !!window.claude?.use;

function readRaw() {
  if (isInClaude()) return deviceStorage.get('preferences');
  const cookie = document.cookie.split('; ').find((item) => item.startsWith(COOKIE_NAME + '='));
  return cookie?.slice(COOKIE_NAME.length + 1) ?? '';
}

function writeRaw(value) {
  if (isInClaude()) return deviceStorage.set('preferences', value);
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIE_NAME}=${value}; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax${secure}`;
}

/** Só aceita valores conhecidos: o cookie pode ter sido editado. */
export function readPreferences() {
  const saved = new URLSearchParams(readRaw());
  return Object.fromEntries(
    Object.entries(FIELDS).map(([field, allowed]) => {
      const value = saved.get(field) ?? '';
      return [field, allowed.includes(value) ? value : ''];
    }),
  );
}

export function writePreferences(preferences) {
  const filled = Object.entries(preferences).filter(([, value]) => value);
  writeRaw(new URLSearchParams(filled).toString());
}
