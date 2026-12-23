"use strict";
// Projeção de leitura. Nunca modifica o histórico nem os cartões FSRS.
function blitzSummary(d, now = Date.now()) {
  const today = new Date(now).toLocaleDateString("sv-SE",{timeZone:d.prefs.zone});
  const days = {}, modes = new Map(), latest = new Map(), bank = new Map(d.bank.map(w=>[w.id,w]));
  const day = key => days[key] ||= {n:0,ms:0};
  const recent = [], evidence=[];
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
    if(e.time>=now-30*86400000 && e.time<=now && typeof e.ok==="boolean")
      evidence.push({de:w.de,at:e.time,mode:e.m,ok:e.ok&&!e.help,assisted:!!e.help,retry:!!e.retry,review:!!e.review});
    const key = JSON.stringify([w.id,e.m]);
    if ((latest.get(key)?.at || 0) < e.time)
      latest.set(key,{de:w.de,pt:w.pt,at:e.time,mode:e.m,ok:!!e.ok && !e.help});
  }
  for (const [k,r] of Object.entries(d.routine?.days||{})) {
    if (!/^\d{4}-\d\d-\d\d$/.test(k)) continue;
    const ms = (r.elapsed||[]).reduce((sum,t)=>sum+Math.max(0,Number(t)||0)*1000,0);
    if(ms){
      const video=Math.min(ms,Math.max(0,Number(r.youtubeMin)||0)*60000);
      day(k).ms=Math.max(day(k).ms+video,ms);
      if(Number(r.gramSec)>0)day(k).gram=Number(r.gramSec)*1000;
    }
  }
  // Mesma ordem das seis competências do Campus. Não exportar falas,
  // tópicos, mensagens, anotações ou conteúdo dos testes.
  const training=[],skills=[0,3,1,2,5,2];
  function result(mode,area,score,at,manual=false){
    if(!Number.isInteger(area)||!Number.isFinite(score)||score<0||score>100||
      !Number.isSafeInteger(at)||at>now||at<now-30*86400000)return;
    training.push({mode,area,at,ok:score>=80,manual});
  }
  for(const x of Array.isArray(d.oral)?d.oral:[]){
    if(!["Consegui","Rever"].includes(x?.v))continue;
    const mode=["Satzbau","Berlin","Der Professor"].includes(x.mode)?x.mode:"Fala";
    result(mode,mode==="Satzbau"?3:2,x.v==="Consegui"?100:0,x.time,true);
  }
  for(const x of Array.isArray(d.campus?.log)?d.campus.log:[])
    if(x&&Number.isInteger(x.skill))result("Campus",skills[x.skill],x.score,x.when,!!x.manual);
  for(const x of Array.isArray(d.stadt?.log)?d.stadt.log:[])
    if(x&&Number.isInteger(x.skill))result("Berlim",x.kind==="Conversa"?(x.spoken?2:5):skills[x.skill],x.score,x.time);
  const r = d.routine?.days?.[today] || {};
  const index = [0,6,2,1,5,3,4,7].find(i=>!r.done?.[i]); // ordem das etapas em blitz-plano.cjs
  const last = recent.slice(-6);
  const reviews=[];
  // Palavra errada seis vezes ou mais só volta uma vez por dia (satzDescansa em blitz-plano.cjs).
  const tries=new Map();
  for(const e of d.events){
    const key=JSON.stringify([e.id,e.m]),t=tries.get(key)||{miss:0,today:false};
    t.miss+=e.ok?0:1;t.today||=e.day===today;tries.set(key,t);
  }
  const rests=x=>{const t=tries.get(JSON.stringify([x.id,x.m]));return !!t&&t.miss>=6&&t.today;};
  // Avançadas guardadas: mesma regra de satzGuardada em blitz-plano.cjs.
  const misses=new Map(),tail=new Map();
  for(const e of d.events){
    if(!e.ok)misses.set(e.id,(misses.get(e.id)||0)+1);
    tail.set(e.id,[...tail.get(e.id)||[],!!e.ok].slice(-3));
  }
  const base=d.bank.some(w=>(w.level==="A1"||w.level==="A2")&&!w.satzRara&&!tail.has(w.id));
  const kept=w=>!d.satzB2&&!!w&&(!!w.satzRara||!!d.satzFora?.[w.id]||w.level==="B2"||w.level==="B1"&&base&&(!tail.has(w.id)||tail.get(w.id).includes(false))||w.level==="Expressão"&&(misses.get(w.id)||0)>=3);
  for(const row of Object.values(d.cards)){
    if(rests(row)||kept(bank.get(row.id)))continue;
    const record=row.card,w=bank.get(row.id);
    if(!record||!w||!Number.isFinite(Date.parse(record.due)))continue;
    reviews.push({id:row.id,m:row.m,mode:"blitz",text:w.de,skill:row.m==="Escrita"?"production":row.m,
      due:Date.parse(record.due),lastReviewed:Date.parse(record.last_review),stability:record.stability,again:!!row.again});
  }
  // Correções das cenas de Berlim e do Der Professor (sem data nas mais antigas): só as últimas de cada conversa.
  const falas=Object.values(d.campus?.threads||{}).flatMap(t=>Array.isArray(t)?t.slice(-8):[]).filter(e=>e&&e.user&&e.fix&&e.user!==e.fix).slice(-30).map(e=>({errado:String(e.user).slice(0,300),certo:String(e.fix).slice(0,300)}));
  return {falas,prazo:{end:d.prefs.end,reserve:Number(d.prefs.reserve)||0},training:training.sort((a,b)=>b.at-a.at).slice(0,1500),evidence:evidence.sort((a,b)=>b.at-a.at).slice(0,1500),reviews,paused:!!(d.s?.q && d.s.i<d.s.q.length),today,days,modes:[...modes.values()],items:[...latest.values()].sort((a,b)=>b.at-a.at).slice(0,120),
    rest:!!r.rest, fatigue:last.length===6 && last.filter(e=>!e.ok).length>=4 && last.filter(e=>e.ms>10000).length>=3,
    remaining:index===undefined?0:Math.max(1,Math.ceil((r.targets?.[index]||5)-(r.elapsed?.[index]||0)/60)),
    day:r.done?.filter(Boolean).length||0, known:new Set(d.events.map(e=>e.id)).size,
    events:d.events.length,words:d.bank.length,xp:d.stadt?.xp||0,
    due:Object.values(d.cards).filter(x=>new Date(x.card?.due)<=now&&!rests(x)&&!kept(bank.get(x.id))).length,
    guardadas:d.bank.filter(w=>tail.has(w.id)&&kept(w)).map(w=>w.de)};
};

if(typeof module!=="undefined")module.exports=blitzSummary;
