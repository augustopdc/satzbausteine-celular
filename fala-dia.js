"use strict";
/* Conversa do dia (21/12/2026, pedido do usuário: chegar a 26/01 conseguindo se comunicar). A etapa “Conversa” do BLITZ
   (blitz-plano.cjs) abre daqui a conversa falada do Satz e recebe de volta o tempo do dia. Só sugere: todas as outras
   conversas continuam abertas e também contam. No celular não há Conversa: a etapa continua com o Der Professor. */
const FALA_MEDIDA = "vorstellen";
const fala = {blitz: false};

/* Puro: domingo começa pelo mesmo monólogo (dá para comparar as semanas); o resto é aula falada (conversa-guia.js). */
function falaFormato(day, feitas) { return new Date(day + "T12:00").getDay() === 0 && !feitas ? "medida" : "aula"; }
/* Puro: tempo do dia. Vale o maior entre o relógio da tela (tempo) e as conversas terminadas (no máximo 90 s por fala). */
function falaMs(convs, monos, day, tempo = 0) {
  const today = s => dateKey(new Date(s.at)) === day;
  return Math.max(tempo, convs.filter(today).reduce((n, s) => n + Math.min(Number(s.secs) || 0, (Number(s.turns) || 0) * 90) * 1000, 0)
    + monos.filter(today).reduce((n, s) => n + (s.rounds || []).reduce((k, r) => k + (Number(r.secs) || 0) * 1000, 0), 0));
}
/* Relógio: conversa ou monólogo aberto e sinal de vida (fala, som, tecla ou toque) nos últimos 90 s. */
const FALA_PASSO = 5000;
let falaVivo = 0, falaMarca = "", falaSalvo = 0;
function falaTique(now = Date.now()) {
  const L = conv.live, marca = conv.turns.length + "|" + (L ? L.meText.length + "|" + L.herText.length : "");
  if (marca !== falaMarca || conv.clip || conv.speaking || f432.rec || (L && L.player.playing())) { falaMarca = marca; falaVivo = now; }
  if (currentView !== "conversa" || !(conv.topic || f432.topic) || now - falaVivo > 90000) return;
  const data = convData(), day = dateKey(new Date(now));
  data.tempo = data.tempo || {};
  if (!data.tempo[day]) data.tempo[day] = falaMs(data.sessions, f432Data().sessions, day);
  data.tempo[day] += FALA_PASSO;
  if (now - falaSalvo > 30000) { falaSalvo = now; saveProgress(); }
}
for (const type of ["pointerdown", "keydown"]) document.addEventListener(type, () => { falaVivo = Date.now(); }, true);
if (window.satzDesktop) setInterval(() => falaTique(), FALA_PASSO); // a Conversa só existe no PC
function falaFeitas(day = dateKey()) {
  const today = s => dateKey(new Date(s.at)) === day;
  return convData().sessions.filter(today).length + f432Data().sessions.filter(today).length;
}
function falaAberta() { return !!(conv.topic && !conv.finished) || !!(f432.topic && !f432.feedback); }
function falaHoje() {
  if (falaFormato(dateKey(), falaFeitas()) === "medida") {
    const t = CONV_TOPICS.find(x => x.id === FALA_MEDIDA);
    return {kind: "medida", title: "Medida da semana: " + t.pt, topic: t};
  }
  const a = guiaProxima(convData().sessions);
  return {kind: "aula", title: "Aula falada: " + a.pt, topic: guiaTopic(a)};
}
/* O que a etapa do BLITZ mostra: título público e segundos, nada do que foi dito. */
function falaBlitz() {
  if (!convAvailable()) return null;
  const open = falaAberta();
  return {day: dateKey(), sec: Math.round(falaMs(convData().sessions, f432Data().sessions, dateKey(), (convData().tempo || {})[dateKey()]) / 1000), n: falaFeitas(), open,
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
  if (x.kind === "medida") f432Start(x.topic.id);
  else openConversaTopic(x.topic);
}
function falaVoltar() { stopAudio(); fala.blitz = false; saveProgress(); intensiveOpen(); }
/* No fim da conversa ou do monólogo, quando ele veio do BLITZ. */
function falaVoltaButton() {
  return fala.blitz && intensiveLocal ? h("button", {class: "primary", type: "button", onclick: falaVoltar}, "Voltar ao BLITZ") : null;
}
