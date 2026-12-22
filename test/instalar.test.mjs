import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { copiarSeFaltar } from '../instalar.mjs';

test('instalar: cria o que falta e nunca sobrescreve o que é da pessoa', () => {
  const p = mkdtempSync(join(tmpdir(), 'in-')), de = join(p, 'modelo'), para = join(p, 'a', 'b.md');
  writeFileSync(de, 'novo');
  assert.equal(copiarSeFaltar(de, para), true);
  writeFileSync(para, 'meu');
  assert.equal(copiarSeFaltar(de, para), false);
  assert.equal(readFileSync(para, 'utf8'), 'meu');
});
