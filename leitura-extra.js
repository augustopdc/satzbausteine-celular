"use strict";
/* Leitura (extras): dificuldade do capítulo/livro, diário de leitura com meta semanal e o ciclo ouvir → ler → ouvir.
   Carregado depois de leitura.js e leitura-pratica.js; usa o estado de app.js só quando chamado. */

// ---------- Dificuldade (cobertura lexical) ----------
/* Faixas pela proporção de palavras corridas conhecidas (Hu & Nation, 2000: ~98% para ler com folga; ~95% é o mínimo razoável). */
const RD_DIFF = [
  [.98, "Fácil para você", "dá para ler solto, quase sem consultar"],
  [.95, "Bom desafio", "o ponto ideal: com o áudio e uma consulta aqui e ali"],
  [.90, "Difícil", "use o áudio, a tradução e o vocabulário do capítulo"],
  [0, "Muito difícil", "melhor ouvir com a tradução ou deixar para depois"]];
function rdDiffLabel(cov) { return RD_DIFF.find(([min]) => cov >= min) || RD_DIFF[RD_DIFF.length - 1]; }
const rdTokens = text => [...String(text).matchAll(/\p{L}+/gu)].map(m => normWord(m[0])).filter(Boolean);
/* Formas que o app ensina até o nível seguinte ao seu, e as que você já estudou (frases do catálogo e próprias). */
function rdKnownForms() {
  const lvl = LEVELS.indexOf(typeof currentLevel === "function" ? currentLevel() || "A1" : "A1");
  const key = lvl + "|" + cards.length + "|" + Object.keys(progress.cards).length;
  if (reading.formsKey === key) return reading.forms;
  const level = new Set(), mine = new Set();
  for (const c of cards) {
    const forms = rdTokens(c.frase), own = studied(c);
    if (own) forms.forEach(f => mine.add(f));
    if (own || isMine(c) || LEVELS.indexOf(tag(c, "Niveau")) <= lvl + 1) forms.forEach(f => level.add(f));
  }
  reading.forms = {level, mine};
  reading.formsKey = key;
  return reading.forms;
}
/* Cobertura de um conjunto de frases: nomes próprios (pelo dicionário do livro) contam como conhecidos. */
function rdCoverage(sentences, forms, names = new Set()) {
  let total = 0, lvl = 0, own = 0;
  for (const s of sentences) for (const t of rdTokens(s.text || s)) {
    total++;
    const known = names.has(t);
    if (known || forms.level.has(t)) lvl++;
    if (known || forms.mine.has(t)) own++;
  }
  return {words: total, level: total ? lvl / total : 0, mine: total ? own / total : 0};
}
function rdNames(book) {
  const w = (book.notes && book.notes.w) || {}, out = new Set();
  for (const [form, e] of Object.entries(w)) if (Array.isArray(e) && /pr[óo]pri|eigenname/i.test(e[1] || "")) out.add(normWord(form));
  return out;
}
/* Dificuldade de cada capítulo do livro aberto (guardada até mudar o nível ou o que você estudou). */
function rdBookDifficulty() {
  const book = reading.book, forms = rdKnownForms();
  // Familiares pela leitura e guardadas também mudam a “clareza” (famRev sobe quando uma palavra fica familiar).
  const saved = typeof savedWordsOf === "function" ? savedWordsOf(book.id).length : 0;
  const key = reading.formsKey + "|" + book.id + "|" + (reading.famRev || 0) + "|" + saved;
  if (reading.diff && reading.diff.key === key) return reading.diff;
  const names = rdNames(book);
  const chapters = book.chapters.map((_, ci) => rdCoverage(reading.order.filter(s => s.ch === ci), forms, names));
  const all = rdCoverage(reading.order, forms, names);
  const fam = typeof rdFamiliarCoverage === "function" ? rdFamiliarCoverage(forms, names) : all.mine;
  // Antes × hoje: a clareza da 1ª vez que o livro foi aberto fica guardada (sincroniza; vale a menor).
  const log = readingLog();
  if (!log.firstCov || !(log.firstCov[book.id] >= 0)) { log.firstCov = {...(log.firstCov || {}), [book.id]: Math.round(fam * 1000) / 1000}; saveProgress(); }
  reading.diff = {key, chapters, all, fam};
  const s = readingState();
  s.diff = {...(s.diff || {}), [book.id]: {level: all.level, mine: all.mine, fam, at: Date.now()}};
  safeWrite(KEY_READING, s);
  return reading.diff;
}
const rdPct = x => Math.round(x * 100) + "%";
/* No seletor de capítulos só o que não deixa dúvida: “✓ lido” nos capítulos marcados como lidos
   (a porcentagem solta parecia “85% do capítulo já lido”; a cobertura fica explicada no selo da página). */
function rdChapterSuffix(ci) { const read = (readingState().read || {})[reading.book.id] || []; return read.includes(ci) ? " · ✓ lido" : ""; }
/* compact: só a etiqueta (com a porcentagem), e a explicação vai no título; sem compact, a etiqueta e a frase por extenso. */
function rdDifficultyNode(compact) {
  const d = rdBookDifficulty(), c = d.chapters[reading.ch];
  if (!c || !c.words) return null;
  const [, label, hint] = rdDiffLabel(c.level);
  const easier = d.chapters.map((x, i) => [i, x.level]).filter(([i, l]) => i !== reading.ch && l > c.level + .01).sort((a, b) => b[1] - a[1])[0];
  const why = "Proporção das palavras do capítulo que aparecem nas frases do app até o nível " + (LEVELS[LEVELS.indexOf(currentLevel()) + 1] || currentLevel()) + ". Para ler com folga, o ideal é perto de 98%.";
  const detail = rdPct(c.level) + " das palavras o app já ensina até o seu nível · " + rdPct(c.mine) + " você já estudou · " + hint
    + (easier && c.level < .95 ? " · o capítulo " + (easier[0] + 1) + " é mais fácil (" + rdPct(easier[1]) + ")" : "");
  // Informação neutra (e que sobe com o tempo) em vez de um aviso vermelho: quanto das palavras você já estudou.
  // No comecinho (menos de 10% estudadas) vale mais dizer quanto o app já ensina até o seu nível do que “0%”.
  const known = c.mine >= .1 ? "Você conhece " + rdPct(c.mine) + " das palavras" : rdPct(c.level) + " das palavras estão nas frases do app";
  const clarity = typeof rdClarityFor === "function" ? rdClarityNode(rdClarityFor(reading.book.id, d.fam)) : null;
  if (compact) return h("span", {class: "rd-diff", tabindex: "0", title: label + ": " + detail + ". " + why}, h("span", {class: "tag rd-diff-n", text: known}), clarity);
  return h("div", {class: "rd-diff", title: why}, h("span", {class: "tag rd-diff-n", text: known + " deste capítulo"}), h("span", {class: "muted small-text", text: label + ": " + detail}));
}
function rdBookCardDifficulty(b) {
  const d = (readingState().diff || {})[b.id];
  if (!d) return null;
  return h("p", {class: "muted small-text", text: "Dificuldade: " + rdDiffLabel(d.level)[1].toLowerCase() + " (" + rdPct(d.level) + " das palavras o app ensina até o seu nível)"});
}

// ---------- Diário de leitura ----------
const RD_TICK = 5000, RD_IDLE = 90000, RD_DAY_MIN = 5 * 60000;
function readingLog() {
  progress.practice = progress.practice || {scenes: {}, pron: {}};
  return progress.practice.reading || (progress.practice.reading = {days: {}});
}
/* Familiaridade por osmose (leitura-assinatura.js): seen = {palavra: frases em que apareceu}, só as RD_SEEN_MAX
   mais recentes; com RD_FAMILIAR_AT frases a palavra conta como familiar. firstCov = {livro: clareza da 1ª abertura}. */
const RD_SEEN_MAX = 2500, RD_FAMILIAR_AT = 5;
function sanitizeReadingLog(src) {
  const out = {days: {}};
  if (!src || typeof src !== "object") return out;
  // Campos novos só entram quando têm dados (o objeto de quem não usa continua igual: {days}).
  if (src.seen && typeof src.seen === "object") {
    const seen = Object.entries(src.seen).filter(([k, n]) => k.length <= 40 && /^\p{L}+$/u.test(k) && Number(n) >= 1).slice(-RD_SEEN_MAX);
    if (seen.length) out.seen = Object.fromEntries(seen.map(([k, n]) => [k, Math.min(9999, Math.round(Number(n)))]));
  }
  if (src.firstCov && typeof src.firstCov === "object") {
    const fc = Object.entries(src.firstCov).filter(([k, v]) => k && k.length <= 80 && Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) <= 1);
    if (fc.length) out.firstCov = Object.fromEntries(fc.map(([k, v]) => [k, Math.round(Number(v) * 1000) / 1000]));
  }
  if (!src.days || typeof src.days !== "object") return out;
  for (const [day, d] of Object.entries(src.days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !d || typeof d !== "object") continue;
    const ms = Math.max(0, Math.min(24 * 3600000, Math.round(Number(d.ms) || 0))), cycles = Math.max(0, Math.round(Number(d.cycles) || 0));
    if (ms || cycles) out.days[day] = {ms, cycles, ...(d.c ? {c: 1} : {})};
  }
  return out;
}
/* Cada dia fica com o maior tempo e o maior número de ciclos dos dois lados (cada aparelho conta o seu). */
function mergeReadingLog(local, incoming) {
  const out = sanitizeReadingLog(local);
  for (const [day, d] of Object.entries(sanitizeReadingLog(incoming).days)) {
    const o = out.days[day] || {ms: 0, cycles: 0};
    out.days[day] = {ms: Math.max(o.ms, d.ms), cycles: Math.max(o.cycles, d.cycles), ...(o.c || d.c ? {c: 1} : {})};
  }
  const inc = sanitizeReadingLog(incoming);
  // Encontros: o maior de cada palavra. Clareza da 1ª vez: a menor (a mais antiga).
  if (inc.seen) { out.seen = out.seen || {}; for (const [k, n] of Object.entries(inc.seen)) out.seen[k] = Math.max(out.seen[k] || 0, n); }
  if (inc.firstCov) { out.firstCov = out.firstCov || {}; for (const [k, v] of Object.entries(inc.firstCov)) out.firstCov[k] = out.firstCov[k] >= 0 ? Math.min(out.firstCov[k], v) : v; }
  if (out.seen) { const ks = Object.keys(out.seen); if (ks.length > RD_SEEN_MAX) for (const k of ks.slice(0, ks.length - RD_SEEN_MAX)) delete out.seen[k]; }
  return out;
}
/* Semana de segunda a domingo (como no calendário alemão). */
function rdWeekDays(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate()), dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return Array.from({length: 7}, (_, i) => dateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i)));
}
function rdWeek(now = new Date()) {
  const days = rdWeekDays(now), log = readingLog().days;
  const per = days.map(k => ({day: k, ms: (log[k] || {}).ms || 0}));
  return {per, ms: per.reduce((n, x) => n + x.ms, 0), active: per.filter(x => x.ms >= 60000).length, goal: Number(settings.readingGoal) || 60};
}
/* Soma tempo só com o livro aberto, o app à vista e você ativo (ou o áudio tocando). */
function rdTick() {
  if (currentView !== "reading" || !reading.book || document.visibilityState !== "visible") return;
  const playing = reading.audio && !reading.audio.paused;
  if (!playing && Date.now() - (reading.lastAct || 0) > RD_IDLE) return;
  const day = dateKey(), log = readingLog(), d = log.days[day] || (log.days[day] = {ms: 0, cycles: 0});
  d.ms += RD_TICK;
  // Cinco minutos de leitura no dia contam como estudo (sequência de dias).
  if (!d.c && d.ms >= RD_DAY_MIN) { d.c = 1; progress.days[day] = Number(progress.days[day] || 0) + 1; saveProgress(); return; }
  if (d.ms % 60000 < RD_TICK) saveProgress();
}
/* Diário: os minutos da semana em destaque, quanto falta e uma coluna por dia, com a linha da meta do dia
   (a meta da semana ÷ 7). Cada dia diz por escrito o que a cor mostra: passar o mouse (ou o foco) abre a data e os minutos.
   Quando a meta da semana fecha, uma confirmação aparece uma vez só. */
const RD_WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const KEY_READING_GOAL_SEEN = "satzbausteine.reading.goalSeen";
function rdDayLabel(day) {
  const s = new Date(day + "T12:00:00").toLocaleDateString("pt-BR", {weekday: "long", day: "numeric", month: "short"});
  return s.charAt(0).toUpperCase() + s.slice(1);
}
function rdDiaryNode() {
  // Esta semana ou a passada (seletor no alto do diário); a passada não tem “hoje” nem comemoração.
  const past = reading.diaryWeek === 1;
  const w = rdWeek(past ? new Date(Date.now() - 7 * DAY_MS) : new Date()), min = Math.round(w.ms / 60000), pct = Math.min(100, w.ms / (w.goal * 60000) * 100), done = pct >= 100;
  const today = dateKey(), left = Math.max(1, w.goal - min);
  const dayGoal = w.goal / 7, mins = w.per.map(x => Math.round(x.ms / 60000));
  // A coluna cheia vale uma vez e meia a meta do dia, ou o maior dia, o que for maior.
  const top = Math.max(dayGoal * 1.5, ...mins, 1);
  const bar = h("span");
  rdGrow(bar, "diary", pct);
  const goal = h("select", {class: "rd-goal-select", "aria-label": "Meta semanal de leitura"}, ...[15, 30, 60, 90, 120, 180].map(m => new Option(m + " min", String(m))));
  goal.value = String(w.goal);
  goal.addEventListener("change", () => { settings.readingGoal = Number(goal.value); saveSettings(); rdRerender(); });
  const weekSel = h("select", {class: "rd-week-select", "aria-label": "Semana do diário"}, new Option("Esta semana", "0"), new Option("Semana passada", "1"));
  weekSel.value = past ? "1" : "0";
  weekSel.addEventListener("change", () => { reading.diaryWeek = Number(weekSel.value); rdRerender(); });
  const week = w.per[0].day, fresh = !past && done && localStorage.getItem(KEY_READING_GOAL_SEEN) !== week;
  if (fresh) localStorage.setItem(KEY_READING_GOAL_SEEN, week);
  const sub = past ? (done ? "Meta cumprida na semana passada." : !min ? "Nenhuma leitura na semana passada." : "Faltaram " + left + " min para a meta.")
    : done ? (fresh ? "Meta da semana cumprida. Bom ritmo." : "Meta da semana cumprida.")
    : !min ? "Nenhuma leitura ainda nesta semana. Dez minutos já contam."
    : "Faltam " + left + " min para sua meta semanal.";
  const chart = h("div", {class: "rd-chart", role: "list", "aria-label": "Minutos lidos em cada dia da semana"},
    ...w.per.map((x, i) => {
      const m = mins[i], future = x.day > today, met = m >= dayGoal && m > 0, col = h("i");
      if (m) rdGrow(col, "day|" + x.day, Math.max(8, m / top * 100), "height"); else col.style.height = "0";
      const what = future ? "ainda não chegou" : m ? m + " min" + (met ? ", meta do dia" : "") : "sem leitura";
      const label = rdDayLabel(x.day) + (x.day === today ? " (hoje)" : "") + ": " + what;
      return h("div", {class: "rd-day" + (x.day === today ? " today" : "") + (future ? " future" : "") + (m ? " on" : "") + (met ? " met" : ""), role: "listitem", tabindex: "0", "aria-label": label},
        h("span", {class: "rd-day-col"}, col),
        h("span", {class: "rd-day-name"}, h("span", {text: RD_WEEKDAYS[i]})),
        h("span", {class: "rd-tip", role: "tooltip", "aria-hidden": "true"}, h("b", {text: rdDayLabel(x.day) + (x.day === today ? " · hoje" : "")}), h("span", {text: what.charAt(0).toUpperCase() + what.slice(1)})));
    }));
  const [title, explain] = titled("h2", "Diário de leitura", "Conta o tempo com o livro aberto e você lendo ou ouvindo; pausas longas não contam. Cinco minutos no dia já valem para a sequência de estudo, e o resumo da semana vai no Pacote para a aula. A coluna escura é dia em que você bateu a meta do dia (a meta da semana dividida por 7).");
  return h("section", {class: "panel rd-diary" + (done ? " done" : "") + (fresh ? " celebrate" : "")},
    h("div", {class: "rd-diary-head"}, h("div", {class: "rd-diary-t"}, icon("chart", 20), title), weekSel),
    explain,
    h("p", {class: "rd-diary-total"}, h("b", {text: String(min)}), h("span", {class: "rd-diary-of", text: " de " + w.goal + " min"}),
      done ? h("span", {class: "rd-diary-badge"}, icon("check", 14), h("span", {text: "Meta cumprida"})) : null),
    h("div", {class: "rd-diary-track" + (done ? " done" : ""), role: "progressbar", "aria-label": "Meta da semana", "aria-valuenow": String(min), "aria-valuemin": "0", "aria-valuemax": String(w.goal)}, bar),
    h("p", {class: "rd-diary-sub", text: sub}),
    chart,
    h("div", {class: "rd-diary-foot"}, h("label", {class: "rd-goal"}, h("span", {class: "rd-goal-t"}, icon("target", 20), h("span", {text: "Meta semanal"})), goal)));
}
function rdDiarySummary(days, now = Date.now()) {
  const since = now - days * DAY_MS, log = readingLog().days;
  const list = Object.entries(log).filter(([d]) => dayStart(d) >= dayStart(dateKey(new Date(since))));
  return {ms: list.reduce((n, [, d]) => n + d.ms, 0), days: list.filter(([, d]) => d.ms >= 60000).length, cycles: list.reduce((n, [, d]) => n + (d.cycles || 0), 0)};
}

// ---------- Ouvir → ler → ouvir ----------
const RD_CYCLE_TEXT = {
  1: ["Passo 1 de 3 · Ouça sem ler", "Ouça o capítulo inteiro sem o texto. Entenda o que puder; não pare para traduzir."],
  2: ["Passo 2 de 3 · Leia com apoio", "Agora leia com calma: toque nas palavras, veja a tradução e ouça as frases difíceis."],
  3: ["Passo 3 de 3 · Ouça de novo", "Ouça outra vez sem o texto e repare em quanto mais você entende agora."]};
function rdCycleStart() {
  if (!hasSync()) { setStatus("Sincronize o áudio do livro para usar o ouvir → ler → ouvir.", "info"); return; }
  reading.cycle = {ch: reading.ch, step: 1};
  rdCyclePlay();
}
function rdCyclePlay() {
  const [first] = chapterRange(reading.ch);
  reading.sel = first; reading.word = ""; reading.pick = [];
  renderBook();
  window.scrollTo({top: 0});
  toggleFollow();
}
function rdCycleNext() {
  const c = reading.cycle;
  if (!c) return;
  stopReadingAudio();
  if (c.step === 1) { c.step = 2; renderBook(); window.scrollTo({top: 0}); return; }
  if (c.step === 2) { c.step = 3; rdCyclePlay(); return; }
  c.step = 4; renderBook();
}
function rdCycleStop() { reading.cycle = null; stopReadingAudio(); renderBook(); }
/* Fim do capítulo durante uma escuta do ciclo (o áudio não passa para o capítulo seguinte). */
function rdCycleChapterEnd() {
  const c = reading.cycle;
  if (!c) return;
  if (c.step === 1) { toast("Primeira escuta concluída. Agora leia o capítulo com apoio.", "success"); rdCycleNext(); }
  else if (c.step === 3) rdCycleNext();
}
function rdCycleFinish(answer) {
  const log = readingLog(), day = dateKey(), d = log.days[day] || (log.days[day] = {ms: 0, cycles: 0});
  d.cycles = (d.cycles || 0) + 1;
  saveProgress();
  reading.cycle = null;
  markChapterRead();
  setStatus({mais: "Ótimo: é assim que a escuta melhora. Esse capítulo foi marcado como lido.", pouco: "Já é progresso. Repita o ciclo daqui a alguns dias: a diferença aparece.", igual: "Normal no começo. Escolha um capítulo mais fácil ou repita este com a tradução por perto."}[answer] || "Ciclo concluído.", "success");
  renderBook();
}
function rdCycleBanner() {
  const c = reading.cycle;
  // Sem ciclo, o botão de começar fica na linha de etiquetas do capítulo (rdChapterChips, em leitura.js).
  if (!c) return null;
  if (c.step === 4) return h("div", {class: "panel rd-cycle done"},
    h("b", {text: "Ciclo concluído · capítulo " + (c.ch + 1)}),
    h("p", {text: "Na segunda escuta, você entendeu…"}),
    h("div", {class: "row"}, h("button", {class: "primary small", type: "button", onclick: () => rdCycleFinish("mais")}, "Bem mais"),
      h("button", {class: "small", type: "button", onclick: () => rdCycleFinish("pouco")}, "Um pouco mais"),
      h("button", {class: "small", type: "button", onclick: () => rdCycleFinish("igual")}, "Igual")));
  const [title, text] = RD_CYCLE_TEXT[c.step], listening = c.step !== 2, on = reading.follow && reading.audio && !reading.audio.paused;
  return h("div", {class: "panel rd-cycle"},
    h("b", {text: title}), h("p", {class: "muted small-text", text: text}),
    h("div", {class: "row"},
      listening ? h("button", {class: "small", type: "button", onclick: () => { toggleFollow(); renderBook(); }}, iconText(on ? "pause" : "play", on ? "Pausar" : "Continuar")) : null,
      h("button", {class: "primary small", type: "button", onclick: rdCycleNext}, c.step === 1 ? "Ir para a leitura →" : c.step === 2 ? "Ouvir de novo sem texto →" : "Terminar"),
      h("button", {class: "quiet small", type: "button", onclick: rdCycleStop}, "Sair do ciclo")));
}
function rdCycleHides() { return !!(reading.cycle && (reading.cycle.step === 1 || reading.cycle.step === 3)); }

// ---------- Ligação com a tela ----------
document.addEventListener("click", () => { if (currentView === "reading") reading.lastAct = Date.now(); }, true);
document.addEventListener("keydown", () => { if (currentView === "reading") reading.lastAct = Date.now(); }, true);
document.addEventListener("scroll", () => { if (currentView === "reading") reading.lastAct = Date.now(); }, {passive: true, capture: true});
{ const t = setInterval(rdTick, RD_TICK); if (t && t.unref) t.unref(); }
