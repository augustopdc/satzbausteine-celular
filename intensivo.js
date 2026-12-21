"use strict";
// O recorte sincronizado guarda só conteúdo do banco público e resultados objetivos.
let intensiveLocal = null;
function intensiveMerge(...sources) {
  const map = new Map();
  for (const src of sources) for (const row of Array.isArray(src) ? src : []) {
    if (!row || !Number.isSafeInteger(row.at) || row.at<=0 || typeof row.ok!=="boolean" ||
        ![row.de,row.pt,row.mode].every(s=>typeof s==="string" && s.trim() && s.length<=200)) continue;
    const {de,pt,mode,at,ok}=row, key=JSON.stringify([de,mode]), old=map.get(key);
    if (!old || old.at<at || old.at===at && !ok) map.set(key,{de,pt,mode,at,ok});
  }
  return [...map.values()].sort((a,b)=>b.at-a.at || a.de.localeCompare(b.de) || a.mode.localeCompare(b.mode)).slice(0,120);
}
// Palavras avançadas guardadas no BLITZ (satzGuardada): fora também do reforço e da produção rápida.
function intensiveKept(de) { return !!intensiveLocal?.guardadas?.includes(de); }
function intensiveItems() { return progress.practice?.intensive || []; }
function intensiveToday() { return intensiveLocal?.today===dateKey()?intensiveLocal:null; }
function intensiveCount(key) {
  const s=intensiveLocal?.days[key];
  return Number(progress.days[key]||0)+(s?Math.max(s.n,Number(s.ms>0)):0);
}
function intensiveDates() { return [...new Set([...Object.keys(progress.days),...Object.keys(intensiveLocal?.days||{})])]; }
async function intensiveRefresh() {
  if(progressReadFailed) return;
  let info;
  try {
    if(window.satzDesktop)info=await window.satzDesktop.blitzSummary();
    else {
      const local=await blitzWebStore("read");
      if(local)info=blitzSummary(local.data);
    }
  } catch { return; }
  if (!info?.days) return;
  intensiveLocal=info;
  const rows=intensiveMerge(intensiveItems(),info.items);
  if (JSON.stringify(rows)!==JSON.stringify(intensiveItems())) {
    progress.practice.intensive=rows;
    saveProgress();
    if(typeof cloudSyncSoon==="function") cloudSyncSoon();
  }
  if(!window.satzDesktop && !document.documentElement.dataset.blitzReader){
    document.documentElement.dataset.blitzReader="1";
    new MutationObserver(()=>{
      for(const el of document.querySelectorAll(".rd-word:not([data-blitz-ready])")){
        const word=el.querySelector(".rd-word-form")?.textContent;
        if(!word)continue;
        el.dataset.blitzReady="1";
        el.append(h("button",{class:"quiet small",onclick:()=>blitzWebOpen(false,word,el.querySelector(".rd-meaning")?.textContent||"")},"Revisar no BLITZ"));
      }
    }).observe(document.body,{subtree:true,childList:true});
  }
  if(currentView==="home") renderHome();
}
function intensiveRoute(load,rest) {
  const b=intensiveToday();
  if (!b && !intensiveItems().length) return [];
  const left=load.budget?Math.max(0,load.budget-Math.floor(hojeUsedMs()/60000)):Infinity;
  const done=b?b.day>=8:intensiveItems().some(i=>i.mode==="Produção rápida" && dateKey(new Date(i.at))===dateKey());
  const min=Math.min(b?.remaining||3,left,rest||b?.fatigue?3:Infinity);
  return [{id:"intensive",title:b?"BLITZ · Rotina intensiva":"BLITZ · Produção rápida",
    meta:b?.rest?"Encerrado por hoje":b?b.day+"/8 etapas · "+plural(b.due,"revisão vencida","revisões vencidas"):"Palavras sincronizadas",
    optional:rest||!!b?.rest||!min||!!b?.fatigue,done,min,time:done||!min||b?.rest?"":"~"+min+" min"}];
}
function intensiveWords() {
  const result=new Set();
  for (const i of intensiveItems()) {
    if (i.ok || intensiveKept(i.de) || intensiveItems().some(x=>x.de===i.de && x.mode==="Produção rápida" && x.ok && x.at>i.at && i.mode==="Escrita") || Date.now()-i.at>30*86400000) continue;
    const word=i.de.replace(/^(der|die|das) /i,"").trim();
    if (/^[\p{L} -]{3,45}$/u.test(word)) result.add(word);
    if (result.size>=6) break;
  }
  return [...result];
}
// Só reordena candidatas já elegíveis, sem alterar datas de revisão.
function intensivePrioritize(pool) {
  const words=intensiveWords().map(w=>w.toLowerCase());
  if (!words.length) return;
  const hits=[];
  for (const c of pool) {
    const line=" "+c.frase.toLowerCase().replace(/[^\p{L}]+/gu," ")+" ";
    if(words.some(w=>line.includes(" "+w+" "))) hits.push(c);
    if(hits.length===2) break;
  }
  for(const hit of hits.reverse()) {pool.splice(pool.indexOf(hit),1);pool.unshift(hit);}
}
function intensiveOpen(catalog=false) {
  if(intensiveLocal && !window.satzDesktop)return blitzWebOpen(catalog);
  if(intensiveLocal) return window.satzDesktop.blitzOpen(catalog).catch(()=>setStatus("Não foi possível abrir o BLITZ.","error"));
  intensiveDrill();
}
function intensiveDrill(target) {
  const rows=intensiveItems(), last=new Map();
  for(const r of rows) if(!last.has(r.de)) last.set(r.de,r);
  const focus=rows.find(t=>t.de===target&&["Escrita","Produção rápida"].includes(t.mode));
  if(focus)last.set(target,focus);
  const queue=[...last.values()].filter(r=>!intensiveKept(r.de)).filter(r=>r.mode!=="Produção rápida"||dateKey(new Date(r.at))!==dateKey())
    .sort((a,b)=>Number(b.de===target)-Number(a.de===target)||Number(a.ok)-Number(b.ok)).slice(0,5);
  const dlg=h("dialog",{class:"grammar-dialog","aria-label":"Produção rápida"});
  const close=h("button",{class:"quiet",onclick:()=>dlg.close()},"Fechar");
  function next(){
    const row=queue.shift();
    if(!row){fill(dlg,h("h2",{text:"Rodada concluída"}),close);return;}
    const field=h("input",{lang:"de",autocomplete:"off","aria-label":"Resposta em alemão"});
    const check=h("button",{class:"primary"},"Conferir");
    check.onclick=()=>{
      if(!field.value.trim()) return;
      const norm=s=>s.normalize("NFC").toLowerCase().trim().replace(/\s+/g," ");
      const ok=norm(field.value)===norm(row.de);
      const at=Date.now();
      progress.practice.intensive=intensiveMerge(rows,progress.practice.intensive,[{...row,at,ok,mode:"Produção rápida"}]);
      const day=dateKey();
      progress.days[day]=(Number(progress.days[day])||0)+1;
      saveProgress();
      if(typeof cloudSyncSoon==="function") cloudSyncSoon();
      fill(dlg,h("h2",{text:ok?"Acertou":"Compare com o banco"}),h("p",{text:field.value,lang:"de"}),h("strong",{text:row.de,lang:"de"}),h("button",{class:"primary",onclick:next},"Continuar"),close);
    };
    field.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)check.click();};
    fill(dlg,h("h2",{text:row.pt}),h("p",{class:"muted",text:"Escreva a expressão do BLITZ em alemão."}),field,check,close);
    field.focus();
  }
  dlg.onclose=()=>{dlg.remove();renderHome();};
  document.body.append(dlg);dlg.showModal();next();
}
