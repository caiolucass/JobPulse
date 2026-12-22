// Trusted Types: só arquivos deste site podem virar script ou worker, mesmo que algo consiga injetar texto na página.
// Dentro do Claude quem manda na política é o Claude.
if (!window.claude?.use) try { window.trustedTypes?.createPolicy('default', { createScriptURL: (u) => { if (new URL(u, location.href).origin !== location.origin) throw new TypeError('origem recusada'); return u; } }); } catch { /* já existe */ }
