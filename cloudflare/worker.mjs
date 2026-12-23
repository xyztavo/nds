// NDS Web — Cloudflare Worker
// Serve os assets estáticos (ASSETS) com headers COOP/COEP para habilitar
// SharedArrayBuffer + core melonDS com threads, faz fallback de rotas
// /nome-do-jogo para o index.html (SPA) e remonta ROMs grandes divididas em
// partes pelo deploy.mjs.

const SECURITY_HEADERS = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
  'Cross-Origin-Resource-Policy': 'same-origin',
};

async function serveChunkedRom(request, env, url, pathname) {
  const manifestUrl = new URL(`${pathname}.parts.json`, url);
  const manifestResponse = await env.ASSETS.fetch(
    new Request(manifestUrl.toString(), { method: 'GET' })
  );
  if (!manifestResponse.ok) return null;

  let manifest;
  try {
    manifest = await manifestResponse.json();
  } catch (error) {
    return null;
  }
  const parts = Array.isArray(manifest.parts) ? manifest.parts : [];
  if (!parts.length) return null;

  const headers = new Headers();
  headers.set('Content-Type', 'application/octet-stream');
  headers.set('Content-Length', String(manifest.size));
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }

  // Suporte básico a Range (ex.: retomada de download pelo navegador).
  let start = 0;
  let end = Number(manifest.size) - 1;
  const rangeHeader = request.headers.get('Range');
  if (rangeHeader) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      if (match[1]) start = Number(match[1]);
      if (match[2]) end = Math.min(Number(match[2]), end);
      if (!match[1] && match[2]) {
        start = Math.max(0, Number(manifest.size) - Number(match[2]));
        end = Number(manifest.size) - 1;
      }
      if (!Number.isFinite(start) || start < 0 || start > end) {
        headers.set('Content-Range', `bytes */${manifest.size}`);
        return new Response(null, { status: 416, headers });
      }
      headers.set('Content-Range', `bytes ${start}-${end}/${manifest.size}`);
      headers.set('Content-Length', String(end - start + 1));
    }
  }

  const partSize = Number(manifest.partSize) || 0;
  let partIndex = partSize > 0 ? Math.floor(start / partSize) : 0;
  let skipInPart = partSize > 0 ? start % partSize : 0;
  let remaining = end - start + 1;
  let reader = null;

  const stream = new ReadableStream({
    async pull(controller) {
      try {
        while (remaining > 0) {
          if (!reader) {
            if (partIndex >= parts.length) {
              controller.close();
              return;
            }
            const partUrl = new URL(
              '/' + String(parts[partIndex]).replace(/^\/+/, ''),
              url.origin
            );
            const partResponse = await env.ASSETS.fetch(
              new Request(partUrl.toString(), { method: 'GET' })
            );
            if (!partResponse.ok || !partResponse.body) {
              controller.error(new Error(`Parte ausente: ${parts[partIndex]}`));
              return;
            }
            reader = partResponse.body.getReader();
            partIndex += 1;
          }

          const { done, value } = await reader.read();
          if (done) {
            reader = null;
            continue;
          }

          let chunk = value;
          if (skipInPart > 0) {
            if (skipInPart >= chunk.byteLength) {
              skipInPart -= chunk.byteLength;
              continue;
            }
            chunk = chunk.subarray(skipInPart);
            skipInPart = 0;
          }
          if (chunk.byteLength > remaining) {
            chunk = chunk.subarray(0, remaining);
          }
          remaining -= chunk.byteLength;
          controller.enqueue(chunk);
          if (remaining <= 0) {
            controller.close();
            if (reader) {
              const activeReader = reader;
              reader = null;
              activeReader.cancel().catch(() => {});
            }
          }
          return;
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason) {
      if (reader) {
        const activeReader = reader;
        reader = null;
        activeReader.cancel(reason).catch(() => {});
      }
    },
  });

  return new Response(stream, {
    status: rangeHeader ? 206 : 200,
    headers,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    let response = await env.ASSETS.fetch(request);

    if (
      response.status === 404 &&
      url.pathname.toLowerCase().endsWith('.nds') &&
      (request.method === 'GET' || request.method === 'HEAD')
    ) {
      const chunked = await serveChunkedRom(request, env, url, url.pathname);
      if (chunked) response = chunked;
    }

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
