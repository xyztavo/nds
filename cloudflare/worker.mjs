// NDS Web — Cloudflare Worker
// Serve os assets estáticos (ASSETS) com headers COOP/COEP para habilitar
// SharedArrayBuffer + core melonDS com threads, e faz fallback de rotas
// /nome-do-jogo para o index.html (SPA).

const SECURITY_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    let response = await env.ASSETS.fetch(request);

    if (
      response.status === 404 &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      !/\.[a-z0-9]+$/i.test(url.pathname)
    ) {
      response = await env.ASSETS.fetch(new Request(new URL('/', url).toString(), request));
    }

    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      headers.set(key, value);
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  },
};
