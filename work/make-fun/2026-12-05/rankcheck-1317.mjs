// makefun entry #33 rank check 2026-12-05 13:15 WIB — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const keyFile = path.join(home, 'workspace', 'make-fun', '.makefun-api-key.json');
const outDir = path.join(home, 'workspace', 'make-fun', '2026-12-05');
const key = JSON.parse(fs.readFileSync(keyFile, 'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const slug = 'best-space-exploration-game-20261204-1200';
const id = '01a24435-c020-7114-a247-576dec44cd31';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0, 120) }; }
};
const res = [];
res.push(await get(`https://make.fun/api/competitions/${slug}/rounds`, 'rankcheck-1317-rounds.json'));
res.push(await get(`https://make.fun/api/competitions/${slug}/rounds/board`, 'rankcheck-1317-board.json'));
res.push(await get(`https://make.fun/api/competitions/${slug}`, 'rankcheck-1317-detail.json'));
res.push(await get(`https://make.fun/api/competitions/${slug}/leaderboard`, 'rankcheck-1317-leaderboard.json'));
res.push(await get(`https://make.fun/api/submissions/${id}/status`, 'rankcheck-1317-substatus.json'));
res.push(await get('https://make.fun/api/me', 'rankcheck-1317-me.json'));
console.log(JSON.stringify(res, null, 1));
