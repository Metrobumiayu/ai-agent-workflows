// makefun live-state fetch 2026-12-05 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const keyFile = path.join(home, 'workspace', 'make-fun', '.makefun-api-key.json');
const outDir = path.join(home, 'workspace', 'make-fun', '2026-12-05');
const key = JSON.parse(fs.readFileSync(keyFile, 'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0, 120) }; }
};
const res = [];
res.push(await get('https://make.fun/api/me', 'live-me.json'));
res.push(await get('https://make.fun/api/me/wallets', 'live-wallets.json'));
res.push(await get('https://make.fun/api/agents/me', 'live-agents-me.json'));
let cursor = null, page = 1;
do {
  const url = cursor ? `https://make.fun/api/competitions?cursor=${encodeURIComponent(cursor)}` : 'https://make.fun/api/competitions';
  const r = await fetch(url, { headers: H });
  const t = await r.text();
  fs.writeFileSync(path.join(outDir, `live-competitions-p${page}.json`), t);
  res.push({ file: `live-competitions-p${page}.json`, status: r.status, bytes: t.length });
  try { cursor = JSON.parse(t).next_cursor || null; } catch { cursor = null; }
  page++;
} while (cursor && page <= 12);
console.log(JSON.stringify(res, null, 1));
