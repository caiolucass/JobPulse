// Os cabeçalhos de segurança do site precisam existir nos dois deploys: Vercel e servidor próprio (Nginx).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
const nginx = readFileSync(new URL('../deploy/nginx/nginx.conf', import.meta.url), 'utf8');

test('nginx próprio manda os mesmos cabeçalhos de segurança da Vercel', () => {
  const site = vercel.services.frontend.headers.find((h) => h.source === '/(.*)');
  for (const { key } of site.headers) {
    assert.match(nginx, new RegExp(`add_header ${key} `), `falta ${key} no nginx.conf`);
  }
});
