import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { copyIfMissing } from '../install.mjs';

test('instalar: cria o que falta e nunca sobrescreve o que é da pessoa', () => {
  const p = mkdtempSync(join(tmpdir(), 'in-')), de = join(p, 'modelo'), para = join(p, 'a', 'b.md');
  writeFileSync(de, 'novo');
  assert.equal(copyIfMissing(de, para), true);
  writeFileSync(para, 'meu');
  assert.equal(copyIfMissing(de, para), false);
  assert.equal(readFileSync(para, 'utf8'), 'meu');
});
