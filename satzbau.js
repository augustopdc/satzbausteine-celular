"use strict";
/* Satzbau falado (21/12/2026, pedido do Luiz: treinar a ordem das palavras para falar mais rápido). Uma estrutura por vez:
   ver a ordem, 10 frases do português para o alemão, 5 rápidas e 2 da vida dele. O app ouve (Whisper) ou lê o que ele
   digita, confere por regra e pede para repetir. Troca o “Satzbau” do BLITZ (blitz-gramatica.cjs → satzbauAbrir).
   Frases escritas pelo Claude: revisar com o tutor.
   Dados em progress.practice.gram.satz: s = {estrutura: {dia: [certas, total]}}, i = {frase: [certa, quando]}. */
const SATZBAU = [
  {id: "v2", topic: "v2", title: "O verbo no 2º lugar", regra: "Começou com o tempo ou o lugar? O verbo vem logo depois, e o sujeito passa para trás.",
    ver: ["Morgen ich arbeite.", "Morgen arbeite ich."], inicio: true,
    frases: [["Amanhã eu trabalho.", "Morgen arbeite ich."], ["Hoje eu tenho tempo.", "Heute habe ich Zeit."], ["Agora eu bebo um café.", "Jetzt trinke ich einen Kaffee."],
      ["Às vezes eu durmo mal.", "Manchmal schlafe ich schlecht."], ["Aqui eu aprendo alemão.", "Hier lerne ich Deutsch."], ["No sábado nós vamos ao cinema.", "Am Samstag gehen wir ins Kino."],
      ["Depois eu vou para casa.", "Danach gehe ich nach Hause."], ["À noite eu como em casa.", "Abends esse ich zu Hause."], ["Amanhã ela vem para Curitiba.", "Morgen kommt sie nach Curitiba."],
      ["Hoje à noite nós ficamos em casa.", "Heute Abend bleiben wir zu Hause."], ["De manhã eu leio um livro.", "Morgens lese ich ein Buch."], ["No domingo eu visito meus pais.", "Am Sonntag besuche ich meine Eltern."]],
    vida: [["O que você vai fazer amanhã?", "Morgen", /^morgen (?!ich |wir )\S+ (ich|wir)( |$)/], ["E no sábado?", "Am Samstag", /^am samstag (?!ich |wir )\S+ (ich|wir)( |$)/]]},
  {id: "frage", topic: "wfragen", title: "Fazer perguntas", regra: "Com wo, wann, was: a palavra da pergunta, o verbo e a pessoa. Sem ela, o verbo abre a frase.",
    ver: ["Wann du kommst?", "Wann kommst du?"],
    frases: [["Onde você mora?", "Wo wohnst du?"], ["Quando você vem?", "Wann kommst du?"], ["O que você faz hoje?", "Was machst du heute?"], ["Você tem tempo hoje?", "Hast du heute Zeit?"],
      ["De onde você é?", "Woher kommst du?"], ["Quanto custa isso?", "Wie viel kostet das?", "Was kostet das?"], ["Você fala inglês?", "Sprichst du Englisch?"], ["Por que você aprende alemão?", "Warum lernst du Deutsch?"],
      ["Onde fica a estação?", "Wo ist der Bahnhof?"], ["Você bebe café?", "Trinkst du Kaffee?"], ["Quando começa o filme?", "Wann beginnt der Film?", "Wann fängt der Film an?"], ["Como você se chama?", "Wie heißt du?"]],
    vida: [["Pergunte a alguém onde a pessoa mora, trabalha ou estuda.", "Wo", /^wo \S+(st|en|t) (du|sie|ihr)( |$)/], ["Pergunte se a pessoa tem alguma coisa: tempo, fome, irmãos.", "Hast du", /^(hast du|haben sie) \S+/]]},
  {id: "modal", topic: "modal", title: "Querer, poder, precisar", regra: "möchte, kann e muss ficam no 2º lugar. O outro verbo vai inteiro para o fim.",
    ver: ["Ich möchte lernen Deutsch.", "Ich möchte Deutsch lernen."],
    frases: [["Eu quero aprender alemão.", "Ich möchte Deutsch lernen.", "Ich will Deutsch lernen."], ["Eu preciso trabalhar amanhã.", "Ich muss morgen arbeiten.", "Morgen muss ich arbeiten."],
      ["Posso pagar com cartão?", "Kann ich mit Karte bezahlen?", "Kann ich mit Karte zahlen?"], ["Você pode me ajudar?", "Kannst du mir helfen?"], ["Eu quero beber uma água.", "Ich möchte ein Wasser trinken.", "Ich will ein Wasser trinken."],
      ["Ela sabe falar bem alemão.", "Sie kann gut Deutsch sprechen."], ["Eu preciso ir para casa agora.", "Ich muss jetzt nach Hause gehen.", "Jetzt muss ich nach Hause gehen."], ["Nós queremos comer alguma coisa.", "Wir möchten etwas essen.", "Wir wollen etwas essen."],
      ["Hoje eu não posso vir.", "Ich kann heute nicht kommen.", "Heute kann ich nicht kommen."], ["Você quer ir ao cinema?", "Möchtest du ins Kino gehen?", "Willst du ins Kino gehen?"], ["Nós temos que esperar aqui.", "Wir müssen hier warten."],
      ["Posso abrir a janela?", "Kann ich das Fenster öffnen?", "Darf ich das Fenster öffnen?", "Kann ich das Fenster aufmachen?"]],
    vida: [["O que você quer fazer na Alemanha?", "Ich möchte", /^(ich möchte|in deutschland möchte ich) .+(en|ern|eln|tun)$/], ["O que você precisa fazer hoje?", "Ich muss", /^(ich muss|heute muss ich) .+(en|ern|eln|tun)$/]]},
  {id: "perfekt", topic: "perfekt", title: "Contar o que aconteceu", regra: "habe ou bin no 2º lugar. O que aconteceu (gegessen, gearbeitet) fecha a frase.",
    ver: ["Ich habe gegessen Pizza.", "Ich habe Pizza gegessen."],
    frases: [["Eu comi pizza.", "Ich habe Pizza gegessen."], ["Eu trabalhei ontem.", "Ich habe gestern gearbeitet.", "Gestern habe ich gearbeitet."], ["Eu fui para casa.", "Ich bin nach Hause gegangen.", "Ich bin nach Hause gefahren."],
      ["Nós vimos um filme.", "Wir haben einen Film gesehen."], ["Você dormiu bem?", "Hast du gut geschlafen?"], ["Eu fiquei em casa.", "Ich bin zu Hause geblieben."], ["O que você fez ontem?", "Was hast du gestern gemacht?"],
      ["Eu bebi muito café.", "Ich habe viel Kaffee getrunken."], ["Nós fomos para Berlim.", "Wir sind nach Berlin gefahren.", "Wir sind nach Berlin geflogen.", "Wir sind nach Berlin gereist."], ["Ela comprou uma jaqueta.", "Sie hat eine Jacke gekauft."],
      ["Eu esqueci a chave.", "Ich habe den Schlüssel vergessen."], ["Hoje eu aprendi alemão.", "Ich habe heute Deutsch gelernt.", "Heute habe ich Deutsch gelernt."]],
    vida: [["O que você comeu ou bebeu hoje?", "Ich habe", /^(ich habe|heute habe ich) .+(gegessen|getrunken)$/], ["Aonde você foi nesta semana?", "Ich bin", /^(ich bin|diese woche bin ich) .+(gegangen|gefahren|geflogen|gereist|gekommen|gelaufen)$/]]},
  {id: "trennbar", topic: "trennbar", title: "Verbos que se separam", regra: "O verbo fica no 2º lugar e a parte que se solta (auf, an, ein, mit) vai para o fim.",
    ver: ["Ich rufe an dich morgen.", "Ich rufe dich morgen an."],
    frases: [["Eu me levanto às sete.", "Ich stehe um sieben auf.", "Ich stehe um sieben Uhr auf."], ["Eu te ligo amanhã.", "Ich rufe dich morgen an.", "Morgen rufe ich dich an."], ["Você vem junto?", "Kommst du mit?"],
      ["O trem chega às oito.", "Der Zug kommt um acht an.", "Der Zug kommt um acht Uhr an."], ["Eu faço compras hoje.", "Ich kaufe heute ein.", "Heute kaufe ich ein."], ["O filme começa agora.", "Der Film fängt jetzt an.", "Jetzt fängt der Film an."],
      ["Eu abro a janela.", "Ich mache das Fenster auf."], ["À noite eu vejo TV.", "Abends sehe ich fern.", "Ich sehe abends fern."], ["Quando você se levanta?", "Wann stehst du auf?"], ["Eu convido meus amigos.", "Ich lade meine Freunde ein."],
      ["Nós saímos hoje à noite.", "Wir gehen heute Abend aus.", "Heute Abend gehen wir aus."], ["Eu arrumo o quarto.", "Ich räume das Zimmer auf."]],
    vida: [["A que horas você se levanta?", "Ich stehe", /^ich stehe .+ auf$/], ["Para quem você vai ligar?", "Ich rufe", /^ich rufe .+ an$/]]},
  {id: "neben", topic: "nebensatz", title: "weil, dass, wenn", regra: "Depois de weil, dass e wenn, o verbo espera e fecha a parte dele.",
    ver: ["Ich bleibe zu Hause, weil ich bin krank.", "Ich bleibe zu Hause, weil ich krank bin."],
    frases: [["Fico em casa porque estou doente.", "Ich bleibe zu Hause, weil ich krank bin."], ["Bebo café porque estou cansado.", "Ich trinke Kaffee, weil ich müde bin."], ["Eu acho que ele tem tempo.", "Ich glaube, dass er Zeit hat."],
      ["Eu espero que você venha amanhã.", "Ich hoffe, dass du morgen kommst."], ["Se eu tiver tempo, eu venho.", "Wenn ich Zeit habe, komme ich."], ["Não venho porque preciso trabalhar.", "Ich komme nicht, weil ich arbeiten muss."],
      ["Eu sei que você fala alemão.", "Ich weiß, dass du Deutsch sprichst."], ["Se chover, nós ficamos em casa.", "Wenn es regnet, bleiben wir zu Hause."], ["Estou cansado porque trabalhei muito.", "Ich bin müde, weil ich viel gearbeitet habe."],
      ["É bom que você esteja aqui.", "Es ist schön, dass du hier bist.", "Es ist gut, dass du hier bist."], ["Aprendo alemão porque quero morar na Alemanha.", "Ich lerne Deutsch, weil ich in Deutschland leben möchte.", "Ich lerne Deutsch, weil ich in Deutschland wohnen möchte.", "Ich lerne Deutsch, weil ich in Deutschland leben will."],
      ["Eu te ligo quando eu tiver tempo.", "Ich rufe dich an, wenn ich Zeit habe."]],
    vida: [["Por que você aprende alemão?", "Ich lerne Deutsch, weil", /weil \S+ (?!(bin|ist|habe|hat|möchte|will|muss|kann|lebe|arbeite|wohne|liebe|mag) \S)\S+.* \S+(e|t|st|en|n|bin|muss|kann|will|mag)$/], ["O que você faz quando tem tempo livre?", "Wenn ich Zeit habe,", /^wenn .+ habe \S+ ich( |$)/]]}
];
const SATZ_BY_ID = new Map(SATZBAU.map(s => [s.id, s]));
const SATZ_NOVAS = 8, SATZ_VELHAS = 2, SATZ_RAPIDAS = 5, SATZ_META_MS = 3000, SATZ_FIRME = .8;
const satz = {on: false, s: null, passos: [], i: 0, res: null, busy: "", token: 0, placar: null};

/* ---------- Dados ---------- */
function satzData() { const d = gramData(); return d.satz || (d.satz = {s: {}, i: {}}); }
function sanitizeSatz(src) {
  const out = {s: {}, i: {}}, num = v => Math.max(0, Math.round(Number(v) || 0));
  for (const [id, days] of Object.entries((src && src.s) || {})) if (SATZ_BY_ID.has(id))
    for (const [day, x] of Object.entries(days || {}).sort().slice(-20)) if (/^\d{4}-\d\d-\d\d$/.test(day) && Array.isArray(x) && num(x[1]))
      (out.s[id] = out.s[id] || {})[day] = [Math.min(num(x[0]), num(x[1])), num(x[1])];
  for (const [k, x] of Object.entries((src && src.i) || {})) if (/^[a-z0-9]{2,10}-\d{1,2}$/.test(k) && Array.isArray(x) && num(x[1])) out.i[k] = [x[0] ? 1 : 0, num(x[1])];
  return out;
}
function mergeSatz(a, b) {
  const out = sanitizeSatz(a), inc = sanitizeSatz(b);
  for (const [id, days] of Object.entries(inc.s)) for (const [day, x] of Object.entries(days)) {
    const mine = (out.s[id] = out.s[id] || {})[day];
    if (!mine || x[0] / x[1] > mine[0] / mine[1]) out.s[id][day] = x;
  }
  for (const [k, x] of Object.entries(inc.i)) if (!out.i[k] || x[1] > out.i[k][1]) out.i[k] = x;
  return out;
}
/* Firme = 80% de primeira em dois dias diferentes. */
function satzDiasBons(data, id) { return Object.values(data.s[id] || {}).filter(x => x[0] / x[1] >= SATZ_FIRME).length; }
function satzAtual(data = satzData()) {
  const last = id => Object.keys(data.s[id] || {}).sort().pop() || "";
  return SATZBAU.find(s => satzDiasBons(data, s.id) < 2) || SATZBAU.slice().sort((a, b) => last(a.id).localeCompare(last(b.id)))[0];
}
/* As que errou por último, depois as inéditas, depois as mais antigas. */
function satzEscolhe(s, data, n) {
  const x = k => data.i[s.id + "-" + k], rank = k => !x(k) ? 1 : x(k)[0] ? 2 : 0;
  return s.frases.map((f, k) => k).sort((a, b) => rank(a) - rank(b) || (x(a) ? x(a)[1] : a) - (x(b) ? x(b)[1] : b)).slice(0, n).map(k => ({s, k}));
}
function satzRodada(s, data = satzData()) {
  const novas = satzEscolhe(s, data, SATZ_NOVAS), velhas = [];
  for (const o of SATZBAU.filter(o => o !== s && satzDiasBons(data, o.id) >= 2).reverse().slice(0, SATZ_VELHAS)) velhas.push(...satzEscolhe(o, data, 1));
  const falar = novas.slice();
  velhas.forEach((v, n) => falar.splice(3 + n * 4, 0, v));
  return [{t: "ver"}, ...falar.map(x => ({t: "falar", ...x})), ...novas.slice(0, SATZ_RAPIDAS).map(x => ({t: "rapida", ...x})), ...s.vida.map((v, k) => ({t: "vida", s, k}))];
}

/* ---------- Conferência por regra ---------- */
const SATZ_NUM = {1: "eins", 2: "zwei", 3: "drei", 4: "vier", 5: "fünf", 6: "sechs", 7: "sieben", 8: "acht", 9: "neun", 10: "zehn", 11: "elf", 12: "zwölf"};
function satzPalavras(text) { return String(text || "").replace(/\b(\d{1,2})([.:]00)?\b/g, (m, n) => SATZ_NUM[n] || m).split(/\s+/).map(w => w.replace(/[^\p{L}\p{N}-]/gu, "")).filter(Boolean); }
/* tipo: ok, inicio (certo, mas sem o começo pedido), ordem (as palavras estão lá, fora do lugar) ou palavra.
   arrumada = a frase dele com as palavras certas, na ordem em que ele disse (para a animação). */
function satzConfereUma(certo, dito, inicio) {
  const a = satzPalavras(certo), b = satzPalavras(dito), d = wordDiff(a.join(" "), b.join(" ")), used = new Set(), na = new Map();
  for (const exact of [true, false]) b.forEach((w, j) => {
    if (na.has(j)) return;
    const i = a.findIndex((x, k) => !used.has(k) && (exact ? normWord(x) === normWord(w) : wordsMatch(normWord(x), normWord(w))));
    if (i >= 0) { used.add(i); na.set(j, i); }
  });
  const tem = used.size, sobra = b.length - tem, todas = tem === a.length;
  const arrumada = todas ? [...na].sort((x, y) => x[0] - y[0]).map(([, i]) => a[i]).join(" ") : "";
  if (tem > d.correct) return {tipo: inicio && todas && normWord(b[0]) !== normWord(a[0]) ? "inicio" : "ordem", pct: d.correct / a.length, arrumada};
  // Só artigo trocado (ein × einen): a ordem, que é o treino, está certa; o artigo aparece como ajuste.
  const falta = a.filter((w, i) => !used.has(i));
  if (sobra <= falta.length + 1 && falta.length <= 1 && falta.every(w => /^((m|k)?ein|dein)\p{L}*$|^(der|die|das|den|dem)$/iu.test(w))) return {tipo: "ok", pct: 1, arrumada, falta};
  return {tipo: "palavra", pct: d.correct / a.length, arrumada, falta};
}
function satzConfere(s, frase, dito) {
  if (!satzPalavras(dito).length) return {tipo: "vazio", pct: 0, certo: frase[1]};
  const list = frase.slice(1).map(certo => ({certo, ...satzConfereUma(certo, dito, s.inicio)}));
  return list.find(x => x.tipo === "ok") || list.sort((x, y) => y.pct - x.pct)[0];
}
function satzVidaOk(v, dito) { return v[2].test(satzPalavras(dito).join(" ").toLowerCase()); }

/* ---------- Treino ---------- */
function satzbauAbrir(id = "") {
  const s = SATZ_BY_ID.get(id) || satzAtual();
  showView("grammar");
  stopAudio();
  Object.assign(satz, {on: true, s, passos: satzRodada(s), i: 0, res: null, busy: "", token: satz.token + 1, placar: {ok: 0, n: 0, rapidas: [], vida: 0}});
  trilha.tick = 0;
  $("grammarList").hidden = $("grammarTrain").hidden = true;
  $("grammarDetail").hidden = false;
  satzRender();
  window.scrollTo({top: 0});
}
function satzPara() { satz.token++; satz.busy = ""; stopAudio(); if (satz.on) trilhaTempo(true); satz.on = false; }
function satzFechar() { satzPara(); saveProgress(); renderGrammar(); }
function satzVai(n = 1) {
  if (satz.busy) return;
  satz.i += n; satz.res = null; satz.token++;
  stopAudio(); satzRender();
  const p = satz.passos[satz.i];
  if (p && p.t === "rapida" && speechAvailable()) satzFala();
}
/* Primeira resposta: conta para a frase, a estrutura e o tópico da Gramática. */
function satzConta(p, ok) {
  const data = satzData(), day = dateKey(), pl = satz.placar;
  data.i[p.s.id + "-" + p.k] = [ok ? 1 : 0, Date.now()];
  gramRecord([p.s.topic], ok);
  if (p.t !== "falar" || p.s !== satz.s) return;
  pl.n++; if (ok) pl.ok++;
  if (pl.n === satz.passos.filter(x => x.t === "falar" && x.s === satz.s).length) {
    const days = data.s[p.s.id] = data.s[p.s.id] || {}, old = days[day];
    if (!old || pl.ok / pl.n > old[0] / old[1]) days[day] = [pl.ok, pl.n];
    progress.days[day] = (progress.days[day] || 0) + 1;
  }
}
async function satzResposta(dito, onset = null, voz = false) {
  const p = satz.passos[satz.i], token = satz.token;
  if (!p) return;
  if (p.t === "vida") {
    const v = p.s.vida[p.k], ok = satzVidaOk(v, dito);
    if (ok && !(satz.res && satz.res.ok)) satz.placar.vida++;
    satz.res = {dito, ok, tries: 1}; satz.busy = "Conferindo…"; satzRender();
    const lt = await ltCheck(dito);
    if (token !== satz.token) return;
    satz.busy = ""; satz.res.lt = lt; satzRender();
    return;
  }
  const r = satzConfere(p.s, p.s.frases[p.k], dito), old = satz.res, ok = r.tipo === "ok";
  if (!old) satzConta(p, ok);
  if (!old && p.t === "rapida" && ok && onset != null) satz.placar.rapidas.push(onset);
  satz.res = {...r, dito, ok, voz, tries: old ? old.tries + 1 : 1, primeira: old ? old.primeira : ok, onset: old ? old.onset : onset};
  saveProgress(); satzRender();
  if (typeof uiSound === "function" && ok) uiSound("good");
  speak(r.certo);
}
/* Ouve até ele parar de falar (1,1 s de silêncio) e confere sozinho. */
async function satzFala() {
  if (satz.busy || !speechAvailable()) return;
  const token = satz.token, t0 = performance.now(), rapida = satz.passos[satz.i].t === "rapida";
  let onset = null;
  stopAudio();
  satz.busy = "Ouvindo… pode falar."; satzRender();
  const blob = await pvRecord(st => { if (st === "fala" && onset === null) { onset = performance.now() - t0; const b = document.querySelector(".satz-tempo"); if (b) b.classList.add("parou"); } }, null, {max: 14000, quiet: 1100, wait: rapida ? 7000 : 9000});
  if (token !== satz.token) return;
  if (!blob) { satz.busy = ""; setStatus("Não ouvi nada. Toque em Falar e tente de novo."); satzRender(); return; }
  satz.busy = "Conferindo…"; satzRender();
  let text = "";
  try { text = await transcribeBlob(blob, false, {fast: true}); } catch (e) { setStatus("Não consegui transcrever: " + cleanIpcError(e, "erro"), "error"); }
  if (token !== satz.token) return;
  satz.busy = "";
  if (!text) { setStatus("Não entendi o áudio. Tente de novo ou digite."); satzRender(); return; }
  satzResposta(text, onset, true);
}
/* “A minha também está certa”: desfaz o erro da primeira resposta. */
function satzAceita() {
  const p = satz.passos[satz.i], r = satz.res;
  if (!r || r.ok) return;
  if (r.tries === 1) {
    satzData().i[p.s.id + "-" + p.k] = [1, Date.now()];
    gramRecord([p.s.topic], true);
    if (typeof gramUndoMiss === "function") gramUndoMiss([p.s.topic]);
    if (p.t === "falar" && p.s === satz.s) {
      satz.placar.ok++;
      const days = satzData().s[p.s.id], x = days && days[dateKey()];
      if (x && satz.placar.n === x[1] && x[0] < satz.placar.ok) x[0] = satz.placar.ok;
    }
  }
  satz.res = {...r, ok: true, aceita: true, tipo: "ok"};
  saveProgress(); satzRender();
}

/* O Whisper às vezes conserta a ordem sozinho (1 de 7 no teste): ele mesmo pode dizer que falou de outro jeito. */
function satzErrei() {
  const p = satz.passos[satz.i], r = satz.res;
  if (!r || !r.ok || r.tries !== 1) return;
  satzData().i[p.s.id + "-" + p.k] = [0, Date.now()];
  gramRecord([p.s.topic], false);
  if (p.t === "falar" && p.s === satz.s) {
    satz.placar.ok--;
    const x = (satzData().s[p.s.id] || {})[dateKey()];
    if (x && satz.placar.n === x[1] && x[0] === satz.placar.ok + 1) x[0]--;
  }
  satz.res = {...r, ok: false, tipo: "vazio", dito: "", primeira: false};
  stopAudio(); saveProgress(); satzRender();
}

/* ---------- Tela ---------- */
function satzEntrada(placeholder) {
  const input = h("input", {id: "satzInput", type: "text", lang: "de", placeholder, "aria-label": "Sua frase em alemão", disabled: !!satz.busy});
  const go = () => { const v = input.value.trim(); if (v) satzResposta(v); else input.focus(); };
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); go(); } });
  const mic = speechAvailable();
  return [mic ? h("div", {class: "row"}, h("button", {class: "primary satz-mic" + (satz.busy ? " on" : ""), type: "button", disabled: !!satz.busy, onclick: satzFala}, iconText("mic", satz.busy || "Falar"))) : null,
    h("div", {class: "satz-digita"}, input, h("button", {class: mic ? "" : "primary", type: "button", disabled: !!satz.busy, onclick: go}, "Conferir")),
    mic ? null : umlautRow(input)];
}
const SATZ_MSG = {ordem: "Quase: as palavras estão certas, a ordem não.", inicio: "Essa frase também existe. Aqui, comece com ", palavra: "Ainda não.", vazio: "Veja e repita."};
function satzRetorno(p, r) {
  const box = h("div", {class: "gf-stage"}), demo = r.arrumada && (r.tipo === "ordem" || r.tipo === "inicio") ? gfOrderDemo(r.arrumada, r.certo) : null;
  if (demo) setTimeout(() => { if (document.contains(box)) gfPlay(box, demo); }, 0);
  const lento = p.t === "rapida" && r.onset != null;
  return h("div", {class: "satz-ret " + (r.ok ? "ok" : "no"), role: "status"},
    h("b", {text: r.ok ? (r.tries > 1 ? "Isso! Agora saiu certo." : "Certo!") : r.tipo === "inicio" ? SATZ_MSG.inicio + "„" + satzPalavras(r.certo)[0] + "“." : SATZ_MSG[r.tipo]}),
    lento ? h("span", {class: "muted small-text", text: " Começou a falar em " + formatMs(r.onset) + (r.onset <= SATZ_META_MS ? "." : "; tente até 3 s.")}) : null,
    r.dito && !(r.ok && !r.aceita && normWord(r.dito) === normWord(r.certo)) ? h("p", {class: "muted small-text"}, r.voz ? "O app ouviu: " : "Você escreveu: ", h("span", {lang: "de", text: r.dito})) : null,
    r.ok && !r.aceita && r.falta && r.falta.length ? h("p", {class: "small-text"}, "A ordem está certa. Só ajuste: ", h("b", {lang: "de", text: r.falta[0]})) : null,
    demo ? box : h("p", {class: "satz-de", lang: "de", text: r.certo}),
    r.ok ? null : h("p", {class: "small-text", text: p.s.regra}));
}
function satzRender() {
  const box = $("grammarDetail"), p = satz.passos[satz.i], s = satz.s, r = satz.res;
  if (!satz.on || !box) return;
  trilhaTempo(!p);
  const conta = t => satz.passos.filter(x => x.t === t), pos = p ? conta(p.t).indexOf(p) + 1 : 0;
  const nomes = {ver: "Ver", falar: "Falar", rapida: "Mais rápido", vida: "Na sua vida"}, ordem = Object.keys(nomes), at = p ? ordem.indexOf(p.t) : 4;
  const head = [h("div", {class: "aula-head"}, h("button", {class: "quiet small", type: "button", onclick: satzFechar}, "← Sair"), h("b", {text: "Satzbau: " + s.title})),
    h("ol", {class: "guia-partes"}, ...ordem.map((t, k) => h("li", {class: k < at ? "done" : "", "aria-current": k === at ? "step" : null, text: nomes[t] + (k === at && conta(t).length > 1 ? " " + pos + " de " + conta(t).length : "")})))];
  if (!p) { fill(box, ...head, satzFim()); return; }
  const next = label => h("button", {id: "satzNext", class: "primary", type: "button", onclick: () => satzVai()}, label);
  let body;
  if (p.t === "ver") {
    const stage = h("div", {class: "gf-stage"}), play = () => gfPlay(stage, gfOrderDemo(s.ver[0], s.ver[1]), {hold: 1100});
    body = [h("p", {class: "satz-regra", text: s.regra}), stage,
      h("div", {class: "row"}, next("Começar"), h("button", {class: "quiet small", type: "button", onclick: play}, iconText("repeat", "Ver de novo", 15)), h("button", {class: "quiet small", type: "button", onclick: () => speak(s.ver[1])}, iconText("volume", "Ouvir", 15)))];
    setTimeout(play, 0);
  } else if (p.t === "vida") {
    const v = p.s.vida[p.k];
    body = [h("h2", {class: "satz-pt", text: v[0]}), h("p", {class: "muted"}, "Responda de verdade. Comece com ", h("b", {lang: "de", text: v[1] + " …"})),
      r ? h("div", {class: "satz-ret " + (r.ok ? "ok" : "no"), role: "status"}, h("b", {text: r.ok ? "A ordem está certa." : "Confira a ordem."}), h("p", {class: "satz-de", lang: "de", text: r.dito}),
        r.ok ? null : h("p", {class: "small-text", text: p.s.regra}), r.lt && r.lt.length ? ltList(r.dito, r.lt) : null) : null,
      ...satzEntrada("Sua frase"), r && !satz.busy ? h("div", {class: "row"}, next(pos === s.vida.length ? "Terminar" : "Próxima")) : null];
  } else {
    const f = p.s.frases[p.k], livre = r && (r.ok || r.tries > 1), bar = p.t === "rapida" && !r && speechAvailable() ? h("div", {class: "satz-tempo" + (satz.busy.startsWith("Ouvindo") ? " anda" : ""), "aria-hidden": "true"}, h("i")) : null;
    body = [h("h2", {class: "satz-pt", text: f[0]}),
      p.s.inicio && !r ? h("p", {class: "muted"}, "Comece com ", h("b", {lang: "de", text: satzPalavras(f[1])[0] + " …"})) : null, bar,
      r ? satzRetorno(p, r) : null,
      ...(r && r.ok ? [] : [r ? h("p", {class: "muted", text: "Agora repita a frase inteira."}) : null, ...satzEntrada(r ? "Repita aqui" : "Ou digite em alemão")]),
      satz.busy ? null : h("div", {class: "row"}, livre ? next("Próxima") : null,
        r ? h("button", {class: "quiet small", type: "button", onclick: () => speak(r.certo)}, iconText("volume", "Ouvir", 15)) : h("button", {class: "quiet small", type: "button", onclick: () => satzResposta("")}, "Não sei"),
        r && r.ok && r.voz && r.tries === 1 ? h("button", {class: "quiet small", type: "button", title: "O reconhecimento de voz às vezes conserta a ordem sozinho", onclick: satzErrei}, "Falei diferente") : null,
        r && !r.ok && r.tipo !== "vazio" ? h("button", {class: "quiet small", type: "button", onclick: satzAceita}, "A minha também está certa") : null)];
  }
  fill(box, ...head, h("div", {class: "aula-step satz-step"}, ...body));
  const foco = $("satzNext") || (speechAvailable() ? box.querySelector(".satz-mic") : $("satzInput"));
  if (foco && !foco.disabled) foco.focus({preventScroll: true});
}
function satzFim() {
  saveProgress();
  const s = satz.s, pl = satz.placar, bons = satzDiasBons(satzData(), s.id), prox = satzAtual(), ms = median(pl.rapidas);
  const back = trilha.blitz ? trilhaBlitzButton(true) : null;
  return h("div", {class: "aula-step aula-end"}, h("h2", {text: pl.ok >= pl.n * SATZ_FIRME ? "Boa! Essa ordem está pegando." : "Treino feito"}),
    h("p", null, h("b", {text: pl.ok + " de " + pl.n}), " certas de primeira", pl.rapidas.length ? [" · começou a falar em ", h("b", {text: formatMs(ms)})] : null, "."),
    h("p", {class: "muted", text: bons >= 2 ? "“" + s.title + "” está firme. A próxima estrutura é “" + prox.title + "”." : "Para ficar firme: 80% certas em dois dias diferentes (" + bons + " de 2)."}),
    h("div", {class: "row"}, back, h("button", {class: back ? "" : "primary", type: "button", onclick: () => satzbauAbrir(s.id)}, "Mais uma rodada"),
      h("button", {type: "button", onclick: satzFechar}, "Voltar à Gramática")));
}
/* Na tela Gramática, abaixo da trilha. */
function satzbauCard() {
  const data = satzData(), s = satzAtual(data);
  return h("section", {class: "satz-card"}, h("div", null, h("h2", {text: "Satzbau: " + s.title}), h("p", {class: "muted", text: "Fale frases curtas e o app corrige a ordem na hora. Uns 10 minutos."})),
    h("button", {type: "button", onclick: () => satzbauAbrir(s.id)}, iconText("mic", "Treinar falando")),
    h("details", null, h("summary", {text: "Outra estrutura"}), h("div", {class: "chips"}, ...SATZBAU.map(x => h("button", {class: "chip", type: "button", onclick: () => satzbauAbrir(x.id)}, satzDiasBons(data, x.id) >= 2 ? icon("check", 14) : null, x.title)))));
}
/* Pelo BLITZ. */
function satzbauBlitz() { trilha.blitz = true; satzbauAbrir(); }
