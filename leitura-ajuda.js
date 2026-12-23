"use strict";
/* Leitura (ajudas de compreensão no texto): ponte do verbo (Satzklammer) na frase escolhida, cor do gênero nos substantivos,
   palavras ainda não estudadas, abertura e fechamento do capítulo, fundo do livro (papel, sépia, noite) e o aviso de quando
   a frase do painel saiu da tela. Usa o dicionário do livro (notes.w: forma → [lema, classe, significado, obs]).
   Carregado depois de leitura-extra.js; usa o estado de app.js e de leitura.js só quando chamado. */

// ---------- Ponte do verbo ----------
/* Conjunções que mandam o verbo para o fim da oração (só valem no começo dela). Ficaram de fora as que também são
   preposição ou advérbio no começo da frase (seit, bis, während, da). */
const RD_SUBORD = new Set(["dass", "daß", "weil", "als", "wenn", "ob", "obwohl", "obgleich", "damit", "bevor", "nachdem", "sobald", "falls", "indem", "sodass", "solange", "ehe"]);
// Verbos que abrem a “ponte” na oração principal: auxiliares, modais e lassen (habe … gesehen, kann … kommen, ließ … duften).
const RD_BRIDGE_LEMMA = new Set(["haben", "sein", "werden", "können", "müssen", "wollen", "sollen", "dürfen", "mögen", "möchten", "lassen"]);
function rdNonFinite(word, notesW) {
  const low = word.toLocaleLowerCase("de"), e = notesW && notesW[low], lemma = e && e[0] ? String(e[0]).toLocaleLowerCase("de").replace(/^sich\s+/, "") : "";
  if (lemma && low === lemma) return true;
  if (/^ge\p{L}{3,}(t|en)$/u.test(low) || /iert$/.test(low)) return true;
  return /^(be|er|ver|zer|ent|emp|miss|über|unter|hinter)\p{L}+(t|en)$/u.test(low) && !/(te|test|ten|tet)$/.test(low);
}
function rdIsAux(word, notesW) {
  const low = word.toLocaleLowerCase("de"), e = notesW && notesW[low];
  return e && e[0] ? RD_BRIDGE_LEMMA.has(String(e[0]).toLocaleLowerCase("de").replace(/^sich\s+/, "")) : RD_AUX.has(low);
}
const RD_AUX = new Set(["habe", "hast", "hat", "haben", "habt", "hatte", "hattest", "hatten", "hattet", "bin", "bist", "ist", "sind", "seid", "war", "warst", "waren", "wart",
  "werde", "wirst", "wird", "werden", "werdet", "wurde", "wurden", "kann", "kannst", "können", "könnt", "konnte", "konnten", "muss", "musst", "müssen", "musste", "mussten",
  "will", "willst", "wollen", "wollte", "wollten", "soll", "sollst", "sollen", "sollte", "sollten", "darf", "darfst", "dürfen", "durfte", "möchte", "möchtest", "möchten", "würde", "würden"]);
function rdIsVerb(word, k, notesW) {
  const low = word.toLocaleLowerCase("de"), e = notesW && notesW[low];
  // Com maiúscula no meio da frase é substantivo (das Essen, mit Grüßen), mesmo que o dicionário diga “verbo”.
  if (k > 0 && /^\p{Lu}/u.test(word)) return false;
  if (e && e[1]) return e[1] === "verbo";
  return RD_AUX.has(low) && (k === 0 || !/^\p{Lu}/u.test(word));
}
/* Pares de palavras ligadas na frase: [conjunção, verbo no fim] na subordinada, [verbo conjugado, particípio/infinitivo]
   na principal e [verbo, prefixo] no separável. Só quando há pelo menos uma palavra entre as duas partes. Máximo de 3. */
function rdVerbBridges(text, notesW) {
  const {words, ends: punct} = sentenceTokens(text), out = [];
  // “und/oder/aber/sondern/denn” seguido de verbo começa outra oração (sujeito subentendido): “… bewegen und halten …”.
  // Também “und ich lernte”: conjunção + pronome + verbo.
  const coord = j => /^(und|oder|aber|sondern|denn)$/i.test(words[j] || "");
  const pron = j => /^(ich|du|er|sie|es|wir|ihr|man)$/i.test(words[j] || "");
  const ends = punct.map((x, k) => x || (coord(k + 1) && (rdIsVerb(words[k + 2] || "", k + 2, notesW) || (pron(k + 2) && rdIsVerb(words[k + 3] || "", k + 3, notesW)))));
  let s = 0;
  for (let k = 0; k < words.length; k++) {
    if (!ends[k]) continue;
    // “und weil …”, “aber wenn …”: a conjunção que manda o verbo para o fim pode vir depois de und/aber/oder/denn.
    const e = k, lead = /^(und|aber|oder|denn)$/i.test(words[s]) && s < e ? s + 1 : s, first = words[lead].toLocaleLowerCase("de"), verbs = [];
    for (let j = s; j <= e; j++) if (rdIsVerb(words[j], j, notesW)) verbs.push(j);
    if (e - s >= 2) {
      const last = verbs[verbs.length - 1];
      if (RD_SUBORD.has(first) && verbs.length && last - lead >= 2) {
        // “dass … verwandelt hat”: o infinitivo/particípio colado antes do verbo do fim entra no bloco final (c).
        const c = last - 1;
        out.push(verbs.includes(c) && c - lead >= 2 && rdNonFinite(words[c], notesW) ? {a: lead, b: last, c, kind: "neben"} : {a: lead, b: last, kind: "neben"});
      }
      else if (verbs.length >= 2 && rdIsAux(words[verbs[0]], notesW)) {
        // A 2ª parte é um infinitivo ou particípio (finden, gesehen), nunca outro verbo conjugado (lernte).
        const tail = verbs.slice(1).filter(j => rdNonFinite(words[j], notesW)).pop();
        // Dois particípios com o mesmo auxiliar (“hat … geschnitten und … gelegt”): os de antes de und/oder também entram (m).
        const m = tail == null ? [] : verbs.slice(1).filter(j => j < tail && j - verbs[0] >= 2 && rdNonFinite(words[j], notesW) && /^(und|oder|sowie)$/i.test(words[j + 1] || ""));
        if (tail != null && tail - verbs[0] >= 2) out.push(m.length ? {a: verbs[0], b: tail, m, kind: "klammer"} : {a: verbs[0], b: tail, kind: "klammer"});
      }
      else if (verbs.length === 1) { const sep = sepParticle(text, verbs[0], notesW); if (sep && sep.k <= e && sep.k - verbs[0] >= 2) out.push({a: verbs[0], b: sep.k, kind: "trennbar"}); }
    }
    s = k + 1;
  }
  return out.slice(0, 3);
}
/* Linha do painel que explica as cores da frase escolhida. */
/* Pontes da frase i já cruzadas com a dica (rdMergeBridgeAndTip): merged = a dica já explica esta ponte. */
function rdBridgeParts(i, tip = "") {
  if (i < 0 || readingState().bridges === false || !reading.book) return {words: [], list: []};
  const {words} = sentenceTokens(reading.order[i].text);
  const bridges = rdVerbBridges(reading.order[i].text, reading.book.notes && reading.book.notes.w);
  return {words, list: typeof rdMergeBridgeAndTip === "function" ? rdMergeBridgeAndTip(bridges, words, tip) : bridges.map((b, n) => ({...b, n: n + 1, merged: false}))};
}
function rdBridgeLabel(b, words) {
  return [h("b", {class: "vb-" + b.n, lang: "de", text: words[b.a]}), " … ",
    ...(b.m || []).flatMap(j => [h("b", {class: "vb-" + b.n, lang: "de", text: words[j]}), " … "]),
    h("b", {class: "vb-" + b.n, lang: "de", text: (b.c != null ? words[b.c] + " " : "") + words[b.b]})];
}
/* Linha do painel que explica as cores da frase escolhida. Com tip, a ponte que a dica já explica fica de fora
   (ela vira só a etiqueta colorida no alto da dica, rdBridgePills). */
function rdBridgeNotes(i, tip = "") {
  const {words, list} = rdBridgeParts(i, tip);
  // Passar o mouse numa nota acende o par no texto e apaga um pouco o resto da frase (CSS, pelo data-vb).
  return list.filter(b => !b.merged).map(b => h("p", {class: "rd-bridge-note", dataset: {vb: String(b.n)}}, ...rdBridgeLabel(b, words), ": " + RD_BRIDGE_TIP[b.kind] + "."));
}
function rdBridgePills(i, tip = "") {
  const {words, list} = rdBridgeParts(i, tip), pills = list.filter(b => b.merged);
  return pills.length ? h("p", {class: "rd-bridge-pills"}, ...pills.map(b => h("span", {class: "rd-bridge-pill vb-" + b.n, dataset: {vb: String(b.n)}, title: RD_BRIDGE_TIP[b.kind]}, ...rdBridgeLabel(b, words)))) : null;
}
const RD_BRIDGE_TIP = {neben: "a conjunção manda o verbo para o fim", klammer: "a 2ª parte do verbo fecha a oração", trennbar: "verbo separável — o prefixo vai para o fim"};
/* Na frase escolhida: as duas partes ganham a mesma cor e um arco que se desenha da 1ª até a 2ª; a 2ª dá um “pouso” leve
   quando o arco chega. Em linhas diferentes, a parte de baixo ganha um sublinhado que se desenha na cor da ponte (o olho
   aprende a saltar até o fim da oração). Particípios a mais com o mesmo auxiliar (b.m) e o bloco final da subordinada (b.c) ganham a mesma cor. */
function rdDrawBridges(i, animate = true) {
  const text = $("rdText");
  if (!text) return;
  // O arco fica preso à primeira palavra da ponte, então acompanha o texto quando ele sobe ou desce (a tradução da frase
  // anterior se fechando) sem precisar ser redesenhado. Só a largura do texto (janela, letra) pede um novo desenho.
  if (!text.vbWatch && typeof ResizeObserver === "function") {
    text.vbW = text.clientWidth;
    text.vbWatch = new ResizeObserver(() => {
      if (Math.abs(text.clientWidth - text.vbW) < 1) return;
      text.vbW = text.clientWidth;
      requestAnimationFrame(() => { if (reading.sel >= 0 && document.contains(text)) rdDrawBridges(reading.sel, false); });
    });
    text.vbWatch.observe(text);
  }
  text.querySelectorAll(".rd-bridge").forEach(x => x.remove());
  for (const w of text.querySelectorAll(".rd-w.vb")) { w.classList.remove("vb", "vb-1", "vb-2", "vb-3", "vb-land", "vb-close"); w.removeAttribute("title"); }
  if (i < 0 || readingState().bridges === false || !reading.book) return;
  const el = text.querySelector('.rd-s[data-i="' + i + '"]');
  if (!el) return;
  const ws = [...el.querySelectorAll(".rd-w")], bridges = rdVerbBridges(reading.order[i].text, reading.book.notes && reading.book.notes.w);
  if (animate) void text.offsetWidth; // o pouso recomeça mesmo se a palavra já tinha a classe
  const arc = (host, left, w, lift, d, k, cls = "") => {
    const svg = svgEl("svg", {class: "rd-bridge" + cls + (animate ? "" : " still"), width: (w + 4).toFixed(1), height: (lift + 4).toFixed(1), "aria-hidden": "true"});
    svg.style.left = left.toFixed(1) + "px";
    svg.style.top = (-lift - 3).toFixed(1) + "px";
    svg.append(svgEl("path", {class: "vb-arc vb-" + k, d, pathLength: "100"}));
    host.append(svg);
  };
  bridges.forEach((b, n) => {
    const A = ws[b.a], C = b.c != null ? ws[b.c] : null, B = C || ws[b.b], k = n + 1;
    if (!A || !B) return;
    const ends = [A, ...(b.m || []).map(j => ws[j]), ws[b.b], C].filter(Boolean);
    for (const w of ends) { w.classList.add("vb", "vb-" + (n + 1)); w.title = RD_BRIDGE_TIP[b.kind]; }
    if (animate) for (const w of ends.slice(1)) w.classList.add("vb-land");
    const ra = A.getClientRects()[0], rb = B.getClientRects()[0];
    if (!ra || !rb) return;
    if (Math.abs(ra.top - rb.top) <= 4) {
      // Mesma linha: arco baixo, dentro do vão da entrelinha (Leitura V2: com o teto de 11 px ele riscava a linha de cima).
      const w = rb.left + rb.width / 2 - (ra.left + ra.width / 2), lift = Math.min(8.5, 4 + w * .018), y = lift + 3;
      arc(A, ra.width / 2 - 2, w, lift, "M2 " + y.toFixed(1) + " C2 " + (y - lift).toFixed(1) + " " + (w + 2).toFixed(1) + " " + (y - lift).toFixed(1) + " " + (w + 2).toFixed(1) + " " + y.toFixed(1), k);
      return;
    }
    // Linhas diferentes: arco nenhum (entre as linhas ele parecia preso à palavra de cima); as partes que estão noutra
    // linha ganham um sublinhado na cor da ponte que se desenha da esquerda para a direita (CSS .vb-close).
    for (const w of ends.slice(1)) { const r = w.getClientRects()[0]; if (r && Math.abs(r.top - ra.top) > 4) w.classList.add("vb-close"); }
  });
}
window.addEventListener("resize", () => { if (reading.book && reading.sel >= 0 && currentView === "reading") rdDrawBridges(reading.sel, false); });

// ---------- Gênero e palavras novas no texto ----------
function rdDecorateText(text) {
  const st = readingState(), notesW = reading.book.notes && reading.book.notes.w;
  // Palavras que você guardou: sublinhado âmbar fino em toda ocorrência (leitura-assinatura.js).
  if (typeof rdMarkSaved === "function") rdMarkSaved(text);
  if (!st.gender && !st.newWords) return;
  const known = st.newWords && typeof rdKnownForms === "function" ? rdKnownForms().mine : null, names = known ? rdNames(reading.book) : null;
  for (const w of text.querySelectorAll(".rd-p .rd-s .rd-w")) {
    const low = w.textContent.toLocaleLowerCase("de"), e = notesW && notesW[low];
    if (st.gender && e && e[1] === "substantivo") { const m = /^(der|die|das)\s/.exec(e[0] || ""); if (m) w.classList.add("gn", "gn-" + m[1]); }
    if (known && /\p{L}{3,}/u.test(w.textContent)) { const k = normWord(w.textContent); if (!known.has(k) && !names.has(k)) w.classList.add("nw"); }
  }
}

// ---------- Abertura e fechamento do capítulo ----------
/* Antes de ler: as 5 palavras novas mais frequentes do capítulo (toque para ouvir) e, recolhido, o resumo do capítulo
   ANTERIOR para lembrar onde a história parou. O resumo deste capítulo nunca aparece aqui (entregaria a história):
   fica no fim do capítulo e no botão “Resumo”, para quem pedir. */
function rdOpeningNode() {
  const book = reading.book, prev = reading.ch > 0 && book.notes && book.notes.c ? book.notes.c[reading.ch - 1] : "";
  // Só substantivos, verbos e adjetivos (palavras como “wie” e “auch” não ajudam a entender a história).
  const words = typeof chapterGlossary === "function" ? chapterGlossary(reading.order, book.notes && book.notes.w, reading.ch, 40).filter(w => ["substantivo", "verbo", "adjetivo"].includes(w.classe)).slice(0, 5) : [];
  if (!prev && !words.length) return null;
  const body = [words.length ? h("div", {class: "rd-open-words"}, ...words.map(w => h("button", {class: "rd-open-word", type: "button", title: "Ouvir", onclick: () => speak(w.lema || w.w)},
      h("b", {lang: "de", text: w.lema || w.w}), w.pt ? h("span", {text: w.pt}) : null))) : null,
    prev ? h("details", {class: "rd-open-recap"}, h("summary", null, "Lembrar o capítulo anterior"), h("p", {class: "rd-open-line", text: prev})) : null];
  // Sempre numa linha (“Antes de ler · 5 palavras novas”) que abre com as palavras (imagem de referência, 15/11/2026).
  return h("details", {class: "rd-open rd-open-mini", lang: "pt-BR"},
    h("summary", null, "Antes de ler" + (words.length ? " · " + plural(words.length, "palavra nova", "palavras novas") : "")), ...body);
}
/* Fim do capítulo: o que você fez hoje e o próximo passo à vista. */
function rdClosingNode() {
  const book = reading.book, last = reading.ch === book.chapters.length - 1;
  const min = typeof readingLog === "function" ? Math.round(((readingLog().days[dateKey()] || {}).ms || 0) / 60000) : 0;
  const saved = typeof savedWordsOf === "function" ? savedWordsOf(book.id).filter(x => { const i = reading.byId.get(x.sid); return i != null && reading.order[i].ch === reading.ch; }).length : 0;
  const next = () => { reading.ch++; reading.sel = -1; reading.cycle = null; stopReadingAudio(); renderBook(); window.scrollTo({top: 0}); saveBookPosition(); };
  const summary = book.notes && book.notes.c && book.notes.c[reading.ch];
  return h("section", {class: "rd-close", lang: "pt-BR"},
    h("p", {class: "label", text: "Fim do capítulo " + (reading.ch + 1)}),
    h("p", {class: "rd-close-stats"}, h("b", {text: min + " min"}), " de leitura hoje", saved ? ", " : "", saved ? h("b", {text: String(saved)}) : null, saved ? (saved === 1 ? " palavra guardada neste capítulo" : " palavras guardadas neste capítulo") : ""),
    // O que esta leitura rendeu (frases direto no alemão, palavras que ficaram familiares).
    typeof rdRecapData === "function" ? rdRecapNode(rdRecapData(reading.session)) : null,
    summary ? h("details", {class: "rd-close-summary"}, h("summary", null, "Conferir o que aconteceu (resumo)"), h("p", {text: summary})) : null,
    last ? h("p", {class: "rd-close-next", text: "Você chegou ao fim do livro."})
      : h("p", {class: "rd-close-next"}, "Próximo: ", h("b", {lang: "de", text: book.chapters[reading.ch + 1].title})),
    h("div", {class: "row"},
      last ? null : h("button", {class: "primary", type: "button", onclick: next}, "Continuar no próximo"),
      h("button", {type: "button", onclick: () => renderBookPractice()}, iconText("target", "Praticar este capítulo")),
      h("button", {class: "quiet", type: "button", onclick: markChapterRead}, iconText("check", "Marcar como lido"))));
}

// ---------- Fundo do livro ----------
const RD_PAPERS = {padrao: "Do app", sepia: "Sépia", noite: "Noite"};
function rdApplyPaper() {
  const p = readingState().paper, open = document.body.classList.contains("book-open");
  document.body.classList.toggle("rd-paper-sepia", open && p === "sepia");
  document.body.classList.toggle("rd-paper-noite", open && p === "noite");
}

// ---------- Frase do painel fora da tela ----------
/* O painel mostra a frase escolhida mesmo depois que ela sai da tela; aí ele avisa e oferece voltar até ela. */
let rdSelObserver = null, rdSelAway = false, rdAwayDir = "up";
function rdWatchSelection(el) {
  if (typeof IntersectionObserver !== "function") return;
  if (rdSelObserver) rdSelObserver.disconnect();
  rdSelAway = false;
  rdAwayUpdate();
  if (!el) return;
  rdSelObserver = new IntersectionObserver(([e]) => { rdSelAway = !e.isIntersecting; rdAwayUpdate(e.boundingClientRect.top < 0 ? "up" : "down"); }, {threshold: 0});
  rdSelObserver.observe(el);
}
function rdAwayUpdate(dir) {
  if (dir) rdAwayDir = dir;
  const box = $("rdDetail");
  if (!box) return;
  box.classList.toggle("away", rdSelAway);
  // Rolou para longe da frase escolhida: o resto do texto volta a ficar nítido.
  $("readingBook").classList.toggle("rd-sel-away", rdSelAway);
  let bar = box.querySelector(".rd-away");
  if (!rdSelAway) { if (bar) bar.remove(); return; }
  if (!bar) {
    bar = h("button", {class: "rd-away", type: "button", onclick: () => scrollToSentence(reading.sel, "center")});
    (box.querySelector(".rd-card-main") || box).prepend(bar);
  }
  fill(bar, icon("chevron", 14), rdAwayDir === "up" ? "Voltar à frase" : "Ir até a frase");
}
