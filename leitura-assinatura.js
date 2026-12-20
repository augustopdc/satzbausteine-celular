"use strict";
/* Leitura de assinatura (25/11/2026, pedido em _dev/.cache/PEDIDO-LEITURA.md): o que deixa o alemão mais fácil na hora
   e mostra o progresso. Carregado depois de leitura-ajuda.js; usa o estado de app.js e de leitura*.js só quando chamado.
   - Ponte do verbo sem repetir a dica (rdMergeBridgeAndTip).
   - Lanterna, cursor de voz, cabeçalho corrente, pinos das guardadas e tempo restante do capítulo.
   - Desmontar compostas (rdDecompound), esqueleto da frase (rdCoreWordIndices) e “Tentar 1º” (tradução coberta).
   - Imitar a frase sem sair da página.
   - Memória das guardadas no texto, ponte com o treino recente (rdRecentStudyHits), familiaridade por osmose,
     “Antes × hoje” (clareza) e o recibo da sessão.
   - “Situar-me até aqui” (rdSituateSlice: nunca lê depois da frase em que você está). */

// ---------- Ponte do verbo + dica sem repetir ----------
/* Cada ponte ganha merged = true quando a dica da frase já cita as duas partes dela (então o painel mostra só a etiqueta
   colorida, sem a explicação genérica). n é a cor da ponte na página (1, 2, 3), que não muda. */
function rdMergeBridgeAndTip(bridges, words, tip) {
  const low = String(tip || "").toLocaleLowerCase("de");
  const cites = w => {
    if (!w || !low) return false;
    const x = String(w).toLocaleLowerCase("de").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp("(^|[^\\p{L}])" + x + "($|[^\\p{L}])", "u").test(low);
  };
  return (bridges || []).map((b, n) => ({...b, n: n + 1, merged: cites(words[b.a]) && cites(words[b.b])}));
}

// ---------- Palavras compostas ----------
/* Prefixos separáveis que o app explica sozinho (o verbo-base tem de estar no dicionário do livro ou nos Artigos). */
const RD_SEP_PT = {weiter: "adiante", "zurück": "de volta", zusammen: "junto", aus: "para fora", hin: "para lá", her: "para cá",
  auf: "para cima, aberto", ein: "para dentro", mit: "junto", weg: "embora", vor: "à frente", los: "partir", vorbei: "passando", fest: "firme",
  heraus: "para fora", herein: "para dentro", hinaus: "para fora", herunter: "para baixo", hinunter: "para baixo", herum: "em volta", fort: "embora", entgegen: "ao encontro"};
const RD_SHORT_OK = new Set(["arm", "zug", "tag", "weg", "tür", "hut", "hof", "bau", "ton", "rot", "alt", "neu", "vor", "aus", "ein", "auf", "mit", "hin", "her", "los"]);
const RD_FUGEN = ["", "s", "es", "n", "en", "er", "e"];
// Sufixos de derivação: nunca são a 2ª parte de um composto (Freundlich não é Freund + lich).
const RD_DERIV = /^(ung|ungen|heit|heiten|keit|keiten|schaft|schaften|lich|liche|lichen|licher|liches|isch|ische|ischen|ieren|iert|chen|lein|nis|nisse|tum|ling|bar|sam|los|lose|losen|haft|ig|ige|igen)$/;
const RD_NOT_COMPOUND = new Set(["großen", "anstrengenden", "verwandlung", "vorstellung", "unterhaltung", "aufmerksam", "gegenstand", "augenblicklich", "einsamkeit"]);
const RD_INFLECT = ["", "n", "en", "e", "s", "es", "er", "ern", "nen"];
/* Sentido curto: sem artigo, sem parênteses, só o primeiro sentido. */
function rdShortPt(pt) {
  return String(pt || "").replace(/\([^)]*\)/g, "").split(/[;,/]/)[0].replace(/^\s*(o|a|os|as|um|uma)\s+/i, "").trim().slice(0, 28);
}
const rdLexCache = new WeakMap(), rdLexNone = {};
/* Índice forma/lema → {de, pt}: dicionário do livro (sem nomes próprios) + Artigos. */
function rdLexIndex(notesW) {
  const key = notesW && typeof notesW === "object" ? notesW : rdLexNone;
  if (rdLexCache.has(key)) return rdLexCache.get(key);
  const idx = new Map();
  const put = (k, de, pt) => { k = String(k || "").toLocaleLowerCase("de").trim(); if (k && pt && !idx.has(k)) idx.set(k, {de, pt}); };
  for (const [form, e] of Object.entries(notesW || {})) {
    if (!Array.isArray(e) || !e[2] || /pr[óo]pri|eigenname/i.test(e[1] || "")) continue;
    const lemma = String(e[0] || form).replace(/^(der|die|das|sich)\s+/i, "").trim(), pt = rdShortPt(e[2]);
    put(lemma, lemma, pt); put(form, lemma, pt);
  }
  if (typeof ARTIGOS !== "undefined") for (const [, noun, , pt] of ARTIGOS) put(noun, noun, rdShortPt(pt));
  rdLexCache.set(key, idx);
  return idx;
}
/* Uma parte do composto no índice. last: a última parte pode vir flexionada (Stoffmustern); head: a 1ª parte pode ser o
   radical de um verbo (Wohn- de wohnen). Partes de 3 letras só as da lista (Arm, Zug, Tür…). */
function rdLexPart(idx, s, last) {
  if (s.length < 3 || (s.length === 3 && !RD_SHORT_OK.has(s))) return null;
  if (last && RD_DERIV.test(s)) return null;
  if (!last && RD_SEP_PT[s]) return {de: s, pt: RD_SEP_PT[s], sep: true};
  if (last) {
    for (const end of RD_INFLECT) {
      if (end && !s.endsWith(end)) continue;
      const base = end ? s.slice(0, -end.length) : s;
      if (base.length >= 4 || (base.length === 3 && RD_SHORT_OK.has(base))) { const hit = idx.get(base); if (hit) return hit; }
    }
    return null;
  }
  const hit = idx.get(s);
  if (hit) return hit;
  if (s.length >= 4) { const v = idx.get(s + "en"); if (v) return {de: s.charAt(0).toUpperCase() + s.slice(1), pt: v.pt}; }
  return null;
}
function rdSplit2(idx, w) {
  let best = null;
  for (let i = 3; i <= w.length - 3; i++) {
    const tailPart = rdLexPart(idx, w.slice(i), true);
    if (!tailPart) continue;
    for (const f of RD_FUGEN) {
      const head = w.slice(0, i);
      if (f && !head.endsWith(f)) continue;
      const h0 = f ? head.slice(0, -f.length) : head, hp = rdLexPart(idx, h0, false);
      if (!hp || (f && hp.sep)) continue;
      const score = (f ? 0 : 100) + Math.min(h0.length, w.length - i);
      if (!best || score > best.score) best = {score, parts: [{...hp, raw: h0, fuge: f}, {...tailPart, raw: w.slice(i), fuge: ""}]};
    }
  }
  return best;
}
/* Desmonta uma palavra longa (9+ letras) em 2 partes (3 se tiver 14+): Pelzschal → Pelz + Schal, weiterschlafen → weiter +
   schlafen. Só devolve se TODAS as partes estão no índice com sentido; senão null (melhor não desmontar que desmontar errado). */
function rdDecompound(word, lemma, notesW) {
  const clean = s => String(s || "").replace(/^(der|die|das|sich)\s+/i, "").trim();
  const base = clean(lemma).length >= 9 && !/\s/.test(clean(lemma)) ? clean(lemma) : String(word || "");
  const w = base.toLocaleLowerCase("de");
  if (w.length < 9 || !/^\p{L}+$/u.test(w) || RD_NOT_COMPOUND.has(w) || RD_NOT_COMPOUND.has(String(word || "").toLocaleLowerCase("de"))) return null;
  const idx = rdLexIndex(notesW);
  let best = rdSplit2(idx, w);
  if (!best && w.length >= 14) {
    for (let i = 3; i <= w.length - 6 && !best; i++) for (const f of RD_FUGEN) {
      const head = w.slice(0, i);
      if (f && !head.endsWith(f)) continue;
      const h0 = f ? head.slice(0, -f.length) : head, hp = rdLexPart(idx, h0, false), rest = hp ? rdSplit2(idx, w.slice(i)) : null;
      if (rest) { best = {parts: [{...hp, raw: h0, fuge: f}, ...rest.parts]}; break; }
    }
  }
  if (!best) return null;
  // Substantivo com maiúscula: a 1ª parte também.
  const cap = /^\p{Lu}/u.test(base);
  return best.parts.map((p, n) => ({de: n === 0 && cap ? p.de.charAt(0).toUpperCase() + p.de.slice(1) : p.de, pt: p.pt, fuge: p.fuge || "", sep: !!p.sep}));
}
/* Faixa das peças: [Pelz · pele] + [Schal · cachecol]; a peça que você já estudou nos cartões fica em verde. */
function rdLegoNode(word, i, wk) {
  if (!reading.book) return null;
  const occ = typeof occurrence === "function" && i >= 0 ? occurrence(i, wk) : null, e = typeof bookWordEntry === "function" ? bookWordEntry(word) : null;
  const parts = rdDecompound(word, (occ && occ.lema) || (e && e[0]) || "", reading.book.notes && reading.book.notes.w);
  if (!parts) return null;
  const mine = typeof rdKnownForms === "function" ? rdKnownForms().mine : new Set();
  const out = [];
  parts.forEach((p, n) => {
    if (n) out.push(h("span", {class: "rd-lego-plus", "aria-hidden": "true", text: "+"}));
    const known = mine.has(normWord(p.de));
    out.push(h("span", {class: "rd-lego-piece" + (known ? " known" : ""), title: known ? "Você já estudou esta parte nos cartões" : ""},
      h("b", {lang: "de", text: p.de}), p.fuge ? h("i", {class: "rd-lego-fuge", lang: "de", title: "letra de ligação", text: "-" + p.fuge}) : null,
      h("span", {class: "rd-lego-pt", text: p.pt})));
  });
  return h("p", {class: "rd-lego", "aria-label": "Partes da palavra: " + parts.map(p => p.de + " (" + p.pt + ")").join(" + ")}, ...out);
}

// ---------- Esqueleto da frase ----------
const RD_CORE_CONN = new Set(["und", "aber", "denn", "oder", "sondern", "doch", "um", "zu", "dass", "daß", "weil", "als", "wenn", "ob", "obwohl", "damit", "bevor", "nachdem", "sobald", "falls", "indem", "sodass", "solange", "während", "deshalb", "trotzdem", "dann"]);
const RD_NEG = /^(nicht|nie|niemals|nichts|niemand|kein\p{L}*)$/iu;
const RD_SUBJ = /^(ich|du|er|sie|es|wir|ihr|man|mich|dich|sich|uns|euch)$/i;
const RD_PREP_ANY = /^(in|an|auf|über|unter|vor|hinter|neben|zwischen|mit|bei|von|zu|aus|nach|seit|für|durch|gegen|ohne|um|im|am|ins|ans|zum|zur|vom|beim)$/i;
const RD_DET_W = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|mein\p{L}*|dein\p{L}*|sein\p{L}*|ihr\p{L}*|unser\p{L}*|kein\p{L}*|dies\p{L}*)$/iu;
/* Índices (data-k) das palavras que seguram a frase: conectores, negação, verbos e partículas, pronomes e o sujeito
   colado no verbo conjugado. O resto (adjuntos, adjetivos, preposições do meio) fica apagado no “Esqueleto”. */
function rdCoreWordIndices(text, notesW) {
  const {words} = sentenceTokens(text), core = new Set(), verbs = [];
  words.forEach((w, k) => {
    const low = w.toLocaleLowerCase("de");
    if (RD_CORE_CONN.has(low) || RD_NEG.test(w) || RD_SUBJ.test(w)) core.add(k);
    if (rdIsVerb(w, k, notesW)) { core.add(k); verbs.push(k); const sep = sepParticle(text, k, notesW); if (sep) core.add(sep.k); }
  });
  for (const b of rdVerbBridges(text, notesW)) for (const k of [b.a, b.b, b.c, ...(b.m || [])]) if (k != null) core.add(k);
  // Sujeito substantivo logo antes ou depois do verbo (com o artigo). Antes do verbo não é sujeito quando o pronome
  // vem depois dele (“Mit seinem Körper kann er …”) ou quando o trecho começa por preposição.
  const subjPron = j => /^(ich|du|er|sie|es|wir|ihr|man)$/i.test(words[j] || "");
  const isPrep = w => RD_PREP_ANY.test(w || "") || (typeof RD_PREP_CASE !== "undefined" && !!RD_PREP_CASE[String(w || "").toLocaleLowerCase("de")]);
  const inPrep = j => { let x = j; while (x > 0 && !core.has(x - 1)) x--; for (; x < j; x++) if (isPrep(words[x])) return true; return false; };
  for (const v of verbs) for (const j of [v - 1, v + 1]) {
    const w = words[j];
    if (!w || core.has(j) || !/^\p{Lu}/u.test(w) || (j === 0 && RD_CORE_CONN.has(w.toLocaleLowerCase("de")))) continue;
    if (j === v - 1 && (subjPron(v + 1) || inPrep(j))) continue;
    const e = notesW && notesW[w.toLocaleLowerCase("de")];
    if (j === 0 || (e && e[1] && e[1] !== "substantivo" && !/pr[óo]pri/i.test(e[1]))) continue;
    core.add(j);
    if (j > 0 && RD_DET_W.test(words[j - 1] || "")) core.add(j - 1);
  }
  // Conservar grupos nominais mesmo quando uma relativa separa o nome do verbo.
  for (let k = 0; k < words.length; k++) {
    if (!RD_DET_W.test(words[k]) || isPrep(words[k - 1])) continue;
    let j = k + 1;
    while (j < k + 4 && /^\p{Ll}\p{L}*(?:e|en|er|es|em)$/u.test(words[j] || "") &&
      !verbs.includes(j) && !isPrep(words[j]) && !RD_DET_W.test(words[j])) j++;
    if (!/^\p{Lu}/u.test(words[j] || "")) continue;
    core.add(k); core.add(j);
  }
  return core;
}
function rdGuideText(text, notes) {
  const relative = text.match(/^((?:Der|Die|Das|Ein|Eine)\s+\p{Lu}\p{L}*),\s+(?:der|die|das|den|dem|deren|dessen)\s+[^,]+,\s+([^,]+)$/u);
  if (relative) return "Leia primeiro sem o trecho entre vírgulas. " + relative[1] + " " + relative[2];
  const front = text.match(/^(Den (?:\p{Ll}\p{L}*en )?\p{Lu}\p{L}*) (hat|hatte) (der \p{Lu}\p{L}*)\b/u);
  if (front) return "Procure quem fez a ação depois de " + front[2] + ". Aqui, “" + front[3] + "” é o sujeito. “" + front[1] + "” vem em primeiro plano.";
  const clause = text.match(/^(Obwohl|Weil|Wenn|Als|Nachdem|Bevor)\s+([^,]+),\s+(.+)$/iu);
  if (clause) {
    const cue = {obwohl:"contraste", weil:"motivo", wenn:"condição ou momento", als:"momento no passado", nachdem:"ordem dos acontecimentos", bevor:"ordem dos acontecimentos"};
    return "Comece pela parte depois da vírgula. Depois volte a “" + clause[1] + "” para identificar a relação de " + cue[clause[1].toLowerCase()] + ".";
  }
  const {words} = sentenceTokens(text);
  const link = rdVerbBridges(text, notes)[0];
  if (link) {
    const pair = words[link.a] + " … " + words[link.b];
    return link.kind === "neben" ? "Acompanhe a oração até o verbo no fim. " + pair :
      "Leia as duas partes juntas. " + pair + ". Depois volte ao que aparece entre elas.";
  }
  return "Procure primeiro o verbo e pergunte quem ou o que está ligado a ele. Depois acrescente os detalhes de tempo e lugar.";
}
function rdGuideNode(i) {
  if (!rdSkeletonFits(i)) return null;
  const node = h("div", {id: "rdGuide", "aria-live": "polite"},
    rdPhone() && !rdPanelFull() ? h("p", {class: "rd-sent-de", lang: "de", text: reading.order[i].text}) : null,
    h("p", {class: "rd-tip-text", text: rdGuideText(reading.order[i].text, reading.book.notes?.w)}));
  node.hidden = !rdSkeletonOn();
  return node;
}
/* Liga ou desliga o esqueleto na frase escolhida (por frase: ao mudar de frase, desliga). */
function rdSkeletonOn() { return reading.skeleton != null && reading.skeleton === reading.sel; }
function rdApplySkeleton() {
  for (const w of all("#rdText .rd-w.dim")) w.classList.remove("dim");
  const text = $("rdText");
  if (text) text.classList.toggle("rd-skel", rdSkeletonOn());
  if (!rdSkeletonOn() || !reading.book) return;
  const i = reading.sel, el = document.querySelector('#rdText .rd-s[data-i="' + i + '"]');
  if (!el) return;
  const core = rdCoreWordIndices(reading.order[i].text, reading.book.notes && reading.book.notes.w);
  const words = sentenceTokens(reading.order[i].text).words;
  if (!words.some((w, k) => rdIsVerb(w, k, reading.book.notes?.w))) return;
  for (const w of el.querySelectorAll(".rd-w")) {
    const k = Number(w.dataset.k);
    if (!core.has(k) && !/^\p{Lu}/u.test(words[k])) w.classList.add("dim");
  }
}
function rdToggleSkeleton() {
  if (reading.sel < 0 || !rdSkeletonFits(reading.sel)) return false;
  reading.skeleton = rdSkeletonOn() ? null : reading.sel;
  rdApplySkeleton();
  const guide = $("rdGuide");
  if (guide) guide.hidden = !rdSkeletonOn();
  const btn = document.querySelector("#rdDetail .rd-skel-btn");
  if (btn) { btn.classList.toggle("on", rdSkeletonOn()); btn.setAttribute("aria-pressed", String(rdSkeletonOn())); }
  return true;
}
function rdSkeletonFits(i) { return !!reading.order[i] && sentenceTokens(reading.order[i].text).words.length >= 12; }

// ---------- Tentar 1º: tradução coberta até você pedir ----------
function rdVeilOn() { return !!readingState().veilPt; }
function rdVeiled() { return rdVeilOn() && reading.sel >= 0 && reading.ptRevealedFor !== reading.sel; }
/* A classe no #readingBook cobre a tradução do painel e a de apoio na página (um lugar só decide). */
function rdApplyVeil() {
  const book = $("readingBook");
  if (book) book.classList.toggle("rd-veil", rdVeiled());
  for (const el of all("#rdDetail .rd-translation")) el.title = rdVeiled() ? "Clique ou pressione T para revelar a tradução" : "";
}
function rdRevealPt() {
  if (!rdVeiled()) return false;
  reading.ptRevealedFor = reading.sel;
  if (reading.session) reading.session.revealed.add(reading.sel);
  rdApplyVeil();
  return true;
}
function rdToggleVeil() {
  const on = !rdVeilOn();
  saveReadingState({veilPt: on});
  reading.ptRevealedFor = on ? -1 : reading.sel;
  rdApplyVeil();
  const btn = document.querySelector("#rdDetail .rd-veil-btn");
  if (btn) { btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", String(on)); }
}
document.addEventListener("click", e => { if (e.target.closest && e.target.closest("#rdDetail .rd-translation") && rdVeiled()) rdRevealPt(); });

/* Cabeçalho de “Nesta frase”: o rótulo e os dois botões (Esqueleto só em frase longa). */
function rdSentenceHead(i) {
  const skel = rdSkeletonFits(i) ? h("button", {class: "rd-mini-btn rd-skel-btn" + (rdSkeletonOn() ? " on" : ""), type: "button", "aria-pressed": String(rdSkeletonOn()),
    title: "Mostra uma pista para ler a frase por partes (E)", onclick: rdToggleSkeleton}, "Entender") : null;
  const veil = h("button", {class: "rd-mini-btn rd-veil-btn" + (rdVeilOn() ? " on" : ""), type: "button", "aria-pressed": String(rdVeilOn()),
    title: "Cobre a tradução de cada frase até você tentar entender sozinho (clique nela ou T para ver)", onclick: rdToggleVeil}, "Tentar 1º");
  return h("div", {class: "rd-sec-head"}, h("p", {class: "label rd-sec-label", text: "Nesta frase"}), h("span", {class: "rd-sec-tools"}, skel, veil));
}
/* Só as ferramentas (Tentar 1º e, em frase longa, Esqueleto): no topo do caderno de margem (Leitura V2). */
function rdSentenceTools(i) { return rdSentenceHead(i).querySelector(".rd-sec-tools"); }

// ---------- Imitar a frase (shadowing no próprio cartão) ----------
function rdCanImitate(i) { return hasSync() && reading.starts[i] != null && typeof speechAvailable === "function" && speechAvailable(); }
function rdImitateButton(i) {
  const st = reading.shadow && reading.shadow.i === i ? reading.shadow.state : "";
  return h("button", {class: "small rd-a-imitar" + (st === "rec" ? " danger-solid" : ""), type: "button", title: "Grave você dizendo a frase e compare com o livro (M)",
    onclick: () => st === "rec" ? rdImitateStop() : rdImitate(i)}, icon(st === "rec" ? "stop" : "mic", 16), st === "rec" ? "Parar" : "Imitar");
}
async function rdImitate(i) {
  if (!rdCanImitate(i)) return;
  if (reading.shadow && reading.shadow.clip) { reading.shadow.clip.stop(); return; }
  stopReadingAudio(); stopAudio();
  const token = (reading.shadowToken = (reading.shadowToken || 0) + 1);
  reading.shadow = {i, state: "rec"};
  rdShadowRender();
  const clip = await startClip(15000);
  if (token !== reading.shadowToken) { if (clip) clip.stop(); return; }
  if (!clip) { reading.shadow = null; rdShadowRender(); return; }
  reading.shadow.clip = clip;
  const blob = await clip.done;
  if (token !== reading.shadowToken) return;
  reading.shadow = {i, state: "wait"};
  rdShadowRender();
  let text = "";
  try { text = await transcribeBlob(blob, false); } catch (e) { setStatus("Não foi possível transcrever: " + e.message, "error"); }
  if (token !== reading.shadowToken) return;
  if (!text) { reading.shadow = {i, state: "empty"}; rdShadowRender(); return; }
  const r = diffLine(reading.order[i].text, text);
  profRecord("leitura","imitação",2,r.pct>=.85);
  reading.shadow = {i, state: "done", text, pct: Math.max(0, r.pct)};
  rdShadowRender();
}
function rdImitateStop() { if (reading.shadow && reading.shadow.clip) reading.shadow.clip.stop(); }
/* Ouve a frase do livro e, quando ela acaba, grava de novo. */
function rdImitateAgain(i) {
  const token = (reading.shadowToken = (reading.shadowToken || 0) + 1);
  reading.shadow = null; rdShadowRender();
  playSentence(i);
  const ms = Math.max(800, (sentenceEnd(i) - rdFrom(i)) / (reading.rate || 1)) + 250;
  setTimeout(() => { if (token === reading.shadowToken && reading.sel === i && !reading.follow) rdImitate(i); }, ms);
}
function rdShadowBox(i) {
  const sh = reading.shadow;
  if (!sh || sh.i !== i) return null;
  if (sh.state === "rec") return h("button", {class: "rd-shadow-box rec", type: "button", onclick: rdImitateStop}, h("span", {class: "rd-rec-dot", "aria-hidden": "true"}), "Ouvindo você… (clique para parar)");
  if (sh.state === "wait") return h("div", {class: "rd-shadow-box"}, skel("line"), h("span", {class: "muted small-text", text: "Comparando com o livro…"}));
  if (sh.state === "empty") return h("div", {class: "rd-shadow-box"}, h("p", {class: "small-text", text: "Não ouvi nada. Tente mais perto do microfone."}),
    h("button", {class: "small", type: "button", onclick: () => rdImitateAgain(i)}, icon("repeat", 16), "Ouvir e tentar de novo"));
  const ok = sh.pct >= .85, {line} = diffLine(reading.order[i].text, sh.text);
  return h("div", {class: "rd-shadow-box done" + (ok ? " ok" : "")},
    h("p", {class: "rd-shadow-verdict"}, h("b", {text: ok ? "Limpo!" : sh.pct >= .5 ? "Quase lá" : "Mais uma vez"}), h("span", {class: "muted", text: " · " + Math.round(sh.pct * 100) + "% das palavras"})),
    line,
    h("button", {class: "small", type: "button", onclick: () => rdImitateAgain(i)}, icon("repeat", 16), "Ouvir e tentar de novo"));
}
function rdShadowRender() {
  const box = document.querySelector("#rdDetail .rd-sentence");
  if (!box || reading.sel < 0) return;
  const i = reading.sel, old = box.querySelector(".rd-shadow-box"), fresh = rdShadowBox(i);
  if (old) old.remove();
  if (fresh) box.append(fresh);
  const btn = document.querySelector("#rdDetail .rd-a-imitar");
  if (btn) btn.replaceWith(rdImitateButton(i));
}

// ---------- Memória das guardadas no texto ----------
function rdLemmaOf(word) {
  const e = typeof bookWordEntry === "function" ? bookWordEntry(word) : null;
  return e && e[0] ? normWord(String(e[0]).replace(/^(der|die|das|sich)\s+/i, "")) : "";
}
/* Formas e lemas das palavras guardadas deste livro (expressões e trechos ficam de fora). */
function rdSavedForms(bookId) {
  const forms = new Map();
  for (const v of typeof savedWordsOf === "function" ? savedWordsOf(bookId) : []) {
    if (v.t === "x" || v.t === "p" || !v.w) continue;
    // O lema só conta se for uma palavra de conteúdo (um lema “das” vindo de uma explicação errada marcaria todo artigo).
    const lemma = v.lema ? normWord(String(v.lema).replace(/^(der|die|das|sich)\s+/i, "")) : "";
    for (const k of [normWord(v.w), lemma.length >= 4 && !rdStop().has(lemma) ? lemma : ""]) if (k && !forms.has(k)) forms.set(k, v);
  }
  return forms;
}
function rdSavedFor(word) {
  if (!reading.book) return null;
  const forms = rdSavedForms(reading.book.id);
  return forms.get(normWord(word)) || forms.get(rdLemmaOf(word)) || null;
}
/* Sublinhado âmbar fino em toda ocorrência de palavra guardada (também em capítulos adiante). */
function rdMarkSaved(text = $("rdText")) {
  if (!text || !reading.book) return;
  const forms = rdSavedForms(reading.book.id);
  for (const w of text.querySelectorAll(".rd-s .rd-w")) {
    const lem = forms.size > 0 && w.textContent.length > 3 ? rdLemmaOf(w.textContent) : "";
    const on = forms.size > 0 && (forms.has(normWord(w.textContent)) || (lem.length >= 4 && forms.has(lem)));
    w.classList.toggle("saved-mark", on);
  }
  if (text.isConnected) rdMarginPins();
}
function rdMemoryPill(word) {
  if (!reading.book) return null;
  const id = reading.book.id, lemma = rdLemmaOf(word);
  const [prior] = bwContexts(savedWordsOf(id), id, reading.order, reading.byId, reading.ch, reading.sel, word, lemma);
  if (!prior && !rdSavedFor(word)) return null;
  if (!prior) return h("p", {class: "rd-memory-pill"}, icon("bookmark", 14), "Guardada neste livro");
  const old = prior.v;
  return h("details", {class:"rd-recall"},
    h("summary", {class:"rd-memory-pill"}, icon("bookmark",14), "Rever no capítulo " + (prior.ch + 1)),
    bwContextLine(old),
    old.pt ? h("p", {class:"small-text", text:"Naquele trecho, " + (old.src === "o" ? "o sentido era “" : "você guardou “") + old.pt + "”."}) : null);
}

// ---------- Ponte com o treino recente ----------
const RD_STOP_RAW = ["eine", "einen", "einem", "einer", "eines", "nicht", "haben", "habe", "hast", "hatte", "hatten", "sind", "sein", "seine", "seinen", "seinem", "seiner", "seines",
  "ihre", "ihren", "ihrem", "ihrer", "ihres", "mein", "meine", "meinen", "meinem", "meiner", "dein", "deine", "deinen", "wenn", "dass", "aber", "auch", "noch", "schon", "sehr", "mehr",
  "dann", "denn", "doch", "oder", "über", "unter", "nach", "durch", "gegen", "ohne", "wird", "werden", "wurde", "wurden", "kann", "können", "konnte", "muss", "müssen", "musste", "will",
  "wollen", "wollte", "soll", "sollen", "sich", "mich", "dich", "euch", "ihnen", "diese", "dieser", "dieses", "diesen", "diesem", "jetzt", "hier", "dort", "immer", "alle", "alles",
  "weil", "ganz", "etwas", "nichts", "viel", "viele", "wieder", "zwischen", "bitte", "danke", "selbst", "gibt", "geht", "macht", "sagt", "sagte", "waren", "bist", "einmal", "keine",
  "keinen", "keiner", "kein", "unser", "unsere", "euer", "welche", "welcher", "jeder", "jede", "jedes", "also", "sondern", "während", "seit", "bevor", "damit", "obwohl", "denen", "deren",
  "dessen", "ihrem", "einfach", "gerade", "vielleicht", "heute", "morgen", "gestern", "wieso", "warum", "woher", "wohin", "dabei", "darauf", "davon", "dazu", "darum", "worden", "gewesen", "gehabt"];
let rdStopSet = null;
function rdStop() { return rdStopSet || (rdStopSet = new Set(RD_STOP_RAW.map(normWord))); }
let rdStudyIdx = null;
/* Palavras (≥ 4 letras, sem as de ligação) dos cartões revisados nos últimos 14 dias e das palavras do Menschen
   praticadas nesse tempo, com a data mais recente de cada uma. */
function rdStudyIndex(now = Date.now()) {
  const pc = progress.cards || {}, ms = (progress.practice && progress.practice.menschen && progress.practice.menschen.words) || {};
  const key = Math.floor(now / 60000) + "|" + Object.keys(pc).length + "|" + Object.keys(ms).length + "|" + cards.length;
  if (rdStudyIdx && rdStudyIdx.key === key) return rdStudyIdx.map;
  const map = new Map(), since = now - 14 * 864e5, stop = rdStop();
  const add = (text, t) => { for (const m of String(text).matchAll(/\p{L}+/gu)) { const k = normWord(m[0]); if (k.length >= 4 && !stop.has(k) && !(map.get(k) >= t)) map.set(k, t); } };
  for (const [id, p] of Object.entries(pc)) {
    const t = Math.max(Number(p && p.production && p.production.lastReviewed) || 0, Number(p && p.listening && p.listening.lastReviewed) || 0);
    const c = t >= since && typeof byId !== "undefined" ? byId.get(id) : null;
    if (c) add(c.frase, t);
  }
  for (const [de, v] of Object.entries(ms)) { const t = Number(v && v.at) || 0; if (v && v.n && t >= since) add(de, t); }
  rdStudyIdx = {key, map};
  return map;
}
/* Até 2 palavras da frase que você estudou nos últimos 14 dias (as revisadas mais recentemente primeiro). */
function rdRecentStudyHits(sentenceText, now = Date.now()) {
  const idx = rdStudyIndex(now), stop = rdStop(), seen = new Set(), out = [];
  for (const m of String(sentenceText || "").matchAll(/\p{L}+/gu)) {
    const k = normWord(m[0]);
    if (k.length < 4 || stop.has(k) || seen.has(k)) continue;
    seen.add(k);
    if (idx.has(k)) out.push({w: m[0], k, t: idx.get(k)});
  }
  return out.sort((a, b) => b.t - a.t).slice(0, 2);
}
function rdStudyBridgeNode(i) {
  const hits = rdRecentStudyHits(reading.order[i].text);
  if (!hits.length) return null;
  if (reading.session) hits.forEach(x => reading.session.hits.add(x.w));
  const words = hits.flatMap((x, n) => [n ? " e " : "", h("b", {lang: "de", text: x.w})]);
  return h("p", {class: "rd-bridge-study"}, icon("check", 14), h("span", null, "Do seu treino recente: ", ...words, " — viva aqui no livro."));
}

// ---------- Familiaridade por osmose ----------
/* Conta um encontro para cada palavra de conteúdo; devolve as que chegaram agora a RD_FAMILIAR_AT frases. */
function rdSeenAdd(log, keys) {
  log.seen = log.seen && typeof log.seen === "object" ? log.seen : {};
  const newly = [];
  for (const k of new Set(keys)) {
    if (!k) continue;
    const n = (log.seen[k] || 0) + 1;
    delete log.seen[k]; // vai para o fim: as mais recentes ficam
    log.seen[k] = n;
    if (n === RD_FAMILIAR_AT) newly.push(k);
  }
  const ks = Object.keys(log.seen);
  if (ks.length > RD_SEEN_MAX) for (const k of ks.slice(0, ks.length - RD_SEEN_MAX)) delete log.seen[k];
  return newly;
}
function rdFamiliarWords(log = readingLog()) {
  return new Set(Object.entries((log && log.seen) || {}).filter(([, n]) => n >= RD_FAMILIAR_AT).map(([k]) => k));
}
/* Palavras de conteúdo da frase (forma normalizada), sem nomes próprios e sem as de ligação. */
function rdContentKeys(text, names = new Set()) {
  const stop = rdStop();
  return [...new Set(rdTokens(text).filter(k => k.length >= 4 && !stop.has(k) && !names.has(k)))];
}
/* Antes × hoje: porcentagens arredondadas e se a diferença já merece aparecer (2 pontos ou mais). */
function rdClarity(first, now) {
  if (!(first >= 0) || !(now >= 0)) return null;
  const from = Math.round(first * 100), to = Math.round(now * 100);
  return {from, to, delta: to - from, show: now - first >= .02};
}
const KEY_SEEN_SIDS = "satzbausteine.reading.seenSids";
/* Frases já contadas por livro (só neste aparelho): cada frase conta uma vez para a osmose. */
function rdSeenSids(bookId) {
  const all = safeRead(KEY_SEEN_SIDS, {});
  return {has: sid => (all[bookId] || []).includes(sid), add: sid => { const l = (all[bookId] || []).filter(x => x !== sid); l.push(sid); all[bookId] = l.slice(-4000); safeWrite(KEY_SEEN_SIDS, all); }};
}
function rdSessionStart(book) {
  if (reading.session && reading.session.bookId === book.id) return;
  reading.session = {bookId: book.id, title: book.title, startedAt: Date.now(), total: new Set(), auto: new Set(), newly: new Set(), hits: new Set(), revealed: new Set(), veil: false};
}
let rdSeenSave = 0;
/* A frase i foi lida ou ouvida até o fim (o áudio passou dela ou você avançou). */
function rdSentenceDone(i) {
  const ss = reading.session, s = reading.order[i], book = reading.book;
  if (!ss || !s || !book || ss.bookId !== book.id || ss.total.has(s.id) || s.h) return;
  ss.total.add(s.id);
  const veil = rdVeilOn(), revealed = ss.revealed.has(i);
  if (veil) ss.veil = true;
  if (veil && !revealed) ss.auto.add(s.id);
  if (veil && revealed) return;
  if (savedWordsOf(book.id).some(x => x.sid === s.id && x.at >= ss.startedAt)) return;
  const sids = rdSeenSids(book.id);
  if (sids.has(s.id)) return;
  sids.add(s.id);
  const mine = typeof rdKnownForms === "function" ? rdKnownForms().mine : new Set();
  const newly = rdSeenAdd(readingLog(), rdContentKeys(s.text, rdNames(book)));
  for (const k of newly) if (!mine.has(k)) ss.newly.add(k);
  if (newly.length) reading.famRev = (reading.famRev || 0) + 1;
  clearTimeout(rdSeenSave);
  rdSeenSave = setTimeout(() => saveProgress(), 4000);
}
/* Cobertura “sua” do livro: palavras estudadas + guardadas + familiares pela leitura (guardada até algo mudar). */
function rdFamiliarCoverage(forms, names) {
  const fam = rdFamiliarWords(), saved = rdSavedForms(reading.book.id), mine = new Set(forms.mine);
  fam.forEach(k => mine.add(k)); saved.forEach((_, k) => mine.add(k));
  return rdCoverage(reading.order, {level: forms.level, mine}, names).mine;
}
function rdClarityFor(bookId, fam) {
  const first = (readingLog().firstCov || {})[bookId];
  return rdClarity(first, fam);
}
function rdClarityNode(c) {
  if (!c || !c.show) return null;
  return h("span", {class: "rd-clarity", title: "Palavras do livro que você reconhece: estudadas nos cartões, guardadas e as que ficaram familiares de tanto reaparecer na leitura. À esquerda, quando você abriu o livro pela primeira vez."},
    "Clareza: ", h("b", {text: c.from + "%"}), " → ", h("b", {text: c.to + "%"}), h("span", {class: "rd-clarity-d", text: " (+" + c.delta + "%)"}));
}

// ---------- Recibo da sessão ----------
function rdRecapData(ss) {
  if (!ss || !ss.total.size) return null;
  return {title: ss.title, total: ss.total.size, auto: ss.auto.size, veil: ss.veil, newly: [...ss.newly].slice(0, 4), hits: [...ss.hits].slice(0, 3)};
}
function rdRecapNode(d, dismiss) {
  if (!d) return null;
  const pct = d.total ? Math.round(d.auto / d.total * 100) : 0;
  return h("section", {class: "rd-session-recap", "aria-label": "Resumo desta leitura"},
    h("div", {class: "rd-recap-head"}, h("p", {class: "label", text: d.title ? "Agora há pouco em " + d.title : "Nesta leitura"}),
      dismiss ? h("button", {class: "icon-btn quiet", type: "button", "aria-label": "Dispensar", onclick: dismiss}, "×") : null),
    h("p", {class: "rd-recap-main"}, d.veil && d.auto
      ? [h("b", {text: d.auto + " de " + d.total}), " frases compreendidas direto no alemão (" + pct + "%)"]
      : [h("b", {text: String(d.total)}), d.total === 1 ? " frase lida" : " frases lidas"]),
    d.newly.length ? h("p", {class: "rd-recap-line"}, "Ficaram familiares só de reaparecer: ", ...d.newly.flatMap((w, n) => [n ? ", " : "", h("b", {lang: "de", text: w})])) : null,
    d.hits.length ? h("p", {class: "rd-recap-line muted"}, "Do seu treino, reapareceram: ", ...d.hits.flatMap((w, n) => [n ? ", " : "", h("span", {lang: "de", text: w})])) : null);
}
/* Fecha o livro: sessão com 6+ frases vira o recibo no alto da estante (dispensável). */
function rdSessionClose() {
  const d = rdRecapData(reading.session);
  reading.recap = d && d.total >= 6 ? d : null;
  reading.session = null;
}
function rdRecapShelf(box) {
  if (!reading.recap || !box) return;
  const node = rdRecapNode(reading.recap, () => { reading.recap = null; node.remove(); });
  box.prepend(node);
}

// ---------- Folha: cabeçalho corrente, pinos das guardadas e tempo restante ----------
function rdRunningHead() {
  const book = reading.book;
  return h("div", {class: "rd-running-head", "aria-hidden": "true"},
    h("span", {class: "rd-rh-book", lang: "de", text: book.title}),
    h("span", {class: "rd-rh-pos", id: "rdRunPos"}));
}
function rdRunningUpdate() {
  const el = $("rdRunPos");
  if (!el || !reading.book) return;
  const [a, b] = chapterRange(reading.ch), n = b - a + 1;
  el.textContent = "Cap. " + (reading.ch + 1) + (reading.sel >= a && reading.sel <= b ? " · Frase " + (reading.sel - a + 1) + " de " + n : " · " + plural(n, "frase", "frases"));
}
/* Pinos âmbar na margem direita da folha, na altura das frases deste capítulo que têm algo guardado. */
function rdMarginPins() {
  const text = $("rdText");
  if (!text || !reading.book || rdPhone()) return;
  let rail = text.querySelector(".rd-margin-pins");
  const [a, b] = chapterRange(reading.ch), sids = new Map();
  for (const v of savedWordsOf(reading.book.id)) { const i = reading.byId.get(v.sid); if (i != null && i >= a && i <= b && !sids.has(i)) sids.set(i, v); }
  if (!sids.size) { if (rail) rail.remove(); return; }
  if (!rail) { rail = h("div", {class: "rd-margin-pins"}); text.append(rail); }
  const top0 = text.getBoundingClientRect().top;
  const pins = [];
  for (const [i, v] of [...sids.entries()].sort((x, y) => x[0] - y[0])) {
    const el = text.querySelector('.rd-s[data-i="' + i + '"]'), r = el && el.getClientRects()[0];
    if (!r) continue;
    const pin = h("button", {class: "rd-pin", type: "button", title: "Guardada aqui: " + (v.w || "trecho"), "aria-label": "Ir à frase com “" + (v.w || "trecho") + "” guardada",
      onclick: () => { selectSentence(i, ""); scrollToSentence(i, "center"); }});
    pin.style.top = Math.round(r.top - top0 + r.height / 2 - 6) + "px";
    pins.push(pin);
  }
  fill(rail, ...pins);
}
function rdWatchText(text) {
  if (!text || typeof ResizeObserver !== "function") return;
  if (reading.textObs) reading.textObs.disconnect();
  let last = 0;
  reading.textObs = new ResizeObserver(() => {
    const hgt = Math.round(text.getBoundingClientRect().height);
    if (Math.abs(hgt - last) < 2) return;
    last = hgt;
    requestAnimationFrame(() => { if (document.contains(text)) { rdMarginPins(); reading.glideBox = null; } });
  });
  reading.textObs.observe(text);
}
function rdFmtLeft(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  return "−" + Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
/* Tempo que falta para o capítulo acabar, no ritmo escolhido. */
function rdTimeLeftUpdate(force) {
  const el = $("rdTimeLeft");
  if (!el || !reading.book) return;
  const now = Date.now();
  if (!force && now - (reading.leftAt || 0) < 250) return;
  reading.leftAt = now;
  const [a, b] = chapterRange(reading.ch);
  let last = b;
  while (last >= a && reading.starts[last] == null) last--;
  const playing = reading.audio && !reading.audio.paused;
  const cur = playing ? rdNowMs() : reading.sel >= a && reading.sel <= b && reading.starts[reading.sel] != null ? reading.starts[reading.sel] : reading.starts[a];
  if (!hasSync() || last < a || cur == null) { el.hidden = true; return; }
  el.hidden = false;
  el.textContent = rdFmtLeft((sentenceEnd(last) - cur) / (reading.rate || 1));
  el.title = "Tempo que falta para o fim do capítulo";
}

// ---------- Ouvindo: lanterna e cursor de voz ----------
function rdListening() { return !!(reading.follow && reading.audio && !reading.audio.paused); }
function rdApplyListening() {
  const book = $("readingBook");
  if (!book) return;
  book.classList.toggle("rd-listening", rdListening());
  book.classList.toggle("rd-lantern", readingState().lantern !== false);
  book.dataset.pt = reading.ptMode || "";
  if (!rdListening()) rdGlide(null);
}
/* Palavra dita agora, com o começo e o fim (ms) da fala dela; null fora das palavras. */
function rdSpokenSpan(i, ms) {
  const row = reading.wt && reading.wt[i];
  if (!row) return null;
  let n = -3;
  while (n + 3 < row.length && row[n + 4] <= ms + 60) n += 3;
  if (n < 0 || (n + 3 >= row.length && row[n + 2] + 250 < ms)) return null;
  return {k: row[n], s: row[n + 1], e: row[n + 2]};
}
/* Um traço fino desliza por baixo da palavra falada enquanto ela é dita (cresce do começo ao fim da palavra);
   ao trocar de linha, pula sem atravessar a página. Sem animação: o traço fica parado embaixo da palavra (CSS). */
function rdGlide(el, span, ms) {
  const text = $("rdText");
  let g = text && text.querySelector(".rd-voice-glide");
  if (!el || !text || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches)) { if (g) g.classList.remove("on"); reading.glideBox = null; return; }
  if (!g) { g = h("span", {class: "rd-voice-glide", "aria-hidden": "true"}); text.append(g); }
  let box = reading.glideBox;
  if (!box || box.el !== el) {
    const c = text.getBoundingClientRect(), r = el.getClientRects()[0];
    if (!r) return;
    const prev = box;
    box = reading.glideBox = {el, left: r.left - c.left, top: r.bottom - c.top + 1, width: r.width};
    // Mudou de linha: sem transição (não cruza a página na diagonal).
    g.classList.toggle("jump", !prev || Math.abs(prev.top - box.top) > 4);
  }
  const p = span && span.e > span.s ? Math.max(0, Math.min(1, (ms - span.s) / (span.e - span.s))) : 1;
  g.style.transform = "translate(" + box.left.toFixed(1) + "px, " + box.top.toFixed(1) + "px)";
  g.style.width = (box.width * (.35 + .65 * p)).toFixed(1) + "px";
  g.classList.add("on");
}

// ---------- Situar-me até aqui ----------
/* As frases do capítulo ch até a frase sel, inclusive. Nunca uma frase depois de sel nem de outro capítulo. */
function rdSituateSlice(order, ch, sel) {
  const out = [];
  if (!Array.isArray(order) || !(sel >= 0)) return out;
  for (let i = 0; i <= Math.min(sel, order.length - 1); i++) if (order[i] && order[i].ch === ch) out.push({...order[i], i});
  return out;
}
/* Quem e o que já está em cena: nomes próprios e até 6 substantivos que se repetem no trecho já lido. */
function rdSituateCast(slice, notesW) {
  const count = new Map();
  for (const s of slice) for (const m of String(s.text).matchAll(/\p{L}[\p{L}-]*/gu)) {
    const w = m[0], e = notesW && (notesW[w] || notesW[w.toLocaleLowerCase("de")]);
    if (!e || !/^\p{Lu}/u.test(w)) continue;
    const name = /pr[óo]pri|eigenname/i.test(e[1] || ""), noun = e[1] === "substantivo";
    if (!name && !noun) continue;
    const key = name ? w : String(e[0] || w).replace(/^(der|die|das)\s+/i, "");
    const le = !name && notesW[key.toLocaleLowerCase("de")]; // o sentido do lema (Traum), não o da forma (Träumen)
    const c = count.get(key) || {w: key, name, n: 0, last: s.i, pt: name ? "" : rdShortPt((le && le[2]) || e[2])};
    c.n++; c.last = s.i;
    count.set(key, c);
  }
  const list = [...count.values()];
  const names = list.filter(x => x.name).sort((a, b) => b.n - a.n).slice(0, 6);
  const nouns = list.filter(x => !x.name && x.n >= 2).sort((a, b) => b.n - a.n).slice(0, 6);
  return [...names, ...nouns];
}
const rdSituateCache = new Map();
function rdSituateOpen() { return reading.xray === reading.ch + ":" + reading.sel; }
function rdSituateChip() {
  const [a, b] = chapterRange(reading.ch);
  if (!(reading.sel >= a + 2 && reading.sel <= b)) return null;
  const open = rdSituateOpen();
  return h("button", {id: "rdSituateBtn", class: "chip small" + (open ? " on" : ""), type: "button", "aria-expanded": String(open),
    title: "Quem está em cena e o que aconteceu até a frase em que você está (nada do que vem depois)",
    onclick: () => { reading.xray = open ? null : reading.ch + ":" + reading.sel; rdSituateRender(); }}, iconText("users", "Situar-me até aqui", 15));
}
/* O chip aparece quando você passa da 3ª frase do capítulo (a linha de etiquetas só é refeita no renderBook). */
function rdSituateChipSync() {
  const book = $("readingBook");
  if (!book || !reading.book) return;
  const old = $("rdSituateBtn"), fresh = rdSituateChip();
  if (old && fresh) { if (old.getAttribute("aria-expanded") !== fresh.getAttribute("aria-expanded")) old.replaceWith(fresh); return; }
  if (old) { old.remove(); return; }
  if (!fresh) return;
  let row = book.querySelector(".rd-chips");
  if (!row) {
    row = h("div", {class: "rd-chips", lang: "pt-BR"});
    const body = book.querySelector(".rd-cap-body");
    if (body) body.append(row); else { const r = book.querySelector(".reader"); if (!r) return; r.before(row); }
  }
  const diff = row.querySelector(".rd-diff");
  if (diff) diff.before(fresh); else row.append(fresh);
}
function rdSituateRender() {
  const old = $("rdXray"), btn = $("rdSituateBtn");
  if (btn) { btn.classList.toggle("on", rdSituateOpen()); btn.setAttribute("aria-expanded", String(rdSituateOpen())); }
  if (!rdSituateOpen()) { if (old) old.remove(); return; }
  const node = rdSituateNode();
  if (old) old.replaceWith(node);
  else { const cards = $("rdCapCards"), chips = document.querySelector("#readingBook .rd-chips"); if (cards) cards.prepend(node); else if (chips) (chips.closest(".reader-bar") || chips).after(node); }
  const menu = document.querySelector("#readingBook .rd-cap-menu[open]");
  if (menu) menu.open = false;
}
function rdSituateNode() {
  const book = reading.book, notesW = book.notes && book.notes.w, slice = rdSituateSlice(reading.order, reading.ch, reading.sel);
  const cast = rdSituateCast(slice, notesW), prev = reading.ch > 0 && book.notes && book.notes.c ? book.notes.c[reading.ch - 1] : "";
  const go = i => { selectSentence(i, ""); scrollToSentence(i, "center"); };
  const key = book.id + ":" + reading.ch + ":" + reading.sel, ai = typeof convAvailable === "function" && convAvailable();
  const sum = h("div", {class: "rd-xray-sum"});
  const cached = rdSituateCache.get(key);
  if (cached) fill(sum, h("p", {text: cached}));
  else if (ai) { fill(sum, skel("line"), skel("line", "short")); rdSituateAsk(key, slice, sum); }
  return h("section", {id: "rdXray", class: "rd-xray", lang: "pt-BR", "aria-label": "Situar-me até aqui"},
    h("p", {class: "label", text: "Até a frase " + (slice.length) + " deste capítulo"}),
    ai || cached ? sum : null,
    cast.length ? h("div", {class: "rd-xray-cast"}, h("span", {class: "rd-xray-t", text: "Em cena até esta frase"}),
      h("div", {class: "rd-xray-chips"}, ...cast.map(c => h("button", {class: "rd-xray-chip" + (c.name ? " name" : ""), type: "button", title: "Ir à última vez que aparece (" + plural(c.n, "vez", "vezes") + " até aqui)", onclick: () => go(c.last)},
        h("b", {lang: "de", text: c.w}), c.pt ? h("span", {text: c.pt}) : null)))) : null,
    prev ? h("details", {class: "rd-xray-prev"}, h("summary", null, "No capítulo anterior"), h("p", {text: prev})) : null);
}
async function rdSituateAsk(key, slice, box) {
  let text = slice.map(s => s.text).join(" ");
  if (text.length > 3500) text = "…" + text.slice(-3500);
  const msgs = [
    {role: "system", content: "Você ajuda um leitor brasileiro de alemão (nível A2) a se situar na história. Responda em português do Brasil, em no máximo 2 frases curtas, só com o que acontece NO TRECHO dado: quem está em cena e o que acabou de acontecer. Não invente, não adivinhe o que vem depois, não dê opinião. Sem listas e sem markdown."},
    {role: "user", content: "Trecho lido até agora:\n" + text}];
  try {
    const r = await window.satzDesktop.convChat(msgs, {kind: "turn", temperature: .2, maxTokens: 180});
    const out = String((r && (r.text || r.content)) || r || "").replace(/[*_#`>]/g, "").replace(/\s+/g, " ").trim();
    if (!out) throw new Error("vazio");
    rdSituateCache.set(key, out);
    if (document.contains(box)) fill(box, h("p", {text: out}));
  } catch (e) {
    if (document.contains(box)) fill(box, h("p", {class: "muted small-text", text: "Não consegui o resumo agora. As fichas abaixo vêm do próprio texto."}));
  }
}
