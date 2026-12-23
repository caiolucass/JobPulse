// Cores, tamanho do texto, movimento e ícone do app instalado.
import { writePreferences } from '../infrastructure/preferences.js';
import { getState, setState } from './store.js';

export function applyPreferences() {
  const { theme, textSize, motion, language } = getState().preferences;
  Object.assign(document.documentElement.dataset, { tema: theme, texto: textSize, movimento: motion });
  document.documentElement.lang = language === 'en' ? 'en' : 'pt-BR';
}

export function changePreference(field, value) {
  const preferences = { ...getState().preferences, [field]: value };
  setState({ preferences });
  writePreferences(preferences);
  applyPreferences();
}

/** O mesmo desenho de public/icons/icon.svg, em PNG. */
export function drawAppIcon() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  const circle = (x, y, radius) => {
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
  };
  context.fillStyle = '#050308';
  context.beginPath();
  context.roundRect(12, 12, 232, 232, 52);
  context.fill();
  context.strokeStyle = '#8b5cf6';
  context.lineWidth = 16;
  context.lineCap = 'round';
  for (const radius of [34, 72]) {
    circle(128, 128, radius);
    context.stroke();
  }
  context.strokeStyle = '#4ade80';
  context.beginPath();
  context.moveTo(128, 128);
  context.lineTo(186, 70);
  context.stroke();
  context.fillStyle = '#4ade80';
  circle(186, 70, 20);
  context.fill();
  return canvas.toDataURL('image/png');
}
