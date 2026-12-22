// Trusted Types: só arquivos deste site podem virar script ou worker, mesmo que algo consiga injetar texto na página.
// Dentro do Claude, quem manda na política é o Claude.
function sameOriginOnly(url) {
  if (new URL(url, location.href).origin !== location.origin) throw new TypeError('Origem recusada');
  return url;
}

if (!window.claude?.use) {
  try {
    window.trustedTypes?.createPolicy('default', { createScriptURL: sameOriginOnly });
  } catch {
    // a política já existe
  }
}
