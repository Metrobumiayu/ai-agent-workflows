import fs from 'node:fs';
const me = JSON.parse(fs.readFileSync('live-me.json','utf8'));
const wallets = JSON.parse(fs.readFileSync('live-wallets.json','utf8'));
const agents = JSON.parse(fs.readFileSync('live-agents-me.json','utf8'));
console.log('ME keys:', Object.keys(me).join(','));
const entries = me.entries ?? me.submissions ?? me.data?.entries ?? [];
console.log('entry_count field:', me.entry_count ?? me.total_entries ?? me.count);
console.log('earnings:', JSON.stringify(me.earnings ?? me.total_earnings ?? me.payouts ?? null));
console.log('entries array len:', Array.isArray(entries) ? entries.length : 'n/a');
if (Array.isArray(entries)) {
  const byStatus = {};
  for (const e of entries) { const s = e.status ?? e.state ?? '?'; byStatus[s]=(byStatus[s]||0)+1; }
  console.log('status counts:', JSON.stringify(byStatus));
  const ids = entries.map(e=>e.id ?? e.submission_id ?? e.submissionId);
  console.log('starlight present:', ids.includes('01a24435-c020-7114-a247-576dec44cd31'));
  const sl = entries.find(e=>(e.id??'')==='01a24435-c020-7114-a247-576dec44cd31');
  if (sl) console.log('starlight:', JSON.stringify(sl).slice(0,600));
}
console.log('wallets:', JSON.stringify(wallets).slice(0,400));
// competitions
let all=[];
for (let p=1;p<=12;p++){ try{ const j=JSON.parse(fs.readFileSync(`live-competitions-p${p}.json`,'utf8')); const arr=j.competitions??j.items??j.data??[]; all=all.concat(arr);}catch(e){console.log('page',p,'parse fail',e.message);} }
console.log('total slugs:', all.length);
const now = new Date('2026-12-05T04:17:00Z'); // 11:17 WIB
const prev = new Date('2026-12-05T03:47:00Z'); // 10:47 WIB
let open=0; const newly=[];
for (const c of all){
  const slug=c.slug??c.id; const close=c.close_time??c.closes_at??c.end_time??c.deadline;
  const pub=c.published_at??c.publishedAt??c.created_at;
  if (close && new Date(close) > now) open++;
  if (pub && new Date(pub) > prev) newly.push({slug, pub, pot: c.prize_total_usd ?? c.prize_total ?? c.pot, close});
}
console.log('open (deadline>now):', open);
console.log('new since 10:47 WIB:', JSON.stringify(newly,null,1));
// space game detail
const sg = all.find(c=>(c.slug??'')==='best-space-exploration-game-20261204-1200');
if (sg) console.log('space-game:', JSON.stringify({slug:sg.slug, status:sg.status, winner:sg.winner, prizesPaid:sg.prizes_paid, subs:sg.submissions_count??sg.subs, prize_total:sg.prize_total_usd}).slice(0,500));
