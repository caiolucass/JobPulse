// Gera os PNGs do ícone no build, do mesmo desenho de public/icons/icon.svg:
// selo roxo, P branco de Pulse cortado pela linha verde do pulso (opção 5
// aprovada por Caio em 2026-12-28). Assim o binário não precisa ser
// versionado e o ícone instalável nunca fica com a cor antiga.
import { Buffer } from 'node:buffer';
import { deflateSync } from 'node:zlib';

const PURPLE = [124, 58, 237, 255];
const WHITE = [255, 255, 255, 255];
const GREEN = [74, 222, 128, 255];
const CLEAR = [0, 0, 0, 0];

const CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});

function crc32(buffer) {
  let value = 0xffffffff;
  for (const byte of buffer) value = CRC_TABLE[(value ^ byte) & 0xff] ^ (value >>> 8);
  return (value ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function encodePng(size, pixels) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bits por canal
  header[9] = 6; // RGBA
  const rows = [];
  for (let y = 0; y < size; y++) {
    rows.push(Buffer.from([0]), pixels.subarray(y * size * 4, (y + 1) * size * 4));
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const distanceToSegment = (x, y, x1, y1, x2, y2) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
};

function colorAt(x, y, fullBleed) {
  if (fullBleed) {
    // maskable/Apple recortam: desenho recolhido para a zona segura
    x = 128 + (x - 128) / 0.92;
    y = 128 + (y - 128) / 0.92;
  }
  const inside = fullBleed
    ? true
    : x >= 12 &&
      x <= 244 &&
      y >= 12 &&
      y <= 244 &&
      ((x >= 64 && x <= 192) ||
        (y >= 64 && y <= 192) ||
        Math.hypot(x - (x < 128 ? 64 : 192), y - (y < 128 ? 64 : 192)) <= 52);
  if (!inside) return CLEAR;
  const pulse = [
    [27, 139],
    [96, 139],
    [117, 80],
    [139, 192],
    [157, 139],
    [224, 139],
  ];
  let pulseDistance = Infinity;
  for (let i = 0; i + 1 < pulse.length; i++) {
    pulseDistance = Math.min(pulseDistance, distanceToSegment(x, y, ...pulse[i], ...pulse[i + 1]));
  }
  if (pulseDistance <= 8.5) return GREEN;
  if (pulseDistance <= 17) return PURPLE; // halo roxo: o pulso corta o P
  // P de Pulse: haste mais a barriga, com o vão vazado
  const stem = x >= 88 && x <= 124 && y >= 60 && y <= 196;
  const bowl = (x >= 88 && x <= 136 && y >= 60 && y <= 144) || Math.hypot(x - 136, y - 102) <= 42;
  const counter = (x >= 124 && x <= 140 && y >= 88 && y <= 116) || Math.hypot(x - 140, y - 102) <= 14;
  if ((stem || bowl) && !counter) return WHITE;
  return PURPLE;
}

/** PNG quadrado do ícone; `fullBleed` é para maskable e Apple, que recortam. */
export function appIconPng(size, fullBleed = false) {
  const pixels = Buffer.alloc(size * size * 4);
  const samples = 3;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const total = [0, 0, 0, 0];
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const color = colorAt(
            ((x + (sx + 0.5) / samples) / size) * 256,
            ((y + (sy + 0.5) / samples) / size) * 256,
            fullBleed,
          );
          for (let channel = 0; channel < 4; channel++) total[channel] += color[channel];
        }
      }
      const offset = (y * size + x) * 4;
      for (let channel = 0; channel < 4; channel++) {
        pixels[offset + channel] = Math.round(total[channel] / (samples * samples));
      }
    }
  }
  return encodePng(size, pixels);
}
