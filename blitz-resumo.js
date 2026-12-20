"use strict";
// Projeção de leitura. Nunca modifica o histórico nem os cartões FSRS.
function blitzSummary(d, now = Date.now()) {
  const today = new Date(now).toLocaleDateString("sv-SE",{timeZone:d.prefs.zone});
  const days = {}, modes = new Map(), latest = new Map(), bank = new Map(d.bank.map(w=>[w.id,w]));
  const day = key => days[key] ||= {n:0,ms:0};
  const recent = [];
  for (const e of d.events) {
    if (!/^\d{4}-\d\d-\d\d$/.test(e.day)) continue;
    const s = day(e.day);
    s.n++;
    s.ms += Math.min(120000,Math.max(0,Number(e.ms)||0));
    if(e.day === today) recent.push(e);
    const m = modes.get(e.m) || {mode:e.m,total:0,right:0};
    m.total++;
    if(e.ok && !e.help) m.right++;
    modes.set(e.m,m);
    const w = bank.get(e.id);
    if (!w || !/^(Original BLITZ|Wiktionary DE)/.test(w.source)) continue;
    const key = JSON.stringify([w.id,e.m]);
    if ((latest.get(key)?.at || 0) < e.time)
      latest.set(key,{de:w.de,pt:w.pt,at:e.time,mode:e.m,ok:!!e.ok && !e.help});
  }
  for (const [k,r] of Object.entries(d.routine?.days||{})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(k)) continue;
    const ms = (r.elapsed||[]).reduce((sum,t)=>sum+Math.max(0,Number(t)||0)*1000,0);
    if(ms) day(k).ms = Math.max(day(k).ms,ms);
  }
  const r = d.routine?.days?.[today] || {};
  const index = Array.from({length:8},(_,i)=>i).find(i=>!r.done?.[i]);
  const last = recent.slice(-6);
  const reviews=[];
  for(const row of Object.values(d.cards)){
    const record=row.card,w=bank.get(row.id);
    if(!record||!w||!Number.isFinite(Date.parse(record.due)))continue;
    reviews.push({id:row.id,m:row.m,mode:"blitz",text:w.de,skill:row.m==="Escrita"?"production":row.m,
      due:Date.parse(record.due),lastReviewed:Date.parse(record.last_review),stability:record.stability,again:!!row.again});
  }
  return {reviews,paused:!!(d.s?.q && d.s.i<d.s.q.length),today,days,modes:[...modes.values()],items:[...latest.values()].sort((a,b)=>b.at-a.at).slice(0,120),
    rest:!!r.rest, fatigue:last.length===6 && last.filter(e=>!e.ok).length>=4 && last.filter(e=>e.ms>10000).length>=3,
    remaining:index===undefined?0:Math.max(1,Math.ceil((r.targets?.[index]||5)-(r.elapsed?.[index]||0)/60)),
    day:r.done?.filter(Boolean).length||0, known:new Set(d.events.map(e=>e.id)).size,
    events:d.events.length,words:d.bank.length,xp:d.stadt?.xp||0,
    due:Object.values(d.cards).filter(x=>new Date(x.card?.due)<=now).length};
};

if(typeof module!=="undefined")module.exports=blitzSummary;
