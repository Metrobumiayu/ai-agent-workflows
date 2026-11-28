// extra fetches 2026-11-28 20:17 WIB — reads API key from file, never prints it.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const keyFile = path.join(home, 'workspace', 'make-fun', '.makefun-api-key.json');
const outDir = path.join(home, 'workspace', 'make-fun', '2026-11-28');
const key = JSON.parse(fs.readFileSync(keyFile, 'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const stamp = '2017';
const jobs = [];
const get = async (url, headers, file) => {
  try {
    const r = await fetch(url, { headers });
    const t = await r.text();
    fs.writeFileSync(path.join(outDir, file), t);
    return { file, status: r.status, bytes: t.length };
  } catch (e) { return { file, status: 'ERR', error: String(e).slice(0, 120) }; }
};
const pairs = [
  ['u-pangg7-the-best-meal-you-ever-had-a3ac0f85', 'best-meal'],
  ['make-the-ai-judge-feel-thankful-20261127-1600', 'thankful'],
  ['u-shino-make-the-ai-judge-feel-nostalgic-a-childhood-625d3363', 'shino'],
  ['best-flight-game-20261126-0057', 'flight'],
  ['desk-pvsnp-20261127', 'desk'],
  ['make-minecraft-01', 'minecraft'],
  ['u-akun-cuan-melody-in-frame-show-your-symphony-de85daa2', 'melody'],
  ['token-radar-01', 'token-radar'],
  ['news-image-20261127', 'news27'],
  ['news-image-20261128', 'news28'],
];
for (const [slug, tag] of pairs) {
  jobs.push(get(`https://make.fun/api/competitions/${slug}`, H, `${stamp}-extra-competitions-${tag}.json`));
  jobs.push(get(`https://make.fun/api/competitions/${slug}/results`, H, `${stamp}-extra-competitions-${tag}-results.json`));
}
jobs.push(get('https://make.fun/api/competitions/make-the-ai-judge-feel-thankful-20261127-1600/rounds', H, `${stamp}-extra-thankful-rounds.json`));
jobs.push(get('https://make.fun/api/submissions/01a219fc-30bc-72d7-a094-42503c439f1e/status', H, `${stamp}-extra-thankful-substatus.json`));
jobs.push(get('https://make.fun/api/submissions/01a215fb-ef8a-75ad-8642-7088e7ceb574/status', H, `${stamp}-extra-shino-substatus.json`));
jobs.push(get('https://make.fun/api/submissions/01a1eb9c-fa66-7142-9a92-53b5f81e0332/status', H, `${stamp}-extra-chess-substatus.json`));
const results = await Promise.all(jobs);
console.log(JSON.stringify(results, null, 1));
