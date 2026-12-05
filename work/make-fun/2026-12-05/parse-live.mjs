import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const dir = path.join(os.homedir(), 'workspace', 'make-fun', '2026-12-05');
const me = JSON.parse(fs.readFileSync(path.join(dir, 'live-me.json'), 'utf8'));
console.log('ME keys:', Object.keys(me).join(','));
console.log(JSON.stringify(me, null, 1).slice(0, 2500));
// competitions
let all = [];
for (let p = 1; p <= 12; p++) {
  const f = path.join(dir, `live-competitions-p${p}.json`);
  if (!fs.existsSync(f)) break;
  try { const j = JSON.parse(fs.readFileSync(f, 'utf8')); const arr = j.competitions || j.data || j.items || []; all = all.concat(arr); } catch (e) { console.log('parse fail p'+p, e.message); }
}
console.log('TOTAL competitions:', all.length);
const now = Date.now();
const open = all.filter(c => {
  const st = (c.status || '').toLowerCase();
  const close = c.closes_at || c.close_at || c.end_at || c.deadline;
  const closed = close ? new Date(close).getTime() < now : false;
  return (st === 'open' || st === 'live' || st === 'active') && !closed;
});
console.log('OPEN count:', open.length);
for (const c of open) {
  console.log(JSON.stringify({ slug: c.slug, title: c.title || c.name, status: c.status, prize: c.prize_pool_usd ?? c.prize ?? c.prize_pool, closes: c.closes_at || c.close_at || c.end_at, entries: c.entry_count ?? c.entries, max_total: c.max_total_entries ?? c.max_entries, max_per_day: c.max_per_day, strict: c.strict_transcripts }));
}
