import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
for (const s of ['token-radar-01','best-space-exploration-game-20261204-1200']) {
  const r = await fetch(`https://make.fun/api/competitions/${s}/leaderboard`, { headers: H });
  const t = await r.text();
  fs.writeFileSync(`lb-${s}.json`, t);
  console.log(s, r.status, t.length);
}
