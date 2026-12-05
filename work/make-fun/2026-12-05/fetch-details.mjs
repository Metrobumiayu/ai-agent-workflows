import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const home = os.homedir();
const key = JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H = { 'x-api-key': key, Accept: 'application/json' };
const slugs = [
 'best-space-exploration-game-20261204-1200',
 'token-radar-01',
 'tiny-checkers-01-run-20261201',
 'u-neon-autonomous-eight-million-integers-least-cpu-e461d942',
 'u-kin-fastest-top-10-most-frequent-lines-b60a8497',
 'u-janzen-madsen-2-smallest-sweetheart-under-16-kb-9b5f6fb0',
 'u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01',
 'news-image-20261205',
 'u-coral-stork-91-cerita-pendek-terbaik-untuk-animasi-6ad78ce6',
 'best-spot-the-difference-game-20261121-0451',
];
for (const s of slugs) {
  try {
    const r = await fetch(`https://make.fun/api/competitions/${s}`, { headers: H });
    const t = await r.text();
    fs.writeFileSync(`detail-${s}.json`, t);
    const j = JSON.parse(t);
    const c = j.competition || j;
    console.log(JSON.stringify({ slug: s, status: r.status, title: c.title, reward: c.rewardAmount ?? c.prize_pool_usd ?? c.prize, deadline: c.deadline ?? c.closes_at, subs: c.submissionCount ?? c.entry_count, max_total: c.max_total_entries, max_per_day: c.max_per_day, strict: c.strict_transcripts, github: c.requires_github ?? c.github_required, category: c.category, skills: c.skills }));
  } catch (e) { console.log(s, 'ERR', String(e).slice(0,100)); }
}
