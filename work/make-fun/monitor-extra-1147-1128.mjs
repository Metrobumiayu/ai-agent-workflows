// extra checks 2026-11-28 11:47 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const outDir = path.join(home,'workspace','make-fun','2026-11-28');
const stamp='1147';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const jobs = [];
for (const s of ['desk-pvsnp-20261127','make-minecraft-01','make-the-ai-judge-feel-thankful-20261127-1600','u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363','best-flight-game-20261126-0057']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}`, `20261128-${stamp}-extra-detail-${s}.json`));
}
for (const s of ['desk-pvsnp-20261127','best-flight-game-20261126-0057','make-the-ai-judge-feel-thankful-20261127-1600','u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}/results`, `20261128-${stamp}-extra-results-${s}.json`));
}
for (const s of ['make-the-ai-judge-feel-thankful-20261127-1600','u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}/rounds`, `20261128-${stamp}-extra-rounds-${s}.json`));
}
// our live entries substatus (full IDs from state)
for (const [name,id] of [['chess-v4','01a1eb9c-fa66-7142-9a92-53b5f81e0332'],['thankful','01a219fc-30bc-72d7-a094-42503c439f1e'],['shino-v2','01a215fb-ef8a-75ad-8642-7088e7ceb574']]) {
  jobs.push(get(`https://make.fun/api/submissions/${id}/status`, `20261128-${stamp}-extra-substatus-${name}.json`));
}
const results = await Promise.all(jobs);
console.log(JSON.stringify(results, null, 1));
