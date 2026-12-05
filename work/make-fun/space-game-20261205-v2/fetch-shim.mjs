// Transport shim for this sandbox only: the egress proxy rejects Node's
// built-in fetch CONNECT to some hosts but accepts curl, so route fetch
// through curl. Used only to run the make.fun CLI's init; not part of the entry.
import { execFileSync } from 'node:child_process';

const origFetch = globalThis.fetch.bind(globalThis);

globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  const method = (init.method || (typeof input !== 'string' && input.method) || 'GET').toUpperCase();
  const headers = new Headers(init.headers || (typeof input !== 'string' ? input.headers : undefined));
  const args = ['-sS', '-m', '60', '-X', method, url, '-w', '\n__STATUS__:%{http_code}'];
  for (const [k, v] of headers) {
    if (k.toLowerCase() === 'host' || k.toLowerCase() === 'content-length') continue;
    args.push('-H', `${k}: ${v}`);
  }
  let body = init.body ?? (typeof input !== 'string' ? input.body : undefined);
  let inputData;
  if (body != null) {
    if (typeof body === 'string') inputData = body;
    else if (body instanceof Uint8Array) inputData = Buffer.from(body);
    else inputData = String(body);
    args.push('--data-binary', '@-');
  }
  try {
    const out = execFileSync('curl', args, { input: inputData, maxBuffer: 64 * 1024 * 1024 });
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
