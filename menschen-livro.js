"use strict";
/* Menschen: a apostila dentro da aula (23/12/2026). Carregado depois de menschen-revisao.js; só no PC.
   1) As páginas digitalizadas (Menschen/satz/paginas, fora do Git) ao lado do passo e num leitor com zoom e o áudio da lição.
   2) O caderno (Arbeitsbuch): quais exercícios combinam com cada passo e em que página estão; “feito” fica em
      progress.practice.menschen.cad = {"1-foto": quando}.
   3) Contar: depois de ouvir e repetir, contar a cena com as suas palavras.
   4) Revisão do curso: palavras vencidas → frases do áudio que você já ouviu → frases misturadas, num botão só.
   5) Resumo da lição: o “bolso” de cada passo e as palavras que mais escapam. */

// ---------- 1) Páginas ----------
const MS_PAGE_SHIFT = {kb: 2, ab: 1, kb2: 2, ab2: 2}; // imagem = página impressa + isto
const MS_PAGE_LAST = {kb: 101, ab: 109, kb2: 102, ab2: 110};
/* Em que exercício começa cada uma das 3 páginas de Basistraining do Arbeitsbuch (conferido página por página). */
const MS_AB_START = [[1, 5, 8], [1, 4, 7], [1, 4, 6], [1, 5, 10], [1, 4, 8], [1, 6, 10], [1, 5, 8], [1, 4, 8], [1, 4, 8], [1, 5, 9], [1, 3, 7],
  [1, 4, 7], [1, 4, 7], [1, 4, 7], [1, 4, 7]];
/* Exercícios do caderno para os passos cujo texto não diz quais são: [números das Übungen, também a página de Training?]. */
const MS_AB_EXTRA = {"1-foto": [[1, 2, 3, 4, 5, 6], true], "1-willi": [[7]], "1-infancia": [[8]], "1-contar": [[9, 10], true],
  "2-sala": [[1, 2, 3, 9]], "2-dicas": [[4, 5, 6, 7, 8], true], "3-natureza": [[3]], "3-palavras": [[1, 2, 4], true], "3-ferias": [[5]],
  "3-angebot": [[6, 7, 8]], "3-projeto": [[], true], "14-schuhkarton": [[1, 10]], "14-anleitung": [[2, 3, 4, 5, 6, 7]], "15-programm": [[1, 2]]};
function msPageId(book, n) { return n >= 1 && n <= MS_PAGE_LAST[book] ? book + "-" + String(n + MS_PAGE_SHIFT[book]).padStart(3, "0") : ""; }
/* “14 e 15”, “18 a 20”, “1, 2 e 3” → [números]. */
function msNumbers(text) {
  const out = [];
  let prev = null, range = false;
  for (const m of String(text).matchAll(/(\d+)|(–|-|\ba\b)|(,|\be\b)/g)) {
    if (m[1]) { const n = Number(m[1]); if (range && prev != null && n > prev && n - prev < 15) for (let k = prev + 1; k < n; k++) out.push(k); out.push(n); prev = n; range = false; }
    else range = !!m[2];
  }
  return [...new Set(out)];
}
const MS_NUMS = "\\d+[a-e]?(?:\\s*(?:,|–|-|e|a)\\s*\\d+[a-e]?)*";
/* As páginas de um passo: {kb: [impressas], ab: [impressas], ub: [Übungen], training}. */
function msPassoBook(l, p) {
  const out = {kb: [], ab: [], ub: [], training: false};
  let book = "kb";
  const add = (list, ns) => { for (const n of ns) if (!list.includes(n)) list.push(n); };
  for (const seg of String(p.pag || "").split("·")) {
    if (/Arbeitsbuch/.test(seg)) book = "ab"; else if (/Kursbuch/.test(seg)) book = "kb";
    // “A2.2” não é página; “Aufgaben 1 e 2” também não: só o que vem depois de “p.”.
    for (const m of seg.matchAll(new RegExp("\\bp\\.\\s*(" + MS_NUMS + ")", "g"))) add(out[book], msNumbers(m[1].replace(/[a-e](?=\s*(?:,|–|-|$))/g, "")));
    if (book !== "ab") continue;
    const ub = seg.match(new RegExp("Übung(?:en)?\\s+(" + MS_NUMS + ")"));
    if (ub) add(out.ub, msNumbers(ub[1].replace(/(\d)[a-e]\b/g, "$1")));
    if (/Training|pronúncia|: o (r|ng)\b/i.test(seg)) out.training = true;
    if (/\bTest\b/.test(seg)) add(out.ab, [l.ab[0] + 4]);
    if (/Lernwortschatz/.test(seg)) add(out.ab, [l.ab[0] + 5]);
  }
  const extra = MS_AB_EXTRA[msPassoKey(l.n, p.id)];
  if (extra) { add(out.ub, extra[0]); if (extra[1]) out.training = true; }
  const start = MS_AB_START[l.n - 1];
  if (start) add(out.ab, out.ub.map(n => l.ab[0] + (n >= start[2] ? 2 : n >= start[1] ? 1 : 0)));
  if (out.training) add(out.ab, [l.ab[0] + 3]);
  for (const k of ["kb", "ab", "ub"]) out[k].sort((a, b) => a - b);
  return out;
}
function msBookKey(l, side) { return side + (msBook(l.n) === "A2.2" ? "2" : ""); }
/* “1, 2, 3 e 9”: seguidos viram “1 a 3”. */
function msSpan(ns) {
  const parts = [];
  for (let i = 0; i < ns.length; i++) { let j = i; while (ns[j + 1] === ns[j] + 1) j++; parts.push(j - i >= 2 ? ns[i] + " a " + ns[j] : ns.slice(i, j + 1).join(", ")); i = j; }
  const flat = parts.join(", ").split(", ");
  return flat.length > 1 ? flat.slice(0, -1).join(", ") + " e " + flat[flat.length - 1] : flat[0] || "";
}
function msHasPages() { return !!(menschen.info && menschen.info.pages); }
function msPageImg(id, alt, cls = "") { return h("img", {class: "ms-page-img" + (cls ? " " + cls : ""), src: "menschen/pagina/" + id, alt, decoding: "async", draggable: "false"}); }
/* A página do livro ao lado do passo (telas largas): toque para ampliar. */
function msBookAside(l, p) {
  if (!msHasPages()) return null;
  const b = msPassoBook(l, p), P = menschen.passo;
  const list = [...b.kb.map(n => ["kb", n]), ...(b.kb.length ? [] : b.ab.map(n => ["ab", n]))].filter(([s, n]) => msPageId(msBookKey(l, s), n));
  if (!list.length) return null;
  const k = Math.min(P.pageK || 0, list.length - 1), [side, n] = list[k];
  const name = side === "kb" ? "Kursbuch" : "Arbeitsbuch";
  return h("aside", {class: "ms-aside", "aria-label": "A página do livro"},
    h("button", {class: "ms-aside-page", type: "button", title: "Ampliar a página", "aria-label": "Ampliar " + name + ", página " + n, onclick: () => msBookOpen(l, side, n)},
      msPageImg(msPageId(msBookKey(l, side), n), name + ", página " + n)),
    h("div", {class: "ms-aside-foot"}, h("span", {text: name + ", p. " + n}),
      list.length > 1 ? h("span", {class: "ms-aside-nav"},
        h("button", {class: "icon-btn quiet", type: "button", "aria-label": "Página anterior", disabled: !k, onclick: () => { P.pageK = k - 1; msAsideSwap(l, p); }}, icon("back", 16)),
        h("button", {class: "icon-btn quiet", type: "button", "aria-label": "Próxima página", disabled: k === list.length - 1, onclick: () => { P.pageK = k + 1; msAsideSwap(l, p); }}, icon("chevron", 16))) : null));
}
function msAsideSwap(l, p) { const old = document.querySelector("#menschenRoot .ms-aside"), neu = msBookAside(l, p); if (old && neu) old.replaceWith(neu); }

/* Leitor da apostila: Kursbuch e Arbeitsbuch, folhear, ampliar e tocar os áudios da lição com a página aberta. */
const msBookUi = {l: null, side: "kb", n: 1, zoom: false, track: ""};
function msBookOpen(l, side, n) {
  if (!msHasPages()) { toast("As páginas do livro não estão neste computador.", "info"); return; }
  msStop(); stopAudio();
  Object.assign(msBookUi, {l, side, n, zoom: false, track: ""});
  let dlg = $("msBookDlg");
  if (!dlg) {
    dlg = h("dialog", {id: "msBookDlg", class: "ms-book", "aria-label": "Página do livro"});
    document.body.append(dlg);
    dlg.addEventListener("close", () => { const a = dlg.querySelector("audio"); if (a) a.pause(); fill(dlg); });
    dlg.addEventListener("keydown", e => {
      if (e.target.closest("select, audio, input")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); msBookTurn(-1); } else if (e.key === "ArrowRight") { e.preventDefault(); msBookTurn(1); }
    });
  }
  msBookDraw();
  if (!dlg.open) dlg.showModal();
}
function msBookTurn(d) {
  const b = msBookKey(msBookUi.l, msBookUi.side), n = msBookUi.n + d;
  if (msPageId(b, n)) { msBookUi.n = n; msBookPage(); }
}
function msBookDraw() {
  const dlg = $("msBookDlg"), u = msBookUi, l = u.l;
  const sideBtn = (side, label) => h("button", {type: "button", "aria-pressed": String(u.side === side), onclick: () => { if (u.side === side) return; u.side = side; u.n = l[side][0]; msBookPage(); }}, label);
  const tracks = msTracks(l), audio = h("audio", {controls: true, preload: "none", hidden: true});
  const pick = tracks.length ? h("select", {"aria-label": "Áudio da lição", onchange: e => { u.track = e.target.value; audio.hidden = !u.track; audio.pause(); if (u.track) { audio.src = "menschen/audio/" + u.track; audio.play().catch(() => {}); } }},
    h("option", {value: ""}, "Tocar um áudio da lição"), ...tracks.map(t => h("option", {value: t.id}, (t.id.startsWith("kb") ? "Kursbuch " : "Arbeitsbuch ") + msTrackNo(t.id) + " · " + t.label))) : null;
  fill(dlg, h("div", {class: "ms-book-bar"},
    h("div", {class: "segmented ms-book-side", role: "group", "aria-label": "Livro"}, sideBtn("kb", "Kursbuch"), sideBtn("ab", "Arbeitsbuch")),
    h("div", {class: "ms-book-turn"}, h("button", {class: "icon-btn quiet", type: "button", "aria-label": "Página anterior", onclick: () => msBookTurn(-1)}, icon("back", 18)),
      h("b", {id: "msBookNo", "aria-live": "polite"}), h("button", {class: "icon-btn quiet", type: "button", "aria-label": "Próxima página", onclick: () => msBookTurn(1)}, icon("chevron", 18))),
    h("div", {class: "ms-book-audio"}, pick, audio),
    h("button", {id: "msBookZoom", class: "small", type: "button", onclick: () => { u.zoom = !u.zoom; msBookPage(); }}, "Ampliar"),
    h("button", {class: "icon-btn quiet", type: "button", "aria-label": "Fechar", title: "Fechar (Esc)", onclick: () => dlg.close()}, "×")),
  h("div", {id: "msBookPage", class: "ms-book-page"}));
  msBookPage();
}
function msBookPage() {
  const u = msBookUi, box = $("msBookPage"), name = u.side === "kb" ? "Kursbuch" : "Arbeitsbuch";
  if (!box) return;
  const img = msPageImg(msPageId(msBookKey(u.l, u.side), u.n), name + ", página " + u.n);
  img.addEventListener("click", () => { u.zoom = !u.zoom; msBookPage(); });
  img.addEventListener("error", () => fill(box, h("p", {class: "muted", text: "Não encontrei a imagem desta página."})));
  box.classList.toggle("zoom", u.zoom);
  fill(box, img);
  box.scrollTo(0, 0);
  $("msBookNo").textContent = "p. " + u.n;
  $("msBookZoom").textContent = u.zoom ? "Página inteira" : "Ampliar";
  document.querySelectorAll("#msBookDlg .ms-book-side button").forEach((b, k) => b.setAttribute("aria-pressed", String((k === 0) === (u.side === "kb"))));
}

// ---------- 2) O caderno ----------
function sanitizeMsCad(src) {
  const out = {};
  for (const [k, v] of Object.entries(src || {})) if (/^\d{1,2}-[a-z0-9]{1,20}$/.test(k) && Number.isFinite(Number(v)) && Number(v) !== 0) out[k] = Number(v);
  return out;
}
/* Vale a marca mais recente (negativa = desmarcado naquele momento). */
function mergeMsCad(a, b) {
  const out = sanitizeMsCad(a);
  for (const [k, v] of Object.entries(sanitizeMsCad(b))) if (!out[k] || Math.abs(v) > Math.abs(out[k])) out[k] = v;
  return out;
}
function msCadDone(n, id) { return (msState().cad || {})[msPassoKey(n, id)] > 0; }
function msCadToggle(n, id) {
  const st = msState(), key = msPassoKey(n, id);
  st.cad = st.cad || {};
  st.cad[key] = st.cad[key] > 0 ? -Date.now() : Date.now();
  saveProgress();
}
function msCadLabel(l, p) {
  const b = msPassoBook(l, p);
  if (!b.ab.length) return "";
  return (b.ub.length ? (b.ub.length === 1 ? "Übung " : "Übungen ") + msSpan(b.ub) + (b.training ? " e Training" : "") : b.training ? "Training" : "exercícios") + ", p. " + msSpan(b.ab);
}
function msCadNode(l, p) {
  const label = msCadLabel(l, p);
  if (!label) return null;
  const on = msCadDone(l.n, p.id), first = msPassoBook(l, p).ab[0];
  return h("div", {class: "ms-cad" + (on ? " done" : "")},
    h("div", null, h("b", {text: "Agora no caderno"}), h("p", {text: "Arbeitsbuch: " + label}),
      h("p", {class: "muted small-text", text: "Escrever à mão o que você acabou de aprender. As dúvidas, leve para a aula."})),
    h("div", {class: "row"}, msHasPages() ? h("button", {class: "small", type: "button", onclick: () => msBookOpen(l, "ab", first)}, iconText("book", "Abrir a página")) : null,
      h("button", {class: "small" + (on ? " tonal" : " quiet"), type: "button", "aria-pressed": String(on), onclick: () => { msCadToggle(l.n, p.id); msRenderPasso(); }}, iconText("check", on ? "Feito" : "Marcar como feito"))));
}

// ---------- 3) Contar ----------
/* Palavras de apoio: as do passo que aparecem na cena (até 6; substantivos e verbos antes). */
function msTellWords(p, d) {
  const text = d.sents.filter(s => !s.cue).map(s => s.t).join(" ");
  const hit = (p.palavras || []).filter(w => msWordCore(w[0]).length > 2 && msWordRegex(w[0]).test(text));
  const rank = w => /^(der|die|das)\s/.test(w[0]) ? 0 : /(en|ern|eln)$/.test(msWordCore(w[0])) ? 1 : 2;
  return hit.map((w, k) => [w, k]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).slice(0, 6).map(x => x[0]);
}
function msTellView(d) {
  const P = menschen.passo, l = msLessonData(P.n), p = l.passos.find(x => x.id === P.id), r = P.tell, words = msTellWords(p, d);
  const check = async () => {
    if (P.busy || P.tell || P.clip) return;
    const typed = ($("msInput").value || "").trim();
    if (!typed) { $("msInput").focus(); return; }
    const run = P.checkRun = {};
    P.busy = true; msRenderPasso(); msKeep(typed);
    const lt = await ltCheck(typed);
    if (menschen.passo !== P || run !== P.checkRun) return;
    P.busy = false;
    P.tell = {typed, used: words.filter(w => msWordRegex(w[0]).test(typed)).map(w => w[0]), lt: (lt || []).filter(m => m.cat !== "STYLE"), ltOn: lt !== null};
    msRenderPasso(); msKeep(typed);
  };
  const sents = r ? r.typed.split(/(?<=[.!?…])\s+|\n+/).filter(s => s.trim()).length : 0;
  const row = msInputRow(check, {res: r, big: true, noGiveUp: true, placeholder: "Es geht um …"});
  if (r) row[0].value = r.typed;
  return h("div", {class: "ms-card-stage ms-tell" + msStageIn("tell" + menschen.track.id)},
    h("p", {class: "aula-pt", text: "Conte a cena para alguém que não ouviu: quem está lá, o que acontece e como termina."}),
    h("p", {class: "muted small-text", text: "Três ou quatro frases simples já valem. Fale ou escreva."}),
    h("details", {class: "ms-tell-help"}, h("summary", {text: "Lembrar o que acontece"}), h("p", {text: p.sobre})),
    words.length ? h("div", {class: "ms-tell-words"}, h("p", {class: "label", text: "Palavras da cena para usar"}), h("ul", null, ...words.map(w =>
      h("li", {class: r && r.used.includes(w[0]) ? "on" : ""}, h("b", {lang: "de", text: w[0]}), h("span", {text: w[2]}))))) : null,
    ...row,
    r ? h("div", {class: "aula-result"},
      h("p", {class: "aula-status", text: plural(sents, "frase", "frases") + (words.length ? ", com " + r.used.length + " de " + words.length + " palavras da cena" : "")}),
      !r.ltOn ? h("p", {class: "muted small-text", text: "O corretor não respondeu agora."}) : r.lt.length ? [h("p", {class: "label", text: "O corretor encontrou"}), ltList(r.typed, r.lt)]
        : h("p", {class: "small-text", text: "O corretor não achou erros de gramática."}),
      h("p", {class: "muted small-text", text: "O app confere palavras e gramática. Se a história está certa, compare com o áudio."}),
      h("div", {class: "row"}, h("button", {class: "small", type: "button", onclick: () => { P.tell = null; msRenderPasso(); msKeep(r.typed); $("msInput").focus(); }}, "Melhorar o texto"),
        h("button", {class: "small", type: "button", onclick: () => msPlayFrom(msFirst(d))}, iconText("volume", "Ouvir a cena de novo")))) : null);
}
/* O caminho do áudio: o botão verde leva à próxima etapa; pular fica ao lado. */
function msOuvirFoot() {
  const foot = $("msOuvirFoot"), P = menschen.passo, t = menschen.track;
  if (!foot || !P || !t) return;
  const l = msLessonData(P.n), p = l.passos.find(x => x.id === P.id), modes = msModes(t).map(m => m[0]), k = modes.indexOf(menschen.mode);
  const scene = t.uso === "cena", nextMode = scene && k >= 0 ? modes[k + 1] : null;
  const at = p.faixas.findIndex(f => f[0] === t.id), other = p.faixas[at + 1];
  const go = {ler: "Agora leia o texto", denovo: "Ouvir de novo, sem o texto", repetir: "Repetir frase por frase", contar: "Contar com as suas palavras"};
  // Na escuta, o verde do rodapé só acende depois da cena inteira: antes, o botão principal é “Ouvir a cena”.
  const ready = !["ouvir", "denovo"].includes(menschen.mode) || !!menschen.heard;
  const forward = nextMode ? h("button", {class: "ms-next-mode" + (ready && menschen.mode !== "repetir" ? " primary" : ""), type: "button", onclick: () => msSetMode(nextMode)}, go[nextMode])
    : other ? h("button", {class: "ms-next-mode primary", type: "button", onclick: () => { msStop(); P.faixa = other[0]; P.tell = null; msRenderPasso(); window.scrollTo({top: 0}); }}, "Próximo áudio: " + msFaixaLabel(l, other[0], other[1])) : null;
  const next = msNextButton(null, !forward);
  if (forward) next.classList.add("quiet");
  fill(foot, forward, next);
}

// ---------- 4) Revisão do curso ----------
/* Frases do áudio para o ditado da revisão: das cenas dos passos que voltam hoje, com 3 a 9 palavras, as seguintes a cada volta. */
function msEscutaPick(sents, turn, max = 2) {
  const ok = sents.map((s, i) => [s, i]).filter(([s]) => !s.cue && s.pt && msSpeakerLabel(s.q) !== null && (n => n >= 3 && n <= 9)(s.t.split(/\s+/).length)).map(x => x[1]);
  if (!ok.length) return [];
  const step = Math.max(1, Math.floor(ok.length / max));
  return [...new Set(Array.from({length: Math.min(max, ok.length)}, (x, k) => ok[(turn + k * step) % ok.length]))];
}
function msEscutaTracks(mix) {
  if (!mix || !menschen.info) return [];
  return mix.groups.filter(g => g.rev.app).map(g => ({g, f: (g.p.faixas || []).find(([id, uso]) => (uso || "cena") === "cena" && (menschen.info.tracks || {})[id])})).filter(x => x.f).slice(0, 2);
}
async function msOpenCombo() {
  const due = msDueWords().slice(0, 12), mix = msMixBuild(), items = [];
  if (!due.length && !mix) { toast("Nada para revisar agora.", "info"); return; }
  for (const {g, f} of msEscutaTracks(mix)) {
    const d = await msLoadTrack(f[0]);
    if (!d.error) for (const i of msEscutaPick(d.sents, g.rev.n)) items.push({id: f[0], s: d.sents[i], from: "Lektion " + g.l.n + " · " + g.p.titulo});
  }
  if (currentView !== "menschen" || menschen.passo) return;
  msStop();
  Object.assign(menschen, {track: null, data: null});
  const phases = [due.length ? "palavras" : null, items.length ? "escuta" : null, mix ? "mix" : null, "fim"].filter(Boolean);
  menschen.passo = {n: menschen.view || msCurrent(), combo: true, mix, phases, i: 0, res: null, busy: false, clip: null, words: {ok: 0, n: 0},
    drill: due.length ? msNewDrill(due) : null, escuta: {items, k: 0}};
  if (ltAvailable()) ltCheck("Hallo.");
  renderMenschen();
  window.scrollTo({top: 0});
}
function msSlice(it, slow = false) {
  msStop(); stopAudio();
  const a = menschen.slice = new Audio("menschen/audio/" + it.id), end = it.s.e / 1000 + .25;
  a.currentTime = Math.max(0, it.s.s / 1000 - .15);
  a.playbackRate = slow ? .75 : 1;
  a.addEventListener("timeupdate", () => { if (a.currentTime >= end) a.pause(); });
  a.play().catch(msPlayErr);
}
function msPhEscuta() {
  const P = menschen.passo, E = P.escuta, it = E.items[E.k];
  const input = h("textarea", {id: "msInput", class: "ms-input", lang: "de", rows: "2", spellcheck: "false", autocomplete: "off", placeholder: "Escreva o que ouviu"});
  const keys = umlautRow(input), result = h("div"), row = h("div", {class: "row"});
  const next = () => { if (E.k + 1 >= E.items.length) return msNext(); E.k++; msRenderPasso(); msSlice(E.items[E.k]); $("msInput").focus(); };
  const check = () => {
    const typed = input.value.trim();
    if (!typed) { input.focus(); return; }
    input.readOnly = true; keys.hidden = true; row.hidden = true;
    renderDiktatDiff(result, it.s.t, typed);
    result.append(h("p", {class: "ms-pt-line", text: it.s.pt}), h("div", {class: "row"},
      h("button", {class: "primary", type: "button", onclick: next}, E.k + 1 < E.items.length ? "Próxima" : "Continuar", h("kbd", null, "Enter")),
      h("button", {class: "small", type: "button", onclick: () => msSlice(it)}, iconText("volume", "Ouvir de novo"))));
  };
  input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); input.readOnly ? next() : check(); } });
  row.append(h("button", {class: "primary", type: "button", onclick: check}, "Conferir", h("kbd", null, "Enter")), h("button", {class: "quiet small", type: "button", onclick: next}, "Pular"));
  return h("div", {class: "aula-step ms-card-stage ms-escuta" + msStageIn("esc" + E.k)}, msCounter("Áudio", E.k + 1, E.items.length),
    h("p", {class: "aula-pt", text: "Ouça e escreva a frase em alemão."}),
    h("p", {class: "muted small-text", text: "De uma cena que você já ouviu: " + it.from}),
    h("div", {class: "row"}, h("button", {class: "ms-hear", type: "button", onclick: () => msSlice(it)}, ...iconText("volume", "Ouvir a frase")),
      h("button", {class: "quiet small", type: "button", onclick: () => msSlice(it, true)}, iconText("slow", "Devagar"))),
    input, keys, row, result);
}
function msComboEnd() {
  const P = menschen.passo, w = P.words;
  const line = w.n ? h("p", null, "Palavras: ", h("b", {text: w.ok + " de " + w.n}), " de primeira") : null;
  if (P.mix) { const el = msMixEnd(); if (line) el.querySelector("h3").after(line); return el; }
  return h("div", {class: "aula-step aula-end"}, h("h3", {text: "Revisão feita"}), line,
    h("div", {class: "row"}, h("button", {class: "primary", type: "button", onclick: () => msClosePasso()}, "Voltar à lição")));
}
function msComboPanel() {
  const words = Math.min(12, msDueWords().length), mix = msMixBuild();
  if (!words && !mix) return null;
  const heard = msEscutaTracks(mix).length > 0;
  const parts = [words ? plural(words, "palavra", "palavras") : "", heard ? "trechos do áudio" : "", mix ? plural(mix.items.length, "frase", "frases") : ""].filter(Boolean);
  return h("section", {class: "panel ms-review ms-combo" + (mix ? " ms-mix-panel" : "")},
    h("div", null, h("h3", {text: "Revisão do curso"}),
      h("p", {text: "Hoje: " + parts.join(", ").replace(/, ([^,]*)$/, " e $1") + "."}),
      h("p", {class: "muted small-text", text: "Volta o que você já estudou, misturado e sem dizer a regra. É isso que fixa."})),
    h("button", {type: "button", class: "tonal", onclick: msOpenCombo}, iconText("repeat", "Revisar agora")));
}

// ---------- 5) Resumo da lição ----------
function msFolha(l) {
  const st = msState().words, rows = l.passos.filter(p => p.regra && p.regra.aula && p.regra.aula.bolso);
  const seen = new Set(), hard = [];
  for (const p of l.passos) for (const w of p.palavras || []) if (!seen.has(w[0])) { seen.add(w[0]); if (st[w[0]] && st[w[0]].w > 0) hard.push([w, st[w[0]].w]); }
  hard.sort((a, b) => b[1] - a[1]);
  if (!rows.length) return null;
  return h("details", {class: "panel ms-folha"}, h("summary", null, h("b", {text: "Resumo da lição"}), h("span", {class: "muted small-text", text: "As regras de cada passo, para ler antes da aula"})),
    hard.length ? h("section", null, h("h4", {text: "Palavras que mais escapam"}), msWordList(hard.slice(0, 8).map(x => x[0]))) : null,
    ...rows.map(p => h("section", null, h("h4", null, h("span", {text: p.titulo}),
      h("button", {class: "quiet small", type: "button", onclick: () => msOpenPasso(l.n, p.id, msPhasesOf(p).indexOf("regra"))}, "Ver a explicação")),
      h("ul", null, ...p.regra.aula.bolso.map(x => h("li", null, ...fichaMark(x)))))));
}

// ---------- Onde você parou ----------
const MS_AT_KEY = "satzbausteine.ms.at";
function msRemember(P) {
  if (!P || !P.id) return;
  const all = safeRead(MS_AT_KEY, {}) || {}, key = msPassoKey(P.n, P.id);
  if (P.phases[P.i] === "fim" || !P.i) delete all[key]; else all[key] = P.phases[P.i];
  safeWrite(MS_AT_KEY, all);
}
function msStoppedAt(n, p) { const ph = (safeRead(MS_AT_KEY, {}) || {})[msPassoKey(n, p.id)], k = ph ? msPhasesOf(p).indexOf(ph) : -1; return k > 0 ? {k, label: MS_PHASES[ph]} : null; }
