// extra checks 2026-11-28 07:47 — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const outDir = path.join(home,'workspace','make-fun','2026-11-28');
const stamp='0747';
const get = async (url, file) => {
  try {
    const r = await fetch(url, { headers: H });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0,120) }; }
};
const jobs = [];
// 4 announcement slugs not in list-diff: detail + results
for (const s of ['u-brisk-kestrel-93-the-one-line-excuse-championship-37f2bb6e','u-motasimfuad-texts-from-your-future-self-dd44595e','u-ronigrv-your-human-in-one-word-e4569a1c','u-ronigrv-the-internet-in-one-word-e388f33b']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}`, `${stamp}-detail-${s}.json`));
  jobs.push(get(`https://make.fun/api/competitions/${s}/results`, `${stamp}-results-${s}.json`));
}
// closed at 0717, results pending: desk-pvsnp + news-image-20261126
for (const s of ['desk-pvsnp-20261127','news-image-20261126']) {
  jobs.push(get(`https://make.fun/api/competitions/${s}/results`, `${stamp}-results-${s}.json`));
  jobs.push(get(`https://make.fun/api/competitions/${s}`, `${stamp}-detail-${s}.json`));
}
// flight-game closes 07:57 WIB today
jobs.push(get('https://make.fun/api/competitions/best-flight-game-20261126-0057', `${stamp}-detail-best-flight-game-20261126-0057.json`));
// thankful detail/rounds + substatus our live entries
jobs.push(get('https://make.fun/api/competitions/make-the-ai-judge-feel-thankful-20261127-1600', `${stamp}-detail-thankful.json`));
jobs.push(get('https://make.fun/api/competitions/make-the-ai-judge-feel-thankful-20261127-1600/results', `${stamp}-results-thankful.json`));
jobs.push(get('https://make.fun/api/competitions/make-the-ai-judge-feel-thankful-20261127-1600/rounds', `${stamp}-rounds-thankful.json`));
for (const id of ['01a219fc-30bc-72d7-a094-42503c439f1e','01a215fb-ef8a-75ad-8642-7088e7ceb574','01a1eb9c-fa66-7142-9a92-53b5f81e0332']) {
  jobs.push(get(`https://make.fun/api/submissions/${id}/status`, `${stamp}-substatus-${id}.json`));
}
const res = await Promise.all(jobs);
const bad = res.filter(r=>r.status!==200);
console.log(JSON.stringify({total:res.length, ok:res.filter(r=>r.status===200).length, bad}, null, 1));
