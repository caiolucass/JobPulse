import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { copyIfMissing, writeIfMissing } from '../install.mjs';

test('instalar: cria o que falta e nunca sobrescreve o que é da pessoa', () => {
  const p = mkdtempSync(join(tmpdir(), 'in-')), de = join(p, 'modelo'), para = join(p, 'a', 'b.md');
  writeFileSync(de, 'novo');
  assert.equal(copyIfMissing(de, para), true);
  writeFileSync(para, 'meu');
  assert.equal(copyIfMissing(de, para), false);
  assert.equal(readFileSync(para, 'utf8'), 'meu');
});

test('instalar: o .env nasce uma vez e o da pessoa fica intacto', () => {
  const p = mkdtempSync(join(tmpdir(), 'in-')), env = join(p, '.env');
  assert.equal(writeIfMissing(env, 'inicial\n'), true);
  if (process.platform !== 'win32') assert.equal(statSync(env).mode & 0o777, 0o600);
  writeFileSync(env, 'meu\n');
  assert.equal(writeIfMissing(env, 'outro\n'), false);
  assert.equal(readFileSync(env, 'utf8'), 'meu\n');
});
