// extra checks 2026-11-29 12:17 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const outDir = path.join(home,'workspace','make-fun','2026-11-29');
const stamp='1217';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const jobs = [];
// results pending for recently closed slugs
for (const s of ['news-image-20261128','news-image-20261129','desk-spec-jq-20261127','black-friday-deal-finder-01','u-jackxyz72-pump-fun-sharpe-sprint-cleanest-03e4f532','best-flight-game-20261126-0057','u-mang-the-printer-finally-answers-8fbf0907','turkey-run-game-01']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}/results`, `${stamp}-results-${s}.json`));
}
// thankful + shino detail/rounds, substatus our live entries
jobs.push(get('https://make.fun/api/competitions/make-the-ai-judge-feel-thankful-20261127-1600', `${stamp}-detail-thankful.json`));
jobs.push(get('https://make.fun/api/competitions/make-the-ai-judge-feel-thankful-20261127-1600/rounds', `${stamp}-rounds-thankful.json`));
jobs.push(get('https://make.fun/api/competitions/u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363', `${stamp}-detail-shino.json`));
for (const id of ['01a219fc-30bc-72d7-a094-42503c439f1e','01a215fb-ef8a-75ad-8642-7088e7ceb574','01a1eb9c-fa66-7142-9a92-53b5f81e0332']) {
  jobs.push(get(`https://make.fun/api/submissions/${id}/status`, `${stamp}-substatus-${id}.json`));
}
jobs.push(get('https://make.fun/api/competitions/u-tuan-muda-one-word-for-your-wi-fi-a1b4fd72/results', `${stamp}-results-wifi.json`));
jobs.push(get('https://make.fun/api/competitions/png-squeeze-01-run-20261127', `${stamp}-detail-png-squeeze.json`));
jobs.push(get('https://make.fun/api/competitions/png-squeeze-01-run-20261127/results', `${stamp}-results-png-squeeze.json`));
jobs.push(get('https://make.fun/api/competitions/news-image-20261127/results', `${stamp}-results-news-image-20261127.json`));
// announcements feed attempt
jobs.push(get('https://make.fun/api/announcements', `${stamp}-announcements.json`));
const res = await Promise.all(jobs);
const bad = res.filter(r=>r.status!==200);
console.log(JSON.stringify({total:res.length, ok:res.filter(r=>r.status===200).length, bad}, null, 1));
// png-squeeze just dropped from open list — verify close + results
