"use strict";
/* Trilha de gramática (21/12/2026, pedido do usuário): todos os tópicos em ordem, do mais básico ao B2, no ritmo do prazo
   do BLITZ. A etapa 3 do BLITZ (blitz-gramatica.cjs) abre a aula daqui e recebe de volta o tempo e os tópicos do dia.
   A trilha só ordena e sugere: qualquer tópico continua aberto em “Todos os tópicos”.
   Dados em progress.practice.gram: path = {tópico: {at, skip?}}, ms = {dia: tempo de aula}. */
const TRILHA_ORDEM = [
  // A1: verbo e substantivo, depois casos simples, preposições e passado.
  "praesens", "genero", "sie", "v2", "konnektoren", "vokalwechsel", "plural", "akkusativ", "negacao", "janeindoch", "possessiv",
  "modal", "trennbar", "uhrzeit", "praeteritum", "man", "dativ", "praepdat", "praepakk", "wfragen", "richtung", "praep", "perspron",
  "imperativ", "perfekt", "falsos", "komparativ", "adjektiv", "konjunktiv",
  // A2
  "nebensatz", "zeitpraep", "reflexiv", "verbpaare", "partikeln", "demonstr", "indirekt", "deshalb", "zweiobjekt", "wortbildung",
  "daworter", "alswenn", "umzu", "relativ", "doppelkonj", "genitiv", "passiv",
  // B1
  "praetall", "plusquam", "temporal", "zuinf", "obwohl", "konj2irreal", "futur", "werden3", "lassen", "ohnezu", "indem", "ndekl",
  "adjsubst", "passiv2", "konj2verg",
  // B2
  "genpraep", "konnektb2", "passivers", "konj1", "vermutung", "partizip", "nominal", "fvg"];
const TRILHA_PRAZO = {end: "2027-01-26", reserve: 5}, TRILHA_TICK = 5 * 60000, TRILHA_DEPOIS = 2;
const trilha = {blitz: false, tick: 0, mix: false, revisto: ""};

function trilhaIds() { return [...new Set([...TRILHA_ORDEM, ...GRAMMAR_BY_ID.keys()])].filter(id => GRAMMAR_BY_ID.has(id)); }
function sanitizeTrilha(src, out) {
  for (const [id, x] of Object.entries((src && src.path) || {})) {
    const at = Number(x && x.at);
    if (/^[a-z][a-z0-9]{1,19}$/.test(id) && at > 0) (out.path || (out.path = {}))[id] = Object.assign({at}, x.skip === true ? {skip: true} : {});
  }
  for (const [day, ms] of Object.entries((src && src.ms) || {}).sort().slice(-60)) {
    if (/^\d{4}-\d\d-\d\d$/.test(day) && Number(ms) > 0) (out.ms || (out.ms = {}))[day] = Math.min(864e5, Math.round(Number(ms)));
  }
  if (src && src.satz) { const s = sanitizeSatz(src.satz); if (Object.keys(s.i).length) out.satz = s; }
  return out;
}
/* Aula feita vence “já sei”; entre iguais, vale a primeira vez. O tempo do dia não soma: a mesma aula pode vir dos dois lados. */
function mergeTrilha(a, b, out) {
  const x = sanitizeTrilha(a, {}), y = sanitizeTrilha(b, {});
  for (const [id, r] of [...Object.entries(x.path || {}), ...Object.entries(y.path || {})]) {
    const p = out.path || (out.path = {}), old = p[id];
    if (!old || (old.skip && !r.skip) || (!!old.skip === !!r.skip && r.at < old.at)) p[id] = r;
  }
  for (const [day, ms] of [...Object.entries(x.ms || {}), ...Object.entries(y.ms || {})]) {
    const m = out.ms || (out.ms = {});
    m[day] = Math.max(m[day] || 0, ms);
  }
  if (x.satz || y.satz) out.satz = mergeSatz(x.satz, y.satz);
  return out;
}
/* Meta do dia: o que faltava no começo de hoje dividido pelos dias até o prazo (menos a reserva de revisão).
   Os feitos hoje entram na conta, então a meta não muda no meio do dia. Prazo vencido: 2 por dia. */
function trilhaPlano(now = Date.now()) {
  const path = gramData().path || {}, ids = trilhaIds(), today = dateKey(new Date(now));
  const left = ids.filter(id => !path[id]);
  const hoje = ids.filter(id => path[id] && !path[id].skip && dateKey(new Date(path[id].at)) === today).length;
  const {end, reserve} = (typeof intensiveLocal !== "undefined" && intensiveLocal && intensiveLocal.prazo) || TRILHA_PRAZO;
  const days = Math.round((Date.parse(end) - Date.parse(today)) / 864e5) + 1 - reserve, start = left.length + hoje;
  const goal = days > 0 ? Math.ceil(start / days) : Math.min(TRILHA_DEPOIS, start);
  const last = new Date(now);
  last.setDate(last.getDate() + days - 1);
  return {total: ids.length, done: ids.length - left.length, left: left.length, hoje, goal, next: left[0] || null, fim: days > 0 ? dateKey(last) : null};
}
function trilhaData(key) { return key ? key.slice(8) + "/" + key.slice(5, 7) : ""; }
/* Tópicos da trilha que venceram na revisão espaçada ou ficaram fracos. */
function trilhaRevisar(now = Date.now()) {
  const path = gramData().path || {};
  return trilhaIds().filter(id => path[id]).map(id => ({id, s: gramStat(id), due: gramReviewDue(id, now)}))
    .filter(x => x.s && x.s.n >= 5 && x.due).sort((a, b) => a.s.pct - b.s.pct || b.due - a.due).map(x => x.id);
}
/* A etapa do BLITZ começa por eles, uma vez por dia: antes, um tópico errado só voltava se ele fosse procurar. */
function trilhaPorRever(now = Date.now()) { return trilha.revisto === dateKey(new Date(now)) ? [] : trilhaRevisar(now); }
/* Exercícios rápidos que treinam mesmo a regra: a forma que muda ou, nos tópicos de ordem, montar a frase. */
function trilhaRapidos(id) { return [...exItems("type", id, 4), ...(EX_ORDER_TOPICS.includes(id) ? exItems("build", id, 4) : [])]; }
function trilhaRevisao() {
  const items = [], used = new Set(), ids = trilhaRevisar().slice(0, 4);
  // O mais fraco não tem exercício rápido que sirva (gênero, por exemplo): volta a aula dele.
  if (ids.length && !trilhaRapidos(ids[0]).length) { trilha.revisto = dateKey(); trilhaAula(ids[0]); return true; }
  for (const id of ids) {
    let n = 0;
    for (const it of trilhaRapidos(id)) if (n < 2 && !used.has(it.card.id)) { used.add(it.card.id); items.push(it); n++; }
  }
  if (!items.length) return false;
  trilha.revisto = dateKey();
  trilhaTempo();
  exBegin("mix", null, items, "Revisão da trilha", 1);
  trilha.mix = true;
  return true;
}

// ---------- Tempo de aula (vai para a etapa do BLITZ e para a meta de minutos da Hoje) ----------
function trilhaTempo(stop = false) {
  const now = Date.now(), d = gramData(), day = dateKey();
  if (trilha.tick) { const ms = d.ms || (d.ms = {}); ms[day] = (ms[day] || 0) + Math.min(TRILHA_TICK, Math.max(0, now - trilha.tick)); }
  trilha.tick = stop ? 0 : now;
}
function trilhaMsHoje() { return (gramData().ms || {})[dateKey()] || 0; }
/* Aula concluída, de qualquer porta (trilha, erro da conversa, lista): conta uma vez. */
function trilhaFeita(id) {
  const d = gramData(), p = d.path || (d.path = {});
  if (p[id] && !p[id].skip) return;
  p[id] = {at: Date.now()};
  progress.days[dateKey()] = (progress.days[dateKey()] || 0) + 1;
  saveProgress();
  if (typeof cloudSyncSoon === "function") cloudSyncSoon();
}
function trilhaPular(id) {
  const d = gramData();
  (d.path || (d.path = {}))[id] = {at: Date.now(), skip: true};
  saveProgress(); renderGrammar();
  toast("Tópico pulado. Ele continua aberto na lista.", "info");
}
function trilhaAula(id) { startAula(id, "Trilha de gramática"); }

// ---------- BLITZ ----------
/* O que a etapa 3 do BLITZ mostra. Só números e o título público do tópico. */
function trilhaBlitz() {
  if ((aula.id || satz.on) && currentView === "grammar") trilhaTempo(true);
  const p = trilhaPlano(), id = trilhaAberta() ? aula.id : p.next;
  return {day: dateKey(), sec: Math.round(trilhaMsHoje() / 1000), total: p.total, done: p.done, today: p.hoje, goal: p.goal, open: trilhaAberta(),
    next: id ? {title: GRAMMAR_BY_ID.get(id).title, level: gramLevelOf(id)} : null, review: trilhaPorRever().length, satz: satzAtual().title};
}
function trilhaAberta() { return !!aula.id && aula.i < aula.steps.length; }
/* Chamado pelo BLITZ: retoma a aula interrompida ou começa a próxima. */
function trilhaAbrir() {
  const open = trilhaAberta();
  showView("grammar");
  trilha.blitz = true;
  if (open) {
    $("grammarList").hidden = $("grammarTrain").hidden = true;
    $("grammarDetail").hidden = false;
    renderAula(); return;
  }
  const p = trilhaPlano();
  if (trilhaPorRever().length && trilhaRevisao()) return;
  if (p.next) trilhaAula(p.next);
  else if (trilhaRevisar().length) trilhaRevisao();
}
function trilhaVoltar() {
  stopAudio();
  if (typeof gbStop === "function") gbStop();
  saveProgress();
  trilha.blitz = false;
  intensiveOpen();
}
function trilhaBlitzButton(primary = false) {
  return intensiveLocal ? h("button", {class: primary ? "primary" : "quiet small", type: "button", onclick: trilhaVoltar}, "Voltar ao BLITZ") : null;
}

// ---------- Tela ----------
/* O cartão do alto da Gramática. Devolve null quando a trilha acabou (aí vale a Aula de hoje de antes). */
function trilhaHero(picks, infos = []) {
  const p = trilhaPlano();
  if (!p.next) return null;
  const t = GRAMMAR_BY_ID.get(p.next), bar = h("i"), rev = trilhaRevisar().length;
  setWidth(bar, p.done / p.total * 100);
  const alt = picks.filter(x => x.id !== p.next).slice(0, 2);
  return [h("div", {class: "aula-hero trilha-hero"},
      h("p", {class: "label", text: "Próxima aula · " + (p.done + 1) + " de " + p.total + " · " + gramLevelOf(p.next)}),
      h("h2", {class: "aula-title", text: t.title}),
      h("p", {class: "muted", text: t.short}),
      h("div", {class: "trilha-bar", "aria-hidden": "true"}, bar),
      h("p", {class: "aula-why", text: (p.hoje >= p.goal ? "Meta de hoje cumprida: " + plural(p.hoje, "tópico", "tópicos") : "Hoje: " + p.hoje + " de " + p.goal) + (p.fim ? " · para fechar a trilha até " + trilhaData(p.fim) : "")}),
      h("div", {class: "row"},
        h("button", {class: "primary", type: "button", onclick: () => trilhaAula(p.next)}, iconText("play", p.hoje >= p.goal ? "Adiantar mais um" : "Começar a aula")),
        rev ? h("button", {class: "small", type: "button", onclick: trilhaRevisao}, "Revisar " + plural(rev, "tópico", "tópicos")) : null,
        h("button", {class: "quiet small", type: "button", onclick: () => trilhaPular(p.next)}, "Já sei este"),
        h("button", {class: "quiet small", type: "button", onclick: renderGrammarTables}, "Tabelas de consulta"),
        trilha.blitz ? trilhaBlitzButton() : null)),
    alt.length ? h("details", {class: "trilha-outros", open: alt.some(x => infos.some(info => info.t.id === x.id && info.errs))}, h("summary", {text: "Outras sugestões"}),
      h("div", {class: "aula-alt"}, ...alt.map(x => h("button", {class: "chip", type: "button", title: x.why, onclick: () => startAula(x.id, x.why)}, GRAMMAR_BY_ID.get(x.id).title)))) : null];
}
/* A ordem inteira, recolhida, no fim da lista. */
function trilhaLista() {
  const path = gramData().path || {}, ids = trilhaIds(), next = ids.find(id => !path[id]);
  // A lista fechada só precisa da contagem. Monte os botões uma vez ao abrir.
  const list = h("details", {class: "gram-family trilha-lista"},
    h("summary", null, h("b", {text: "A trilha em ordem"}), h("span", {class: "muted small-text", text: ids.filter(id => path[id]).length + " de " + ids.length})));
  list.addEventListener("toggle", function populate() {
    if (!list.open) return;
    list.removeEventListener("toggle", populate);
    const rows = [];
    let level = "";
    ids.forEach((id, k) => {
      const l = gramLevelOf(id), t = GRAMMAR_BY_ID.get(id), x = path[id];
      if (l !== level) { level = l; rows.push(h("p", {class: "label trilha-level", text: l})); }
      rows.push(h("button", {class: "gram-row" + (id === next ? " trilha-now" : ""), type: "button", onclick: () => trilhaAula(id)},
        h("span", {class: "gram-row-main"}, h("b", {text: (k + 1) + ". " + t.title})),
        h("span", {class: "gram-row-side"}, h("span", {class: "muted small-text", text: x ? (x.skip ? "Já sabia" : "Aula feita") : id === next ? "Próximo" : ""}))));
    });
    list.append(h("div", {class: "gram-rows"}, ...rows));
  });
  return list;
}
/* Botões do fim da aula. */
function trilhaFim(id) {
  const p = trilhaPlano(), ok = p.hoje >= p.goal, back = trilhaBlitzButton(ok && trilha.blitz);
  if (!p.next) return null;
  const go = h("button", {class: ok && trilha.blitz ? "small" : "primary", type: "button", onclick: () => trilhaAula(p.next)}, (ok ? "Adiantar mais um: " : "Próximo da trilha: ") + GRAMMAR_BY_ID.get(p.next).title);
  return {text: "Trilha: " + p.done + " de " + p.total + " · hoje " + p.hoje + " de " + p.goal + (ok ? ". Meta do dia cumprida." : "."), buttons: [...(ok && trilha.blitz ? [back, go] : [go, back]), h("button", {type: "button", onclick: () => satzbauAbrir()}, "Satzbau falado")]};
}
