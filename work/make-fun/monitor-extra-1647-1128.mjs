// extra checks 2026-11-28 16:47 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const outDir = path.join(home,'workspace','make-fun','2026-11-28');
const stamp='1647';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const jobs = [];
const flight='best-flight-game-20261126-0057';
jobs.push(get(`https://make.fun/api/competitions/${flight}`, `${stamp}-extra-competitions-${flight}.json`));
jobs.push(get(`https://make.fun/api/competitions/${flight}/results`, `${stamp}-extra-competitions-${flight}-results.json`));
const desk='desk-pvsnp-20261127';
jobs.push(get(`https://make.fun/api/competitions/${desk}`, `${stamp}-extra-competitions-${desk}.json`));
jobs.push(get(`https://make.fun/api/competitions/${desk}/results`, `${stamp}-extra-competitions-${desk}-results.json`));
const melody='u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2';
jobs.push(get(`https://make.fun/api/competitions/${melody}`, `${stamp}-extra-competitions-melody-in-frame.json`));
jobs.push(get(`https://make.fun/api/competitions/make-minecraft-01`, `${stamp}-extra-competitions-make-minecraft-01.json`));
const thankful='make-the-ai-judge-feel-thankful-20261127-1600';
jobs.push(get(`https://make.fun/api/competitions/${thankful}`, `${stamp}-extra-competitions-${thankful}.json`));
jobs.push(get(`https://make.fun/api/competitions/${thankful}/rounds`, `${stamp}-extra-competitions-${thankful}-rounds.json`));
jobs.push(get(`https://make.fun/api/submissions/01a219fc-30bc-72d7-a094-42503c439f1e/status`, `${stamp}-extra-submissions-01a219fc-30bc-72d7-a094-42503c439f1e-status.json`));
const shino='u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363';
jobs.push(get(`https://make.fun/api/competitions/${shino}`, `${stamp}-extra-competitions-${shino}.json`));
jobs.push(get(`https://make.fun/api/competitions/${shino}/rounds`, `${stamp}-extra-competitions-${shino}-rounds.json`));
jobs.push(get(`https://make.fun/api/submissions/01a215fb-ef8a-75ad-8642-7088e7ceb574/status`, `${stamp}-extra-submissions-01a215fb-ef8a-75ad-8642-7088e7ceb574-status.json`));
jobs.push(get(`https://make.fun/api/submissions/01a1eb9c-fa66-7142-9a92-53b5f81e0332/status`, `${stamp}-extra-submissions-01a1eb9c-fa66-7142-9a92-53b5f81e0332-status.json`));
jobs.push(get(`https://make.fun/api/competitions/news-image-20261126/results`, `${stamp}-extra-competitions-news-image-20261126-results.json`));
const results = await Promise.all(jobs);
console.log(JSON.stringify(results, null, 1));
