"use strict";
/* Busca do app inteiro (21/12/2026, Claude): Ctrl+K ou o campo na barra de cima. Uma lista só com telas, próximo passo, gramática,
   pessoas, temas de conversa, cenas, lições, livros e frases. Só navega: não grava progresso.
   Abre e responde na hora (nada de animação ao andar com o teclado). */
const busca = {index: null, frases: null, rows: [], at: 0};
const BUSCA_RECENTES = "satzbausteine.buscaRecentes";

function buscaTelas() {
  const svg = v => { const s = document.querySelector('.nav button[data-view="' + v + '"] svg'); return s ? s.cloneNode(true) : icon("chevron", 18); };
  const out = [{id: "v-home", grupo: "Ir para", t: "Hoje", s: "Roteiro do dia", ico: () => svg("home"), go: () => navGo("home")}];
  for (const hub of HUBS) for (const v of hubViews(hub.id)) if (HUB_ROWS[v]) out.push({id: "v-" + v, grupo: "Ir para", t: HUB_ROWS[v][0], s: HUB_ROWS[v][1], ico: () => svg(v), go: () => navGo(v)});
  out.push({id: "v-comp", grupo: "Ir para", t: "Minhas competências", s: HUB_ROWS.competencias[1], ico: () => icon("target", 18), go: compOpen});
  if (intensiveLocal) out.push({id: "v-blitz", grupo: "Ir para", t: "BLITZ", s: "Rotina intensiva", ico: () => icon("flame", 18), go: () => intensiveOpen()});
  out.push({id: "a-tema", grupo: "Ir para", t: "Trocar o tema", s: "Claro, escuro ou automático", ico: () => icon("sun", 18), go: () => $("themeToggle").click()});
  return out;
}
function buscaConversa(topic) {
  showView("conversa");
  // Conversa aberta não é descartada: só volta a ela.
  if (typeof conv !== "undefined" && conv.topic && !conv.finished) { toast("Termine a conversa aberta para começar outra."); return; }
  openConversaTopic(topic);
}
function buscaMontar() {
  const out = buscaTelas();
  for (const t of GRAMATICA) out.push({id: "g-" + t.id, grupo: "Gramática", t: t.title, s: t.short || "", ico: () => icon("notebook", 18), go: () => { showView("grammar"); renderGrammarTopic(t.id); }});
  if (convAvailable()) {
    for (const p of CONV_PESSOAS) out.push({id: "p-" + p.id, grupo: "Conversar", t: p.name, s: "Conversar com " + p.name, ico: () => icon("user", 18), go: () => buscaConversa(pessoaTopic(p))});
    for (const t of CONV_TOPICS) out.push({id: "c-" + t.id, grupo: "Conversar", t: t.pt, s: t.de || "", de: true, ico: () => icon("chat", 18), go: () => buscaConversa(t)});
  }
  for (const s of SCENES) out.push({id: "s-" + s.id, grupo: "Cenas", t: s.title, s: s.setting, ico: () => icon("users", 18), go: () => { showView("scenes"); openScene(s.id, false); }});
  if (hubViews("ler").includes("menschen") && typeof MENSCHEN_LICOES !== "undefined")
    MENSCHEN_LICOES.forEach((l, i) => { const n = l.n || i + 1; out.push({id: "m-" + n, grupo: "Menschen", t: "Lição " + n + (l.tema ? ": " + l.tema : ""), s: "Aula guiada do curso", ico: () => icon("book", 18), go: () => { menschen.view = n; showView("menschen"); }}); });
  for (const [id, m] of Object.entries(readingState().meta || {})) out.push({id: "l-" + id, grupo: "Livros", t: m.t, s: "Continuar de onde parou", de: true, ico: () => icon("library", 18), go: () => sidebarOpenBook(id)});
  for (const x of out) { x.kt = normalizeSearch(x.t); x.ks = normalizeSearch(x.s + " " + x.grupo); }
  return out;
}
/* Puro (testado): nota de um item para as palavras digitadas; 0 = fora. Título vale mais que a descrição, começo mais que meio. */
function buscaNota(item, words) {
  let n = 0;
  for (const w of words) {
    const a = item.kt.indexOf(w);
    if (a === 0) n += 12; else if (a > 0 && /[\s(“"/-]/.test(item.kt[a - 1])) n += 8; else if (a > 0) n += 4;
    else { const b = item.ks.indexOf(w); if (b < 0) return 0; n += b === 0 || /\s/.test(item.ks[b - 1]) ? 2 : .5; }
  }
  return n + (item.kt === words.join(" ") ? 10 : 0) + (item.grupo === "Ir para" ? 1.5 : 0) - Math.min(1, item.kt.length / 200);
}
function buscaFrases(words) {
  if (!busca.frases || busca.frases.src !== cards) busca.frases = {src: cards, list: cards.filter(c => !isHiddenCard(c)).map(c => [normalizeSearch(c.frase + " " + c.traducao), c])};
  const out = [];
  for (const [k, c] of busca.frases.list) {
    if (!words.every(w => k.includes(w))) continue;
    out.push({id: "f-" + c.id, grupo: "Frases", t: c.frase, s: c.traducao, fala: true, ico: () => icon("volume", 18), go: () => { $("searchCards").value = c.frase; catalogPage = 0; showView("catalog"); }});
    if (out.length === 5) break;
  }
  return out;
}
function buscaRecentes() { try { return JSON.parse(localStorage.getItem(BUSCA_RECENTES)) || []; } catch (e) { return []; } }
function buscaResultados(q) {
  const words = normalizeSearch(q.trim()).split(/\s+/).filter(Boolean), all = busca.index;
  if (!words.length) {
    const rows = [], next = hojeNext(hojeRoute(todayLoad()));
    if (next) rows.push({id: "x-next", grupo: "Próximo passo", t: next.title, s: next.time || "", ico: () => icon("play", 18), go: () => hojeGo(next.id, next)});
    const rec = buscaRecentes().map(id => all.find(x => x.id === id)).filter(Boolean).slice(0, 4);
    rows.push(...rec.map(x => ({...x, grupo: "Recentes"})));
    return rows.concat(all.filter(x => x.grupo === "Ir para" && !rec.some(r => r.id === x.id)).slice(0, 9 - rec.length));
  }
  const hits = all.map(x => [buscaNota(x, words), x]).filter(a => a[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, 12).map(a => a[1]);
  // Agrupa sem perder a ordem de importância: o grupo do melhor resultado vem primeiro.
  const groups = [...new Set(hits.map(x => x.grupo))];
  return groups.flatMap(g => hits.filter(x => x.grupo === g)).concat(words.join("").length > 2 ? buscaFrases(words) : []);
}
function buscaPick(i) {
  busca.at = Math.max(0, Math.min(busca.rows.length - 1, i));
  const list = $("buscaLista");
  list.querySelectorAll(".bs-row").forEach((r, k) => { r.setAttribute("aria-selected", String(k === busca.at)); if (k === busca.at) { r.scrollIntoView({block: "nearest"}); $("buscaCampo").setAttribute("aria-activedescendant", r.id); } });
}
function buscaDesenhar() {
  busca.rows = buscaResultados($("buscaCampo").value);
  const nodes = []; let g = "";
  busca.rows.forEach((x, i) => {
    if (x.grupo !== g) { g = x.grupo; nodes.push(h("p", {class: "bs-grupo", role: "presentation", text: g})); }
    nodes.push(h("div", {class: "bs-row", role: "option", id: "bs-" + i, "aria-selected": "false", onclick: () => buscaIr(x), onpointermove: () => { if (busca.at !== i) buscaPick(i); }},
      h("span", {class: "bs-ico"}, x.ico()), h("span", {class: "bs-txt"}, h("b", x.de || x.fala ? {text: x.t, lang: x.fala || x.grupo === "Livros" ? "de" : null} : {text: x.t}), h("small", {text: x.s})),
      h("kbd", {class: "bs-enter", "aria-hidden": "true", text: "Enter"})));
  });
  fill($("buscaLista"), ...(nodes.length ? nodes : [h("p", {class: "bs-vazio", text: "Nada com esse nome. Tente uma palavra em alemão ou em português."})]));
  $("buscaLista").scrollTop = 0;
  buscaPick(0);
}
function buscaIr(x) {
  if (!x) return;
  $("busca").close();
  if (!/^[xf]-/.test(x.id)) try { localStorage.setItem(BUSCA_RECENTES, JSON.stringify([x.id, ...buscaRecentes().filter(i => i !== x.id)].slice(0, 6))); } catch (e) { /* sem armazenamento */ }
  x.go();
}
function buscaAbrir() {
  if (!cards.length || document.body.classList.contains("inBlitz")) return;
  let d = $("busca");
  if (!d) {
    d = h("dialog", {id: "busca", class: "busca", "aria-label": "Buscar no Satz"},
      h("div", {class: "bs-topo"}, icon("search", 20), h("input", {id: "buscaCampo", type: "text", role: "combobox", "aria-expanded": "true", "aria-controls": "buscaLista", "aria-label": "Buscar", placeholder: "Buscar tela, tema, pessoa, frase…", autocomplete: "off", spellcheck: "false", oninput: buscaDesenhar}), h("kbd", {text: "Esc"})),
      h("div", {id: "buscaLista", class: "bs-lista", role: "listbox", "aria-label": "Resultados"}));
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
    d.addEventListener("keydown", e => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = busca.rows.length; if (n) buscaPick((busca.at + (e.key === "ArrowDown" ? 1 : n - 1)) % n); }
      else if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); buscaIr(busca.rows[busca.at]); }
    });
    document.body.append(d);
  }
  if (d.open) { d.close(); return; }
  document.querySelectorAll("dialog[open]").forEach(x => x.close());
  busca.index = buscaMontar();
  d.showModal();
  $("buscaCampo").value = "";
  buscaDesenhar();
  $("buscaCampo").focus();
}
function initBusca() {
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") { e.preventDefault(); e.stopPropagation(); buscaAbrir(); }
  }, true);
  $("buscaBtn").addEventListener("click", buscaAbrir);
}
