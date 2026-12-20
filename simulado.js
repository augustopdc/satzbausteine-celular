"use strict";
// Segunda-feira local, independente de horário de verão.
function examWeek(now=new Date()){
  return shiftKey(dateKey(now),-((now.getDay()+6)%7));
}
function examPaper(week,level){
  const serial=Math.floor(Date.parse(week+"T00:00:00Z")/604800000);
  const pick=(list,k=1)=>list[Math.floor(serial/k)%list.length];
  const advanced=level==="B2",basic=level==="A2";
  const place=pick(["Bahnhof","Rathaus","Stadtmuseum","Theater","Schwimmbad","Kulturzentrum"]);
  const day=pick(["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"]);
  const hour=8+(serial*7)%10, later=hour+2, room=100+(serial*17)%317;
  const count=2+(serial*3)%7, fare=5+serial%11;
  const event=pick(["Sprachkurs","Fotokurs","Kochkurs","Zeichenkurs","Tanzkurs"],3);
  const extra=pick(["wegen einer Baustelle","wegen des Wetters","aus organisatorischen Gründen","wegen einer Veranstaltung"],7);
  const tasks=[
    {de:basic?`Am ${day} treffen wir uns um ${hour} Uhr vor dem ${place}. Zwei Stunden später beginnt die Führung.`:
      `Der für ${hour} Uhr angekündigte Rundgang am ${day} beginnt ${extra} erst um ${later} Uhr. ${advanced?"Wer seine Eintrittskarte noch nicht abgeholt hat, sollte allerdings eine halbe Stunde früher vor Ort sein.":"Wir treffen uns direkt vor dem "+place+"."}`,
      q:advanced?"A que horas deve chegar quem ainda precisa retirar o ingresso? Use HH:MM.":"A que horas começa a visita? Use HH:MM.",
      key:[advanced?later-1:later].map(h=>String(h).padStart(2,"0")+":"+(advanced?"30":"00"))},
    {de:basic?`Der ${event} findet heute in Raum ${room} statt. Bitte bringen Sie etwas zu trinken mit.`:
       `Eine kurze Durchsage zum ${event}. Anders als im Programm angegeben, treffen wir uns nicht in Raum ${room+5}, sondern in Raum ${room}. ${advanced?"Die Anmeldung bleibt dagegen im ursprünglich vorgesehenen Raum.":""}`,
      q:advanced?"Em qual sala fica a inscrição? Digite o número.":"Em qual sala será o curso? Digite o número.",key:[String(advanced?room+5:room)]},
    {de:`Sie möchten am ${day} mit ${count} Freunden das ${place==="Bahnhof"?"Museum":place} besuchen.`,
      q:"Fale em alemão, sem ler uma resposta pronta.",goals:["Expliquei o plano e disse o dia.","Perguntei o preço para o grupo.",basic?"Propus um horário.":advanced?"Comparei duas alternativas e justifiquei minha preferência.":"Propus uma alternativa caso esteja fechado."]},
    {de:basic?`Wir fahren am ${day} mit ___ Bus.`:advanced?`Hätte ich früher von der Änderung am ${day} erfahren, ___ ich die anderen informiert.`:`Ich melde mich an, obwohl der ${event} schon begonnen ___.`,
      q:"Complete a lacuna com uma palavra.",key:[basic?"dem":advanced?"hätte":"hat"]},
    {de:basic?`Die Fahrkarte kostet ${fare} Euro. Ich möchte mit Karte ___.`:advanced?`Gegen die geplante Schließung am ${day} wollen die Anwohner Einspruch ___ (e…).`:`Ich kann am ${day} nicht kommen. Wir müssen den Termin auf nächste Woche ___ (v…).`,
      q:"Complete a lacuna com um verbo no infinitivo.",key:basic?["bezahlen","zahlen"]:advanced?["einlegen","erheben"]:["verschieben","verlegen"]},
    {de:`Ihr ${event} kostet jetzt ${fare+5} Euro mehr. Außerdem beginnt er am ${day} schon um ${hour} Uhr. Schreiben Sie an die Kursleitung.`,
      q:"Escreva uma mensagem em alemão.",goals:["Mencionei a mudança de horário.","Falei sobre o aumento de preço.",basic?"Fiz uma pergunta.":advanced?"Defendi uma solução e respondi a uma possível objeção.":"Propus uma solução e expliquei o motivo."]}
  ];
  const variants=basic?[
    ["Wir treffen uns am "+day+" vor ___ Rathaus.","dem","Ich möchte für "+count+" Personen einen Tisch ___ (r…).","reservieren"],
    ["Am "+day+" fahre ich mit ___ Straßenbahn.","der","Die Fahrt dauert "+fare+" Minuten. Wo muss ich ___ (u…)?","umsteigen"]
  ]:advanced?[
    ["Wegen ___ kurzfristigen Änderung am "+day+" mussten wir umplanen.","der","Wir müssen den Vorschlag bis "+day+" in Betracht ___ (z…).","ziehen"],
    ["Wenn ich den Termin am "+day+" gekannt hätte, ___ ich früher gekommen.","wäre","Die Redaktion wird am "+day+" zum Vorwurf Stellung ___ (n…).","nehmen"]
  ]:[
    ["Der "+event+", ___ am "+day+" beginnt, ist ausgebucht.","der","Für den "+event+" muss ich mich vorher ___ (a…).","anmelden"],
    ["Seit ich den "+event+" besuche, ___ ich mehr gelernt.","habe","Die Fahrt am "+day+" fällt aus. Ich möchte die Buchung ___ (s…).","stornieren"]
  ];
  if(serial%3){
    const [grammar,key,word,answer]=variants[serial%3-1];
    tasks[3].de=grammar;tasks[3].key=[key];tasks[4].de=word;tasks[4].key=[answer];
  }
  return tasks.map((t,area)=>({...t,area,id:week+"/"+level+"/"+area}));
}
function examLevel(){return ["B1","B2"].includes(escritaLevel())?escritaLevel():"A2";}
function examResults(level,week=examWeek()){
  const rows=progress.practice?.professor||[];
  return examPaper(week,level).map(t=>rows.findLast(r=>r.kind==="simulado"&&r.id===t.id));
}
function examComplete(){return examResults(examLevel()).every(Boolean);}
function examOpen(level=examLevel()){
  const week=examWeek(),paper=examPaper(week,level);
  const dlg=h("dialog",{class:"grammar-dialog","aria-label":"Simulado semanal"});
  const btn=(text,onclick,cls="quiet small")=>h("button",{type:"button",class:cls,text,onclick});
  const close=()=>dlg.close();
  function header(label){return h("div",{class:"dialog-head"},h("h2",{text:label}),btn("Fechar",close));}
  function page(){
    stopAudio();
    const results=examResults(level,week), index=results.findIndex(r=>!r);
    if(index===-1){
      fill(dlg,header("Simulado concluído · "+level),h("p",{text:"Primeira tentativa de cada área. Fala e escrita são autoavaliações."}),
        ...results.map((r,i)=>h("p",{text:PROF_AREAS[i]+" · "+(r.ok?"Objetivo atingido":"Retomar")})),
        btn("Voltar ao roteiro",()=>{close();showView("home");},"primary"));
      return;
    }
    const t=paper[index], started=Date.now();
    let heard=false,submitted=false;
    const field=h(index===5?"textarea":"input",{lang:"de","aria-label":"Sua resposta",autocomplete:"off"});
    const status=h("p",{class:"muted","aria-live":"polite"});
    const sound=btn("Ouvir",()=>{heard=true;speak(t.de);});
    const prompt=h("p",{lang:"de",class:"de",text:t.de});
    function save(ok){
      if(submitted)return;
      if(examResults(level,week)[index]){
        page();return;
      }
      submitted=true;
      profRecord("simulado",t.id,index,ok,Date.now()-started);
      stopAudio();
      fill(dlg,header(ok?"Objetivo atingido":"Para retomar"),prompt,
        index!==2?h("p",{lang:"de",text:field.value}):null,
        h("p",{text:t.key?"Referência · "+t.key.join(" / "):"Autoavaliação registrada. A resposta não foi gravada."}),
        btn(index===5?"Ver resultado":"Continuar",page,"primary"));
    }
    function check(){
      if(index===1&&!heard){status.textContent="Ouça primeiro.";return;}
      if(index!==2&&!field.value.trim()){status.textContent="Escreva sua resposta.";return;}
      if(t.key){
        const value=field.value.trim().toLowerCase().replace(/[.!?]$/,"").replace(/^(\d):/,"0$1:");
        save(t.key.includes(value));return;
      }
      const boxes=t.goals.map(()=>h("input",{type:"checkbox"}));
      fill(dlg,header("Autoavaliação"),index===5?h("p",{lang:"de",text:field.value}):null,
        ...boxes.map((box,i)=>h("p",null,h("label",null,box," "+t.goals[i]))),
        btn("Registrar",()=>save(boxes.every(b=>b.checked)),"primary"));
    }
    fill(dlg,header(PROF_AREAS[index]+" · "+(index+1)+"/6"),
      h("p",{class:"muted",text:"Simulado da semana · "+level+" · sem certificação"}),
      index===1?sound:prompt,h("p",{text:t.q}),index===2?null:field,status,
      btn(t.goals?"Avaliar minha resposta":"Conferir",check,"primary"));
  }
  dlg.onclose=()=>{stopAudio();dlg.remove();if(currentView==="home")renderHome();};
  document.body.append(dlg);dlg.showModal();page();
}
