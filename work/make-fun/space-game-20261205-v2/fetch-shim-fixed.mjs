// Fixed transport shim: the first shim stringified FormData bodies to
// "[object FormData]", so the server received an empty form (repo_url and
// commit_sha missing) even though the CLI appended them. This version
// serializes FormData to real multipart bytes and sets the matching
// boundary header. Route fetch through curl (egress proxy rejects Node
// fetch CONNECT but accepts curl). Sandbox-only, not part of the entry.
import { execFileSync } from 'node:child_process';

async function bodyToBuffer(body, headers) {
  if (body == null) return null;
  if (typeof body === 'string') return Buffer.from(body);
  if (body instanceof Uint8Array) return Buffer.from(body);
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    const res = new Response(body);
    const ct = res.headers.get('content-type');
    if (ct) headers.set('content-type', ct);
    return Buffer.from(await res.arrayBuffer());
  }
  if (typeof Blob !== 'undefined' && body instanceof Blob) {
    return Buffer.from(await body.arrayBuffer());
  }
  if (body && typeof body.getReader === 'function') {
    const reader = body.getReader();
    const chunks = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(Buffer.from(value));
    }
    return Buffer.concat(chunks);
  }
  return Buffer.from(String(body));
}

globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  const method = (init.method || (typeof input !== 'string' && input.method) || 'GET').toUpperCase();
  const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined));
  const body = init.body ?? (typeof input !== 'string' ? input.body : undefined);
  const buf = await bodyToBuffer(body, headers);
  const args = ['-sS', '-m', '120', '-X', method, url, '-w', '\n__STATUS__:%{http_code}'];
  for (const [k, v] of headers) {
    if (k.toLowerCase() === 'host' || k.toLowerCase() === 'content-length') continue;
    args.push('-H', `${k}: ${v}`);
  }
  if (buf != null) args.push('--data-binary', '@-');
  try {
    const out = execFileSync('curl', args, { input: buf ?? undefined, maxBuffer: 64 * 1024 * 1024 });
    const text = out.toString('utf8');
    const marker = '\n__STATUS__:';
    const idx = text.lastIndexOf(marker);
    const status = idx >= 0 ? Number(text.slice(idx + marker.length).trim()) : 200;
    const payload = idx >= 0 ? text.slice(0, idx) : text;
    return new Response(payload, { status, headers: { 'content-type': 'application/json' } });
  } catch (e) {
    const stderr = e.stderr ? e.stderr.toString() : '';
    throw new Error(`curl fetch failed for ${url}: ${stderr.slice(0, 300) || e.message}`);
  }
};
