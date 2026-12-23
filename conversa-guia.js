"use strict";
/* Aula falada (21/12/2026, pedido do Luiz: “algo como uma pessoa, guiando e corrigindo instantaneamente”). A Anke conduz
   uma aula curta em 4 partes: aquecer, 5 frases úteis, teatro e de novo com um imprevisto. Ela corrige por voz na hora
   (diz o certo, um porquê curto em português e pede para repetir) e nunca deixa o assunto morrer: 12 s sem resposta e o
   app pede a ela que ajude. Feita para o Ao vivo (Gemini); sem ele, vale o Gemma local, com o português só escrito.
   Os números da tela saem de regra: frases da aula ditas, falas certas (correção do Gemma) e correções repetidas certo. */
const GUIA_PARTES = ["Aquecer", "Frases", "Teatro", "Imprevisto"];
const GUIA_ESPERA = [12000, 25000]; // silêncio dele até ela ajudar: 1ª e 2ª vez (depois disso, espera)
const guia = {parte: 1, ditas: new Set(), abertas: new Set(), degrau: 2, salvo: false, espera: 0, ajudas: 0};

/* Um tema por aula: [alemão, tradução] das frases, o papel dela no teatro e o imprevisto. Escrito pelo Claude: revisar com o tutor. */
const GUIA_AULAS = [
  {id: "vorstellen", pt: "Conhecer alguém", warm: "his name, where he lives, his job", role: "a friendly person Luiz meets at a party in Germany; use du", twist: "you ask what brings him to Germany and how long he stays",
    frases: [["Ich komme aus Brasilien.", "Eu venho do Brasil."], ["Ich wohne in Curitiba.", "Eu moro em Curitiba."], ["Ich arbeite als Arzt.", "Eu trabalho como médico."], ["Ich lerne seit einem Jahr Deutsch.", "Eu aprendo alemão há um ano."], ["Und was machst du?", "E você, o que faz?"]]},
  {id: "cafe", pt: "Pedir no café", warm: "what he drinks and eats in the morning", role: "a waiter in a café; use Sie", twist: "the cake he orders is sold out; offer something else",
    frases: [["Ich hätte gern einen Kaffee.", "Eu queria um café."], ["Haben Sie auch Kuchen?", "Vocês também têm bolo?"], ["Ohne Zucker, bitte.", "Sem açúcar, por favor."], ["Ich möchte bitte zahlen.", "Eu gostaria de pagar, por favor."], ["Kann ich mit Karte bezahlen?", "Posso pagar com cartão?"]]},
  {id: "gestern", pt: "O que eu fiz ontem", warm: "yesterday: work, food, people", role: "a friend who calls him in the evening; use du", twist: "you did not hear one detail and ask when exactly it happened",
    frases: [["Gestern habe ich gearbeitet.", "Ontem eu trabalhei."], ["Ich bin zu Hause geblieben.", "Eu fiquei em casa."], ["Wir haben zusammen gegessen.", "Nós comemos juntos."], ["Danach bin ich ins Bett gegangen.", "Depois eu fui para a cama."], ["Es hat Spaß gemacht.", "Foi divertido."]]},
  {id: "hotel", pt: "Chegar ao hotel", warm: "his last hotel or trip in Brazil", role: "a hotel receptionist; use Sie", twist: "the room is not ready yet; he has to wait one hour",
    frases: [["Ich habe ein Zimmer reserviert.", "Eu reservei um quarto."], ["Mein Nachname ist Caspechaque.", "Meu sobrenome é Caspechaque."], ["Wann gibt es Frühstück?", "Que horas tem café da manhã?"], ["Wie ist das WLAN-Passwort?", "Qual é a senha do wi-fi?"], ["Kann ich mein Gepäck hier lassen?", "Posso deixar minha bagagem aqui?"]]},
  {id: "bahn", pt: "Pegar o trem", warm: "how he goes to work, bus or car", role: "an employee at the information desk of a train station; use Sie", twist: "the train is 40 minutes late; there is another connection",
    frases: [["Ich möchte nach Berlin fahren.", "Eu quero ir para Berlim."], ["Wann fährt der nächste Zug?", "Quando sai o próximo trem?"], ["Von welchem Gleis fährt er ab?", "De que plataforma ele sai?"], ["Muss ich umsteigen?", "Preciso fazer baldeação?"], ["Wie viel kostet die Fahrkarte?", "Quanto custa a passagem?"]]},
  {id: "weg", pt: "Perguntar o caminho", warm: "his neighbourhood: what is near his home", role: "a person on the street; use Sie", twist: "the street is closed; describe another way",
    frases: [["Entschuldigung, wo ist der Bahnhof?", "Com licença, onde fica a estação?"], ["Ist das weit von hier?", "É longe daqui?"], ["Kann ich zu Fuß gehen?", "Dá para ir a pé?"], ["Also zuerst links und dann geradeaus?", "Então primeiro à esquerda e depois em frente?"], ["Können Sie das bitte wiederholen?", "O senhor pode repetir, por favor?"]]},
  {id: "supermarkt", pt: "No supermercado", warm: "what he buys every week", role: "an employee in a supermarket; use Sie", twist: "at the till his card does not work",
    frases: [["Wo finde ich die Milch?", "Onde eu acho o leite?"], ["Ich suche Brot ohne Nüsse.", "Procuro pão sem nozes."], ["Ich nehme zwei Kilo Kartoffeln.", "Vou levar dois quilos de batata."], ["Ich brauche eine Tüte.", "Preciso de uma sacola."], ["Das ist alles, danke.", "É tudo, obrigado."]]},
  {id: "familie", pt: "Falar da família", warm: "Helena, his parents, his dog Eduarda", role: "a colleague at lunch who is curious about his family; use du", twist: "you mix up two people and he has to correct you",
    frases: [["Meine Freundin heißt Helena.", "Minha namorada se chama Helena."], ["Sie ist Tierärztin.", "Ela é veterinária."], ["Ich habe einen Bruder und eine Schwester.", "Eu tenho um irmão e uma irmã."], ["Meine Eltern wohnen in Ponta Grossa.", "Meus pais moram em Ponta Grossa."], ["Wir haben eine Hündin.", "Nós temos uma cachorra."]]},
  {id: "restaurant", pt: "Jantar no restaurante", warm: "his favourite food", role: "a waiter in a restaurant; use Sie", twist: "you bring him the wrong dish",
    frases: [["Einen Tisch für zwei Personen, bitte.", "Uma mesa para duas pessoas, por favor."], ["Was können Sie empfehlen?", "O que o senhor recomenda?"], ["Ich nehme die Suppe.", "Vou querer a sopa."], ["Das habe ich nicht bestellt.", "Eu não pedi isso."], ["Es hat sehr gut geschmeckt.", "Estava muito gostoso."]]},
  {id: "plaene", pt: "Planos e convites", warm: "his weekend plans", role: "a friend who wants to do something with him on Saturday; use du", twist: "you cannot come at the time you both chose; find another one",
    frases: [["Hast du am Samstag Zeit?", "Você tem tempo no sábado?"], ["Wollen wir ins Kino gehen?", "Vamos ao cinema?"], ["Um wie viel Uhr treffen wir uns?", "A que horas a gente se encontra?"], ["Da kann ich leider nicht.", "Aí infelizmente eu não posso."], ["Ich freue mich darauf!", "Estou ansioso por isso!"]]},
  {id: "arbeit", pt: "Contar do meu trabalho", warm: "his working day as a doctor", role: "a German colleague who asks about his work in Brazil; use du", twist: "you ask what is difficult in his job and why",
    frases: [["Ich arbeite in einer Praxis.", "Eu trabalho num consultório."], ["Ich fange um acht Uhr an.", "Eu começo às oito."], ["Manchmal habe ich Nachtdienst.", "Às vezes tenho plantão noturno."], ["Ich spreche viel mit den Patienten.", "Eu converso muito com os pacientes."], ["Die Arbeit ist anstrengend, aber schön.", "O trabalho é cansativo, mas bonito."]]},
  {id: "apotheke", pt: "Na farmácia", warm: "what he does when he has a cold", role: "a pharmacist; use Sie", twist: "you ask about allergies and other medicines",
    frases: [["Ich habe seit gestern Kopfschmerzen.", "Estou com dor de cabeça desde ontem."], ["Haben Sie etwas gegen Husten?", "Vocês têm algo para tosse?"], ["Wie oft muss ich das nehmen?", "Quantas vezes tenho que tomar isso?"], ["Brauche ich ein Rezept?", "Preciso de receita?"], ["Ich habe keine Allergien.", "Não tenho alergias."]]},
  {id: "kleidung", pt: "Comprar roupa", warm: "what he wears in winter", role: "a shop assistant in a clothes shop; use Sie", twist: "the size he needs is only available in another colour",
    frases: [["Ich suche eine warme Jacke.", "Procuro uma jaqueta quente."], ["Kann ich das anprobieren?", "Posso provar isto?"], ["Die Jacke ist mir zu klein.", "A jaqueta está pequena para mim."], ["Haben Sie das in Schwarz?", "Tem isto em preto?"], ["Ich nehme sie.", "Vou levá-la."]]},
  {id: "problem", pt: "Resolver um problema no quarto", warm: "something that broke at home", role: "the hotel reception on the phone; use Sie", twist: "nobody can come today; offer another room",
    frases: [["In meinem Zimmer funktioniert die Heizung nicht.", "No meu quarto o aquecimento não funciona."], ["Mir ist sehr kalt.", "Estou com muito frio."], ["Können Sie bitte jemanden schicken?", "Pode mandar alguém, por favor?"], ["Kann ich ein anderes Zimmer bekommen?", "Posso receber outro quarto?"], ["Vielen Dank für Ihre Hilfe.", "Muito obrigado pela ajuda."]]},
  {id: "meinung", pt: "Dizer o que eu acho", warm: "a series or film he likes", role: "a friend who disagrees with him in a friendly way about a series; use du", twist: "you ask him to convince you with two reasons",
    frases: [["Ich finde die Serie sehr spannend.", "Eu acho a série muito emocionante."], ["Mir gefällt der Anfang nicht.", "Eu não gosto do começo."], ["Ich glaube, du hast recht.", "Acho que você tem razão."], ["Das sehe ich anders.", "Eu vejo isso de outro jeito."], ["Ich mag sie, weil sie lustig ist.", "Gosto dela porque é engraçada."]]},
  {id: "umzug", pt: "Por que a Alemanha", warm: "his plans for the next years", role: "a German neighbour who asks why he wants to live in Germany; use du", twist: "you ask what he will miss from Brazil",
    frases: [["Ich möchte in Deutschland leben.", "Eu quero morar na Alemanha."], ["Ich will dort im Krankenhaus arbeiten.", "Quero trabalhar lá no hospital."], ["Zuerst muss ich besser Deutsch lernen.", "Primeiro preciso aprender alemão melhor."], ["Meine Freundin kommt mit.", "Minha namorada vai junto."], ["Ich werde meine Familie vermissen.", "Vou sentir falta da minha família."]]}
];
/* Quatro degraus entre o A1 e o B1: sobe e desce pelo resultado da última aula. */
const GUIA_DEGRAUS = {
  1: ["A1", "Very easy A1 German: ONE sentence of at most 6 words per turn, present tense, only the most common words. Offer two answers to choose from (\"Kaffee oder Tee?\")."],
  2: ["A1", "Easy A1 German: one or two sentences of at most 8 words, present tense and very common Perfekt. Simple questions that can be answered with one short sentence."],
  3: ["A2", "A2 German: at most two short sentences, present, Perfekt and modal verbs. Ask him for one more detail now and then."],
  4: ["B1", "Easy B1 German: at most three sentences, \"weil\" and \"dass\" are fine. Ask him for reasons and short stories."]
};

/* ---------- Escolhas por regra ---------- */
function guiaSessoes(sessions) { return (sessions || []).filter(s => s.guia); }
function guiaDegrau(sessions) {
  const last = guiaSessoes(sessions).slice(-1)[0];
  if (!last) return 2;
  const g = last.guia, pct = g.n ? g.ok / g.n : 0;
  return Math.max(1, Math.min(4, g.d + (g.n >= 6 && pct >= .7 ? 1 : g.n >= 4 && pct < .4 ? -1 : 0)));
}
/* Aula fraca volta no dia seguinte; boa, depois de uma semana. Entre as vencidas e as novas, uma de cada. */
function guiaProxima(sessions, now = Date.now()) {
  const list = guiaSessoes(sessions), last = new Map(list.map(s => [s.guia.id, s]));
  const day = t => Date.parse(dateKey(new Date(t))) / 864e5, today = day(now);
  const fraca = s => s.guia.ft < 4 || (s.guia.n && s.guia.ok / s.guia.n < .6);
  const due = GUIA_AULAS.filter(a => last.has(a.id) && today - day(last.get(a.id).at) >= (fraca(last.get(a.id)) ? 1 : 7))
    .sort((a, b) => last.get(a.id).at - last.get(b.id).at);
  const nova = GUIA_AULAS.find(a => !last.has(a.id)), prev = list[list.length - 1];
  const prevRevisao = prev && list.filter(s => s.guia.id === prev.guia.id).length > 1;
  if (due.length && (!nova || !prevRevisao)) return due[0];
  return nova || GUIA_AULAS.slice().sort((a, b) => last.get(a.id).at - last.get(b.id).at)[0];
}
/* Até 3 erros de verdade das últimas conversas, para refazer no aquecimento. */
function guiaErros(sessions, now = Date.now()) {
  const out = [], seen = new Set();
  for (const s of (sessions || []).slice().reverse()) {
    if (now - s.at > 14 * 864e5) break;
    for (const e of s.errors || []) {
      // A frase inteira dele corrigida, quando o erro é só um pedaço.
      const certo = e.frase && revAplica(e.frase, e.errado, e.certo) || e.certo || "", n = String(certo).split(/\s+/).filter(Boolean).length, k = convBare(certo);
      if (e.tipo === "microfone" || !confVale(e) || n < 3 || n > 10 || seen.has(k)) continue;
      seen.add(k); out.push({errado: e.errado, certo});
      if (out.length === 3) return out;
    }
  }
  return out;
}
/* A fala dele traz a frase da aula? Vale dentro de uma fala maior. */
function guiaDisse(said, frase) {
  const words = s => convBare(s).split(/[^\p{L}\d]+/u).filter(Boolean), a = words(frase), b = words(said);
  let i = 0;
  for (const w of b) if (i < a.length && w === a[i]) i++;
  return a.length > 0 && i / a.length >= .8;
}
/* “Teil zwei”: é assim que ela anuncia a parte. Só avança. */
function guiaParte(text, now) {
  const m = String(text || "").toLowerCase().match(/\bteil\s+(eins|zwei|drei|vier|[1-4])\b/);
  if (!m) return now;
  const n = {eins: 1, zwei: 2, drei: 3, vier: 4}[m[1]] || Number(m[1]);
  return Math.max(now, n);
}
/* Falas em alemão conferidas: certas, total e quantas correções ele repetiu certo na fala seguinte. */
function guiaPlacar(turns) {
  const mine = (turns || []).filter(t => t.who === "me" && t.check && ["ok", "estilo", "erro"].includes(t.check.state));
  let rep = 0;
  mine.forEach((t, i) => { const p = mine[i - 1]; if (p && p.check.fixed && guiaDisse(t.de, p.check.fixed)) rep++; });
  return {ok: mine.filter(t => t.check.state !== "erro").length, n: mine.length, rep};
}

/* ---------- Instruções ---------- */
function guiaTopic(aula, sessions = convData().sessions) {
  const d = guiaDegrau(sessions);
  return {id: "g-" + aula.id, group: "Professora", level: GUIA_DEGRAUS[d][0], nivel: GUIA_DEGRAUS[d][0], pt: aula.pt, de: aula.pt, voice: PROF_TEACHER.voice, sie: false,
    guia: {...aula, d, erros: guiaErros(sessions)}};
}
function guiaPrompt(topic) {
  const g = topic.guia;
  return [`You are ${PROF_TEACHER.name}, a warm, lively private German teacher. You LEAD a spoken one-to-one lesson with Luiz, a Brazilian doctor who freezes when he speaks. Theme: "${g.pt}". Use "du" with him.`,
    "Your goal: he speaks more than you, tries, is corrected at once, repeats, and goes on.",
    "German level: " + GUIA_DEGRAUS[g.d][1],
    "Languages: the lesson is in German. Use one short sentence in Brazilian Portuguese only to say why something was wrong, to set up a task, or when he is lost. Never English.",
    "EVERY turn follows this pattern:",
    "1. React to what he said in a few words, about the content, like a real person.",
    "2. If his sentence had a mistake, correct it right away. Only the ONE most important mistake: say the whole correct sentence once, give the reason in Portuguese in at most 10 words, and say \"Noch mal, bitte.\" Then stop and wait for him to repeat it. If he repeats it well: \"Genau!\" and go on. After two tries, go on anyway, kindly.",
    "3. If his sentence was right, go on quickly. Correct only what is certainly wrong in German; when in doubt, it is right (\"drei Kaffee\" is right). A short answer without a verb is fine; ignore capitalization, punctuation and names (you get transcribed speech).",
    "4. End with exactly ONE clear, easy thing for him to say: a question or a task. Never end with only a comment, never with two questions.",
    "Examples of good turns:",
    "Luiz: \"Ich habe nach Hause gegangen.\" You: \"Ah, nach Hause! Ich bin nach Hause gegangen. Com movimento, usamos sein. Noch mal, bitte.\"",
    "Luiz: \"Ich bin nach Hause gegangen.\" You: \"Genau! Und was hast du dann gegessen?\"",
    "Luiz: \"não sei como dizer que eu estava cansado\" You: \"Sem problema! Ich war müde. Sag mal: Ich war müde.\"",
    "Luiz: \"Ich nehme eine Tee.\" You: \"Ein Tee, gern! Ich nehme einen Tee. Tee é masculino: einen. Noch mal, bitte.\"",
    "New sentence in part two: \"Você quer pagar. Como você diz isso em alemão?\" Say NOTHING of the German sentence before his try, not even a hint.",
    "Check every sentence of his in all four parts for wrong articles, verb forms and word order before you go on.",
    "Reasons are ALWAYS in Portuguese, never in German, and never in parentheses. React to the sentence he has just said, not to an older one.",
    "If he speaks Portuguese or says he does not know a word: give him the German sentence he needs and let him say it.",
    "If he answers with one word, help him to make it a sentence.",
    ...confAlunoLinhas(),
    "The lesson has four parts. Announce each new part only with the words \"Teil eins\", \"Teil zwei\", \"Teil drei\", \"Teil vier\". Never announce the same part twice.",
    `Teil eins (about 4 answers): easy warm-up questions about ${g.warm}.` + (g.erros.length ? " Then he says these sentences again, which he got wrong last time. Tell him the meaning in Portuguese and he says it in German: " + g.erros.map(e => `"${e.certo}" (he said "${e.errado}")`).join("; ") + "." : ""),
    "Teil zwei: the five sentences below, one at a time. Tell him the meaning in Portuguese and let HIM try first; only then say the correct sentence. After each one, ask a small question where he can use it.",
    ...g.frases.map(([de, pt]) => `- ${pt} → ${de}`),
    `Teil drei: role play. Explain the scene in one Portuguese sentence, then you are ${g.role}. He uses the sentences. Keep correcting him as above, then go back into the role. About 6 answers.`,
    `Teil vier: the same scene again from the beginning, faster and without help, but with a surprise: ${g.twist}.`,
    "At the end, in Portuguese and in two short sentences: one thing he did well and one sentence to remember. Then say goodbye.",
    "Messages in square brackets starting with \"App:\" are instructions for you, not from Luiz: follow them silently. Never write brackets or parentheses yourself. No emojis, no lists, no markdown."].join("\n");
}
function guiaStart(topic) {
  return `[App: Begin the lesson now. Greet Luiz in one short German sentence, say in Portuguese "Hoje vamos treinar: ${topic.guia.pt}.", then "Teil eins" and the first easy question in German.]`;
}
/* No Ao vivo, no lugar das regras de conversa entre amigos. */
function guiaLive() {
  return "Speak German for the lesson and Brazilian Portuguese only for the short help described above. Keep every turn short and always follow the turn pattern: react, correct if needed, one task. " +
    "He needs time to think: if he hesitates or stops in the middle of a sentence, let him finish.";
}
const GUIA_NOTAS = {
  ajuda: "[App: Luiz is stuck. Help now: say in one short Portuguese sentence what you asked, give him the beginning of the German answer and let him finish it.]",
  facil: "[App: That was too difficult. From now on use one German sentence of at most six very common words, slowly. Ask your last question again in an easier way, with two answers to choose from.]",
  parte: "[App: Go on to the next part of the lesson now and announce it.]"
};
function guiaPede(kind) {
  if (!conv.topic || !conv.topic.guia || conv.finished) return;
  const L = conv.live;
  if (kind === "facil") guia.degrau = Math.max(1, guia.degrau - 1);
  if (L) {
    if (!L.ready) return;
    if (L.player.playing()) L.player.stop();
    if (L.herText) liveCloseHer(true);
    guia.espera = Date.now();
    window.satzDesktop.liveText(GUIA_NOTAS[kind]).catch(() => {});
  } else if (!conv.busy) partnerTurn(GUIA_NOTAS[kind]);
}
/* Silêncio na ligação: ela terminou de falar, ele não começou, e o tempo passou → ela ajuda. */
function guiaVigia(now = Date.now()) {
  const L = conv.live;
  if (!L || !L.topic.guia) return;
  const ocupado = !L.ready || L.muted || L.player.playing() || L.meText || L.herText || L.awaiting || (typeof sala !== "undefined" && sala.me > .12);
  if (L.meText) guia.ajudas = 0;
  if (ocupado || !conv.turns.length) { guia.espera = now; return; }
  if (guia.ajudas < GUIA_ESPERA.length && now - guia.espera >= GUIA_ESPERA[guia.ajudas]) { guia.ajudas++; guiaPede("ajuda"); }
}

/* ---------- Tela ---------- */
function guiaReset(topic) {
  Object.assign(guia, {parte: 1, ditas: new Set(), abertas: new Set(), degrau: topic && topic.guia ? topic.guia.d : 2, salvo: false, espera: Date.now(), ajudas: 0});
}
function guiaTurno(turn) {
  if (!conv.topic || !conv.topic.guia) return;
  if (turn.who === "me") conv.topic.guia.frases.forEach(([de], i) => { if (guiaDisse(turn.de, de)) guia.ditas.add(i); });
  missionRender();
}
function guiaPanel(box) {
  const g = conv.topic.guia, p = guiaPlacar(conv.turns);
  for (const t of conv.turns) if (t.who === "partner") guia.parte = guiaParte(t.de, guia.parte);
  const bt = (label, kind) => h("button", {class: "small", type: "button", onclick: () => guiaPede(kind)}, label);
  fill(box, h("ol", {class: "guia-partes"}, ...GUIA_PARTES.map((t, i) => h("li", {class: i + 1 < guia.parte ? "done" : "", "aria-current": i + 1 === guia.parte ? "step" : null, text: t}))),
    h("ul", {class: "guia-frases"}, ...g.frases.map(([de, pt], i) => {
      const on = guia.ditas.has(i), open = on || guia.abertas.has(i);
      return h("li", {class: on ? "done" : ""}, h("button", {type: "button", title: open ? "Ouvir a frase" : "Tente dizer; toque para ver em alemão",
        onclick: () => { if (open) { if (!conv.live) speak(de); return; } guia.abertas.add(i); missionRender(); }},
      on ? icon("check", 16) : null, h("span", {text: pt}), open ? h("span", {class: "guia-de", lang: "de", text: de}) : null));
    })),
    conv.finished ? null : h("div", {class: "row"}, bt("Me ajuda", "ajuda"), bt("Mais fácil", "facil"), guia.parte < 4 ? bt("Próxima parte", "parte") : null,
      p.n ? h("span", {class: "muted small-text", text: p.ok + " de " + p.n + (p.n === 1 ? " fala certa" : " falas certas")}) : null));
}
function guiaSessionExtra() {
  const g = conv.topic.guia, p = guiaPlacar(conv.turns);
  guia.salvo = true;
  return {guia: {id: g.id, d: guia.degrau, ok: p.ok, n: p.n, rep: p.rep, fr: guia.ditas.size, ft: guia.parte}};
}
function guiaSummaryNode() {
  const g = conv.topic.guia, p = guiaPlacar(conv.turns), all = guiaSessoes(convData().sessions), before = all[all.length - 2];
  const pct = x => Math.round(100 * x.ok / x.n) + "%", prox = guiaProxima(convData().sessions);
  return h("div", {class: "guia-fim"},
    h("p", null, "Você disse ", h("b", {text: guia.ditas.size + " de " + g.frases.length}), " frases da aula", p.n ? [" e acertou ", h("b", {text: p.ok + " de " + p.n}), " falas."] : "."),
    p.rep ? h("p", {text: plural(p.rep, "correção repetida certo", "correções repetidas certo") + " na hora."}) : null,
    p.n && before && before.guia.n ? h("p", {class: "muted", text: "Falas certas: " + pct(before.guia) + " na aula anterior, " + pct(p) + " hoje."}) : null,
    h("button", {class: falaVoltaButton() ? "" : "primary", type: "button", onclick: () => openConversaTopic(guiaTopic(prox))}, "Próxima aula: " + prox.pt));
}
/* Saiu sem Terminar: a aula conta mesmo assim (sem o resumo dos erros da IA). */
function guiaGuardar() {
  const t = conv.topic, mine = conv.turns.filter(x => x.who === "me");
  if (!t || !t.guia || conv.finished || guia.salvo || mine.length < 3) return;
  const errors = mine.flatMap(x => x.check && x.check.errors || []).slice(0, 5);
  convData().sessions.push({at: Date.now(), topic: t.id, turns: mine.length, words: mine.reduce((n, x) => n + x.de.split(/\s+/).filter(Boolean).length, 0),
    secs: Math.round((Date.now() - conv.startedAt) / 1000), errors, ...guiaSessionExtra()});
  saveProgress();
}
function sanitizeGuia(g) {
  if (!g || !GUIA_AULAS.some(a => a.id === g.id)) return null;
  const num = (v, max) => Math.max(0, Math.min(max, Math.round(Number(v) || 0))), n = num(g.n, 500);
  return {id: g.id, d: Math.max(1, num(g.d, 4)), ok: num(g.ok, n), n, rep: num(g.rep, n), fr: num(g.fr, 5), ft: Math.max(1, num(g.ft, 4))};
}
/* No alto da tela Conversa. */
function guiaSetupNode() {
  const list = convData().sessions, prox = guiaProxima(list), done = new Set(guiaSessoes(list).map(s => s.guia.id));
  const ok = liveOn() || !!(conv.status && conv.status.installed), abrir = a => openConversaTopic(guiaTopic(a));
  return h("section", {class: "panel guia-card"},
    h("p", {class: "label", text: "Aula falada com a Anke"}),
    h("h2", {text: prox.pt}),
    h("p", {class: "muted", text: "Responda em voz alta. A Anke corrige e ajuda em português."}),
    h("button", {class: "primary", type: "button", disabled: !ok, onclick: () => abrir(prox)}, "Começar a aula"),
    h("details", null, h("summary", {text: "Outra aula (" + done.size + " de " + GUIA_AULAS.length + " feitas)"}),
      h("div", {class: "chips"}, ...GUIA_AULAS.map(a => h("button", {class: "chip", type: "button", disabled: !ok, onclick: () => abrir(a)}, done.has(a.id) ? icon("check", 14) : null, a.pt)))));
}
