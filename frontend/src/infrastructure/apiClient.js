// Única porta para o servidor. Toda falha vira { code }, que ui/messages.js sabe explicar.
const CSRF_COOKIE = /(?:^|; )XSRF-TOKEN=([^;]*)/;
const csrfToken = () => decodeURIComponent(CSRF_COOKIE.exec(document.cookie)?.[1] || '');

async function send(path, { method, body, timeout }) {
  const headers = {
    ...(method === 'GET' ? {} : { 'x-xsrf-token': csrfToken() }),
    ...(body === undefined ? {} : { 'content-type': 'application/json' }),
  };
  try {
    return await fetch('/api/' + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
      signal: AbortSignal.timeout(timeout),
    });
  } catch {
    throw { code: 'offline' };
  }
}

export async function requestApi(path, { method = 'GET', body, timeout = 60_000 } = {}) {
  // O cookie com o token some ao fechar o navegador; qualquer leitura o traz de volta.
  if (method !== 'GET' && !csrfToken()) await requestApi('me');
  const response = await send(path, { method, body, timeout });
  if (response.status === 204) return null;
  const isJson = /json/.test(response.headers.get('content-type') || '');
  const data = isJson ? await response.json().catch(() => null) : null;
  if (!response.ok || !data) throw { code: data?.error || 'server_unavailable' };
  return data;
}

/** Resposta em bytes (o PDF compilado no servidor), com o mesmo tratamento de erro. */
export async function requestApiBinary(path, { method = 'POST', body, timeout = 120_000 } = {}) {
  if (method !== 'GET' && !csrfToken()) await requestApi('me');
  const response = await send(path, { method, body, timeout });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw { code: data?.error || 'server_unavailable' };
  }
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Quem entrou e o que o servidor oferece.
 * null: esta cópia do app não tem servidor. { offline: true }: não deu para saber.
 */
export async function fetchMe() {
  try {
    const me = await requestApi('me', { timeout: 40_000 });
    return me.providers ? me : null;
  } catch (error) {
    return error.code === 'offline' ? { offline: true } : null;
  }
}
