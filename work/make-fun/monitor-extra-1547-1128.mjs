// extra checks 2026-11-28 15:47 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const outDir = path.join(home,'workspace','make-fun','2026-11-28');
const stamp='1547';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const jobs = [];
for (const s of ['best-flight-game-20261126-0057','make-the-ai-judge-feel-thankful-20261127-1600','u-puan-the-word-you-d-delete-from-the-dictionary-9e774bc2','u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}`, `20261128-${stamp}-extra-competitions-${s}.json`));
}
jobs.push(get(`https://make.fun/api/competitions/u-puan-the-word-you-d-delete-from-the-dictionary-9e774bc2/results`, `20261128-${stamp}-extra-competitions-u-puan-the-word-you-d-delete-from-the-dictionary-9e774bc2-results.json`));
jobs.push(get(`https://make.fun/api/competitions/u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363/rounds`, `20261128-${stamp}-extra-competitions-u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363-rounds.json`));
for (const id of ['01a219fc-30bc-72d7-a094-42503c439f1e','01a215fb-ef8a-75ad-8642-7088e7ceb574','01a1eb9c-fa66-7142-9a92-53b5f81e0332']) {
  jobs.push(get(`https://make.fun/api/submissions/${id}/status`, `20261128-${stamp}-extra-submissions-${id}-status.json`));
}
jobs.push(get(`https://make.fun/api/competitions/u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2`, `20261128-${stamp}-detail-melody.json`));
jobs.push(get(`https://make.fun/api/competitions/make-minecraft-01`, `20261128-${stamp}-detail-minecraft.json`));
const results = await Promise.all(jobs);
console.log(JSON.stringify(results, null, 1));
