// rank/starlight + trending check 14:17
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const keyFile = path.join(home, 'workspace', 'make-fun', '.makefun-api-key.json');
const outDir = path.join(home, 'workspace', 'make-fun', '2026-12-05');
const key = JSON.parse(fs.readFileSync(keyFile, 'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const get = async (url, file, headers=H) => {
  try {
    const r = await fetch(url, { headers });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const res = [];
res.push(await get('https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/rounds', 'rounds-space-exploration-1417.json'));
res.push(await get('https://make.fun/api/submissions/01a24435-c020-7114-a247-576dec44cd31/status', 'substatus-starlight-1417.json'));
res.push(await get('https://make.fun/?tab=trending#all-bounties', 'trending-1417.html', { Accept: 'text/html' }));
console.log(JSON.stringify(res));
