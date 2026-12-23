// Os cabeçalhos de segurança do site precisam existir nos dois deploys: Vercel e servidor próprio (Nginx).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const nginx = readFileSync(new URL('../deploy/nginx/nginx.conf', import.meta.url), 'utf8');

test('nginx próprio não serve arquivo oculto ou de ambiente', () => {
  assert.ok(nginx.includes('location ~ /\\.(env|git)(/|$) { return 404; }'));
});
