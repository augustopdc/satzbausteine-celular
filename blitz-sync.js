"use strict";
// Um snapshot privado por versão. Escrita condicional no GitHub e no dispositivo.
const BLITZ_REMOTE="blitz-v1.json.gz";
let blitzWebFrame=null, blitzWebDb=null;
function blitzValid(d) {
  if(!d || !Array.isArray(d.bank)||!d.bank.length||!d.prefs||!d.cards||
    !Array.isArray(d.events)||!Array.isArray(d.oral))throw Error("Histórico do BLITZ inválido.");
  return d;
}
async function blitzDigest(data){
  const bytes=new TextEncoder().encode(JSON.stringify(blitzValid(data)));
  const hash=await crypto.subtle.digest("SHA-256",bytes);
  return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,"0")).join("");
}
function blitzDatabase(){
  if(!blitzWebDb) blitzWebDb=new Promise((resolve,reject)=>{
    const req=indexedDB.open("satz-intensivo-v1",1);
    req.onupgradeneeded=()=>req.result.createObjectStore("versions");
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>{blitzWebDb=null;reject(req.error);};
  });
  return blitzWebDb;
}
async function blitzWebStore(op,body={}) {
  const db=await blitzDatabase(),writing=op==="write";
  const rev=writing?await blitzDigest(body.data):null;
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("versions",writing?"readwrite":"readonly"),store=tx.objectStore("versions");
    const req=store.get("current");
    let result;
    req.onsuccess=()=>{
      const old=req.result;
      result=old||null;
      if(!writing){if(op==="check")result={rev:old?.rev};return;}
      if(old?.rev===rev){result={rev};return;}
      if((old?.rev||null)!==body.base){
        store.put({rev,data:body.data},"conflict-"+rev);
        result={conflict:true};return;
      }
      if(old) store.put(old,"previous");
      store.put({rev,data:body.data},"current");
      result={rev};
    };
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(tx.error||Error("Sem espaço para salvar o BLITZ."));
  });
}
async function blitzRemote(method,body,accept=""){
  if(window.satzDesktop){
    const r=await window.satzDesktop.blitzRequest(method,body,accept);
    return {status:r.status,bytes:b64ToBytes(r.b64)};
  }
  return cloudCallOnce(method,body,accept,true);
}
function blitzDirection(local,remote,base){
  if(local===remote)return "same";
  if(!local)return "pull";
  if(!remote)return base?"conflict":"push";
  return base===local?"pull":base===remote?"push":"conflict";
}
async function blitzSync(){
  if(blitzWebFrame || !cloudConnected())return;
  const desktop=window.satzDesktop;
  if(desktop && !intensiveLocal)return;
  const local=desktop?await desktop.blitzRead():await blitzWebStore("read");
  if(local?.busy)return;
  const key="satzbausteine.blitz.base."+cloudRepo();
  const base=safeRead(key,null);
  const got=await blitzRemote("GET");
  let remote=null,sha;
  if(got.status===200){
    const meta=JSON.parse(utf8(got.bytes));
    sha=meta.sha;
    if(!sha)throw Error("Versão do BLITZ ausente.");
    let gz;
    if(meta.content && meta.encoding==="base64")gz=b64ToBytes(meta.content);
    else {
      const raw=await blitzRemote("GET",null,"application/vnd.github.raw+json");
      if(raw.status!==200)throw Error(cloudHttpError(raw.status));
      gz=raw.bytes;
    }
    remote=JSON.parse(await gunzipText(gz));
    if(!remote?.rev||remote.rev!==await blitzDigest(remote.data))throw Error("A cópia privada do BLITZ não passou na verificação.");
  }else if(got.status!==404)throw Error(cloudHttpError(got.status));
  if(!local&&!remote)return;
  const localRev=local?await blitzDigest(local.data):null;
  const direction=blitzDirection(localRev,remote?.rev,base);
  if(direction==="conflict")throw Error("BLITZ alterado em dois aparelhos. As duas versões foram mantidas. Sincronização do BLITZ pausada.");
  if(direction==="push"){
    if(remote && ["events","oral","bank"].some(k=>remote.data[k].some((x,i)=>k==="bank"?x.id!==local.data[k][i]?.id:JSON.stringify(x)!==JSON.stringify(local.data[k][i]))))
      throw Error("O envio do BLITZ perderia registros privados. As duas versões foram preservadas.");
    const content=bytesToB64(await gzipText(JSON.stringify({rev:localRev,data:local.data})));
    const put=await blitzRemote("PUT",JSON.stringify({message:"Progresso do BLITZ",content,...(sha?{sha}:{})}));
    if(![200,201].includes(put.status))throw Error("Não foi possível enviar o BLITZ. A cópia local foi mantida.");
  }
  if(direction==="pull"){
    if(local && ["events","oral","bank"].some(k=>local.data[k].some((x,i)=>k==="bank"?x.id!==remote.data[k][i]?.id:JSON.stringify(x)!==JSON.stringify(remote.data[k][i]))))
      throw Error("O BLITZ recebido perderia registros locais. As duas versões foram preservadas.");
    if(blitzWebFrame)return;
    const payload={base:local?.rev||null,data:remote.data};
    const result=desktop?await desktop.blitzApply(payload):await blitzWebStore("write",payload);
    if(result.rev!==remote.rev)throw Error("BLITZ em uso ou alterado. Reabra e sincronize novamente.");
  }
  safeWrite(key,direction==="push"?localRev:remote.rev);
  if(direction==="pull"||!desktop&&!intensiveLocal)await intensiveRefresh();
}

async function blitzWebOpen(catalog=false,word="",pt="",batch=[],resume=false){
  if(blitzWebFrame)return;
  stopAudio();
  if(currentView==="reading"){saveBookPosition();stopReadingAudio();}
  const frame=document.createElement("iframe");
  frame.title="BLITZ";
  frame.className="blitz-frame";
  frame.style.visibility="hidden";
  frame.src="blitz/index.html";
  frame.dataset.theme=document.documentElement.dataset.theme||"light";
  // No Safari o iframe não recebe a altura útil quando o teclado abre.
  const viewport=window.visualViewport;
  function fit(){
    if(!viewport || viewport.scale!==1)return;
    frame.style.height=viewport.height+"px";
    frame.style.top=viewport.offsetTop+"px";
  }
  const events=new AbortController();
  viewport?.addEventListener("resize",fit,{signal:events.signal});
  viewport?.addEventListener("scroll",fit,{signal:events.signal});
  fit();
  frame.addEventListener("load",()=>{
    const end=performance.now()+1500;
    function ready(){
      if(blitzWebFrame?.frame!==frame)return;
      if(!frame.contentDocument?.querySelector("#app > *") && performance.now()<end){
        requestAnimationFrame(ready);
        return;
      }
      frame.style.visibility="visible";
      const doc=frame.contentDocument;
      if(document.documentElement.classList.contains("nav-by-key"))doc?.documentElement.classList.add("nav-by-key");
      else doc?.dispatchEvent(new Event("satz-entrada"));
      document.body.classList.add("inBlitz");
      frame.focus();
    }
    ready();
  },{once:true});
  blitzWebFrame={frame,events,start:{grammar:trilhaBlitz(),speech:falaBlitz(),batch,resume,mode:catalog?"catalog":"",word,pt}};
  document.body.append(frame);
}
async function blitzWebBridge(sender,url,body){
  if(!blitzWebFrame || sender!==blitzWebFrame.frame.contentWindow)throw Error("Origem inesperada.");
  const args=body?JSON.parse(body):{};
  if(url==="/integracao/start")return blitzWebFrame.start;
  if(url==="/integracao/exit"){
    const {frame}=blitzWebFrame;
    setTimeout(async()=>{
      if(blitzWebFrame?.frame!==frame)return;
      blitzWebFrame.events.abort();
      try{
        if(["home","reading","catalog","practice","escrita","grammar"].includes(args.to))showView(args.to);
        if(args.to==="trilha")trilhaAbrir();
        if(args.to==="satzbau")satzbauBlitz();
        if(args.to==="fala")falaAbrir();
      }finally{
        frame.remove();
        blitzWebFrame=null;
        document.body.classList.remove("inBlitz");
      }
      await intensiveRefresh();
      if(cloudConnected())cloudSync({force:true});
    },50);
    return true;
  }
  if(url==="/integracao/catalog"){
    const load=todayLoad();
    return {due:load.dueProd+load.dueListen,studied:cards.filter(studied).length,
      list:cards.filter(c=>!isHiddenCard(c)).map(c=>({id:c.id,de:c.frase,pt:c.traducao,
        level:tagLabel("Niveau",tag(c,"Niveau")),status:cardStatus(c).key,
        audio:usesNeural(c)?new URL(audioUrl(c),location.href).href:""})),
      words:Object.values(progress.practice?.bookWords?.items||{}).filter(w=>!w.deleted&&w.w).map(w=>({de:w.w,pt:w.pt||"",at:w.at}))};
  }
  if(/^\/progresso\/(check|read|write)$/.test(url))return blitzWebStore(url.split("/").pop(),args);
  throw Error("Ação indisponível.");
}
