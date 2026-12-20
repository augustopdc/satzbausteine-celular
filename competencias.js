"use strict";
const compPendingHelp = new Set();
const COMP_AREAS = ["Leitura","Escuta","Fala","Gramática","Vocabulário","Escrita"];
// Contextos independentes. O índice em cada série é permanente para o histórico.
const COMP_TASKS = Object.entries({
 A2:[
 ["Einlass ab 18 Uhr. Der Film beginnt um 19 Uhr, die Kasse schließt um halb sieben.","A que horas fecha a bilheteria?","18:30|18:30 uhr|um 18:30 uhr|18h30|18h30min|18.30|às 18h30|às 18:30|halb sieben|um halb sieben","Procure schließen."],
 ["Am Montag bleibt die Küche kalt. Getränke gibt es wie immer. Ab Dienstag kochen wir wieder.","Em que dia a cozinha volta a funcionar?","terça|terça-feira|dienstag|am dienstag","Procure wieder."],
 ["Ich warte nicht am Bahnhof. Komm bitte direkt zur Brücke.","Onde vocês vão se encontrar?","ponte|na ponte|brücke|an der brücke|zur brücke"],
 ["Bring bitte drei Teller mit. Zwei Gläser habe ich noch.","Quantos pratos você deve levar?","3|drei|três|3 pratos|drei teller"],
 ["Du bist im falschen Bus. Ruf einen Freund an.","Diga onde está|Combine outro lugar","Ich bin …"],
 ["Dein Nachbar spielt nachts Klavier. Sprich mit ihm.","Explique o problema|Peça uma mudança","Kannst du …"],
 ["Ich rufe dich an, weil ich Zeit ___ (haben).","Complete em alemão.","habe","O verbo conjugado fecha a oração."],
 ["Gestern ___ wir zu Hause. (sein, Präteritum)","Complete em alemão.","waren","Use a forma de wir."],
 ["Ich will den Brief abschicken. Auf dem Umschlag fehlt noch eine ___.","Escreva a palavra para selo postal.","Briefmarke","Começa com Brief…"],
 ["Der Zug fährt von ___ drei ab.","Escreva a palavra para via ferroviária.","Gleis","Começa com G."]
 ],
 B1:[
 ["Wer bis Freitag absagt, zahlt nur die Gebühr für die Reservierung. Danach berechnen wir den vollen Preis.","O que ainda se paga ao cancelar na quinta?","taxa de reserva|a taxa de reserva|reservierungsgebühr|die reservierungsgebühr|die gebühr für die reservierung","Procure nur."],
 ["Der Aufzug wird repariert. Wer keine Treppen steigen kann, meldet sich bitte an der Information. Dort gibt es einen Schlüssel für den Lastenaufzug.","Onde retirar a chave?","na informação|balcão de informações|no balcão de informações|an der information|information","Dort retoma um local."],
 ["Die Probe am Mittwoch fällt aus. Wir treffen uns stattdessen am Freitag, nicht wie ursprünglich geplant am Donnerstag.","Qual é o novo dia do ensaio?","sexta|sexta-feira|freitag|am freitag"],
 ["Für das Konzert reicht die Bestätigung auf dem Handy. Nur den Ausweis musst du im Original mitbringen.","Qual documento levar no original?","identidade|documento de identidade|rg|ausweis|den ausweis|personalausweis"],
 ["Ein Freund verrät ständig das Ende deiner Lieblingsserie. Sprich ihn darauf an.","Conte um episódio concreto|Combine uma regra","Neulich hast du …"],
 ["Dein Verein hat nur noch Geld für ein Projekt. Überzeuge die anderen von deiner Idee.","Apresente sua ideia|Responda a uma objeção","Ihr habt recht, aber …"],
 ["Das ist die Kollegin, ___ ich gestern geholfen habe.","Complete com o pronome relativo.","der","Helfen pede dativo."],
 ["Wenn ich morgen frei ___, käme ich mit. (haben)","Use o Konjunktiv II.","hätte","É uma hipótese."],
 ["Können wir den Termin um zwei Tage ___?","Use o infinitivo de adiar.","verschieben|aufschieben|hinausschieben","Começa com ver…"],
 ["Ich habe die letzte Bahn ___.","Use o particípio de perder um transporte.","verpasst|versäumt","O prefixo ver- dispensa ge-."]
 ],
 B2:[
 ["Der Stadtrat hat dem Bau zugestimmt, sofern die Finanzierung bis Juni gesichert ist. Die Baugenehmigung selbst liegt längst vor.","Que condição ainda falta cumprir?","financiamento|garantir o financiamento|finanzierung|die finanzierung|finanzierung sichern|die finanzierung sichern","Sofern introduz uma condição."],
 ["Zwar stieg der Umsatz, doch wegen höherer Mieten blieb der Gewinn unverändert. Die Besucherzahl sank leicht.","Qual indicador ficou estável?","lucro|o lucro|gewinn|der gewinn","Procure unverändert."],
 ["Eine Sperrung der gesamten Strecke stand zur Debatte. Letztlich wurde aber nur der Tunnel für den Verkehr gesperrt.","Qual trecho foi de fato fechado?","túnel|o túnel|tunnel|der tunnel|den tunnel"],
 ["Entgegen der ersten Meldung betrifft der Rückruf weder Milch noch Butter, sondern ausschließlich Käse aus der gestrigen Produktion.","Qual produto foi recolhido?","queijo|o queijo|käse|der käse"],
 ["Eine Zeitung will anonyme Kommentare abschaffen. Nimm in einer Redaktionssitzung Stellung.","Pondere dois interesses em conflito|Proponha uma exceção","Einerseits …"],
 ["Die Stadt plant ein Stadion neben einer Sternwarte. Vermittle zwischen beiden Seiten.","Reconheça o interesse de cada lado|Negocie uma condição concreta","Unter der Voraussetzung, dass …"],
 ["Sie behauptet, der Vertrag ___ ungültig. (sein)","Use o Konjunktiv I.","sei","Discurso indireto na terceira pessoa."],
 ["Hätten wir das gewusst, ___ wir früher aufgebrochen.","Complete a hipótese no passado.","wären","Aufbrechen indica movimento."],
 ["Der Vorstand zieht einen Umzug in ___.","Complete a expressão que significa considerar.","Betracht|Erwägung","In B… ziehen."],
 ["Der Vorschlag stieß auf heftigen ___.","Use um substantivo masculino para resistência.","Widerstand|Widerspruch","Começa com Wider…"]
 ]
}).flatMap(([level,rows])=>rows.map(([de,q,key,hint],i)=>({id:level+"-"+i,level,area:Math.floor(i/2),de,q,key,hint})));

function compMerge(...sources) {
  const rows = new Map();
  for (const list of sources) if (Array.isArray(list)) for (const r of list) {
    const task = COMP_TASKS.find(t=>t.id===r?.id);
    if (!task || !Number.isSafeInteger(r.at) || r.at<=0 || typeof r.help!=="boolean" ||
        !Number.isInteger(r.points) || r.points<0 || r.points>(task.area===2?2:1)) continue;
    const key = r.id+"/"+r.at, old = rows.get(key);
    rows.set(key,{id:r.id,at:r.at,help:r.help||!!old?.help,points:Math.min(r.points,old?.points??2)});
  }
  return [...rows.values()].sort((a,b)=>b.at-a.at||a.id.localeCompare(b.id)).slice(0,600);
}
function compMatch(task,value) {
  const norm = s=>s.normalize("NFC").toLowerCase().trim().replace(/[.!?]+$/,"").replace(/\s+/g," ");
  return task.area!==2 && task.key.split("|").some(k=>norm(k)===norm(value));
}
function compNext(level,area,rows) {
  const pool=COMP_TASKS.filter(t=>t.level===level&&t.area===area);
  const last=t=>rows.find(r=>r.id===t.id)?.at||0;
  return pool.sort((a,b)=>last(a)-last(b))[0];
}

function compOpen(area=null) {
  const dlg=h("dialog",{id:"compDialog",class:"grammar-dialog","aria-label":"Minhas competências"});
  let level=["B1","B2"].includes(escritaLevel())?escritaLevel():"A2";
  const btn=(text,onclick,c="quiet")=>h("button",{type:"button",text,onclick,class:c});
  const note=text=>h("p",{class:"muted",text});
  const head=title=>h("div",{class:"row"},h("h2",{text:title}),btn("Fechar",()=>dlg.close()));
  const rows=()=>compMerge(progress.practice.skills);
  function weekly(){
    const now=new Date();
    now.setHours(0,0,0,0);
    now.setDate(now.getDate()-(now.getDay()+6)%7);
    const start=now.getTime(), history=rows();
    const written=escritaTexts().filter(t=>Array.isArray(t.auto)&&ESCRITA_DESAFIOS.some(d=>d.nivel===level&&d.id===t.ref));
    const areas=[0,1,2,3,4,5];
    const results=areas.map(area=>area===5?written.find(t=>t.at>=start):history.find(r=>r.at>=start && COMP_TASKS.some(t=>t.id===r.id&&t.level===level&&t.area===area)));
    const index=results.findIndex(r=>!r);
    const go=()=>{
      if(index===5){
        const task=escritaDesafio(level,escritaTexts(),[],gramWeakTopics()).task;
        dlg.close();showView("escrita");escritaStartTask(task);
      } else {
        const t=compNext(level,index,history);
        run(t,history.some(r=>r.id===t.id),2,true);
      }
    };
    fill(dlg,head("Balanço semanal · "+level),note("Desde "+now.toLocaleDateString("pt-BR")+". Vale a última tentativa de cada área, inclusive no treino livre."),
      ...areas.map((i)=>{
        const r=results[i];
        const status=!r?"Pendente":i===5?r.auto.length+"/3 objetivos":i===2?r.points+"/2 objetivos · autoavaliação":r.points?"Resposta reconhecida":"Rever";
        return note(COMP_AREAS[i]+" · "+status+(r && (r.help||r.ajuda?.length)?" · com apoio":""));
      }),
      index>=0?btn("Continuar · "+COMP_AREAS[index],go,"primary"):note("As seis áreas foram praticadas nesta semana."),
      btn("Voltar",home));
  }
  function home(){
    stopAudio();
    const history=rows(), texts=escritaTexts();
    const select=h("select",{"aria-label":"Nível das tarefas",onchange:()=>{level=select.value;home();}},
      ...["A2","B1","B2"].map(l=>h("option",{value:l,text:l})));
    select.value=level;
    const b=intensiveLocal;
    fill(dlg,head("Minhas competências"),
      b?h("details",{},h("summary",{text:"BLITZ · "+b.known+" entradas vistas"}),
        note("Acertos sem ajuda por tipo de exercício"),...b.modes.map(m=>note(m.mode+" · "+m.right+" de "+m.total))):null,h("div",{class:"row"},select,note("Nível das tarefas · sem certificação")),
      btn("Simulado semanal",()=>{dlg.close();examOpen(level);},"primary"),
      btn("Balanço semanal",weekly),profReport(),
      ...COMP_AREAS.map((name,i)=>{
        const writing=i===5, self=i===2||writing;
        const task=writing?escritaDesafio(level,texts,[],gramWeakTopics()).task:compNext(level,i,history);
        const past=writing?texts.filter(t=>Array.isArray(t.auto)&&ESCRITA_DESAFIOS.some(d=>d.nivel===level&&d.id===t.ref))
          .map(t=>({id:t.ref,at:t.at,points:t.auto.length,help:!!t.ajuda?.length})):
          history.filter(r=>COMP_TASKS.some(t=>t.level===level&&t.area===i&&t.id===r.id));
        const recent=past.filter(r=>r.at>=Date.now()-30*86400000);
        const review=past.some(r=>r.id===task.id);
        const start=()=>{if(writing){dlg.close();showView("escrita");escritaStartTask(task);}else run(task,review,new Set(past.filter(r=>!r.help&&r.points===(i===2?2:1)).map(r=>r.id)).size);};
        return h("div",{class:"comp-line"},h("div",null,h("strong",{text:name}),
          note((self?"Autoavaliação":"Por regra")+" · "+plural(recent.length,"tentativa","tentativas")+" em 30 dias"),
          past.length?h("details",null,h("summary",{text:recent.filter(r=>!r.help).length+" sem apoio registrado em 30 dias"}),
            ...past.slice(0,6).map(r=>note(new Date(r.at).toLocaleDateString("pt-BR")+" · "+(self?r.points+"/"+(writing?3:2)+" objetivos":r.points?"correspondeu":"sem correspondência")+" · "+(r.help?"com apoio":"sem apoio registrado")))):null),
          btn(review?"Revisar":"Praticar",start));
      }),note("A escuta usa a voz do dispositivo. A fala é feita em voz alta, sem gravação. O histórico mostra até seis tentativas por área."));
  }
  function run(t,review,solo,week=false){
    const back=week?weekly:home;
    const oral=t.area===2,audio=t.area===1;
    let help=compPendingHelp.has(t.id),played=false,done=false;
    const answer=h("input",{type:"text",lang:"de","aria-label":"Sua resposta",placeholder:t.area<2?"Em português ou alemão":"Uma palavra em alemão"});
    const aid=h("details",null,h("summary",{text:solo>=2?"Preciso de apoio":audio?"Ver transcrição":"Ver pista"}),note(audio?t.de:oral?t.key:t.hint));
    aid.ontoggle=()=>{if(aid.open){help=true;compPendingHelp.add(t.id);}};
    const status=note("");
    const check=btn(oral?"Já falei":"Conferir",()=>{
      if(done)return;
      if(!oral&&!answer.value.trim()){status.textContent="Escreva uma resposta curta.";answer.focus();return;}
      if(audio&&!played&&!help&&!aid.open){status.textContent="Ouça ou abra a transcrição primeiro.";return;}
      done=true;
      const save=points=>{
        compPendingHelp.delete(t.id);
        progress.practice.skills=compMerge(rows(),[{id:t.id,at:Date.now(),help:help||aid.open,points}]);
        saveProgress(); if(typeof cloudSyncSoon==="function")cloudSyncSoon();
      };
      if(oral){
        const boxes=t.q.split("|").map(()=>h("input",{type:"checkbox"}));
        fill(dlg,head("O que você conseguiu dizer?"),note("Autoavaliação da fala. Marque só o que fez."),
          ...boxes.map((b,i)=>h("label",null,b," "+t.q.split("|")[i])),
          btn("Registrar",()=>{save(boxes.filter(b=>b.checked).length);back();},"primary"));
      }else{
        if(audio)stopAudio();
        const ok=compMatch(t,answer.value); save(+ok);
        fill(dlg,head(ok?"Resposta reconhecida":"Sem correspondência"),h("p",{lang:"de",text:t.de}),note(t.q),
          note("Sua resposta · "+answer.value),note("Referência · "+t.key.split("|")[0]),
          note(ok?"A resposta bate com uma forma prevista.":"Outras formulações podem ser válidas. O Satz só compara formas previstas."),
          btn(week?"Continuar avaliação":"Voltar às competências",back,"primary"));
      }
    },"primary");
    fill(dlg,head(COMP_AREAS[t.area]+" · "+level),note((review?"Revisão":"Nova tarefa")+(solo>=2?" · Tente primeiro sem apoio.":"")),
      audio?btn("Ouvir",()=>{played=true;speak(t.de);}):h("p",{lang:"de",text:t.de}),
      note(t.q.replace("|"," · ")),oral?note("Fale em voz alta, sem gravar."):answer,solo<2?aid:null,status,
      h("div",{class:"row"},check,btn("Voltar",back)),solo>=2?aid:null);
    answer.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)check.click();};
    if(!oral&&!audio)answer.focus();
  }
  dlg.onclose=()=>{stopAudio();dlg.remove();if(currentView==="home")renderHome();};
  document.body.append(dlg);home();dlg.showModal();
  if(Number.isInteger(area)&&area>=0&&area<5){
    const task=compNext(level,area,rows());
    run(task,rows().some(r=>r.id===task.id),0);
  }
}
