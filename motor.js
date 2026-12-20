"use strict";
/* Hoje · improvisos de uma frase. O padrão detecta um trecho, nunca aprova a resposta.
   Cada trio muda o cenário mantendo um alvo. IDs estáveis para a sincronização. */
const MOTOR_SCENES = [
  ["hotel","dativ","Um fantasma no hotel","O hóspede do quarto 13 sumiu. Conte à recepção que você conversou com o fantasma.","mit + dativo","Ich habe mit dem Geist gesprochen.",/\bmit (?:dem|einem) geist\b/],
  ["troca","dativ","Ingresso sobrando","Você tem um ingresso a mais para o jogo. Diga a um amigo que vai dá-lo ao irmão dele.","O destinatário fica no dativo.","Ich gebe deinem Bruder die Karte.",/\bdeinem bruder\b/],
  ["ceu","dativ","Vizinho de outro planeta","Uma nave pousou na rua. Conte com quem tomou café. Era um alienígena!","Depois de mit, use o dativo. O substantivo é der Außerirdische.","Ich habe mit einem Außerirdischen Kaffee getrunken.",/\bmit (?:dem|einem) außerirdischen\b/],
  ["pizza","akkusativ","Pizza de madrugada","A pizzaria entrega até no observatório. Peça também um suco de maçã.","der Apfelsaft como objeto direto","Ich hätte gern einen Apfelsaft dazu.",/\beinen apfelsaft\b/],
  ["gramado","akkusativ","Invasor no gramado","Um cachorro interrompeu a final. Conte que viu o cachorro no campo.","sehen + objeto direto","Ich habe den Hund auf dem Platz gesehen.",/\bden hund\b/],
  ["filme","akkusativ","Suspense sem susto","Seu amigo adora terror. Recomende um filme sem revelar o final.","empfehlen + einen …","Ich empfehle dir einen Horrorfilm aus Japan.",/\beinen (?:\p{L}+en )?(?:horrorfilm|film|thriller)\b/u],
  ["saturno","nebensatz","O telescópio sumiu","Você perdeu a primeira hora da festa procurando o telescópio. Explique o atraso com weil.","Com weil, leve o verbo conjugado ao fim.","Ich bin spät dran, weil ich mein Teleskop gesucht habe.",/\bweil .+ (?:habe|hatte|musste|war|konnte|ist|bin|hätte|wollte|suche)$/],
  ["placar","nebensatz","Um gol no elevador","Você gritou no elevador ao ouvir o gol do Santos. Explique o susto ao vizinho com weil.","Use weil e deixe o auxiliar no fim.","Ich habe geschrien, weil Santos ein Tor geschossen hat.",/\bweil .+ (?:hat|habe|hatte|war|wurde|ist|bin|hätte|konnte)$/],
  ["segredo","nebensatz","A última cena","Seu amigo quer contar o final da série. Peça silêncio e explique por quê com weil.","O auxiliar vai ao fim da oração com weil.","Bitte sag nichts, weil ich die letzte Folge noch nicht gesehen habe.",/\bweil .+ (?:habe|hatte|will|möchte|bin|kann|werde)$/],
  ["trem","perfekt","Destino surpresa","Você dormiu no trem e acordou em outra cidade. Conte onde desembarcou, no Perfekt.","aussteigen forma o Perfekt com sein.","Ich bin in Köln ausgestiegen.",/\b(?:bin|sind)\b.*\bausgestiegen\b/],
  ["repete","perfekt","Bis inesperado","A banda voltou ao palco de pijama. Conte o que aconteceu, no Perfekt.","zurückkommen usa sein.","Die Band ist im Schlafanzug zurückgekommen.",/\b(?:ist|sind)\b.*\bzurückgekommen\b/],
  ["dados","perfekt","Sorte de principiante","Alguém venceu na primeira partida. Conte quem ganhou, no Perfekt.","gewinnen usa haben.","Meine Freundin hat gleich beim ersten Mal gewonnen.",/\b(?:habe|hast|hat|haben|habt)\b.*\bgewonnen\b/],
  ["balcao","modal","O café dos gatos","Você quer levar sua cachorra ao café dos gatos. Peça permissão.","dürfen + infinitivo no fim","Darf ich meinen Hund mitbringen?",/\b(?:darf|dürfen|dürfte|dürften)\b.*\b(?:mitbringen|mitnehmen|bringen|kommen)$/],
  ["plantao","modal","Alarme às cinco","Você tem plantão cedo. Explique aos amigos por que precisa sair da festa.","müssen + infinitivo","Ich muss morgen früh aufstehen.",/\b(?:muss|müssen)\b.*\b(?:gehen|losgehen|arbeiten|aufstehen|fahren|schlafen|sein)$/],
  ["lua","modal","Lua pela metade","A Lua apareceu entre as nuvens. Peça para usar o telescópio de outra pessoa.","können ou dürfen + infinitivo","Kann ich kurz durch dein Teleskop schauen?",/\b(?:kann|könnte|darf|dürfte)\b.*\b(?:sehen|schauen|benutzen|gucken|blicken|ausleihen)$/],
  ["neve","v2","Neve em julho","Você acordou dentro de uma história absurda. Comece com Heute e conte que está nevando.","Hoje ocupa a primeira posição. O verbo vem logo depois.","Heute schneit es sogar in Curitiba.",/^heute (?:schneit|ist|hat|fällt|gibt) /],
  ["cartas","v2","A revanche","Você quer uma revanche no jogo de cartas. Comece com Morgen e faça um convite.","Morgen ocupa uma posição inteira.","Morgen spielen wir noch einmal zusammen, oder?",/^morgen (?:spielen|können|machen|treffen|lade|möchte|will|habe|gibt) /],
  ["luz","v2","A luz acabou","No melhor momento do filme faltou luz. Comece com Plötzlich e conte o que aconteceu.","Depois de Plötzlich vem o verbo conjugado.","Plötzlich ging das Licht aus.",/^plötzlich (?:ging|war|wurde|ist|fiel|hat|gab) /]
].map(([id, topic, title, prompt, hint, model, pattern]) => ({id, topic, title, prompt, hint, model, pattern}));
const MOTOR_DAY = 86400000;
// Situação compartilhada com o improviso escrito. O modelo só recebe a perspectiva
// do interlocutor. O imprevisto fica fora do contexto até a segunda resposta.
const MOTOR_ROLES = {
  hotel:["Recepção do hotel","You work at the front desk. A guest vanished from room 13. Ask Luiz who he talked to outside the room.","A key to room 13 has just appeared inside a sealed envelope addressed to Luiz."],
  troca:["Amigo","You and Luiz have a spare ticket for the match. Your brother wants to go. Ask who should get the ticket.","Your brother is already at the wrong stadium."],
  ceu:["Vizinho","A spaceship landed on your street. You saw two coffee cups on Luiz's porch. Ask who shared his coffee.","A tiny robot arrives to collect the cups."],
  pizza:["Pizzaria","You take pizza orders. The pizza for the observatory is ready. Ask what drink Luiz wants with it.","The only drink left is a mystery juice with a bright green label."],
  gramado:["Torcedor","You were buying popcorn when the referee stopped the match. Ask Luiz what he saw on the pitch.","A second dog runs onto the pitch carrying the ball."],
  filme:["Amigo","You are choosing a scary movie. Ask Luiz for a recommendation without spoilers.","The projector only works with the lights on."],
  saturno:["Anfitrião","Luiz arrived an hour late to your party. Ask why he was late.","A telescope has just arrived by taxi without its owner."],
  placar:["Vizinho","You are in the elevator. Luiz just shouted very loudly. Ask him why.","The elevator stops and someone outside thinks you are celebrating a birthday."],
  segredo:["Amigo","You want to discuss the end of a series. Ask Luiz why he looks worried. Never give spoilers.","A friend just sent a voice message titled The ending."],
  trem:["Amigo","Luiz fell asleep on a train and got off in a strange city. You are on the phone. Ask where he got off.","The last train back is cancelled tonight."],
  repete:["Fã","You left the concert just before the encore. Ask Luiz what the band did next.","The band asks the audience to choose a song by humming it."],
  dados:["Amigo","You missed the end of a board game. Ask Luiz who won.","Someone finds a second set of rules under the board."],
  balcao:["Café dos gatos","You run a cat café. Luiz is at the door with his dog. Greet him and ask what he would like. Wait for him to ask permission.","The oldest cat is now asleep on the dog's leash."],
  plantao:["Amigo","You are at a party. Luiz is putting on his coat early. Ask why he is leaving.","His coat has been swapped with an identical one."],
  lua:["Observatório","You are using your telescope. The moon is visible for a moment. Ask Luiz if he needs anything, without offering the telescope first.","A cloud covers the moon but a comet is now visible."],
  neve:["Amigo","You are calling Luiz in Curitiba in July. Ask what the weather is like today.","A penguin has walked into the local bakery."],
  cartas:["Rival","You won the card game. Ask what Luiz plans for tomorrow.","The only cards available tomorrow are twice the usual size."],
  luz:["Amigo","You missed the best moment of the movie. Ask Luiz what suddenly happened in the cinema.","The exit sign is projecting a giant shadow onto the screen."]
};
const MOTOR_OPENINGS = {
  hotel:"Mit wem haben Sie vor Zimmer 13 gesprochen?",
  troca:"Wer bekommt die zweite Karte?",
  ceu:"Zwei Tassen auf dem Tisch! Mit wem hast du Kaffee getrunken?",
  pizza:"Was möchten Sie dazu trinken?",
  gramado:"Ich war gerade Popcorn holen. Was hast du auf dem Platz gesehen?",
  filme:"Welchen Film empfiehlst du mir?",
  saturno:"Da bist du ja! Warum kommst du so spät?",
  placar:"Warum hast du gerade so laut geschrien?",
  segredo:"Soll ich dir das Ende erzählen?",
  trem:"Wo bist du denn ausgestiegen?",
  repete:"Ich musste früh weg. Was hat die Band danach gemacht?",
  dados:"Wer hat denn gewonnen?",
  balcao:"Willkommen im Katzencafé! Was kann ich für dich tun?",
  plantao:"Warum gehst du denn schon?",
  lua:"Der Mond ist da! Was brauchst du?",
  neve:"Wie ist das Wetter heute bei dir?",
  cartas:"Was machen wir morgen?",
  luz:"Was ist plötzlich im Kino passiert?"
};
function motorDialogue(scene, helpUsed = false) {
  return {id:"impro-" + scene.id, pt:scene.title, rolePt:MOTOR_ROLES[scene.id][0],
    role:"scene partner", sie:["hotel","pizza"].includes(scene.id), impro:scene.id, brief:scene.prompt, helpUsed};
}
function motorPrompt(id, level) {
  return [MOTOR_ROLES[id][1], "This is a fictional conversation in German. Speak only as that character to Luiz using " + (["hotel","pizza"].includes(id) ? "Sie." : "du."),
    CONV_LEVEL_RULES[level] || CONV_LEVEL_RULES.A2,
    "Use at most two short sentences and only ONE question per turn. Never repeat a question that Luiz answered. No translations, directions, grammar tips, corrections or suggested answers. Do not speak for Luiz. Stay in the scene and react to what he says."].join("\n");
}
function motorReplies(turns) {
  return turns.filter(t => t.who === "me" && t.de && t.de !== CONV_HUH && t.de !== CONV_HUH_SIE);
}
function motorDirection(id, turns, level) {
  const n = motorReplies(turns).length;
  const last = turns[turns.length-1];
  if (last?.who === "me" && [CONV_HUH,CONV_HUH_SIE].includes(last.de)) return "Repeat your last question in simpler German. Do not advance the story.";
  if (!n) return "";
  if (n === 1) return "Acknowledge the new information, even if surprising. Ask ONE different follow-up about a detail not yet mentioned. No new events yet.";
  if (n === 2) return "React briefly, then introduce this new event now in German: " + MOTOR_ROLES[id][2] +
    (["B1","B2"].includes(level) ? " Ask Luiz to propose a solution and explain why." : " Ask a very simple question about what to do next.");
  if (n === 3) return "Respond to his idea and show one consequence of it. Do not repeat the surprise.";
  return "Continue naturally from his last answer. Do not restart or repeat old questions.";
}
function motorDialogueResult(topic, turns) {
  const scene = MOTOR_SCENES.find(s => s.id === topic?.impro);
  const mine = motorReplies(turns);
  if (!scene || !mine.length) return null;
  const hit = mine.find(t => t.de.split(/[.!?]+/).some(part => motorMatch(scene,part)));
  const help = (hit || mine[mine.length-1]).improHelp ? "hint" : "solo";
  return {id:scene.id, match:!!hit, help, channel:(hit || mine[0]).spoken ? "voice" : "chat"};
}
function motorSaveDialogue(topic, turns) {
  const result = motorDialogueResult(topic, turns);
  if (!result) return "";
  const d = gramData();
  d.tries = motorHistory([{...result,at:Date.now()}, ...(d.tries || [])]);
  const scene = MOTOR_SCENES.find(s => s.id === result.id);
  return (result.match ? "Encontrei a construção " + (result.channel === "voice" ? "na transcrição" : "na mensagem") +
    (result.help === "solo" ? " sem pista registrada." : " após uma ajuda.") :
    "Não encontrei o padrão nesta rodada. Outras formulações podem funcionar.") + " " + scene.hint;
}
function motorMatch(scene, text) {
  return scene.pattern.test(String(text).normalize("NFC").toLocaleLowerCase("de").replace(/[^\p{L}]+/gu, " ").trim());
}
// Sem guardar a resposta. Uma tentativa por cena e instante, união limitada e idempotente.
function motorHistory(src) {
  const unique = new Map();
  for (const t of Array.isArray(src) ? src : []) {
    if (!t || !Number.isSafeInteger(t.at) || t.at <= 0 || !MOTOR_SCENES.some(s => s.id === t.id)
      || !["solo","hint","model"].includes(t.help) || typeof t.match !== "boolean") continue;
    const ms = Math.min(180000, Math.max(0, Math.round(Number(t.ms) || 0)));
    const channel = ["voice","chat"].includes(t.channel) ? t.channel : "writing";
    unique.set(t.id + ":" + t.at, {id:t.id, at:t.at, help:t.help, match:t.match, ms, channel});
  }
  return [...unique.values()].sort((a,b) => b.at - a.at || a.id.localeCompare(b.id)).slice(0,120);
}
function motorTopics(gram, errors, now, cardTopics = []) {
  const rows = new Map();
  function row(id) {
    if (!rows.has(id)) rows.set(id, {id, sources:new Set(), score:0, errors:0, tries:[], state:"Para experimentar"});
    return rows.get(id);
  }
  for (const [id,s] of Object.entries(gram.topics || {})) {
    if (!(s.at >= now - 30*MOTOR_DAY) || s.at > now) continue;
    const r = row(id), seq = (s.r || "").slice(-10);
    r.n = seq.length;
    r.ok = seq.split("1").length - 1;
    r.hints = (s.h || "").slice(-10).replace(/s/g,"").length;
    if (r.n >= 5 && r.ok < r.n*.8) {
      r.score += 3;
      r.sources.add("Gramática");
    }
    if (r.hints >= 2) { r.score++; r.sources.add("Aula com pistas"); }
    if (r.n === 10 && seq.endsWith("11111") && seq.includes("0")) r.state = "Melhorando nos exercícios";
  }
  for (const e of errors) {
    if (e.at > now || e.at < now - 30*MOTOR_DAY || (gram.fixed?.[e.key]?.at || 0) >= e.at) continue;
    for (const id of e.topics) {
      const r = row(id);
      r.sources.add(e.src);
      r.errors++;
      if (r.errors <= 3) r.score += 2;
      if (!r.example || r.example.at < e.at) r.example = e;
    }
  }
  for (const id of new Set(cardTopics)) {
    const r = row(id);
    r.sources.add("Cartões");
    r.score += 2;
  }
  for (const t of motorHistory(gram.tries)) {
    if (t.at < now - 30*MOTOR_DAY || t.at > now) continue;
    row(MOTOR_SCENES.find(s => s.id === t.id).topic).tries.push(t);
  }
  for (const r of rows.values()) {
    if (r.sources.size > 1) r.score += 2;
    if (r.errors > 1) r.state = "Recorrente";
    else if (r.score && r.state === "Para experimentar") r.state = "Vale retomar";
    const last = r.tries[0];
    if (!last) continue;
    const solo = t => t.help === "solo" && t.match;
    const varied = solo(last) && r.tries.some(t => solo(t) && last.at-t.at >= 2*MOTOR_DAY && last.id !== t.id);
    r.state = !solo(last) ? (last.help === "solo" ? "Rever a estrutura" : "Com apoio")
      : varied ? "Forma encontrada em dois contextos" : "Forma encontrada sem pista";
    if (r.example && r.example.at > last.at) { r.state = "Novo sinal após a prática"; continue; }
    r.due = last.at + (varied ? 7 : solo(last) ? 2 : 1)*MOTOR_DAY;
    r.score = now >= r.due ? r.score + 4 : -1;
  }
  return [...rows.values()].sort((a,b) => b.score-a.score || b.errors-a.errors || a.id.localeCompare(b.id));
}
function motorTime(load, done) {
  const rest = ["plantao","pos"].includes(load.plan.type);
  const left = load.budget ? Math.max(0,load.budget-done) : Infinity;
  return {rest, left, short:rest || left < 5};
}
function motorPlan(rows, now, time) {
  const byTopic = new Map(rows.map(r => [r.id,r]));
  const last = s => byTopic.get(s.topic)?.tries.find(t => t.id === s.id)?.at || 0;
  const score = s => byTopic.get(s.topic)?.score || 0;
  const pool = MOTOR_SCENES.slice(), offset = Math.floor(now/MOTOR_DAY) % pool.length;
  const scenes = pool.slice(offset).concat(pool.slice(0,offset)).sort((a,b) => score(b)-score(a) || last(a)-last(b));
  const result = [], used = new Set();
  for (const scene of scenes) {
    if (used.has(scene.topic)) continue;
    used.add(scene.topic);
    const r = byTopic.get(scene.topic);
    result.push({scene, row:r, short:time.short});
  }
  return result;
}

// Só calcular ao abrir. A tela Hoje também é renderizada a cada avaliação.
function motorSignals(now) {
  const topics = [];
  for (const [id,p] of Object.entries(progress.cards || {})) {
    const s = p.production, card = byId.get(id);
    if (!card || !s?.why?.length || !["again","hard"].includes(s.lastGrade) || !(s.lastReviewed >= now-30*MOTOR_DAY)) continue;
    const possible = ERROR_REASONS.filter(x => s.why.includes(x.id)).flatMap(x => x.topics);
    const overlap = topicsFor(card).filter(x => possible.includes(x));
    if (overlap.length === 1) topics.push(overlap[0]);
  }
  return motorTopics(progress.practice?.gram || {}, gramMyErrors({history:true, since:now-30*MOTOR_DAY}), now, topics);
}
function motorEvidence(p, now) {
  const data = p.practice || {}, recent = t => t.at >= now-30*MOTOR_DAY && t.at <= now;
  const texts = Object.values(data.escrita?.texts || {}).filter(t => !t.deleted && recent(t));
  const free = texts.filter(t => Array.isArray(t.auto));
  const chats = (data.conversa?.sessions || []).filter(s => recent(s) && s.turns > 0);
  const rounds = (data.f432?.sessions || []).filter(recent).flatMap(s => s.rounds).filter(r => r.words > 0);
  const articles = Object.values(data.artigos?.items || {}).filter(recent);
  const start = shiftKey(dateKey(new Date(now)), -29), end = dateKey(new Date(now));
  const reading = Object.entries(data.reading?.days || {}).filter(([day]) => day >= start && day <= end);
  const listening = Object.values(p.cards || {}).filter(c => c.listening?.lastReviewed >= now-30*MOTOR_DAY);
  const tries = motorHistory(data.gram?.tries).filter(recent);
  return [
    ["Escuta", plural(listening.length, "cartão ouvido", "cartões ouvidos")],
    ["Leitura", Math.floor(reading.reduce((n,[,d]) => n + (Number(d.ms) || 0),0)/60000) + " min"],
    ["Conversa", plural(chats.length, "sessão", "sessões") + " · " + plural(rounds.length,"rodada de monólogo","rodadas de monólogo") +
      " · " + plural(tries.filter(t => t.channel !== "writing").length,"improviso em conversa","improvisos em conversa")],
    ["Escrita", plural(texts.length, "texto", "textos") + " · " + free.filter(t => !t.ajuda?.length).length + " de " + free.length + " desafios sem ajuda registrada"],
    ["Gramática", plural(tries.length, "improviso", "improvisos") + " · " + tries.filter(t => t.match && t.help === "solo").length + " com a forma esperada sem pista"],
    ["Vocabulário", plural(articles.length,"substantivo praticado","substantivos praticados")]
  ];
}
function motorHome(load, paused) {
  let button = $("motorOpen");
  if (!button) {
    button = h("button", {id:"motorOpen", class:"quiet small", type:"button", onclick:motorOpen});
    $("homeRoute").after(button);
  }
  const time = motorTime(load, hojeUsedMs()/60000);
  const already = progress.practice?.gram?.tries?.some(t => dateKey(new Date(t.at)) === dateKey());
  button.textContent = paused || already || !time.left ? "Meu foco" : time.short ? "Improviso rápido · 1 min" : "Meu foco · improvisar em 1 min";
}
function motorOpen() {
  const now = Date.now(), load = todayLoad(), time = motorTime(load, hojeUsedMs()/60000);
  const rows = motorSignals(now), plan = motorPlan(rows, now, time);
  const dlg = h("dialog", {class:"grammar-dialog", id:"motorDialog", "aria-labelledby":"motorTitle"});
  const btn = (label, onclick, cls = "small") => h("button", {type:"button", class:cls, onclick}, label);
  const muted = text => h("p", {class:"muted small-text", text});
  const header = title => h("div", {class:"dialog-head"}, h("h2", {id:"motorTitle", text:title}), btn("Fechar", () => dlg.close(), "quiet small"));
  const title = id => GRAMMAR_BY_ID.get(id)?.title || id;
  const reason = r => r ? [title(r.id), r.state, [...r.sources].join(", ")].filter(Boolean).join(" · ") : "";
  const report = () => h("details", null, h("summary", {text:"O que pratiquei nos últimos 30 dias"}),
    muted("Atividade registrada. O tempo e o número de tentativas não medem seu nível."),
    ...motorEvidence(progress, now).map(([name,text]) => h("p", null, h("b", {text:name + " · "}), text)),
    ...rows.filter(r => r.sources.size || r.tries.length || r.n).map(r =>
      h("p", null, h("b", {text:title(r.id)}), " · " + (r.state === "Para experimentar" ? "Em treino" : r.state),
        r.n ? " · " + r.ok + "/" + r.n + " nos últimos exercícios" : "",
        r.hints ? " · " + plural(r.hints,"uso de apoio","usos de apoio") + " nas últimas aulas" : "",
        r.sources.size ? " · " + [...r.sources].join(", ") : "",
        r.due && r.due > now ? " · retomar em " + plural(Math.ceil((r.due-now)/MOTOR_DAY),"dia","dias") : "")));
  function show(i) {
    const {scene, row} = plan[i];
    const started = Date.now();
    let help = "solo";
    const input = h("textarea", {lang:"de", style:"min-height: 5rem; font-family: var(--font-de); font-size: 1.1rem", rows:"3", maxLength:500, placeholder:"Escreva uma frase em alemão", "aria-label":"Sua frase em alemão"});
    const hint = h("p", {class:"muted", hidden:true, text:scene.hint});
    const reveal = btn("Ver pista", () => { help = "hint"; reveal.hidden = true; hint.hidden = false; input.focus(); });
    const status = h("p", {"aria-live":"polite", class:"muted", hidden:true});
    const finish = model => {
      const text = input.value.trim();
      if (!model && escritaWords(text).length < 2) { status.hidden = false; status.textContent = "Tente uma frase ou veja o exemplo em Por que este tema?"; input.focus(); return; }
      const match = !model && motorMatch(scene, text), d = gramData();
      d.tries = motorHistory([{id:scene.id, at:Date.now(), ms:Date.now()-started, help:model ? "model" : help, match}, ...(d.tries || [])]);
      saveProgress();
      if (typeof cloudSyncSoon === "function") cloudSyncSoon();
      renderHome();
      const next = motorTopics(d, [], Date.now()).find(r => r.id === scene.topic);
      fill(dlg, header(scene.title),
        text ? h("p", {lang:"de", text}) : null,
        h("p", {text:model ? "Você abriu o exemplo. Tente de novo com outra situação." :
          match ? "Encontrei a construção esperada" + (help === "solo" ? " sem pista." : " com pista.") :
            "Não identifiquei a construção esperada. Outra formulação pode funcionar."}),
        muted("A conferência procura um trecho, sem avaliar o sentido da frase inteira."),
        h("p", {class:"label", text:"Uma possibilidade"}), h("p", {class:"es-prompt", lang:"de", text:scene.model}),
        muted(scene.hint), muted("Sugestão de retomada em " + plural(Math.max(1, Math.round((next.due-Date.now())/MOTOR_DAY)), "dia", "dias") + " ou quando você quiser."),
        h("div", {class:"row"}, btn("Concluir", () => dlg.close(), "primary"), btn("Outro tema", () => { dlg.close(); motorOpen(); })));
      dlg.scrollTop = 0;
    };
    const more = [];
    if (!time.short) {
      const focus = rows.find(r => r.score > 0 && GRAMMAR_BY_ID.has(r.id));
      if (focus?.example) more.push(btn("Refazer minha frase · " + title(focus.id), () => {
        dlg.close(); showView("grammar"); exBegin("fix",focus.id,[fixItem(focus.example)],"Sua frase",1);
      }, "quiet small"));
      else if (focus) more.push(btn("Praticar · " + title(focus.id), () => {
        dlg.close(); showView("grammar"); renderGrammarTopic(focus.id);
      }, "quiet small"));
      const level = escritaLevel(), texts = escritaTexts();
      const challenge = escritaDesafio(level,texts,[],rows.filter(r => r.score > 0)).task;
      const min = {A2:5,B1:10,B2:15}[challenge.nivel];
      if (time.left >= min && !texts.some(t => t.ref === challenge.id && dateKey(new Date(t.at)) === dateKey()))
        more.push(btn("Escrever · " + challenge.tema + " · ~" + min + " min", () => {
          dlg.close(); showView("escrita"); escritaStartTask(challenge);
        }, "quiet small"));
    }
    fill(dlg, header(scene.title),
      muted(!time.left ? "Seu tempo de hoje acabou. Este improviso é opcional." : time.rest ? "Modo curto · uma frase basta." : "Improviso · cerca de 1 min"),
      h("p", {text:scene.prompt}),
      convAvailable() ? btn(conv.topic || f432.topic ? "Voltar à conversa aberta" : "Conversar com o personagem", () => {
        const resume = conv.topic || f432.topic;
        if (input.value.trim() && !confirm("Sair do improviso escrito? A frase digitada será descartada.")) return;
        dlg.close(); showView("conversa");
        if (!resume) openConversaTopic(motorDialogue(scene, help === "hint"));
      }, "small") : null, input, hint, status,
      h("div", {class:"row"}, btn("Conferir", () => finish(false), "primary"), reveal, btn("Trocar tema", () => show((i+1)%plan.length), "quiet small")),
      h("details", null, h("summary", {text:"Por que este tema?"}),
        muted(row ? reason(row) : title(scene.topic) + " · para variar o contexto"),
        muted("Só guardo a forma detectada e o uso de ajuda. Sua frase não fica salva."),
        btn("Ver exemplo e encerrar tentativa", () => finish(true))),
      more.length ? h("details", null, h("summary", {text:"Outras atividades"}), ...more) : null, report());
    dlg.scrollTop = 0;
  }
  document.body.append(dlg);
  dlg.addEventListener("close", () => dlg.remove(), {once:true});
  show(0);
  dlg.showModal();
}
