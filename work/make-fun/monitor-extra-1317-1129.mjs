// extra checks 2026-11-29 13:17 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const outDir = path.join(home,'workspace','make-fun','2026-11-29');
const stamp='1317';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const jobs = [];
for (const s of ['news-image-20261127','turkey-run-game-01','black-friday-deal-finder-01','u-steady-ibis-48-6610-the-worst-line-an-ai-could-say-2ae5e90f','diff-speed-01-run-20261126','boost-x-daily-20261129-0000']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}/results`, `${stamp}-results-${s}.json`));
}
for (const s of ['post-x-nine-seconds-before-the-20261129-0600']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}`, `${stamp}-detail-${s}.json`));
  jobs.push(get(`https://make.fun/api/competitions/${s}/requirements`, `${stamp}-req-${s}.json`));
}
for (const id of ['01a1eb9c-fa66-7142-9a92-53b5f81e0332','01a215fb-ef8a-75ad-8642-7088e7ceb574','01a219fc-30bc-72d7-a094-42503c439f1e']) {
  jobs.push(get(`https://make.fun/api/submissions/${id}/status`, `${stamp}-substatus-${id}.json`));
}
const results = await Promise.all(jobs);
console.log(JSON.stringify(results, null, 1));
