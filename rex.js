"use strict";
/* Os onze segundos do Rex. As quatro versões compartilham fatos e decisões.
   O texto do aluno é produção livre. Só os destinos e as ações mudam a rota. */
const REX_LEVELS = ["A1","A2","B1","B2"];
const REX_ENDINGS = ["sound","live","silent"];
const REX_LENGTHS = {short:3, normal:5, long:8};
const REX_TITLES = {sound:"A gravação", live:"O microfone", silent:"A plateia"};

// Só a versão mais recente da partida e os finais descobertos viajam entre aparelhos.
function rexState(raw = {}) {
  const s = raw || {}, valid = (list,x,def) => list.includes(x) ? x : def;
  const pick = (list,x) => valid(list,x,"");
  const size = valid(Object.keys(REX_LENGTHS),s.size,"normal");
  const state = {
    at:Number.isSafeInteger(s.at) && s.at > 0 ? s.at : 0,
    level:valid(REX_LEVELS,s.level,"A2"), size,
    depth:valid(["direct","clues","hidden"],s.depth,"clues"),
    adapt:s.adapt === true, streak:s.streak === 1 ? 1 : 0,
    step:Math.max(0,Math.min(REX_LENGTHS[size],Math.trunc(Number(s.step) || 0))),
    route:pick(["bar","booth"],s.route), ear:pick(["dad","crowd"],s.ear),
    ending:pick(REX_ENDINGS,s.ending), found:REX_ENDINGS.filter(k => Array.isArray(s.found) && s.found.includes(k)),
    notes:Array.isArray(s.notes) ? s.notes.slice(0,8).map(n => String(n || "").slice(0,600)) : []
  };
  if (!state.route) state.step = 0;
  if (state.step >= REX_LENGTHS[size] && !state.ending) state.step--;
  if (state.step < REX_LENGTHS[size]) state.ending = "";
  state.notes = state.notes.slice(0,state.step);
  if (state.ending && !state.found.includes(state.ending)) state.found.push(state.ending);
  return state;
}
function rexMerge(a,b) {
  const x = rexState(a), y = rexState(b);
  return rexState({...((y.at > x.at || (x.at === y.at && JSON.stringify(y) > JSON.stringify(x))) ? y : x),found:[...x.found,...y.found]});
}
function rexStages(s) {
  if (s.size === "short") return ["start","tape","last"];
  const v = ["start",s.route || "booth","tape","nele","last"];
  if (s.size === "long") v.splice(2,1,"clock","tape",s.ear || "dad","proof");
  return v;
}
function rexScene(s) { return s.ending || rexStages(s)[s.step]; }
function rexPages(s) {
  const key = rexScene(s);
  if (s.size !== "short") return [key];
  if (key === "tape") return [s.route,"tape"];
  if (key === "last") return ["nele","last"];
  return [key];
}
const REX_ACTIONS = {
  start: [["bar",/\b(bar|theke|toni|tresen)\b/],["booth",/\b(kabine|vorführraum|vorfuehrraum|projektor|vorführkabine)\b/]],
  tape: [["dad",/\b(vater|vaters|papa|mann|mannes|paul|löffel|loeffel|eis)\b/],["crowd",/\b(fans|pfiff|pfiffe|pfeifen|jubel|stadion|publikum|zuschauer)\b/]],
  last: [["sound",/\b(kassette|aufnahme|tonband|band|tonaufnahme)\b/],["live",/\b(mikro|mikrofon|live)\b|\bnele\b.*\b(sprechen|kommentieren|erzählen|reden)\b/],["silent",/\b(stumm|stille|still|schweigen|tonlos)\b|ohne (?:den )?ton\b|\bpublikum\b.*\b(kommentieren|rufen|jubeln)\b/]]
};
// Só para decidir o caminho. O caderno mantém a grafia original do aluno.
const REX_CUES = {
  start:["kabine","projektor","vorführraum"],
  tape:["löffel","pfiffe","stadion","publikum"],
  last:["kassette","mikrofon","aufnahme","tonband"]
};
function rexIntent(key,text) {
  const value = text.toLocaleLowerCase("de").normalize("NFC").replace(/\p{L}+/gu, word => {
    if (word.length < 5) return word;
    const near = (REX_CUES[key] || []).filter(cue => Math.abs(word.length-cue.length) <= 1 && levenshtein(word,cue) <= 1);
    return near.length === 1 ? near[0] : word;
  });
  const hits = (REX_ACTIONS[key] || []).filter(([,pattern]) => pattern.test(value));
  if (hits.length !== 1 || /\b(nicht|kein(?:e|er|en|em|es)?|nie|weder|statt|anstatt)\b/.test(value) ||
      /\bohne (?!(?:den )?ton\b)/.test(value)) return "";
  return hits[0][0];
}
function rexAdvance(s,text,help) {
  const key = rexScene(s), value = text.trim().slice(0,600);
  if (s.ending || !/\p{L}/u.test(value)) return null;
  const action = key === "start" || key === "last" || (key === "tape" && s.size === "long");
  const intent = action && rexIntent(key,value);
  if (action && !intent) return null;
  const n = {...s, step:s.step+1,notes:[...s.notes,value]};
  if (key === "start") n.route = intent;
  if (key === "tape" && intent) n.ear = intent;
  if (key === "last") n.ending = intent;
  if (s.adapt && !n.ending) {
    // Ritmo de leitura escolhido pelo aluno, nunca uma nota por acerto.
    const delta = help ? -1 : s.streak ? 1 : 0;
    n.level = REX_LEVELS[Math.max(0,Math.min(3,REX_LEVELS.indexOf(s.level)+delta))];
    n.streak = help || delta ? 0 : 1;
  }
  return rexState(n);
}
const REX_TASKS = {
  start:["Pergunte pela fita no bar ou vá à cabine.","A cabine e o bar ainda estão abertos. Diga a Mara onde procurar.","Só dá tempo de ir a um lugar. No bar está o ex-goleiro. Na cabine, o projetor. Para onde você vai?","die Bar · die Kabine"],
  booth:["Diga a Mara de quem é a letra.","Pergunte a Mara como ela reconheceu a letra.","Explique por que a letra no rótulo não prova quem fez a gravação.","die Handschrift · erkennen"],
  bar:["Pergunte a Toni sobre o jogo.","Pergunte como a fita chegou às mãos dele.","Toni quer esquecer aquele gol. Convença-o a deixar você ouvir a fita.","das Tor · die Kassette · behalten"],
  clock:["Diga a hora do gol.","Compare a hora do jogo com a do ingresso.","Por que alguém guardaria um ingresso de cinema junto com o horário de um gol? Registre sua hipótese.","um … Uhr · früher · später"],
  tape:["Diga quem está falando.","O que você ouve além do gol? Conte a Mara.","O que soa estranho para uma transmissão do estádio? Explique a Mara.","die Stimme · das Eis · der Löffel"],
  listen:["Peça para ouvir o homem ou os torcedores de novo.","Escolha um som para investigar. Peça a voz do homem ou os assobios.","Mara pode isolar uma faixa. Diga qual som merece atenção e por quê.","der Mann · die Fans · die Pfiffe"],
  dad:["Diga a Mara o que ouviu.","Pergunte a Mara por uma lembrança do pai.","Como você perguntaria a Mara se ela quer ouvir a voz do pai de novo, sem pressioná-la?","noch einmal · möchtest du"],
  crowd:["Diga de onde vem o som.","Explique a coincidência dos assobios.","Formule uma hipótese sobre onde gravaram a fita e dê uma evidência.","derselbe · der Lautsprecher"],
  proof:["Diga quem trabalhou na rádio.","Compare o que diz o jornal com o que ouviu.","Como o jornal e a fita podem estar certos ao mesmo tempo? Escreva sua teoria antes de procurar Nele.","live · die Zeitung · die Aufnahme"],
  nele:["Pergunte a Nele se ela quer falar.","Pergunte por que Nele guardou a gravação.","Faça uma pergunta sobre a diferença entre a transmissão e o que aconteceu no cinema.","damals · sich bewerben"],
  last:["Diga a Mara se quer a fita, o microfone ao vivo ou o filme sem som.","Decida o que a plateia vai ouvir. Dê uma instrução a Mara.","Você tem onze segundos de filme. Diga como usá-los e por quê. O que deve ficar só entre as irmãs?","die Kassette · das Mikrofon · ohne Ton"]
};
function rexTask(s) {
  const key = rexScene(s), k = key === "tape" && s.size === "long" ? "listen" : key;
  const task = REX_TASKS[k];
  if (!task) return null;
  const index = ["direct","clues","hidden"].indexOf(s.depth);
  const language = ["Uma frase curta basta.","Conte em uma ou duas frases.","Ligue sua resposta a um motivo.","Leve em conta outra interpretação."][REX_LEVELS.indexOf(s.level)];
  return {goal:task[index], words:task[3], language, action:k === "listen" || k === "start" || k === "last"};
}

// Uma fala curta, se o jogador tiver puxado o assunto na cena anterior.
function rexReply(s) {
  const prev = rexStages(s)[s.step-1], text = (s.notes[s.step-1] || "").toLocaleLowerCase("de");
  if (prev === "bar" && /tor|spiel|ball|gehalten/.test(text)) return [
    "Toni: „Die Sonne! Ich sehe den Ball nicht. Das sage ich seit 1996.“",
    "Toni: „Die Sonne war schuld. Das sage ich seit 1996.“",
    "Toni: „Die Sonne hat mich geblendet. Frag bloß nicht, ob es geregnet hat.“",
    "Toni: „Mir stand die Sonne im Gesicht. Falls du dich an den Regen erinnerst, behalt das bitte für dich.“",
    "Toni põe a culpa no sol."
  ];
  if (prev === "booth" && /schrift|schreib|geschrieben|vater|papa/.test(text)) return [
    "Mara: „Papa schreibt so. Hier, auf der Karte. Und hier, auf der Tür.“",
    "Mara: „Schau mal auf die Tür. Papa hat hier alles beschriftet.“",
    "Mara: „Siehst du das Schild an der Tür? Papa hat sogar die Tür mit Tür beschriftet.“",
    "Mara: „Papa war gründlich. Da drüben hat er sogar ein Etikett mit der Aufschrift Tür an die Tür geklebt.“",
    "Mara mostra outras etiquetas escritas pelo pai."
  ];
  if (prev === "nele" && /radio|warum|wieso|bewerb|geschickt|gesendet/.test(text)) return [
    "Nele: „Ich hatte Angst. Ich war erst sechzehn.“",
    "Nele: „Ich war sechzehn. Ich hatte Angst vor einer Antwort.“",
    "Nele: „Mit sechzehn hatte ich vor einem Nein weniger Angst als vor einem Ja.“",
    "Nele: „Mit sechzehn wusste ich genau, was ich bei einer Absage tun würde. Aber stell dir vor, die hätten zugesagt.“",
    "Nele tinha dezesseis anos e medo da resposta da rádio."
  ];
  return null;
}

const REX_DRAFT = "satzbausteine.rex.draft";
function rexSetupNode() {
  const s = rexState(progress.practice?.rex);
  return h("section", {class:"scene-group", id:"rexShelf"},
    h("p", {class:"label", text:"História interativa · A1 a B2"}),
    h("h2", {text:"Os onze segundos do Rex"}),
    h("p", {text:"Última sessão do cinema. O goleiro leva o mesmo gol desde 1996. Hoje, pela primeira vez, sem som."}),
    h("div", {class:"row"},
      h("button", {id:"rexOpen", type:"button", class:"small primary", onclick:rexOpen},
        s.ending ? "Rever o final" : s.at ? "Continuar a história" : "Entrar no cinema"),
      s.at ? h("span", {class:"muted small-text", text:s.level + " · " + (s.ending ? s.found.length + " de 3 finais" : "Cena " + (s.step+1) + " de " + REX_LENGTHS[s.size])}) : null));
}
function rexOpen() {
  if ($("rexDialog")) return;
  let s = rexState(progress.practice?.rex), help = false;
  const dlg = h("dialog", {id:"rexDialog", class:"grammar-dialog", "aria-labelledby":"rexTitle"});
  const btn = (label,onclick,cls="small") => h("button", {type:"button",class:cls,onclick},label);
  const muted = text => h("p", {class:"muted small-text",text});
  const head = title => h("div", {class:"dialog-head"},h("h2",{id:"rexTitle",text:title}),btn("Fechar",()=>dlg.close(),"quiet small"));
  function save(next) {
    const p = progress.practice || (progress.practice = {});
    if ((p.rex?.at || 0) > s.at) {
      s = rexState(p.rex);
      toast("A história avançou em outro aparelho. Abri a cena mais recente.");
      render();
      return false;
    }
    s = rexState({...next,at:Math.max(Date.now(),s.at+1)});
    p.rex = s;
    saveProgress();
    if (typeof cloudSyncSoon === "function") cloudSyncSoon();
    return true;
  }
  function field(name,label,options,selected,onchange) {
    const sel = h("select",{id:"rex-"+name,"aria-label":label},
      ...Object.entries(options).map(([value,text])=>h("option",{value,text})));
    sel.value = selected;
    if (onchange) sel.addEventListener("change",()=>onchange(sel.value));
    return h("label", {class:"rex-field"},label,sel);
  }
  const levels = Object.fromEntries(REX_LEVELS.map(k=>[k,k]));
  function setup() {
    stopAudio();
    fill(dlg,head("Os onze segundos do Rex"),
      h("p",{text:"Mara cuida do projetor. Faltam vinte e dois minutos para a última sessão."}),
      muted("O tempo faz parte da história. Você pode parar e voltar quando quiser."),
      field("level","Alemão",levels,s.level),
      field("depth","Investigação",{direct:"Direta · buscar fatos",clues:"Com pistas · ligar os fatos",hidden:"Elaborada · defender uma teoria"},s.depth),
      field("size","Duração",{short:"Rápida · 3 cenas",normal:"Normal · 5 cenas",long:"Longa · 8 cenas"},s.size),
      h("label",{class:"rex-field"},h("input",{type:"checkbox",id:"rexAdapt",checked:s.adapt}),"Ajustar o alemão durante a história"),
      muted("Com o ajuste ativo, consultar o sentido em português ou uma pista reduz um nível na próxima cena. Duas cenas sem ajuda aumentam um nível. Você pode mudar quando quiser."),
      h("div",{class:"row"},btn("Começar a sessão",()=>{
        if (!save({found:s.found,level:$("rex-level").value,depth:$("rex-depth").value,size:$("rex-size").value,adapt:$("rexAdapt").checked})) return;
        safeWrite(REX_DRAFT,null);
        help = false;
        render();
      },"primary"),s.at ? btn("Voltar",render,"quiet small") : null));
    dlg.scrollTop = 0;
  }
  function render() {
    stopAudio();
    const key = rexScene(s), pages = rexPages(s), [clock,place] = REX_PLACES[key];
    const lang = REX_LEVELS.indexOf(s.level);
    const passages = pages.map(k=>REX_TEXT[k]);
    const reply = rexReply(s);
    if (reply) passages.unshift(reply);
    if (s.ending) passages.push(s.route === "bar"
      ? ["Toni bleibt bis zum Schluss.","Toni bleibt, bis das Licht angeht.","Toni bleibt sitzen, bis das Licht wieder angeht.","Als das Licht angeht, sitzt Toni immer noch in der letzten Reihe.","Toni fica até o fim."]
      : ["Mara gibt dir den Schlüssel.","Mara gibt dir den Schlüssel zur Kabine.","Mara legt dir den Schlüssel zur Kabine in die Hand.","Beim Hinausgehen drückt dir Mara den Schlüssel zur Vorführkabine in die Hand.","Mara entrega a você a chave da cabine."]);
    const words = passages.map(p=>p[lang]);
    const draft = safeRead(REX_DRAFT,null);
    const same = draft && draft.at === s.at && draft.key === key;
    help = !!(same && draft.help);
    const history = s.notes.length ? h("details",null,h("summary",{text:"Caderno da sessão"}),
      ...s.notes.map((n,i)=>h("div",null,muted(REX_PLACES[rexStages(s)[i]][1]),h("p",{lang:"de",text:n})))) : null;
    const input = h("textarea",{id:"rexInput",lang:"de",rows:3,maxLength:600,"aria-label":"Sua fala em alemão",placeholder:"Escreva em alemão…"});
    input.value = same && typeof draft.text === "string" ? draft.text : "";
    const keep = ()=>safeWrite(REX_DRAFT,{at:s.at,key,help,text:input.value});
    input.addEventListener("input",keep);
    function support(label,body) {
      const el = h("details",null,h("summary",{text:label}),body);
      el.addEventListener("toggle",()=>{ if (el.open && el.isConnected && !s.ending) { help = true; keep(); } });
      return el;
    }
    const settingsRow = field("level","Alemão",levels,s.level,level=>{
      if (!save({...s,level,adapt:false,streak:0})) return;
      keep();
      render();
    });
    const common = [head(s.ending ? "Fim · " + REX_TITLES[key] : place),
      h("div",{class:"row between"},muted(clock + " · " + (s.ending ? s.found.length + " de 3 finais" : "Cena " + (s.step+1) + " de " + REX_LENGTHS[s.size])),settingsRow),
      ...words.map(t=>h("p",{class:"es-prompt",lang:"de",text:t})),
      h("div",{class:"row"},btn("Ouvir",()=>{ stopAudio(); speak(words.join(" ")); },"quiet small"),
        support("Sentido em português",muted(passages.map(p=>p[4]).join(" "))))];
    if (s.ending) {
      fill(dlg,...common,history,
        h("div",{class:"row"},btn("Sair do cinema",()=>dlg.close(),"primary"),btn("Jogar de novo",setup)));
    } else {
      const task = rexTask(s);
      const warning = h("p",{class:"muted",role:"status",hidden:true});
      input.addEventListener("input",()=>{ warning.hidden = true; });
      const next = () => {
        const value = input.value.trim(), n = rexAdvance(s,value,help);
        if (!n) {
          warning.textContent = !/\p{L}/u.test(value) ? "Escreva uma fala antes de continuar." :
            "Não consegui identificar uma única ação. Escreva só uma destas expressões ou use uma delas numa frase afirmativa. " + task.words;
          warning.hidden = false;
          input.focus();
          return;
        }
        if (!save(n)) return;
        profRecord("rex",key,5,!help);
        safeWrite(REX_DRAFT,null);
        render();
      };
      fill(dlg,...common,h("p",{text:task.goal}),muted(task.language),input,warning,
        h("div",{class:"row"},btn(s.step+1 === REX_LENGTHS[s.size] ? "Abrir a sessão" : "Continuar",next,"primary"),
          support("Pista",h("span",{lang:"de",text:task.words}))),
        history,
        h("details",null,h("summary",{text:"Sobre esta partida"}),
          muted("Suas falas ficam no caderno e acompanham a sincronização do Satz. O rascunho fica neste aparelho. O jogo reconhece palavras de ação e não dá nota de gramática."),
          muted(s.adapt ? "Ajuste de nível ativo. Ao escolher o nível manualmente, você fixa o alemão." : "Nível fixo. Você pode mudá-lo acima."),
          btn("Recomeçar",()=>{ if (confirm("Recomeçar e substituir o caderno desta partida? Seus finais serão mantidos.")) setup(); },"quiet small")));
    }
    dlg.scrollTop = 0;
  }
  document.body.append(dlg);
  dlg.addEventListener("close",()=>{
    stopAudio(); dlg.remove();
    const shelf = $("rexShelf");
    if (shelf) shelf.replaceWith(rexSetupNode());
  },{once:true});
  if (s.at) render(); else setup();
  dlg.showModal();
}
const REX_PLACES = {
  start: ["21:38", "Mara · Projeção"],
  booth: ["21:41", "Cabine"],
  bar: ["21:41", "Bar do cinema"],
  clock: ["21:44", "Verso do ingresso"],
  tape: ["21:47", "Fita 7"],
  dad: ["21:50", "A voz no fundo"],
  crowd: ["21:50", "A arquibancada"],
  proof: ["21:53", "Correio da cidade · 1996"],
  nele: ["21:56", "Nele · Poltrona 8"],
  last: ["21:59", "Mara · Projeção"],
  sound: ["22:00", "Onze segundos"],
  silent: ["22:00", "Onze segundos"],
  live: ["22:00", "Onze segundos"]
};
// A1, A2, B1, B2 e apoio em português.
const REX_TEXT = {
  start: [
    "Heute Abend schließt das Kino Rex. Für immer. Mara zeigt dir einen alten Film. Ein Fußballspiel. Der Ball ist im Tor. Du hörst nichts. Elf Sekunden lang.",
    "Heute läuft der letzte Film im Rex. Morgen schließt das Kino für immer. Mara zeigt dir ein Fußballspiel von 1996. Genau beim Tor fehlt der Ton. Elf Sekunden.",
    "Mara spult die Szene zurück. Wieder rollt der Ball über die Linie. Wieder fehlen genau elf Sekunden Ton. In zwanzig Minuten soll der Film laufen, zum letzten Mal im Rex.",
    "Mara lässt den Ball zum dritten Mal über die Linie rollen. Mitten im Jubel verstummt der Film für exakt elf Sekunden. In gut zwanzig Minuten beginnt die letzte Vorstellung in der Geschichte des Rex.",
    "O Rex vai fechar de vez. Mara testa um filme de futebol. Bem no gol, o som some por onze segundos."
  ],
  booth: [
    "Neben dem Projektor liegt eine Kassette. Auf dem Etikett steht: „Tor, 1996“. Mara sagt: „Das ist Papas Schrift.“",
    "Hinter dem Projektor findest du eine Kassette. „Tor, 1996“ steht darauf. Mara erkennt die Schrift ihres Vaters.",
    "Unter dem Projektor klemmt eine Kassette. Als Mara die krumme Neun auf dem Etikett sieht, lacht sie. „Die hat Papa immer verkehrt herum angefangen.“",
    "Du ziehst eine Kassette unter dem wackligen Projektor hervor. Jetzt steht er schief. Mara streicht über die krumme Neun auf dem Etikett. „Unverkennbar Papa. Sogar seine Neunen hinken.“",
    "Na cabine há uma fita do jogo de 1996. Mara reconhece a letra do pai."
  ],
  bar: [
    "An der Bar sitzt Toni. „Ich war im Tor“, sagt er. „Der Ball war drin. Leider.“ Er gibt dir eine Kassette von Maras Vater.",
    "Toni an der Bar war damals der Torwart. „Ja, der Ball war drin. Leider.“ Aus seiner Jacke holt er eine Kassette von Maras Vater.",
    "Der Mann hinter der Bar wischt sich die Hände an der Hose ab. „Jedes Mal, wenn ihr den Film zeigt, kassiere ich das Tor noch mal.“ Toni gibt dir eine Kassette von Maras Vater.",
    "„Dreißig Jahre lang hab ich den Kasten sauber gehalten. Und ausgerechnet diese Szene hebt ihr auf.“ Toni, damals im Tor, fischt eine Kassette aus der Keksdose. Maras Vater hat sie ihm anvertraut.",
    "Toni era o goleiro que levou o gol. Ele guardou uma fita do pai de Mara."
  ],
  clock: [
    "Ein Ticket fällt aus der Hülle. Zwei Zeiten: 16:10 und 20:15. Das Spiel war am Nachmittag.",
    "In der Hülle liegt eine Kinokarte. Hinten steht 16:10 Uhr, vorne 20:15 Uhr. Das Spiel war am Nachmittag.",
    "Aus der Hülle rutscht eine Eintrittskarte fürs Rex. Vorne steht 20:15 Uhr. Auf der Rückseite hat jemand die Uhrzeit des Tores notiert: 16:10 Uhr.",
    "In der Hülle steckt eine Kinokarte für die Abendvorstellung um 20:15 Uhr. Die Rückseite trägt einen Vermerk in Bleistift: „16:10 Uhr, 1:0“. Mehr als vier Stunden liegen dazwischen.",
    "O ingresso marca uma sessão às 20h15. Atrás, o horário do gol, 16h10."
  ],
  tape: [
    "Du drückst auf Play. Eine Frau ruft: „Links! Jetzt! Tor!“ Ein Mann sagt leise: „Nele, dein Eis.“ Dann hörst du einen Löffel.",
    "Eine Frau ruft auf der Kassette: „Links! Jetzt! Tor!“ Im Hintergrund sagt ein Mann: „Nele, dein Eis schmilzt.“ Ein Löffel fällt auf den Boden.",
    "Die Stimme einer Frau überschlägt sich: „Links! Jetzt! Tor!“ Unter dem Jubel ist ein Mann zu hören. „Nele, dein Eis schmilzt.“ Dann fällt ein Löffel auf die Fliesen.",
    "Eine Frau schreit sich beim Tor die Seele aus dem Leib. Durch den anschwellenden Jubel dringt eine beiläufige Bemerkung: „Nele, dein Eis schmilzt.“ Ein Löffel scheppert auf den Fliesen.",
    "Uma mulher narra o gol. Um homem lembra a Nele que o sorvete está derretendo. Uma colher cai."
  ],
  dad: [
    "Mara hört die Kassette noch einmal. „Das ist Papa. Er arbeitet hier.“ Sie wartet kurz. „Er hat hier gearbeitet.“",
    "Mara dreht den Ton lauter. „Papa hat hier Eis verkauft. Seit seinem Tod habe ich seine Stimme nicht mehr gehört.“",
    "„Papa hat das Eis hier selbst gemacht. Zitrone, Schokolade und eine Sorte, die keiner wollte.“ Mara spult zurück. Seit seinem Tod hört sie ihn zum ersten Mal wieder.",
    "„Papa hat sein Leben lang behauptet, sein Gurkeneis sei der Zeit voraus.“ Mara spult bis zum Klirren zurück. Es ist das erste Mal seit seinem Tod, dass sie ihn wieder hört.",
    "Mara reconhece a voz do pai, que vendia sorvete no Rex. É a primeira vez que volta a ouvi-lo desde que ele morreu."
  ],
  crowd: [
    "Du hörst die Fans zweimal. Immer der gleiche Pfiff. Mara sagt: „Das ist der Ton aus dem Film.“",
    "Du hörst zweimal denselben Pfiff. Mara kennt das Geräusch. Es kommt aus dem Film. Jemand hat das Spiel im Kino gesehen.",
    "Ein schriller Pfiff, dann noch einer. Mara lässt den Film laufen. Die Pfiffe passen genau. Die Fans auf der Kassette kommen aus den Lautsprechern des Rex.",
    "Ein Zuschauer pfeift zweimal durch die Zähne. Als Mara den Film parallel laufen lässt, decken sich die Pfiffe bis auf den letzten Ton. Der vermeintliche Stadionlärm stammt aus dem Kinosaal.",
    "Os assobios coincidem com o áudio do filme. A torcida na fita sai das caixas de som do Rex."
  ],
  proof: [
    "Die Zeitung sagt: „Paul König spricht beim Spiel.“ Paul ist Maras Vater. Aber wer ruft „Tor“?",
    "In der Zeitung steht, dass Paul König das Spiel kommentiert hat. Paul war Maras Vater. Auf der Kassette ruft aber eine Frau „Tor!“",
    "Der Lokalteil nennt Paul König als Kommentator des Spiels. Mara legt den Artikel neben die Kassette. „Papa hat damals fürs Radio gearbeitet. Aber hör doch mal genau hin.“",
    "Laut Lokalzeitung hat Paul König die Partie live kommentiert. Dass sein Name auf der Kassette steht, scheint dazu zu passen. Bloß hört sich der Mann mit dem Eis kaum so an, als säße er am Mikrofon.",
    "O jornal atribui a transmissão ao vivo a Paul, pai de Mara. A fita registra uma voz diferente narrando o gol."
  ],
  nele: [
    "Nele sitzt in Reihe eins. „Ich bin Maras Schwester. Papa war im Stadion. Abends war ich hier. Ich wollte auch mal ins Radio.“",
    "Nele sitzt in der ersten Reihe. Sie ist Maras Schwester. „Papa war nachmittags im Stadion. Abends haben wir hier geübt. Ich wollte auch ins Radio.“",
    "Nele, Maras ältere Schwester, rückt ihre Tasche vom Nachbarsitz. „Papa hat das Spiel live kommentiert. Abends durfte ich hier im leeren Kino üben. Die Kassette war für meine Bewerbung beim Radio.“",
    "Nele, Maras ältere Schwester, macht dir Platz. „Tagsüber saß Papa auf der Pressetribüne. Abends hat er mir den Film vorgeführt, bis ich ohne Zettel auskam. Meine erste Bewerbung beim Radio. Abgeschickt hab ich sie nie.“",
    "Nele é irmã de Mara. O pai narrou o jogo ao vivo. À noite, ela treinou no cinema para tentar uma vaga na rádio."
  ],
  last: [
    "Mara: „Die Leute warten. Wir haben noch eine Minute.“ Nele nickt. „Ihr könnt die Kassette spielen. Oder ich spreche heute selbst.“",
    "Mara schaut auf die Uhr. Noch eine Minute. Nele sagt: „Ihr dürft die Kassette spielen. Ich kann aber auch live sprechen.“",
    "Noch eine Minute. „Von mir aus könnt ihr die Aufnahme nehmen“, sagt Nele. „Oder ihr gebt mir das Mikro. Diesmal ist der Saal wenigstens voll.“",
    "Mara hält den Finger über der Starttaste. Nele räuspert sich. „Die Aufnahme dürft ihr verwenden. Aber falls ihr zufällig ein Mikrofon übrig habt, würde ich es heute gern vor Publikum versuchen.“",
    "Falta um minuto. Nele autoriza tocar a fita ou narrar ao vivo. Mara espera sua decisão."
  ],
  sound: [
    "Das Tor. Dann Papas Stimme. Mara lacht und weint. „Noch mal, bitte.“ Der Film läuft zurück. Der Ball fliegt aus dem Tor.",
    "Nach dem Tor hört der ganze Saal den Satz mit dem Eis. Mara lacht. Sie spult zurück. Der Ball fliegt aus dem Tor. Jemand ruft: „Endlich!“",
    "Beim Satz mit dem Eis prustet Mara los. Sie lässt den Film rückwärts laufen. Als der Ball aus dem Netz springt, brüllt einer hinten im Saal: „Den hab ich gehalten!“",
    "Mara will die beiläufige Bemerkung ihres Vaters noch einmal hören und lässt den Film zurücklaufen. Als der Ball aus dem Netz in die Arme des Torwarts fliegt, ruft einer aus der letzten Reihe: „Den hab ich gehalten!“",
    "Mara volta o filme para ouvir o pai outra vez. A bola sai do gol e volta para o goleiro."
  ],
  silent: [
    "Elf Sekunden ohne Ton. Dann ruft der ganze Saal: „Tor!“ Nele nimmt die Kassette. „Die hören wir später, Mara. Nur wir zwei.“",
    "Der Film bleibt elf Sekunden lang stumm. Dafür schreit der ganze Saal „Tor!“. Nele steckt die Kassette ein. „Die hören wir nachher zusammen, Mara.“",
    "Du lässt die Lücke. Der Saal übernimmt den Kommentar, samt Pfiffen und Protesten. Nele steckt die Kassette ein. „Nachher bei mir, Mara? Ich hab noch Eis.“",
    "Elf Sekunden lang bleibt die Tonspur leer. Das Publikum füllt sie mit einem erstaunlich präzisen Durcheinander aus Pfiffen, Jubel und Abseitsrufen. Nele steckt die Kassette ein und hakt sich bei Mara unter.",
    "Você mantém o silêncio do filme. O público faz a narração e as irmãs ficam com a fita."
  ],
  live: [
    "Nele spricht ins Mikrofon. „Links! Jetzt!“ Der Ball ist im Tor. Mara bringt zwei Becher Eis. Nele sagt: „Heute esse ich zuerst.“",
    "Nele nimmt das Mikrofon. Sie ruft „Tor!“ und der Saal steht auf. Mara bringt ihr ein Eis. „Diesmal esse ich es gleich“, sagt Nele.",
    "Nele trifft den richtigen Moment auf die Sekunde. Noch bevor der Applaus aufhört, drückt Mara ihr einen Eisbecher in die Hand. „Diesmal“, sagt Nele ins offene Mikrofon, „esse ich es gleich.“",
    "Nele erwischt den Augenblick, in dem der Ball die Linie überquert, auf die Silbe genau. Mara reicht ihr einen Eisbecher. „Diesmal esse ich es gleich“, sagt Nele, ohne das Mikrofon auszuschalten. Der Saal hört den Löffel am Glas.",
    "Nele narra ao vivo. Mara traz sorvete. Com o microfone aberto, Nele diz que desta vez vai tomar logo."
  ]
};
