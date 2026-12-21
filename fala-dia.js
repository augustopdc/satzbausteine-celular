"use strict";
/* Conversa do dia (21/12/2026, pedido do usuário: chegar a 26/01 conseguindo se comunicar). A etapa “Conversa” do BLITZ
   (blitz-plano.cjs) abre daqui a conversa falada do Satz e recebe de volta o tempo do dia. Só sugere: todas as outras
   conversas continuam abertas e também contam. No celular não há Conversa: a etapa continua com o Der Professor. */
const FALA_SEQ = ["situacao", "pessoa", "monologo", "tema"];
const FALA_INICIO = "2026-12-21", FALA_B1 = "2027-01-04", FALA_MEDIDA = "vorstellen";
const fala = {blitz: false};

/* Puro: domingo começa pelo mesmo monólogo (dá para comparar as semanas); nos outros dias, e a cada conversa a mais, o formato roda. */
function falaFormato(day, feitas) {
  const n = Math.round((Date.parse(day) - Date.parse(FALA_INICIO)) / 864e5);
  if (new Date(day + "T12:00").getDay() === 0 && !feitas) return "medida";
  return FALA_SEQ[(((n + feitas) % 4) + 4) % 4];
}
/* A conversa do dia não desce do A2 (o nível que ele tem hoje) e passa ao B1 em janeiro. */
function falaNivel(base, day = dateKey()) {
  const min = day >= FALA_B1 ? "B1" : "A2";
  return LEVELS.indexOf(base) > LEVELS.indexOf(min) ? base : min;
}
/* Puro: tempo de fala do dia. Conversa aberta e esquecida não infla: no máximo 90 s por fala dele. */
function falaMs(convs, monos, day) {
  const today = s => dateKey(new Date(s.at)) === day;
  return convs.filter(today).reduce((n, s) => n + Math.min(Number(s.secs) || 0, (Number(s.turns) || 0) * 90) * 1000, 0)
    + monos.filter(today).reduce((n, s) => n + (s.rounds || []).reduce((k, r) => k + (Number(r.secs) || 0) * 1000, 0), 0);
}
function falaFeitas(day = dateKey()) {
  const today = s => dateKey(new Date(s.at)) === day;
  return convData().sessions.filter(today).length + f432Data().sessions.filter(today).length;
}
function falaAberta() { return !!(conv.topic && !conv.finished) || !!(f432.topic && !f432.feedback); }
function falaHoje() {
  const kind = falaFormato(dateKey(), falaFeitas()), nivel = falaNivel(currentLevel() || "A1");
  const max = LEVELS.indexOf(nivel), done = convTopicDone(), mono = new Set(f432Data().sessions.map(s => s.topic));
  // Primeiro as inéditas; entre elas, as do nível de agora antes das mais fáceis.
  const pick = (list, seen) => list.filter(t => LEVELS.indexOf(t.level) <= max)
    .sort((a, b) => Number(!!seen(a)) - Number(!!seen(b)) || LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level))[0] || list[0];
  if (kind === "pessoa") {
    const last = p => Math.max(0, ...convData().sessions.filter(s => s.topic === "p-" + p.id).map(s => s.at));
    const p = CONV_PESSOAS.slice().sort((a, b) => last(a) - last(b))[0];
    return {kind, title: "Conversar com " + p.name, topic: {...pessoaTopic(p), nivel}};
  }
  const temas = CONV_TOPICS.filter(t => t.group === "Temas");
  if (kind === "medida") { const t = temas.find(x => x.id === FALA_MEDIDA) || temas[0]; return {kind, title: "Medida da semana: " + t.pt, topic: t}; }
  if (kind === "monologo") { const t = pick(temas, x => mono.has(x.id)); return {kind, title: "Contar três vezes: " + t.pt, topic: t}; }
  const t = kind === "situacao" ? pick(CONV_TOPICS.filter(x => x.group === "Situações"), x => done[x.id]) : pick(temas, x => done[x.id]);
  return {kind, title: t.pt, topic: {...t, nivel}};
}
/* O que a etapa do BLITZ mostra: título público e segundos, nada do que foi dito. */
function falaBlitz() {
  if (!convAvailable()) return null;
  const open = falaAberta();
  return {day: dateKey(), sec: Math.round(falaMs(convData().sessions, f432Data().sessions, dateKey()) / 1000), n: falaFeitas(), open,
    title: open ? (conv.topic || f432.topic).pt : falaHoje().title};
}
/* Chamado pelo BLITZ: volta à conversa aberta ou começa a do dia. */
async function falaAbrir() {
  fala.blitz = true;
  if (falaAberta()) { showView("conversa"); return; }
  if (conv.topic) convResetNow();
  if (f432.topic) f432Close();
  showView("conversa");
  const x = falaHoje();
  try { conv.status = await window.satzDesktop.convStatus(); } catch (e) { conv.status = null; }
  if (settings.convLive && !liveState.info) await liveRefresh();
  if (currentView !== "conversa" || conv.topic || f432.topic) return;
  if (!(conv.status && conv.status.installed) && !liveOn()) { renderConvSetup(); return; }
  if (x.kind === "monologo" || x.kind === "medida") f432Start(x.topic.id);
  else openConversaTopic(x.topic);
}
function falaVoltar() { stopAudio(); fala.blitz = false; saveProgress(); intensiveOpen(); }
/* No fim da conversa ou do monólogo, quando ele veio do BLITZ. */
function falaVoltaButton() {
  return fala.blitz && intensiveLocal ? h("button", {class: "primary", type: "button", onclick: falaVoltar}, "Voltar ao BLITZ") : null;
}
