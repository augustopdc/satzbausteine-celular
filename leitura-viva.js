"use strict";
/* Leitura V2: “Livro puro + texto vivo” (25/11/2026, pedido em _dev/.cache/PEDIDO-LEITURA-V2.md).
   Carregado depois de leitura-assinatura.js; usa o estado de app.js e de leitura*.js só quando chamado.
   - Terminações de caso na frase escolhida (rdCaseEndings), só onde a regra tem certeza.
   - “Equação de 3 peças” ao tocar num ein/kein/mein/sein… (rdEinExplain) com um micro-treino de produção.
   - Costura das compostas (Stoff·muster) e a retomada do relativo (Wänden ← die).
   - Quanto do capítulo já é seu (rdMasteryView), na barra do livro.
   Regra de ouro: o textContent e o data-k de cada .rd-w nunca mudam. As peças entram como filhos (<i>, <span>) só na
   frase escolhida, o ponto da composta é um ::before do CSS, e ao sair da frase tudo volta ao texto puro (data-raw). */

// ---------- Substantivo: gênero, número e forma ----------
let rdArtMap = null;
function rdArtigosMap() {
  if (rdArtMap) return rdArtMap;
  rdArtMap = new Map();
  if (typeof ARTIGOS !== "undefined") for (const [g, noun, pl] of ARTIGOS) {
    const k = String(noun).toLocaleLowerCase("de");
    if (!rdArtMap.has(k)) rdArtMap.set(k, {g, lemma: noun});
    if (pl && pl !== noun) { const p = String(pl).toLocaleLowerCase("de"); if (!rdArtMap.has(p)) rdArtMap.set(p, {g, lemma: noun, pl: true}); }
  }
  return rdArtMap;
}
// Masculinos da n-Deklination: “den Jungen” pode ser singular; sem certeza do número, a regra não marca.
const RD_NDECL = new Set(["herr", "mensch", "student", "bär", "held", "präsident", "nachbar", "bauer", "prinz", "graf", "fürst", "soldat", "polizist", "patient", "assistent", "kollege", "junge", "name", "gedanke", "buchstabe", "glaube", "wille", "friede", "funke", "affe", "löwe", "kunde", "neffe", "experte", "zeuge", "franzose", "chinese"]);
/* {g: der|die|das|"", lemma, pl: true|false|null, gs: "s"|"es"|""} ou null se não é substantivo.
   pl null = não dá para ter certeza do número (n-Deklination, dativo antigo em -e). gs = terminação do genitivo. */
function rdNounInfo(word, notesW) {
  if (!word || !/^\p{Lu}/u.test(word)) return null;
  const low = word.toLocaleLowerCase("de"), e = notesW && (notesW[low] || notesW[word]);
  let g = "", lemma = "", plHint = false;
  if (Array.isArray(e)) {
    if (e[1] && e[1] !== "substantivo") return null;
    const m = /^(der|die|das)\s+(\S+)/i.exec(String(e[0] || ""));
    if (m) { g = m[1].toLowerCase(); lemma = m[2]; } else lemma = String(e[0] || word).trim();
  } else {
    const a = rdArtigosMap().get(low);
    if (!a) return null;
    g = a.g; lemma = a.lemma; plHint = !!a.pl;
  }
  const L = lemma.toLocaleLowerCase("de");
  if (plHint) return {g, lemma, pl: true, gs: ""};
  if (low === L) return {g, lemma, pl: false, gs: ""};
  if (low === L + "es" || low === L + "s") return {g, lemma, pl: g === "die" ? null : false, gs: low.slice(L.length)};
  if (g === "der" && (RD_NDECL.has(L) || (L.endsWith("e") && low === L + "n"))) return {g, lemma, pl: null, gs: ""};
  if ((g === "der" || g === "das") && low === L + "e") return {g, lemma, pl: null, gs: ""};
  return {g, lemma, pl: true, gs: ""};
}

// ---------- Terminações de caso ----------
const RD_DEF_END = {dem: ["em", "m"], den: ["en", "n"], der: ["er", "er"], des: ["es", "es"], die: ["e", ""], das: ["s", ""]};
const RD_EIN_STEM = /^(k?ein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/i;
const RD_DIES_STEM = /^(dies|jen|welch|jed)(e|en|em|er|es)$/i;
const RD_DAT_PREP = new Set(["mit", "nach", "aus", "zu", "von", "bei", "seit", "gegenüber", "außer"]);
const RD_AKK_PREP = new Set(["für", "ohne", "durch", "gegen", "um"]);
const RD_GEN_PREP = new Set(["wegen", "trotz", "während", "statt", "innerhalb", "außerhalb"]);
const RD_TWO_PREP = new Set(["in", "an", "auf", "über", "unter", "vor", "hinter", "neben", "zwischen"]);
const RD_CONTR = {im: "m", am: "m", zum: "m", vom: "m", beim: "m", zur: "r"};
const RD_NUM = new Set(["zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "beide", "beiden", "viele", "vielen", "wenige", "wenigen", "einige", "einigen", "alle", "allen", "andere", "anderen"]);
const RD_INTENS = new Set(["sehr", "so", "ganz", "ziemlich", "recht", "besonders", "etwas", "noch", "viel", "zu"]);
// Palavras que terminam como adjetivo mas não são (conjunções, advérbios, preposições, pronomes).
const RD_NOT_ADJ = new Set(["aber", "oder", "immer", "wieder", "unter", "hinter", "über", "oben", "unten", "einmal", "sondern", "ihnen", "ihren", "ihrer", "ihres", "ihrem", "denen", "deren", "dessen", "einen", "einem", "einer", "eines", "seine", "seinen", "seinem", "seiner", "meine", "meinen", "dieser", "dieses", "diesen", "diesem", "welche", "jeder", "jedes", "jeden", "jedem", "keine", "keinen", "keinem", "keiner", "nichts", "selbst", "gerne", "lange", "heute", "morgen", "gestern", "später", "früher", "weiter", "lieber", "eher", "beinahe", "gerade", "außer", "bitte", "danke", "wieso", "eben", "daher", "woher", "nachher", "vorher", "damals", "sofort", "manchmal", "endlich"]);
const RD_G_PT = {der: "masc.", das: "neutro", die: "fem.", pl: "plural"};

/* Uma palavra entre o determinante e o substantivo: adjetivo (marcável), número ou intensificador (só passa). */
function rdNpMid(w, notesW) {
  if (!w || /^\p{Lu}/u.test(w)) return "";
  const low = w.toLocaleLowerCase("de"), e = notesW && notesW[low];
  if (RD_NUM.has(low) || RD_INTENS.has(low)) return "pass";
  if (Array.isArray(e) && e[1]) {
    if (/adjetiv|partic|numeral/i.test(e[1])) return "adj";
    if (e[1] !== "adjetivo") return "";
  }
  if (RD_NOT_ADJ.has(low)) return "";
  return /^\p{Ll}{3,}(e|en|er|es|em)$/u.test(w) ? "adj" : "";
}
function rdDetParse(w) {
  const low = String(w || "").toLocaleLowerCase("de");
  if (RD_DEF_END[low]) return {kind: "def", low, end: RD_DEF_END[low][0], mark: RD_DEF_END[low][1]};
  let m = RD_EIN_STEM.exec(low);
  if (m) {
    if (m[1] === "ihr" && !m[2]) return null; // “ihr” sozinho é pronome
    if (m[1] === "eur" && !m[2]) return null;
    return {kind: "ein", low, stem: m[1], end: m[2] || "", mark: m[2] || ""};
  }
  m = RD_DIES_STEM.exec(low);
  return m ? {kind: "dies", low, stem: m[1], end: m[2], mark: m[2]} : null;
}
/* Terminações de caso de uma frase, por regra (melhor deixar um sintagma sem marca do que marcar o caso errado).
   Devolve {marks: [{k, s, e, c, g, title}], phrases: [{a, n, c, g, prep, mid, label, marked}]}: k = índice da palavra
   (data-k), s/e = a ponta dentro da palavra, c = dat | akk | gen | nom (nom = fem. com -e e a ponta que o adjetivo
   herda quando o ein fica sem). Frases sem marca (ein sem ponta antes do substantivo) servem à explicação do ein. */
function rdCaseEndings(text, notesW) {
  const {words, ends} = sentenceTokens(String(text || "")), marks = [], phrases = [], used = new Set();
  const markEnd = (k, end, c, g, title) => {
    const w = words[k];
    if (!end || !w || !w.toLocaleLowerCase("de").endsWith(end) || end.length >= w.length) return;
    marks.push({k, s: w.length - end.length, e: w.length, c, g: g || "", title});
  };
  for (let k = 0; k < words.length; k++) {
    if (used.has(k)) continue;
    const low = words[k].toLocaleLowerCase("de"), contr = RD_CONTR[low], det = contr ? null : rdDetParse(words[k]);
    if (!contr && !det) continue;
    if (k > 0 && /^\p{Lu}/u.test(words[k]) && det && det.kind === "def") continue; // “Die” no meio: nome de algo
    // O substantivo: até 4 palavras adiante, sem pontuação no caminho, só adjetivos, números e intensificadores.
    const mid = [];
    let n = -1;
    for (let j = k + 1; j < words.length && j <= k + 4; j++) {
      if (ends[j - 1]) break;
      if (/^\p{Lu}/u.test(words[j])) { n = j; break; }
      const t = rdNpMid(words[j], notesW);
      if (!t) break;
      mid.push({j, t});
    }
    if (n < 0) continue;
    const info = rdNounInfo(words[n], notesW), prepLow = k > 0 && !ends[k - 1] ? words[k - 1].toLocaleLowerCase("de") : "";
    const prep = RD_DAT_PREP.has(prepLow) || RD_AKK_PREP.has(prepLow) || RD_GEN_PREP.has(prepLow) || RD_TWO_PREP.has(prepLow) ? words[k - 1] : "";
    const adjs = mid.filter(x => x.t === "adj").map(x => x.j);
    const span = words.slice(k, n + 1).join(" ");
    let c = "", g = info ? (info.pl ? "pl" : info.g) : "", kind = "";
    if (contr) { c = "dat"; kind = "contr"; }
    else if (det.end === "em") c = "dat";
    else if (det.end === "es" && det.low !== "das" && info && (info.g === "der" || info.g === "das") && info.gs) c = "gen";
    else if (det.end === "en" && info) {
      if (info.pl === true) { const nl = words[n].toLocaleLowerCase("de"); if (/[ns]$/.test(nl) && !RD_AKK_PREP.has(prepLow) && !RD_GEN_PREP.has(prepLow)) c = "dat"; }
      else if (info.g === "der" && info.pl === false && !info.gs && !RD_DAT_PREP.has(prepLow) && !RD_GEN_PREP.has(prepLow)) c = "akk";
    }
    else if (det.end === "er" && info && info.g === "die" && info.pl === false && !info.gs && (det.kind !== "def" || prepLow)) {
      if (RD_DAT_PREP.has(prepLow) || RD_TWO_PREP.has(prepLow)) c = "dat";
      else if (RD_GEN_PREP.has(prepLow)) c = "gen";
    }
    else if (det.end === "e" && det.kind !== "def" && info && info.g === "die" && info.pl === false) { c = "nom"; kind = "fem"; g = "die"; }
    else if (det.end === "" && det.kind === "ein" && info && info.pl === false && (info.g === "der" || info.g === "das")) {
      const last = adjs.length ? adjs[adjs.length - 1] : -1, need = info.g === "das" ? "es" : "er";
      if (last >= 0 && words[last].toLocaleLowerCase("de").endsWith(need)) { c = "nom"; kind = "baton"; }
      else if (last < 0) {
        phrases.push({a: k, n, c: "zero", g: info.g, prep, mid: adjs, label: "", marked: false});
        continue;
      }
    }
    if (!c) continue;
    for (let j = k; j <= n; j++) used.add(j);
    const before = marks.length;
    const gTxt = RD_G_PT[g] || "";
    if (kind === "fem") {
      markEnd(k, "e", "nom", "die", "feminino: o -e de “die” aparece em " + words[k].toLocaleLowerCase("de"));
      phrases.push({a: k, n, c, g, prep, mid: adjs, kind, label: "feminino: " + span, marked: marks.length > before});
      continue;
    }
    if (kind === "baton") {
      const need = info.g === "das" ? "es" : "er", last = adjs[adjs.length - 1];
      markEnd(last, need, "nom", info.g, words[k] + " ficou sem ponta: o adjetivo leva o -" + need + " de “" + info.g + "”");
      phrases.push({a: k, n, c, g: info.g, prep, mid: adjs, kind, label: words[k].toLocaleLowerCase("de") + " sem ponta → o adjetivo leva o -" + need + " de " + info.g + ": " + span, marked: marks.length > before});
      continue;
    }
    const caseTxt = c === "dat" ? "dativo" : c === "akk" ? "acusativo" : "genitivo";
    const title = (prep ? prep.toLocaleLowerCase("de") + " + " : "") + caseTxt + (gTxt ? " " + gTxt : "");
    if (contr) markEnd(k, contr, c, "", title + " (" + low + " = " + (contr === "r" ? "zu der" : low === "im" ? "in dem" : low === "am" ? "an dem" : low === "zum" ? "zu dem" : low === "vom" ? "von dem" : "bei dem") + ")");
    else markEnd(k, det.mark, c, g, title);
    for (const j of adjs) markEnd(j, "en", c, g, title);
    if (c === "gen" && info && info.gs) markEnd(n, info.gs, c, g, title);
    if (c === "dat" && info && info.pl === true) {
      const nl = words[n].toLocaleLowerCase("de"), L = info.lemma.toLocaleLowerCase("de");
      const own = /(er|el)$/.test(L) ? nl === L + "n" : nl.endsWith("n") && nl !== L + "n" && nl !== L + "en" && nl !== L;
      if (own) markEnd(n, "n", c, g, title + " (o plural ganha -n no dativo)");
    }
    phrases.push({a: k, n, c, g, prep, mid: adjs, kind: kind || det.kind, label: (prep ? prep.toLocaleLowerCase("de") + " + " : "") + caseTxt + (gTxt ? " " + gTxt : "") + ": " + span, marked: marks.length > before});
  }
  return {marks, phrases};
}

// ---------- A equação do ein ----------
const RD_PAR_ART = {dat: {der: "dem", das: "dem", die: "der", pl: "den"}, akk: {der: "den", das: "das", die: "die", pl: "die"},
  gen: {der: "des", das: "des", die: "der", pl: "der"}, nom: {der: "der", das: "das", die: "die"}, zero: {der: "der", das: "das"}};
const RD_DRILL_NOUN = {der: {de: "der Tisch", w: "Tisch", gen: "Tisches"}, die: {de: "die Hand", w: "Hand", gen: "Hand"}, das: {de: "das Buch", w: "Buch", gen: "Buches"}};
const RD_CASE_PT = {dat: "dativo", akk: "acusativo", gen: "genitivo", nom: "nom. ou acus.", zero: ""};
function rdEinEnd(c, g) {
  if (c === "dat") return g === "die" ? "er" : "em";
  if (c === "gen") return g === "die" ? "er" : "es";
  if (c === "akk") return g === "der" ? "en" : g === "die" ? "e" : "";
  return g === "die" ? "e" : "";
}
/* Ao tocar num ein/kein/mein/sein/ihr…: (1) o gatilho (preposição que pede o caso), (2) o substantivo e o gênero,
   (3) a ponta que resulta, com o paralelo em der/die/das, a mesma ponta nos irmãos e um micro-treino com outro gênero
   (mesmo gatilho e mesma raiz). null quando a regra não acha o substantivo. */
function rdEinExplain(text, wk, notesW) {
  const {words} = sentenceTokens(String(text || "")), w = words[wk];
  const m = w && RD_EIN_STEM.exec(w);
  if (!m) return null;
  const ph = rdCaseEndings(text, notesW).phrases.find(p => p.a === wk);
  if (!ph) return null;
  const info = rdNounInfo(words[ph.n], notesW), stem = m[1], end = (m[2] || "").toLocaleLowerCase("de");
  const g = ph.g || (info && info.g) || "", c = ph.c === "zero" ? "zero" : ph.kind === "fem" || ph.kind === "baton" ? "nom" : ph.c;
  const art = (RD_PAR_ART[c] || {})[g] || "";
  const lowStem = stem.toLocaleLowerCase("de");
  const sibs = ["ein", "kein", "mein", "sein"];
  if (!sibs.includes(lowStem)) sibs.unshift(lowStem === "eur" ? "eur" : lowStem);
  const mirror = sibs.map(s => s + end);
  const lastAdj = ph.mid.length ? words[ph.mid[ph.mid.length - 1]] : "";
  const baton = ph.kind === "baton" ? {adj: lastAdj, end: g === "das" ? "es" : "er", from: g} : null;
  let drill = null;
  if (ph.prep && (ph.c === "dat" || ph.c === "akk" || ph.c === "gen") && g) {
    const ng = g === "die" ? "das" : "die", noun = RD_DRILL_NOUN[ng];
    drill = {lead: ph.prep, g: ng, de: noun.de, noun: ph.c === "gen" ? noun.gen : noun.w, answer: lowStem + rdEinEnd(ph.c, ng), c: ph.c};
  }
  return {word: w, stem, end, c, g, art, prep: ph.prep || "", noun: {w: words[ph.n], lemma: info ? info.lemma : words[ph.n], g: info ? info.g : g, pl: !!(info && info.pl)},
    mirror, baton, drill, caseTxt: RD_CASE_PT[c] || ""};
}
function rdEinDrillCheck(input, answer) {
  const norm = s => String(s || "").normalize("NFC").toLocaleLowerCase("de").replace(/[.,;:!?„“"']/g, "").replace(/\s+/g, " ").trim();
  return !!answer && norm(input) === norm(answer);
}

// ---------- Retomada do relativo ----------
const RD_REL = new Set(["der", "die", "das", "den", "dem", "dessen", "deren", "denen"]);
const RD_REL_OK = {der: ["der", "die"], die: ["die", "pl"], das: ["das"], den: ["der", "pl"], dem: ["der", "das"], dessen: ["der", "das"], deren: ["die", "pl"], denen: ["pl"]};
/* [substantivo, pronome relativo]: “Wänden, die …”, “Rücken, der …”, “Zimmer, in dem …”. Só com vírgula antes, a oração
   terminando em verbo e o pronome que concorda (quando o gênero é conhecido); “, die Frau” (artigo) não conta. null se não houver. */
function rdFindRelativePair(text, notesW) {
  const parts = sentenceWords(String(text || "")), words = [], seps = [];
  let sep = "";
  for (const p of parts) {
    if (!p) continue;
    if (/^[\p{L}\p{N}]/u.test(p)) { seps.push(sep); words.push(p); sep = ""; } else sep += p;
  }
  seps.push(sep);
  const clauseEnd = j => { let x = j; while (x < words.length - 1 && !/[,;:.!?–—]/.test(seps[x + 1])) x++; return x; };
  for (let r = 1; r < words.length - 1; r++) {
    const low = words[r].toLocaleLowerCase("de");
    if (!RD_REL.has(low) || /^\p{Lu}/u.test(words[r])) continue;
    let c = -1;
    if (seps[r].includes(",")) c = r - 1;
    else if (r >= 2 && seps[r - 1].includes(",") && (RD_DAT_PREP.has(words[r - 1].toLocaleLowerCase("de")) || RD_TWO_PREP.has(words[r - 1].toLocaleLowerCase("de")) || RD_AKK_PREP.has(words[r - 1].toLocaleLowerCase("de")))) c = r - 2;
    if (c < 1) continue;
    const info = rdNounInfo(words[c], notesW);
    if (!info) continue;
    // Depois do pronome não vem um sintagma nominal (“, die alte Frau”: artigo, não relativo).
    let j = r + 1;
    while (j < words.length && rdNpMid(words[j], notesW) === "adj" && !/[,;:.!?]/.test(seps[j + 1] || "")) j++;
    if (/^\p{Lu}/u.test(words[j] || "") && rdNounInfo(words[j], notesW)) continue;
    const last = clauseEnd(r);
    if (last <= r || !rdIsVerb(words[last], last, notesW)) continue;
    const g = info.pl ? "pl" : info.g;
    if (g && !(RD_REL_OK[low] || []).includes(g)) continue;
    return {noun: c, pron: r};
  }
  return null;
}

// ---------- Plano da frase escolhida (puro) ----------
/* O que cada palavra da frase ganha, com no máximo um papel por palavra, nesta ordem: ponte do verbo (vb, já desenhada
   por rdDrawBridges) → retomada do relativo → costura da composta (até 2) → terminação de caso.
   Devolve {words: Map(k → {cls, segs: [{t, cls, title}]}), rel, phrases}. As peças de cada palavra somam o texto dela. */
function rdActivePlan(text, notesW, opt = {}) {
  const {words} = sentenceTokens(String(text || "")), vb = opt.vb || new Set(), out = new Map();
  const rel = opt.rel === false ? null : rdFindRelativePair(text, notesW);
  if (rel && (vb.has(rel.noun) || vb.has(rel.pron))) { /* a ponte manda */ }
  else if (rel) { out.set(rel.noun, {cls: "rd-ref-noun", segs: null}); out.set(rel.pron, {cls: "rd-ref-pron", segs: null}); }
  let comps = 0;
  if (opt.comp !== false) for (let k = 0; k < words.length && comps < 2; k++) {
    if (vb.has(k) || out.has(k) || words[k].length < 9) continue;
    const e = notesW && (notesW[words[k].toLocaleLowerCase("de")] || notesW[words[k]]);
    const parts = typeof rdDecompound === "function" ? rdDecompound(words[k], (e && e[0]) || "", notesW) : null;
    const segs = parts ? rdCompSegs(words[k], parts) : null;
    if (segs) { out.set(k, {cls: "rd-comp", segs}); comps++; }
  }
  const ce = opt.cases === false ? {marks: [], phrases: []} : rdCaseEndings(text, notesW);
  const byK = new Map();
  for (const m of ce.marks) if (!vb.has(m.k) && !out.has(m.k) && !byK.has(m.k)) byK.set(m.k, m);
  for (const [k, m] of byK) {
    const w = words[k];
    out.set(k, {cls: "rd-cased", segs: [{t: w.slice(0, m.s)}, {t: w.slice(m.s, m.e), cls: "rd-case rd-case-" + m.c + (m.g ? " rd-cg-" + m.g : ""), title: m.title}].filter(x => x.t)});
  }
  return {words: out, rel: out.has(rel && rel.noun) ? rel : null, phrases: ce.phrases.filter(p => p.marked && [...Array(p.n - p.a + 1).keys()].some(d => byK.has(p.a + d)))};
}
/* Pedaços da composta dentro da palavra como ela está no texto (Stoffmustern → Stoff | mustern); null se a palavra não
   começa pelas partes (plural com trema, por exemplo). */
function rdCompSegs(word, parts) {
  const low = word.toLocaleLowerCase("de"), segs = [];
  let at = 0;
  for (let n = 0; n < parts.length - 1; n++) {
    const piece = (parts[n].de + parts[n].fuge).toLocaleLowerCase("de");
    if (low.slice(at, at + piece.length) !== piece) return null;
    segs.push({t: word.slice(at, at + piece.length), cls: n ? "rd-c2" : "rd-c1"});
    at += piece.length;
  }
  if (word.length - at < 3) return null;
  segs.push({t: word.slice(at), cls: "rd-c2"});
  return segs;
}

// ---------- Aplicar e desfazer no DOM (só a frase escolhida) ----------
function rdSegMake(s) {
  const el = document.createElement(s.cls && s.cls.startsWith("rd-case") ? "i" : "span");
  el.className = s.cls;
  if (s.title) el.title = s.title;
  el.textContent = s.t;
  return el;
}
/* Decora a frase (elemento .rd-s) pelo plano. Uma palavra só ganha peças se a soma delas for o texto dela, e nunca se já
   tem um filho (o arco da ponte). make cria o elemento de cada peça (os testes passam um falso). */
function rdDecorateSentenceEl(el, plan, make = rdSegMake) {
  for (const w of el.querySelectorAll(".rd-w")) {
    const p = plan.words.get(Number(w.dataset.k));
    if (!p) continue;
    const raw = w.textContent;
    if (p.segs) {
      if (w.firstElementChild || p.segs.map(s => s.t).join("") !== raw) continue;
      w.dataset.raw = raw;
      w.textContent = "";
      for (const s of p.segs) w.append(s.cls ? make(s) : s.t);
    } else w.dataset.raw = raw;
    w.classList.add(p.cls);
  }
}
const RD_DECO_CLS = ["rd-comp", "rd-cased", "rd-ref-noun", "rd-ref-pron"];
/* Volta a frase ao texto puro: o textContent de volta ao data-raw (sem filhos), as classes e os arcos saem. */
function rdCleanSentenceEl(el) {
  for (const w of el.querySelectorAll(".rd-w[data-raw]")) {
    const raw = w.dataset.raw;
    if (w.firstElementChild) {
      const svg = w.querySelector("svg");
      if (!svg) w.textContent = raw;
      else for (const x of [...w.querySelectorAll(".rd-case, .rd-c1, .rd-c2")]) x.replaceWith(x.textContent);
    }
    delete w.dataset.raw;
    w.classList.remove(...RD_DECO_CLS);
  }
  for (const a of el.querySelectorAll(".rd-ref-arc")) a.remove();
  if (el.classList) el.classList.remove("breathe");
}
function rdCleanActiveDecor() {
  const text = typeof document !== "undefined" && document.getElementById("rdText");
  reading.decor = null;
  if (!text) return;
  for (const el of text.querySelectorAll(".rd-s.decor")) { rdCleanSentenceEl(el); el.classList.remove("decor"); }
}
function rdCasesOn() { return readingState().cases !== false; }
/* Frase escolhida: tira a decoração da anterior e decora a nova. Nunca derruba a leitura (try/catch). */
function rdDecorateActive(i) {
  try {
    const text = $("rdText"), el = text && i >= 0 ? text.querySelector('.rd-s[data-i="' + i + '"]') : null;
    const vbKey = el ? [...el.querySelectorAll(".rd-w.vb")].map(w => w.dataset.k).join(",") : "";
    // Outra palavra da mesma frase: a decoração fica (não pisca nem anima de novo).
    if (el && reading.decor && reading.decor.i === i && reading.decor.cases === rdCasesOn() && reading.decor.vb === vbKey && reading.decor.el === el) return;
    rdCleanActiveDecor();
    if (!el || !reading.book || !reading.order[i] || reading.order[i].h) return;
    const notesW = reading.book.notes && reading.book.notes.w;
    const vb = new Set([...el.querySelectorAll(".rd-w.vb")].map(w => Number(w.dataset.k)));
    const plan = rdActivePlan(reading.order[i].text, notesW, {vb, cases: rdCasesOn()});
    reading.decor = {i, el, vb: vbKey, cases: rdCasesOn(), phrases: plan.phrases};
    if (!plan.words.size) return;
    rdDecorateSentenceEl(el, plan);
    el.classList.add("decor");
    if (plan.rel) rdRelativeArc(el, plan.rel);
    // A costura abre um quadro depois (o ponto da composta cresce de 0 até .42em).
    requestAnimationFrame(() => { if (el.isConnected && el.classList.contains("decor")) el.classList.add("breathe"); });
  } catch (e) {
    try { rdCleanActiveDecor(); } catch (e2) { /* texto puro */ }
  }
}
/* Arco tracejado âmbar curto, embaixo da linha, do pronome relativo de volta ao substantivo (só na mesma linha). */
function rdRelativeArc(el, rel) {
  const ws = el.querySelectorAll(".rd-w"), A = [...ws].find(w => Number(w.dataset.k) === rel.noun), B = [...ws].find(w => Number(w.dataset.k) === rel.pron);
  if (!A || !B || typeof svgEl !== "function") return;
  const ra = A.getClientRects()[0], rb = B.getClientRects()[0];
  if (!ra || !rb || Math.abs(ra.top - rb.top) > 4 || rb.left < ra.left) return;
  const w = rb.left + rb.width / 2 - (ra.left + ra.width / 2), dip = Math.min(6, 3 + w * .02), y0 = 1;
  const svg = svgEl("svg", {class: "rd-ref-arc", width: (w + 8).toFixed(1), height: (dip + 6).toFixed(1), "aria-hidden": "true"});
  svg.style.left = (ra.width / 2 - 4).toFixed(1) + "px";
  svg.style.top = (ra.height - 3).toFixed(1) + "px";
  svg.append(svgEl("path", {class: "rd-ref-path", d: "M" + (w + 4).toFixed(1) + " " + y0 + " C" + (w + 4).toFixed(1) + " " + (y0 + dip).toFixed(1) + " 4 " + (y0 + dip).toFixed(1) + " 4 " + y0, pathLength: "100"}));
  svg.append(svgEl("circle", {class: "rd-ref-dot", cx: "4", cy: String(y0), r: "1.8"}));
  A.append(svg);
}

// ---------- Painel: linha das terminações e a equação do ein ----------
function rdCaseNoteNode(i) {
  if (!rdCasesOn() || !reading.decor || reading.decor.i !== i || !reading.decor.phrases.length) return null;
  return h("div", {class: "rd-case-note"}, ...reading.decor.phrases.slice(0, 2).map(p => {
    const [head, ...rest] = p.label.split(": ");
    return h("p", {class: "rd-case-line"}, h("span", {class: "rd-case-dot rd-case-" + p.c + (p.kind === "baton" || p.kind === "fem" ? " rd-cg-" + p.g : ""), "aria-hidden": "true"}),
      h("span", {class: "rd-case-why", text: head + ": "}), h("b", {lang: "de", text: rest.join(": ")}));
  }));
}
function rdEinNode(word, i, wk) {
  if (!reading.book || wk < 0 || !RD_EIN_STEM.test(word || "")) return null;
  let x = null;
  try { x = rdEinExplain(reading.order[i].text, wk, reading.book.notes && reading.book.notes.w); } catch (e) { x = null; }
  if (!x) return null;
  const gp = RD_G_PT[x.noun.pl ? "pl" : x.g] || "";
  const trig = x.prep ? h("span", {class: "rd-eq-pill"}, h("b", {lang: "de", text: x.prep.toLocaleLowerCase("de")}), " · " + x.caseTxt)
    : h("span", {class: "rd-eq-pill"}, x.c === "zero" ? "sem ponta" : x.caseTxt || "caso");
  const noun = h("span", {class: "rd-eq-pill"}, h("b", {lang: "de", text: (x.g ? x.g + " " : "") + (x.noun.pl ? x.noun.w : x.noun.lemma)}), gp ? " · " + gp : "");
  const res = h("span", {class: "rd-eq-res"}, h("b", {lang: "de", text: x.stem.toLocaleLowerCase("de")}),
    x.end ? h("i", {class: "rd-case rd-case-" + (x.c === "zero" ? "nom" : x.c), lang: "de", text: "-" + x.end}) : null);
  const why = x.baton ? ["o ", h("b", {lang: "de", text: x.stem.toLocaleLowerCase("de")}), " fica sem ponta; o adjetivo leva o ", h("b", {lang: "de", text: "-" + x.baton.end}), " de ", h("b", {lang: "de", text: x.baton.from}), ": ", h("b", {lang: "de", text: x.baton.adj})]
    : x.c === "zero" ? ["no masculino (sujeito) e no neutro, ", h("b", {lang: "de", text: x.stem.toLocaleLowerCase("de")}), " fica sem ponta"]
    : x.end && x.art ? ["pega o ", h("b", {lang: "de", text: "-" + x.end}), " de ", h("b", {lang: "de", text: x.art})] : [];
  const drill = x.drill ? rdEinDrillNode(x) : null;
  return h("div", {class: "rd-ein-box"},
    h("p", {class: "rd-eq"}, trig, h("span", {class: "rd-eq-op", "aria-hidden": "true", text: "+"}), noun, h("span", {class: "rd-eq-op", "aria-hidden": "true", text: "→"}), res),
    why.length ? h("p", {class: "rd-eq-why"}, ...why) : null,
    x.end || x.c === "zero" ? h("p", {class: "rd-eq-mirror", lang: "de", text: x.mirror.join(" · ")}) : null,
    drill);
}
function rdEinDrillNode(x) {
  const d = x.drill, box = h("div", {class: "rd-ein-drill"});
  const open = () => {
    const input = h("input", {class: "rd-ein-input", type: "text", lang: "de", "aria-label": "Complete com a forma certa", autocomplete: "off", spellcheck: "false"});
    const out = h("p", {class: "rd-ein-out", "aria-live": "polite"});
    const check = () => {
      const ok = rdEinDrillCheck(input.value, d.answer);
      out.className = "rd-ein-out " + (ok ? "ok" : "no");
      fill(out, ok ? ["Isso: ", h("b", {lang: "de", text: d.lead.toLocaleLowerCase("de") + " " + d.answer + " " + d.noun}), "."]
        : ["É ", h("b", {lang: "de", text: d.answer}), ": " + d.lead.toLocaleLowerCase("de") + " pede " + RD_CASE_PT[d.c] + ", e ", h("b", {lang: "de", text: d.de}), " é " + RD_G_PT[d.g] + "."]);
    };
    input.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); check(); } });
    fill(box, h("p", {class: "rd-ein-ask"}, "E com ", h("b", {lang: "de", text: "„" + d.de + "“"}), "?"),
      h("p", {class: "rd-ein-line", lang: "de"}, h("span", {text: d.lead.toLocaleLowerCase("de") + " "}), input, h("span", {text: " " + d.noun})), out);
    input.focus({preventScroll: true});
  };
  fill(box, h("button", {class: "rd-mini-btn", type: "button", onclick: open}, "Testar com outro gênero"));
  return box;
}

// ---------- Quanto já é seu ----------
/* Texto, larguras e explicação da pílula da barra. own = estudadas + guardadas + familiares; level = o que o app ensina
   até o seu nível; gain = pontos ganhos desde a 1ª abertura (null sem ganho). */
function rdMasteryView(own, level, gain) {
  const o = Math.max(0, Math.min(1, own || 0)), l = Math.max(0, Math.min(1, level || 0)), add = Math.max(0, l - o);
  const pct = x => Math.round(x * 100);
  const early = o < .08;
  return {text: early ? pct(Math.max(o, l)) + "% no seu alcance" : pct(o) + "% já é seu", own: pct(o), lvl: pct(add), early,
    gain: gain && gain > 0 ? "+" + gain + "%" : "",
    title: pct(o) + "% já estudadas ou familiares · " + pct(add) + "% nas frases do seu nível · " + Math.max(0, 100 - pct(o) - pct(add)) + "% novas do livro"};
}
/* Cobertura deste capítulo contando também as guardadas e as familiares pela leitura. */
function rdChapterMastery() {
  const d = rdBookDifficulty(), c = d.chapters[reading.ch];
  if (!c || !c.words) return null;
  const key = d.key + "|" + reading.ch;
  if (reading.mastery && reading.mastery.key === key) return reading.mastery;
  const forms = rdKnownForms(), names = rdNames(reading.book), mine = new Set(forms.mine);
  if (typeof rdFamiliarWords === "function") rdFamiliarWords().forEach(k => mine.add(k));
  if (typeof rdSavedForms === "function") rdSavedForms(reading.book.id).forEach((_, k) => mine.add(k));
  const cov = rdCoverage(reading.order.filter(s => s.ch === reading.ch), {level: forms.level, mine}, names);
  const cl = typeof rdClarityFor === "function" ? rdClarityFor(reading.book.id, d.fam) : null;
  reading.mastery = {key, view: rdMasteryView(cov.mine, Math.max(cov.level, cov.mine), cl && cl.show ? cl.delta : 0)};
  return reading.mastery;
}
function rdMasteryNode(compact) {
  let m = null;
  try { m = rdChapterMastery(); } catch (e) { m = null; }
  if (!m) return null;
  const v = m.view, bar = h("span", {class: "rd-mastery-bar", "aria-hidden": "true"}, h("i", {class: "rd-mastery-own"}), h("i", {class: "rd-mastery-lvl"}));
  setWidth(bar.children[0], v.own); setWidth(bar.children[1], v.lvl);
  return h("span", {id: "rdMastery", class: "rd-mastery-pill" + (v.early ? " early" : "") + (compact ? " compact" : ""), tabindex: "0", title: v.title, "aria-label": v.text + ". " + v.title},
    h("span", {class: "rd-mastery-t", text: compact ? (v.early ? v.text.split(" ")[0] : v.own + "%") : v.text}), bar,
    v.gain ? h("span", {class: "rd-mastery-gain", text: v.gain}) : null);
}

// ---------- Esc: soltar a frase (a página volta inteira) ----------
function rdDeselect() {
  if (reading.sel < 0 || rdListening()) return false;
  rdCleanActiveDecor();
  reading.sel = -1; reading.word = ""; reading.wk = -1; reading.pick = []; reading.skeleton = null;
  if (reading.shadow) { reading.shadowToken = (reading.shadowToken || 0) + 1; if (reading.shadow.clip) reading.shadow.clip.stop(); reading.shadow = null; }
  for (const el of all("#rdText .rd-s.on")) el.classList.remove("on");
  for (const el of all("#rdText .rd-w.on, #rdText .rd-w.pick, #rdText .rd-w.tip")) el.classList.remove("on", "pick", "tip");
  for (const f of all("#rdText .rd-pt.fold.open")) f.classList.remove("open");
  if (typeof rdDrawBridges === "function") rdDrawBridges(-1);
  rdApplySkeleton();
  rdHasSel();
  const box = $("rdDetail");
  if (box && !rdPhone()) { box.classList.add("rd-detail-empty"); delete box.dataset.sel; fill(box, detailPlaceholder()); }
  hideReaderPop();
  return true;
}
/* #readingBook.has-sel: há frase escolhida (a lanterna por frase só vale assim). */
function rdHasSel() {
  const book = $("readingBook");
  if (book) book.classList.toggle("has-sel", reading.sel >= 0 && !!document.querySelector("#rdText .rd-s.on"));
}

// ---------- Trilha do capítulo clicável ----------
function rdProgSeek(e) {
  const bar = e.currentTarget, r = bar.getBoundingClientRect();
  if (!reading.book || !r.width) return;
  const [a, b] = chapterRange(reading.ch);
  if (a < 0) return;
  const pct = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), i = Math.min(b, a + Math.floor(pct * (b - a + 1)));
  reading.word = "";
  selectSentence(i, "");
  scrollToSentence(i, "center");
  if (rdListening()) { const au = reading.audio; rdSeek(rdFrom(i)).then(() => { if (reading.follow && au.paused) au.play().catch(() => {}); }); }
}

// O Guia do cap. fecha ao clicar fora dele.
if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("click", e => {
  const m = document.querySelector(".rd-cap-menu[open]");
  if (m && !(e.target.closest && e.target.closest(".rd-cap-menu"))) m.open = false;
});
