"use strict";
// O professor escolhe o próximo bloco. Só o motor dono do cartão o avalia.
const PROF_DAY=86400000;
const PROF_AREAS=["Leitura","Escuta","Fala","Gramática","Vocabulário","Escrita","Percepção de sons"];
function profMerge(...lists){
  const all=new Map();
  for(const rows of lists) for(const r of Array.isArray(rows)?rows:[]){
    if(!r || !Number.isSafeInteger(r.at)||r.at<=0||typeof r.id!=="string"||!r.id||r.id.length>100||
      !["ditado","velocidade","simulado","pausa","retomar","cena","exercicio"].includes(r.kind)||
      !Number.isInteger(r.area)||r.area<0||r.area>=PROF_AREAS.length||typeof r.ok!=="boolean")continue;
    const {kind,id,area,at,ok}=r,key=JSON.stringify([kind,id,at,area]);
    all.set(key,{kind,id,area,at,ok:ok&&all.get(key)?.ok!==false,ms:Math.min(600000,Math.max(0,Math.round(Number(r.ms)||0)))});
  }
  return [...all.values()].sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)||a.kind.localeCompare(b.kind)||a.area-b.area).slice(0,1500);
}
function profRecord(kind,id,area,ok,ms=0){
  if(!id || progressReadFailed)return;
  const at=Date.now(),day=dateKey();
  progress.practice.professor=profMerge(progress.practice.professor,[{kind,id,area,at,ok,ms}]);
  if(kind==="simulado")progress.days[day]=(progress.days[day]||0)+1;
  saveProgress();
  if(typeof cloudSyncSoon==="function")cloudSyncSoon();
}
function profTodayLog(){
  const start=dayStart(dateKey());
  return (progress.practice?.professor||[]).filter(x=>x.at>=start&&x.at<dayStart(dateAfter(1)));
}
function profPause(){
  const state=profTodayLog().find(x=>x.kind==="pausa"||x.kind==="retomar");
  return state?.kind==="pausa";
}
function profKey(text){return String(text||"").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim();}
function profQueue(candidates,now){
  const ranked=candidates.map(x=>{
    const recall=retrievabilityNow(x,now);
    const late=Math.max(0,(now-x.due)/PROF_DAY);
    return {...x,risk:1-recall+Math.min(.25,late*.02)+(x.again ? .15 : 0)};
  }).sort((a,b)=>b.risk-a.risk||a.due-b.due||String(a.id).localeCompare(String(b.id)));
  const keys=new Set();
  return ranked.filter(x=>{
    const key=JSON.stringify([x.skill,profKey(x.text)||x.id]);
    if(keys.has(key))return false;
    keys.add(key);return true;
  });
}
function profReviews(load,now=Date.now()){
  const end=dayStart(dateAfter(1)), candidates=[];
  if(load.dueProd+load.dueListen)for(const [id,c] of Object.entries(progress.cards)){
    const card=byId.get(id);
    if(!card||isHiddenCard(card))continue;
    for(const mode of ["production","listening"]){
      const r=c[mode];
      if(!r||!(r.due<end)||(mode==="production"&&tag(card,"Modus")!=="Produktion"))continue;
      candidates.push({id,mode,text:card.frase,skill:mode,due:r.due,stability:r.stability,lastReviewed:r.lastReviewed,again:r.lastGrade==="again"});
    }
  }
  const info=intensiveToday();
  if(!info?.paused)for(const r of info?.reviews||[])if(r.due<=now)candidates.push(r);
  // Deixar para o fim o mesmo estímulo já recuperado no outro motor.
  // Uma falha ou uma modalidade diferente continua prioritária.
  const recent=new Map();
  const remember=(text,at,source)=>{
    if(at>=now-4*3600000 && at<=now)recent.set(profKey(text),source);
  };
  for(const row of info?.reviews||[])if(row.skill==="production"&&!row.again)remember(row.text,row.lastReviewed,"blitz");
  if(info?.due)for(const [id,c] of Object.entries(progress.cards)){
    const x=c.production;
    if(x&&["good","easy"].includes(x.lastGrade)&&byId.has(id))remember(byId.get(id).frase,x.lastReviewed,"production");
  }
  const ranked=profQueue(candidates,now);
  const repeat=x=>!x.again&&x.skill==="production"&&recent.has(profKey(x.text))&&recent.get(profKey(x.text))!==x.mode;
  ranked.sort((a,b)=>Number(repeat(a))-Number(repeat(b)));
  let remaining=load.dueProd+load.dueListen;
  return ranked.filter(x=>{
    if(x.mode==="blitz")return true;
    if(!remaining)return false;
    remaining--;return true;
  });
}
function profMemory(now=Date.now()){
  const p=progress.practice||{}, list=[],cut=now-30*PROF_DAY;
  const add=(area,at,ok,source,id,assisted=false)=>{
    if(at>=cut && at<=now)list.push({area,at,ok,source,id,assisted});
  };
  for(const t of p.professor||[])if(!["pausa","retomar"].includes(t.kind))add(t.area,t.at,t.ok,t.kind,t.id);
  for(const [id,x] of Object.entries(p.scenes||{}))add(2,x.at,x.last>=.8,"cena",id);
  for(const t of p.skills||[]){
    const task=COMP_TASKS.find(x=>x.id===t.id);
    if(task)add(task.area,t.at,t.points===(task.area===2?2:1),"competência",t.id,t.help);
  }
  for(const t of Object.values(p.escrita?.texts||{}))if(!t.deleted&&Array.isArray(t.auto))add(5,t.at,t.auto.length>=3,"texto",t.ref,!!t.ajuda?.length);
  for(const t of p.gram?.tries||[])add(3,t.at,t.match,"improviso",t.id,t.help!=="solo");
  for(const t of gramMyErrors({since:cut}))if(!(p.gram?.fixed?.[t.key]?.at>=t.at))add(3,t.at,false,t.src,t.topics[0]);
  for(const [noun,x] of Object.entries(p.artigos?.items||{}))add(3,x.at,x.b>0,"artigos",noun);
  for(const [id,x] of Object.entries(p.pronStat||{}))if(x.r) add(6,x.at,x.r.endsWith("1"),"sons",id);
  for(const [id,c] of Object.entries(progress.cards))for(const mode of ["production","listening"]){
    const x=c[mode]; if(x)add(mode==="production"?4:1,x.lastReviewed,!["again","hard"].includes(x.lastGrade),mode,id);
  }
  for(const t of intensiveItems())add(t.mode==="Artigos"?3:/escuta|ouvir|auditiva/i.test(t.mode)?1:4,t.at,t.ok,"BLITZ",t.de);
  return list.sort((a,b)=>b.at-a.at);
}
function profDiagnostics(rows){
  return PROF_AREAS.map((name,i)=>{
    const sample=rows.filter(r=>r.area===i).slice(0,30);
    const errors=sample.filter(x=>!x.ok||x.assisted);
    return {name,i,n:sample.length,solo:sample.length-errors.length,errors,latest:sample[0]?.at||0};
  });
}
function profReinforcement(){
  const now=Date.now(),start=dayStart(dateKey());
  const rows=profMemory(now);
  const candidates=rows.filter(x=>!x.ok && x.at>=now-7*PROF_DAY &&
    !rows.some(y=>y.at>x.at&&y.ok&&y.source===x.source&&y.id===x.id));
  const areas=profDiagnostics(rows);
  const weight=x=>(areas[x.area].errors.length+1)/(areas[x.area].n+3)+Math.exp((x.at-now)/(3*PROF_DAY));
  candidates.sort((a,b)=>weight(b)-weight(a));
  for(const x of candidates){
    if(x.source==="cena" && x.at<start && SCENES.some(s=>s.id===x.id))return {action:"scene",target:x.id,title:"Retomar uma cena",meta:"Praticar suas falas em contexto"};
    if(x.source==="simulado" && x.area<5 && !rows.some(t=>t.area===x.area&&t.at>x.at&&t.source==="competência"))
      return {action:"skill",target:x.area,title:"Reforçar "+PROF_AREAS[x.area].toLowerCase(),meta:"Retomar uma dificuldade do simulado"};
    if(x.source==="artigos" && progress.practice.artigos.items[x.id]?.due<=now)return {action:"art",title:"Praticar artigos",meta:"Substantivos que voltaram para revisão"};
    if(x.source==="sons" && x.at<start && PRON.some(t=>t.id===x.id))return {action:"pron",target:x.id,title:"Comparar sons",meta:"Retomar um contraste difícil"};
    if(x.area===3 && GRAMMAR_BY_ID.has(x.id) && gramMyErrors().some(e=>e.topics.includes(x.id)))return {action:"fix",target:x.id,title:"Corrigir uma frase",meta:GRAMMAR_BY_ID.get(x.id).title};
    if(["ditado","velocidade"].includes(x.source)&&x.at<start&&byId.has(x.id)&&!isHiddenCard(byId.get(x.id)))return {action:x.source,target:x.id,title:"Retomar uma frase",meta:x.source==="ditado"?"Ouvir e escrever":"Recuperar em voz alta"};
    if(x.source==="BLITZ"&&!rows.some(t=>t.source==="BLITZ"&&t.at>=start&&t.ok&&t.id===x.id)&&!intensiveItems().some(i=>i.mode==="Produção rápida"&&i.at>=start))return {action:"quick",title:"Produção rápida",meta:"Recuperar palavras difíceis"};
  }
  if(candidates.some(x=>x.area===5)&&!hojeDiaryDone())return {action:"write",title:"Escrever o diário",meta:"Retomar a escrita com três frases"};
  if(candidates.some(x=>x.area===3) && !(progress.practice.gram?.tries||[]).some(t=>t.at>=start))return {action:"focus",title:"Improvisar uma frase",meta:"Praticar gramática em contexto"};
  return null;
}
function profPlan(items,load){
  const info=intensiveToday(),paused=profPause();
  if(paused||info?.rest)return items.map(x=>({...x,optional:!x.done,stopped:true}));
  if(resumeInfo())return items;
  if(info?.paused && (!load.budget||hojeUsedMs()<load.budget*60000)){
    const i=items.find(x=>x.id==="intensive");
    if(i){i.action="resume";i.time="";i.title="Retomar o BLITZ";i.meta="Bloco em andamento";i.done=false;i.optional=false;return [i,...items.filter(x=>x!==i)];}
  }
  const rest=["plantao","pos"].includes(load.plan.type);
  const left=load.budget?Math.max(0,load.budget-Math.floor(hojeUsedMs()/60000)):Infinity;
  const mins=Math.min(left,rest||info?.fatigue?2:5);
  if(!mins)return items.map(x=>({...x,optional:!x.done,stopped:true}));
  const due=profReviews(load);
  const first=due[0];
  const extra=[];
  if(first){
    const blitz=first.mode==="blitz", seconds=blitz?12:Math.max(3,averageSeconds());
    const group=due.filter(x=>x.mode===first.mode).slice(0,Math.max(1,Math.min(15,Math.floor(mins*60/seconds))));
    const min=Math.max(1,Math.ceil(group.length*seconds/60));
    const item=items.find(x=>x.id===(blitz?"intensive":"cards"));
    if(item){
      item.title=blitz?"Revisar no BLITZ":first.mode==="listening"?"Revisar escuta":"Revisar frases";
      item.meta=plural(group.length,"revisão prioritária","revisões prioritárias");
      item.time="~"+min+" min";item.min=min;item.optional=false;item.done=false;
      item.block=group;
      items=[item,...items.filter(x=>x!==item)];
    }
  }
  if(!rest&&!info?.fatigue&&mins>=2&&!first){
    const task=profReinforcement();
    if(task?.action==="write")items.unshift(...items.splice(items.findIndex(x=>x.id==="diary"),1));
    else if(task)extra.push({...task,id:"prof",min:2,time:"~2 min",done:false});
    else if([0,6].includes(new Date().getDay()) && !examComplete())extra.push({id:"prof",action:"exam",min:2,time:"~2 min",done:false,title:"Simulado semanal",meta:"Próxima tarefa do simulado"});
  }
  items.splice(first?1:0,0,...extra);
  let available=info?.fatigue?mins:left;
  for(const x of items)if(!x.done&&!x.optional){
    if(x.min>available)x.optional=true;
    else available-=x.min;
  }
  return items;
}
function profGo(item){
  if(item.block){
    const mode=item.block[0].mode;
    if(mode==="blitz"){
      const batch=item.block.map(({id,m})=>({id,m}));
      if(window.satzDesktop)return window.satzDesktop.blitzBatch(batch).catch(()=>setStatus("Não foi possível abrir o bloco.","error"));
      return blitzWebOpen(false,"","",batch);
    }
    showView("practice");setSessionMode(mode);startSession({custom:item.block.map(x=>x.id),label:item.title});return;
  }
  switch(item.action){
    case "resume":return window.satzDesktop?window.satzDesktop.blitzBatch([],true).catch(()=>setStatus("Não foi possível retomar o BLITZ.","error")):blitzWebOpen(false,"","",[],true);
    case "scene":showView("scenes");return openScene(item.target,false);
    case "skill":return compOpen(item.target);
    case "quick":return intensiveDrill();
    case "exam":return examOpen();
    case "art":showView("artigos");return artStart();
    case "pron":showView("pron");return showPronPairs(item.target);
    case "fix":showView("grammar");return startGramFix(item.target);
    case "focus":return motorOpen();
    case "ditado":case "velocidade":
      showView("practice");setSessionMode(item.action==="ditado"?"dictation":"production");return startSession({custom:[item.target]});
  }
}
function profReport(){
  const areas=profDiagnostics(profMemory());
  const report=h("details",{},h("summary",{text:"Professor · últimos 30 dias"}),
    h("p",{class:"muted",text:"Até 30 registros por área. Inclui autoavaliações e dificuldades detectadas. A contagem não estima seu nível no CEFR."}));
  for(const a of areas){
    const detail=a.n?a.solo+" sem dificuldade ou apoio em "+a.n+" registros":"Sem evidência recente";
    report.append(h("p",{},h("strong",{text:a.name+" · "}),detail));
  }
  const weeks=[...new Set((progress.practice.professor||[]).filter(r=>r.kind==="simulado").map(r=>r.id.split("/").slice(0,2).join("/")))];
  for(const key of weeks.slice(0,8)){
    const [week,level]=key.split("/");
    if(!/^\d{4}-\d\d-\d\d$/.test(week)||!["A2","B1","B2"].includes(level))continue;
    const results=examResults(level,week);
    report.append(h("p",{text:"Semana de "+week.split("-").reverse().join("/")+" · "+level+" · "+results.filter(r=>r?.ok).length+" objetivos atingidos em "+results.filter(Boolean).length+" tarefas"}));
  }
  return report;
}
function profHome(items,next,resume){
  const pause=profPause(), stopped=items.some(x=>x.stopped);
  let guide=$("profGuide");
  if(!guide){
    guide=h("details",{id:"profGuide"},
      h("summary",{text:"Professor · por que este passo?"}),
      h("p",{class:"muted small-text",id:"profWhy"}),
      h("div",{class:"row",id:"profTools"},
        h("button",{class:"quiet small",type:"button",onclick:()=>compOpen()},"Minhas competências"),
        h("button",{class:"quiet small",type:"button",onclick:()=>examOpen()},"Simulado semanal")));
    $("homeRoute").after(guide);
    $("profTools").append($("motorOpen"));
  }
  const tools=$("intensiveTools");
  if(tools&&tools.parentNode!==guide)guide.append(tools);
  const reason=resume?"Você interrompeu uma sessão. Sua fila foi preservada.":
    next?.action==="resume"?"Seu bloco do BLITZ ainda está aberto. Vamos continuar de onde você parou.":
    next?.block?"Comparei as revisões do Satz e do BLITZ pela última tentativa, pela estabilidade e pelo atraso. O bloco começa pelo item com maior risco de esquecimento.":
    next?.action==="exam"?"O fim de semana é uma oportunidade de praticar as seis áreas sem as pistas do treino.":
    next?.action?"A atividade retoma uma dificuldade dos últimos sete dias.":
    next?.id==="diary"?"Escrever três frases ajuda a recuperar o que você aprendeu hoje.":
    next?.id==="reading"?"A leitura com áudio põe o vocabulário do treino em contexto.":
    next?.id==="bookwords"?"Há palavras guardadas na leitura que chegaram à data de revisão.":
    next?.id==="intensive"?"A rotina intensiva tem etapas pendentes. Você pode parar e voltar depois.":
    next?"A fila respeita o tipo de dia e o tempo escolhido.":"Você pode voltar a qualquer atividade pelo roteiro.";
  $("profWhy").textContent=stopped?"O roteiro está em pausa. O histórico continua disponível.":reason;
  let control=$("profPause");
  if(!control){
    control=h("button",{type:"button",class:"quiet small",id:"profPause",onclick:()=>{
      profRecord(profPause()?"retomar":"pausa",dateKey(),0,true);renderHome();
    }});
    guide.after(control);
  }
  control.textContent=pause?"Retomar roteiro":"Encerrar por hoje";
  control.hidden=!!intensiveToday()?.rest||(!next&&!pause);
  if(stopped){
    $("homeSub").hidden=true;
    $("homeNext").hidden=$("homeProduction").hidden=$("homeListening").hidden=true;
    if(!intensiveToday()?.rest){
      $("heroNext").textContent=pause?"Descanso de hoje":"Tempo de hoje cumprido";
      $("heroEta").textContent="Seu progresso está salvo. O roteiro continua disponível.";
    }
    return;
  }
  if(!next&&!resume&&items.some(x=>!x.done)){
    $("heroNext").textContent="Roteiro concluído por hoje";
    $("heroEta").textContent="As etapas opcionais continuam disponíveis.";
    $("homeProduction").hidden=$("homeListening").hidden=true;
    $("homeSub").hidden=true;
  }
  if(resume||!next)return;
  if(next.id!=="cards"){
    $("homeProduction").hidden=true;
    $("homeListening").hidden=true;
  }
  if(next.block||next.action){
    $("homeProduction").hidden=$("homeListening").hidden=true;
    $("heroNext").textContent=next.title;
    $("heroEta").textContent=next.meta+(intensiveToday()?.fatigue?" · Bloco curto. Faça uma pausa se precisar.":"");
    const button=$("homeNext");
    button.hidden=false;
    fill(button,icon("play",16),next.time?"Continuar · "+next.time:"Continuar treino");
    button.onclick=()=>hojeGo(next.id,next);
  }
}
