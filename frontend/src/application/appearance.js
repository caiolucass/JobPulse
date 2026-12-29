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

/** O mesmo desenho de public/icons/icon.svg, em PNG: selo roxo, P branco
 * de Pulse cortado pela linha verde do pulso. */
export function drawAppIcon() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d');
  context.fillStyle = '#7c3aed';
  context.beginPath();
  context.roundRect(12, 12, 232, 232, 52);
  context.fill();
  context.fillStyle = '#fff';
  context.beginPath();
  context.moveTo(88, 196);
  context.lineTo(88, 60);
  context.lineTo(136, 60);
  context.arc(136, 102, 42, -Math.PI / 2, Math.PI / 2);
  context.lineTo(124, 144);
  context.lineTo(124, 196);
  context.closePath();
  context.moveTo(124, 88);
  context.lineTo(140, 88);
  context.arc(140, 102, 14, -Math.PI / 2, Math.PI / 2);
  context.lineTo(124, 116);
  context.closePath();
  context.fill('evenodd');
  const pulse = () => {
    context.beginPath();
    context.moveTo(27, 139);
    context.lineTo(96, 139);
    context.lineTo(117, 80);
    context.lineTo(139, 192);
    context.lineTo(157, 139);
    context.lineTo(224, 139);
    context.stroke();
  };
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = '#7c3aed'; // halo: o pulso corta o P
  context.lineWidth = 34;
  pulse();
  context.strokeStyle = '#5cebae';
  context.lineWidth = 17;
  pulse();
  return canvas.toDataURL('image/png');
}
