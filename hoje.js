"use strict";
/* Tela Hoje: anel da meta do dia, roteiro (cartões → leitura → diário), sequência da semana, trilha até a Approbation e escrita.
   Tudo é calculado por regra a partir do progresso; nada aqui grava dados. */
const HOJE_NAME = "Luiz";
const HOJE_READ_MIN = 10, HOJE_DIARY_MIN = 3;
const hoje = {seenIncomplete: false, routeDone: null, last: null};
const SVG_NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
}

function hojeReadMs(day = dateKey()) {
  const r = (progress.practice || {}).reading, d = r && r.days && r.days[day];
  return Number(d && d.ms) || 0;
}
function hojeDiaryDone(day = dateKey()) {
  return typeof escritaTexts === "function" && escritaTexts().some(t => t.kind === "diario" && t.ref === "diario|" + day);
}
/* Roteiro do dia. No plantão e no pós-plantão a leitura fica opcional; o diário (3 min) vale todo dia. */
function hojeRoute(load) {
  const total = load.dueProd + load.dueListen + load.fresh;
  const stats = (progress.dayStats || {})[dateKey()] || {}, rest = load.plan.type === "plantao" || load.plan.type === "pos";
  const readMin = Math.floor(hojeReadMs() / 60000), diary = hojeDiaryDone();
  const cardsMin = total ? Math.max(1, Math.ceil(total * averageSeconds() / 60)) : 0;
  const doneMin = Math.round((stats.ms || 0) / 60000);
  // Palavras guardadas nos livros: só aparece quando há vencidas ou quando já revisou hoje (~10 s por palavra).
  const bw = typeof bwInfo === "function" ? bwInfo() : null, bwRun = bw ? Math.min(bw.due, BW_RUN_MAX) : 0, bwMin = bwRun ? Math.max(1, Math.ceil(bwRun * 10 / 60)) : 0;
  const words = bw && (bw.due || bw.today) ? [{id: "bookwords", title: "Palavras dos livros", done: !bw.due, optional: rest, min: bwMin,
    meta: bw.due ? plural(bw.due, "palavra para revisar", "palavras para revisar") : plural(bw.today, "revisada hoje", "revisadas hoje"),
    time: bw.due ? "~" + bwMin + " min" : ""}] : [];
  const intensive=intensiveRoute(load,rest);
  const first=!resumeInfo() && !rest && intensiveToday()?.due && !load.dueProd && !load.dueListen;
  return profPlan([
    ...(first?intensive:[]),
    {id: "cards", title: "Cartões", done: !total, min: cardsMin,
      meta: total ? plural(load.dueProd + load.dueListen, "revisão", "revisões") + " e " + plural(load.fresh, "nova", "novas") : stats.reviews ? plural(stats.reviews, "avaliação", "avaliações") + " hoje" : "Nada pendente",
      time: total ? "~" + cardsMin + " min" : doneMin ? doneMin + " min" : ""},
    ...(first?[]:intensive),
    ...words,
    {id: "reading", title: "Leitura com áudio", done: readMin >= HOJE_READ_MIN, optional: rest, min: Math.max(0, HOJE_READ_MIN - readMin),
      meta: rest && !readMin ? "Opcional hoje" : readMin ? readMin + " de " + HOJE_READ_MIN + " min" : HOJE_READ_MIN + " min de livro",
      progress: Math.min(1, readMin / HOJE_READ_MIN), time: readMin >= HOJE_READ_MIN ? readMin + " min" : HOJE_READ_MIN - readMin + " min"},
    {id: "diary", title: "Diário", done: diary, min: diary ? 0 : HOJE_DIARY_MIN,
      meta: "3 frases", time: HOJE_DIARY_MIN + " min"}
  ],load);
}
function hojeNext(items) { if(intensiveToday()?.rest||items.some(x=>x.stopped)) return null; return items.find(i => !i.done && !i.optional) || null; }
/* Minutos feitos hoje (treino + leitura + diário) e a meta: o tempo escolhido, ou o que o roteiro pede. */
function hojeUsedMs() {
  const day = dateKey(), stats = progress.dayStats?.[day];
  const tries = progress.practice?.gram?.tries || [];
  const practiceMs = tries.reduce((n,t) => n + (t.ms && dateKey(new Date(t.at)) === day ? t.ms : 0),0);
  return (Number(stats?.ms) || 0) + hojeReadMs(day) + (hojeDiaryDone(day) ? HOJE_DIARY_MIN*60000 : 0) + profTodayLog().filter(x=>x.kind==="simulado").reduce((s,x)=>s+x.ms,0) + practiceMs + (intensiveToday()?.days[day]?.ms||0)
    + Math.max(0, trilhaMsHoje() - (intensiveToday()?.days[day]?.gram||0)); // aula de gramática que o BLITZ ainda não recebeu
}
function hojeMinutes(load, items) {
  const done = Math.round(hojeUsedMs()/60000);
  const left = items.filter(i => !i.done && !i.optional).reduce((s, i) => s + i.min, 0);
  return {done, goal: load.budget || Math.max(10, done + left), complete: !left && !items.some(x=>x.stopped)};
}
function hojeSoEscuta(load) { return load.dueListen > 0 && !load.dueProd && !load.fresh; }
function hojeGo(id,item) {
  if(item?.action||item?.block)return profGo(item);
  if (id==="intensive") return intensiveOpen();
  if (id === "cards") { $(hojeSoEscuta(todayLoad()) && !resumeInfo() ? "homeListening" : "homeProduction").click(); return; }
  if (id === "reading") { navGo("reading"); return; }
  if (id === "bookwords") { reading.pendingReview = true; navGo("reading"); return; }
  if (id === "diary") { Object.assign(escrita, {view: "editor", spec: escritaDiarySpec()}); navGo("escrita"); }
}

/* O anel enche a partir do valor anterior (na primeira vez, do zero) e o número conta até o valor novo.
   O svg é criado uma vez e só o traço muda: redesenhar a tela não reinicia a animação; sem mudança, nada se mexe. */
function hojeRing(box, m) {
  const r = 54, c = 2 * Math.PI * r, pct = m.complete ? 1 : Math.min(1, m.goal ? m.done / m.goal : 0);
  const prev = Number(box.dataset.pct || 0), prevDone = Number(box.dataset.done || 0), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dash = p => (c * p).toFixed(1) + " " + c.toFixed(1);
  let svg = box.querySelector("svg"), bar = svg && svg.querySelector(".ring-bar");
  if (!bar) {
    svg = svgEl("svg", {viewBox: "0 0 132 132", width: 132, height: 132, "aria-hidden": "true"});
    bar = svgEl("circle", {cx: 66, cy: 66, r, class: "ring-bar", "stroke-dasharray": dash(still ? pct : prev), transform: "rotate(-90 66 66)"});
    svg.append(svgEl("circle", {cx: 66, cy: 66, r, class: "ring-track"}), bar);
  }
  bar.classList.toggle("empty", pct === 0 && prev === 0);
  // Ponta luminosa no fim do arco (como no Apple Fitness), só com o anel andando e a meta aberta.
  // A ponta gira num grupo (mesma curva e tempo do traço), então acompanha o arco em vez de cortar pelo meio.
  let tipG = svg.querySelector(".ring-tip-g");
  if (!tipG) { tipG = svgEl("g", {class: "ring-tip-g"}); tipG.append(svgEl("circle", {cx: 66, cy: 66 - r, r: 4.2, class: "ring-tip"})); svg.append(tipG); }
  const tipTurn = deg => tipG.style.setProperty("transform", "rotate(" + deg.toFixed(2) + "deg)");
  if (still || !tipG.dataset.on) tipTurn((still ? pct : prev) * 360);
  if (!still) requestAnimationFrame(() => requestAnimationFrame(() => tipTurn(pct * 360)));
  tipG.dataset.on = "1";
  tipG.firstChild.classList.toggle("on", pct > .03 && !m.complete);
  const num = h("b", {text: still ? m.done : prevDone});
  const center = h("div", {class: "ring-center"}, m.complete ? icon("check", 34) : num, h("span", {text: m.complete ? "meta cumprida" : "de " + m.goal + " min"}));
  if (svg.parentNode === box) box.querySelector(".ring-center").replaceWith(center);
  else fill(box, svg, center);
  box.dataset.pct = pct;
  box.dataset.done = m.done;
  if (still) bar.setAttribute("stroke-dasharray", dash(pct));
  else {
    if (pct !== prev || !box.dataset.drawn) requestAnimationFrame(() => requestAnimationFrame(() => { bar.setAttribute("stroke-dasharray", dash(pct)); if (pct > 0) bar.classList.remove("empty"); }));
    box.dataset.drawn = "1";
    if (!m.complete && m.done !== prevDone) {
      const t0 = performance.now(), from = prevDone, to = m.done;
      const step = now => { const k = Math.min(1, (now - t0) / 700), e = 1 - Math.pow(1 - k, 3); num.textContent = Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }
  }
  box.classList.toggle("complete", m.complete);
  box.setAttribute("aria-label", m.complete ? "Meta de hoje cumprida" : m.done + " de " + m.goal + " minutos de estudo hoje");
}
/* Anel pequeno da meta do dia ao lado de “Hoje” no menu (e no ícone da aba, no celular). */
function navRing(m) {
  const btn = document.querySelector('.nav-hub[data-hub="hoje"]');
  if (!btn) return;
  let ring = $("navRing");
  if (!ring) {
    ring = svgEl("svg", {id: "navRing", class: "nav-ring", viewBox: "0 0 20 20", "aria-hidden": "true"});
    ring.append(svgEl("circle", {cx: 10, cy: 10, r: 7.5, class: "t"}), svgEl("circle", {cx: 10, cy: 10, r: 7.5, class: "b", transform: "rotate(-90 10 10)"}));
    btn.append(ring);
  }
  const c = 2 * Math.PI * 7.5, pct = m.complete ? 1 : Math.min(1, m.goal ? m.done / m.goal : 0);
  ring.querySelector(".b").setAttribute("stroke-dasharray", (c * pct).toFixed(1) + " " + c.toFixed(1));
  ring.classList.toggle("done", !!m.complete);
  ring.classList.toggle("zero", pct === 0);
  btn.title = "Hoje · " + (m.complete ? "meta cumprida" : m.done + " de " + m.goal + " min");
}
/* Puro (testado): onde fica a ponta do arco (o anel começa no alto e anda no sentido do relógio). */
function hojeRingTip(pct, cx = 66, cy = 66, r = 54) {
  const a = -Math.PI / 2 + Math.max(0, Math.min(1, pct)) * 2 * Math.PI;
  return {x: cx + r * Math.cos(a), y: cy + r * Math.sin(a)};
}
/* Coroa de 12 traços finos que se abrem e somem em 900 ms em volta do anel (nada com “reduzir movimento”). */
function hojeCrown(ring) {
  if (!ring || reducedMotion()) return;
  const old = ring.querySelector(".ring-crown");
  if (old) old.remove();
  const svg = svgEl("svg", {class: "ring-crown", viewBox: "0 0 160 160", "aria-hidden": "true"});
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    svg.append(svgEl("line", {x1: (80 + 62 * c).toFixed(1), y1: (80 + 62 * s).toFixed(1), x2: (80 + 74 * c).toFixed(1), y2: (80 + 74 * s).toFixed(1)}));
  }
  ring.append(svg);
  setTimeout(() => svg.remove(), 1000);
}
function hojeCelebrate() {
  const ring = $("heroRing");
  ring.classList.remove("celebrate");
  void ring.offsetWidth;
  ring.classList.add("celebrate");
  hojeCrown(ring);
  setTimeout(() => ring.classList.remove("celebrate"), 1600);
  toast("Meta de hoje cumprida. Até amanhã!", "success");
  uiSound("meta");
}
function hojeRouteList(items, next) {
  const before = hoje.routeDone, now = new Set(items.filter(it => it.done).map(it => it.id));
  hoje.routeDone = now;
  const fresh = before && !items.some(x=>x.stopped) ? [...now].filter(id => !before.has(id)) : [];
  if (fresh.length && navigator.vibrate) navigator.vibrate(15);
  if (fresh.length && typeof uiSound === "function") uiSound("stamp");
  fill($("homeRoute"), items.map(it => {
    let bar = null;
    if (!it.done && it.progress > 0) { const fillEl = h("i"); setWidth(fillEl, it.progress * 100); bar = h("span", {class: "route-bar"}, fillEl); }
    return h("li", {class: "route-item" + (it.done ? " done" : it === next ? " now" : "") + (fresh.includes(it.id) ? " just-done" : "") + (it.optional && !it.done ? " optional" : "")},
      h("button", {class: "route-btn", type: "button", onclick: () => hojeGo(it.id,it)},
        h("span", {class: "route-mark"}, it.done ? icon("check", 14) : null),
        h("span", {class: "route-text"}, h("b", {text: it.title}),
          h("span", {class: "route-meta"}, it.de ? h("i", {lang: "de", class: "route-de", text: it.de}) : it.meta), bar),
        h("span", {class: "route-time", text: it.done ? "" : it.time})));
  }));
}

/* Semana de segunda a domingo: estudou, hoje, plantão/pós (não quebra a sequência), futuro ou dia perdido. */
function hojeWeek() {
  const today = dateKey(), base = new Date(today + "T12:00:00");
  base.setDate(base.getDate() - (base.getDay() + 6) % 7);
  return ["S", "T", "Q", "Q", "S", "S", "D"].map((label, i) => {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const k = dateKey(d), type = dayType(k), studied = intensiveCount(k) > 0;
    const st = studied ? "ok" : k === today ? "today" : type === "plantao" || type === "pos" ? "rest" : k > today ? "future" : "miss";
    return {label, st, title: d.toLocaleDateString("pt-BR", {weekday: "long", day: "numeric"}) + ": " + {ok: "estudou", today: "hoje", rest: SHIFT_LABELS[type].toLowerCase(), future: "ainda não chegou", miss: "sem estudo"}[st]};
  });
}
/* Puro (testado): caminho suave (pontos médios) da curva da Escrita, a área embaixo e o último ponto. */
function hojeSparkPath(values, w = 200, hgt = 40) {
  const max = Math.max(...values), min = Math.min(...values), span = max - min || 1;
  const pts = values.map((v, i) => ({x: values.length === 1 ? w / 2 : i / (values.length - 1) * w, y: 5 + (1 - (v - min) / span) * (hgt - 10)}));
  const f = n => n.toFixed(1);
  let d = "M" + f(pts[0].x) + " " + f(pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) d += " Q" + f(pts[i].x) + " " + f(pts[i].y) + " " + f((pts[i].x + pts[i + 1].x) / 2) + " " + f((pts[i].y + pts[i + 1].y) / 2);
  if (pts.length > 1) d += " L" + f(pts[pts.length - 1].x) + " " + f(pts[pts.length - 1].y);
  const last = pts[pts.length - 1];
  return {line: d, area: d + " L" + f(last.x) + " " + hgt + " L" + f(pts[0].x) + " " + hgt + " Z", last};
}
let hojeSparkN = 0;
function hojeSpark(values) {
  const w = 200, hgt = 40, p = hojeSparkPath(values, w, hgt), id = "sparkFill" + (++hojeSparkN);
  const svg = svgEl("svg", {class: "spark", viewBox: "0 0 " + w + " " + hgt, preserveAspectRatio: "none", "aria-hidden": "true"});
  const defs = svgEl("defs"), grad = svgEl("linearGradient", {id, x1: 0, y1: 0, x2: 0, y2: 1});
  grad.append(svgEl("stop", {offset: "0", class: "spark-stop-a"}), svgEl("stop", {offset: "1", class: "spark-stop-b"}));
  defs.append(grad);
  svg.append(defs, svgEl("path", {d: p.area, class: "spark-area", fill: "url(#" + id + ")"}), svgEl("path", {d: p.line, class: "spark-line", "vector-effect": "non-scaling-stroke"}));
  // O ponto do valor mais recente fica fora do svg esticado (senão vira elipse): um span posicionado em %.
  const dot = h("span", {class: "spark-dot", "aria-hidden": "true"});
  dot.style.setProperty("--x", (p.last.x / w * 100).toFixed(2) + "%");
  dot.style.setProperty("--y", (p.last.y / hgt * 100).toFixed(2) + "%");
  return h("div", {class: "spark-wrap"}, svg, dot);
}
/* Puro (testado): a linha de leitura rápida de um nível da trilha. */
function hojeTrailDetail(level, s) {
  const name = (HOME_LEVELS.find(x => x[0] === level) || [level, ""])[1];
  if (!s || !s.total) return level + " " + name + ": ainda sem frases liberadas";
  const training = Math.max(0, s.total - s.unseen - s.learned);
  return level + " " + name + ": " + s.learned.toLocaleString("pt-BR") + " de " + s.total.toLocaleString("pt-BR") + " frases com nota Difícil ou melhor · "
    + training.toLocaleString("pt-BR") + " em treino" + (s.unseen ? " · " + s.unseen.toLocaleString("pt-BR") + " ainda não vistas" : "");
}
const hojeTrailState = {open: null};
function hojeTile(iconName, label, value, unit, extra, sub, tone) {
  return h("section", {class: "tile" + (tone ? " " + tone : "")},
    h("div", {class: "tile-head"}, icon(iconName, 17), h("span", {text: label})),
    h("p", {class: "tile-value"}, h("b", {text: value}), unit ? h("span", {text: unit}) : null),
    extra, sub ? h("small", {text: sub}) : null);
}
function hojeTiles() {
  const st = streak(), best = bestStreak();
  const week = h("div", {class: "week"}, hojeWeek().map(d => h("span", {class: "wk wk-" + d.st, title: d.title},
    h("i", null, d.st === "ok" ? icon("check", 12) : d.st === "rest" ? "P" : null), h("small", {text: d.label}))));
  const lv = levelSummary(), li = LEVELS.indexOf(lv.level), plan = planSettings();
  // Trilha clicável: tocar num nível mostra a leitura rápida dele embaixo (o atual vem aberto; tocar de novo fecha).
  const stats = levelStats(), open = hojeTrailState.open == null ? lv.level : hojeTrailState.open;
  const detail = h("p", {class: "trail-detail", "aria-live": "polite"});
  const show = l => { hojeTrailState.open = l; detail.hidden = !l; detail.textContent = l ? hojeTrailDetail(l, stats[l]) : "";
    for (const b of trailBox.querySelectorAll(".trail-step")) b.setAttribute("aria-pressed", String(b.dataset.level === l)); };
  const trailBox = h("div", {class: "trail"}, LEVELS.map((l, i) => {
    const seg = h("span", {class: "trail-seg"}, h("i"));
    setWidth(seg.firstChild, i < li ? 100 : i === li ? lv.pct : 0);
    return h("button", {type: "button", class: "trail-step" + (i < li ? " past" : i === li ? " now" : ""), dataset: {level: l}, "aria-pressed": "false",
      onclick: () => show(hojeTrailState.open === l ? "" : l)}, seg, h("small", {text: l === "B2" ? "B2 · FSP" : l}));
  }));
  const trail = h("div", {class: "trail-box"}, trailBox, detail);
  show(open);
  const b2 = daysUntil(plan.b2), move = daysUntil(plan.move);
  const learned = cards.filter(studied).length, acc = accuracy30();
  const es = typeof escritaStats === "function" ? escritaStats() : null;
  return [
    hojeTile("flame", "Sequência", String(st), st === 1 ? "dia" : "dias", week, best > st ? "Recorde: " + best + " dias. Plantão não quebra a sequência." : "Plantão não quebra a sequência.", "warm"),
    hojeTile("target", "Rumo à Approbation", lv.level, lv.pct + "% · Difícil ou melhor", trail,
      (b2 > 0 ? "B2 em " + formatDate(plan.b2, {month: "long", year: "numeric"}) : "Meta do B2 no Meu plano") + (move > 0 ? ", mudança em " + move.toLocaleString("pt-BR") + " dias." : ".")),
    hojeTile("book", "Praticadas", learned.toLocaleString("pt-BR"), learned === 1 ? "frase" : "frases", null,
      acc.pct == null ? "Sem avaliações nos últimos 30 dias" : acc.pct + "% de acerto em 30 dias (" + plural(acc.reviews, "avaliação", "avaliações") + ")"),
    hojeTile("pen", "Escrita", es && es.count ? String(es.issues) : "—", es && es.count ? (es.issues === 1 ? "apontamento" : "apontamentos") : "",
      null, es && es.count ? "Em " + plural(es.words, "palavra", "palavras") + " · " + plural(es.count, "texto corrigido", "textos corrigidos") : "Escreva o diário de hoje para começar.")
  ];
}

/* “Agora há pouco”: depois de um treino (até 2 h, no mesmo dia), a Hoje diz o que foi feito antes do próximo passo.
   No plantão, com tempo escolhido, diz também que a sugestão já cabe nesse tempo. */
function hojeLastLine(load, next, resume) {
  let el = $("heroLast");
  if (!el) {
    el = h("p", {id: "heroLast", class: "hero-last", "aria-live": "polite"});
    $("heroNext").parentNode.prepend(el);
  }
  const l = hoje.last, fresh = l && l.day === dateKey() && Date.now() - l.at < 2 * 3600e3 && (l.reviews || l.fresh);
  el.hidden = !fresh;
  if (fresh) fill(el, icon("check", 14), sessionDoneText(l.reviews, l.fresh) + " em " + Math.max(1, Math.round(l.secs / 60)) + " min.");
  const note = $("heroEta");
  if (!resume && load.budget && next && next.id === "cards" && (load.plan.type === "plantao" || load.plan.type === "pos"))
    note.textContent = "Cabe nos " + load.budget + " min que você tem hoje: as revisões mais urgentes primeiro.";
}
/* Monta a tela Hoje (chamado pelo renderHome do app.js, que cuida do resto: calendário, previsão, avisos). */
/* Recado de um conhecido (pessoas.js): embaixo do roteiro, sem competir com o botão principal. Só onde há conversa. */
function hojeNoteLine() {
  let el = $("homeNote");
  if (!el) { el = h("div", {id: "homeNote", class: "home-note"}); $("homeBaixo").append(el); }
  const note = typeof pessoaPendingNote === "function" && typeof convAvailable === "function" && convAvailable() ? pessoaPendingNote() : null;
  if (note) fill(el, pessoaNoteNode(note)); else el.replaceChildren();
  el.hidden = !note;
}
/* Minutos de um dia qualquer: treino, leitura, diário e BLITZ (o de hoje usa a conta completa, a mesma do anel). */
function hojeDiaMin(day) {
  if (day === dateKey()) return Math.round(hojeUsedMs() / 60000);
  const ms = (Number(progress.dayStats?.[day]?.ms) || 0) + hojeReadMs(day) + (hojeDiaryDone(day) ? HOJE_DIARY_MIN * 60000 : 0)
    + (Number(intensiveLocal?.days?.[day]?.ms) || 0) + (Number(progress.practice?.gram?.ms?.[day]) || 0) * (intensiveLocal?.days?.[day]?.gram ? 0 : 1);
  return Math.round(ms / 60000);
}
/* Puro (testado): a altura da casa de cada dia, em unidades do desenho. A mais alta é o dia mais longo (no mínimo 60 min na escala). */
function hojeCasas(mins) {
  const top = Math.max(60, ...mins);
  return mins.map(m => m > 0 ? Math.round(18 + Math.min(1, m / top) * 34) : 0);
}
/* Puro (testado): 0 min, 45 min, 2 h, 1 h 05. */
function hojeTempo(min) { return min < 60 ? min + " min" : Math.floor(min / 60) + " h" + (min % 60 ? " " + String(min % 60).padStart(2, "0") : ""); }
/* Sua semana: cada dia de estudo ergue uma casa na sua rua, mais alta quanto mais tempo. */
function hojeSemana() {
  const today = dateKey(), base = new Date(today + "T12:00:00");
  base.setDate(base.getDate() - (base.getDay() + 6) % 7);
  const info = hojeWeek(), days = info.map((d, i) => { const x = new Date(base); x.setDate(base.getDate() + i); return dateKey(x); });
  const mins = days.map(k => k > today ? 0 : hojeDiaMin(k)).map((m, i) => m || (info[i].st === "ok" ? 1 : 0)), tall = hojeCasas(mins), st = streak();
  const total = mins.reduce((a, b) => a + b, 0), sig = JSON.stringify([days[0], mins, info.map(d => d.st), st]);
  const box = $("homeWeek");
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  const kinds = "fldfldf", r = paisagemSorte(19);
  fill(box, h("div", {class: "hw-head"}, h("h2", {text: "Sua semana"}), h("p", null, h("b", {text: hojeTempo(total)}), st > 0 ? h("span", {class: "hw-fogo"}, icon("flame", 16), plural(st, "dia seguido", "dias seguidos")) : null)),
    h("ol", {class: "hw-rua"}, info.map((d, i) => {
      const lote = h("span", {class: "hw-casa", "aria-hidden": "true"});
      if (tall[i]) {
        const alto = tall[i] + 42; // paredes + telhado
        lote.innerHTML = '<svg viewBox="0 0 60 ' + alto + '" height="' + alto + '">' + paisagemCasa(8, alto, 44, tall[i], kinds[i], i % 5 + 1, r, i % 3 === 0) + "</svg>";
      }
      return h("li", {class: "hw-dia hw-" + (days[i] === today ? "hoje" : d.st), title: d.title},
        h("span", {class: "hw-min", text: mins[i] ? hojeTempo(mins[i]) : d.st === "rest" ? "plantão" : ""}), lote, h("small", {text: ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"][i]}));
    })));
  box.querySelectorAll(".p-jan").forEach(j => j.classList.add("on"));
}
/* Contagem para a viagem: a data é a do plano do BLITZ (prefs.end). */
function hojeTrip() {
  const el = $("homeTrip"), end = intensiveLocal && intensiveLocal.prazo && intensiveLocal.prazo.end, n = end ? daysUntil(end) : 0;
  el.hidden = !(n > 0);
  if (n > 0) fill(el, h("b", {text: String(n)}), n === 1 ? " dia para a Alemanha" : " dias para a Alemanha");
}
function renderHoje(load) {
  const items = hojeRoute(load), next = hojeNext(items), m = hojeMinutes(load, items);
  const total = load.dueProd + load.dueListen + load.fresh, now = new Date(), hour = now.getHours(), type = load.plan.type;
  const date = now.toLocaleDateString("pt-BR", {weekday: "long", day: "numeric", month: "long"});
  $("homeGreeting").textContent = date.charAt(0).toUpperCase() + date.slice(1) + (type === "plantao" ? ", dia de plantão" : type === "pos" ? ", pós-plantão" : type === "folga" ? ", dia de folga" : "");
  $("homeHeadline").textContent = (hour < 5 ? "Boa noite" : hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite") + ", " + HOJE_NAME + ".";
  $("homeSub").textContent = !next ? "Tudo feito por hoje. Bom descanso!" : "";
  $("homeSub").hidden = !!next;
  // O anel mora no alto do roteiro; a cena mostra o caminho.
  const routeHead = $("homeMin").closest(".hero-route-head");
  if ($("heroRing").parentNode !== routeHead) routeHead.prepend($("heroRing"));
  $("homeMin").textContent = m.complete ? m.done + " min, meta cumprida" : m.done + " de " + m.goal + " min";
  $("homeRoute").classList.toggle("muitas", items.length > 6);
  hojeRing($("heroRing"), m);
  navRing(m);
  // Comemora só quando a meta fecha durante o uso (abrir o app com ela já cumprida não conta).
  if (!m.complete) hoje.seenIncomplete = true;
  else if (hoje.seenIncomplete) { hoje.seenIncomplete = false; hojeCelebrate(); }
  if (typeof paisagemHoje === "function") paisagemHoje(items);
  hojeTrip();
  hojeRouteList(items, resumeInfo() && !intensiveToday()?.rest ? items.find(i=>i.id==="cards") : next);
  $("heroNext").textContent = !next ? "Tudo feito por hoje"
    : next.id === "cards" ? (total === 1 ? "1 cartão para hoje" : total + " cartões para hoje")
    : next.id === "reading" ? "Leitura com áudio, mais " + next.min + " min"
    : next.id === "bookwords" ? "Palavras dos livros: " + next.meta
    : "Diário: 3 frases sobre o seu dia";
  $("heroDue").textContent = load.dueProd;
  $("heroNew").textContent = load.fresh;
  $("heroListen").textContent = load.dueListen;
  document.querySelector("#hero .hero-split").hidden = true; // o detalhe fica no roteiro
  $("heroEta").textContent = next?.id === "reading" ? "Ouça e leia o livro, frase por frase." : next?.id === "bookwords" ? "Diga o que cada palavra significa." : next?.id === "diary" ? "Conte em alemão, do seu jeito. A correção vem depois."
    : hojeSoEscuta(load) ? "Ouça a frase antes de abrir a resposta." : total ? "Leia a situação e responda em alemão."
    : next ? "Cartões em dia." : restrictedToday(load.plan) ? "Nada mais para hoje. Descanse." : "Se quiser mais: um molde, uma cena ou frases novas.";
  const cardsNext = next && next.id === "cards";
  const nextBtn = $("homeNext");
  nextBtn.hidden = !next || cardsNext;
  if (next && !cardsNext) { fill(nextBtn, icon("play", 16), next.id === "reading" ? "Continuar a leitura" : next.id === "bookwords" ? "Revisar as palavras · " + next.time : "Escrever o diário"); nextBtn.onclick = () => hojeGo(next.id,next); }
  $("homeProduction").classList.toggle("primary", !!cardsNext);
  // O botão diz a tarefa (revisar / aprender) e o tempo; o modo (produção) fica na linha de baixo.
  const mins = Math.max(1, Math.ceil((load.dueProd + load.fresh) * averageSeconds() / 60));
  $("homeProduction").textContent = load.dueProd ? "Começar revisão · ~" + mins + " min" : load.fresh ? "Aprender frases · ~" + mins + " min" : "Estudar mais novas";
  // Treino encerrado no meio: a porta principal é continuar de onde parou.
  const resume = typeof resumeInfo === "function" ? resumeInfo() : null;
  if (resume) {
    fill($("homeProduction"), icon("play", 16), "Continuar treino");
    $("homeProduction").classList.add("primary");
    $("homeProduction").hidden = false;
    nextBtn.hidden = true;
    $("heroNext").textContent = "Treino pausado";
    $("heroEta").textContent = resume.queue.length === 1 ? "Falta 1 cartão." : "Faltam " + resume.queue.length + " cartões.";
  }
  hojeLastLine(load, next, resume);
  hojeNoteLine();
  hojeSemana();
  motorHome(load, !!resume);
  $("homeListening").textContent = load.dueListen ? "Treinar escuta (" + load.dueListen + ")" : "Treinar escuta";
  const onlyListening = !resume && hojeSoEscuta(load);
  $("homeListening").hidden = !load.dueListen;
  $("homeListening").classList.toggle("primary", onlyListening);
  $("homeProduction").hidden = onlyListening;
  if (onlyListening) $("homeProduction").classList.remove("primary");
  $("hero").classList.toggle("done", !next);
  const b=intensiveToday();
  if (intensiveLocal || intensiveItems().length) {
    let tools=$("intensiveTools");
    if(!tools){
      tools=h("div",{class:"row",id:"intensiveTools"});
      $("motorOpen").after(tools);
    }
    fill(tools, intensiveLocal?h("button",{class:"quiet small",onclick:()=>intensiveOpen(true)},"Catálogo conjunto"):null,
      intensiveItems().length?h("button",{class:"quiet small",onclick:intensiveDrill},"Produção rápida"):null);
    if(!resume && !cardsNext) {
      $("homeProduction").hidden=true;
      $("homeListening").hidden=true;
    }
    if(b?.rest){
      $("heroNext").textContent="Descanso de hoje";
      $("heroEta").textContent="Seu progresso está salvo. Você pode retomar pelo roteiro.";
      $("homeSub").hidden=true;
      $("homeProduction").hidden=$("homeListening").hidden=nextBtn.hidden=true;
    } else if(!resume && next?.id==="intensive"){
      $("heroNext").textContent=next.title;
      $("heroEta").textContent=next.meta;
      fill(nextBtn,icon("play",16),"Continuar · "+next.time);
    } else if(b?.fatigue && !resume) $("heroEta").textContent="As últimas respostas levaram mais tempo e tiveram erros. Que tal uma pausa?";
  } else $("intensiveTools")?.remove();
  profHome(items,next,resume);
  fill($("homeMetrics"), hojeTiles());
}
