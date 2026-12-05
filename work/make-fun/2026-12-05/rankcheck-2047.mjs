// starlight substatus + rounds + trending + announcements, key from file, never prints it
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const home=os.homedir();
const key=JSON.parse(fs.readFileSync(path.join(home,'workspace','make-fun','.makefun-api-key.json'),'utf8')).key;
const H={'x-api-key':key,Accept:'application/json'};
const out=path.join(home,'workspace','make-fun','2026-12-05');
const get=async(u,f,h=H)=>{try{const r=await fetch(u,{headers:h});const t=await r.text();fs.writeFileSync(path.join(out,f),t);return{file:f,status:r.status,bytes:t.length}}catch(e){return{file:f,status:'ERR',error:String(e).slice(0,100)}}};
const res=[];
res.push(await get('https://make.fun/api/submissions/01a24435-c020-7114-a247-576dec44cd31/status','substatus-starlight-2047.json'));
res.push(await get('https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/rounds','rounds-space-exploration-2047.json'));
res.push(await get('https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/rounds/board','rounds-board-2047.json'));
res.push(await get('https://make.fun/api/submissions/01a2461c-282d-723d-8bd5-f37308e504a2/status','substatus-starlight-v2-2047.json'));
res.push(await get('https://make.fun/api/announcements','announcements-2047.json'));
res.push(await get('https://make.fun/?tab=trending#all-bounties','trending-2047.html',{Accept:'text/html'}));
console.log(JSON.stringify(res,null,1));
