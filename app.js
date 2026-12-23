"use strict";
/* Satzbausteine · lógica do aplicativo.
   Carregados antes: fsrs.js (FSRS), catalog*.js (frases) e audio-index.js (áudios embutidos). */

const APP_VERSION = "2.0.0";
const BUNDLED_VERSION = "1.2.0+638f2ca0+med125+fach+ankunft+nw520+moldes+nw2a867+auditoria1+menschen969+revisao2+limpa1";
const KEY_PROGRESS = "satzbausteine.progress.v1";
const KEY_SETTINGS = "satzbausteine.settings.v1";
const KEY_CATALOG_FALLBACK = "satzbausteine.catalog.v1";
const KEY_CATALOG_VERSION = "satzbausteine.catalogVersion";
const KEY_THEME = "satzbausteine.theme";
const KEY_AUTO_BACKUP = "satzbausteine.lastAutoBackup";
const KEY_LAST_SYNC = "satzbausteine.lastSync";
const DB_NAME = "satzbausteine.catalog";
const DATA_DB_NAME = "satzbausteine.data";
const REQUIRED_TAGS = ["Funktion", "Register", "Niveau", "Prio", "Modus", "Schicht", "Quelle", "Bezug"];
const BUNDLED_CARDS = [
  ...(typeof FRASES !== "undefined" ? FRASES : []),
  ...(typeof FRASES_MEDIZIN !== "undefined" ? FRASES_MEDIZIN : []),
  ...(typeof FRASES_FACH !== "undefined" ? FRASES_FACH : []),
  ...(typeof FRASES_ANKUNFT !== "undefined" ? FRASES_ANKUNFT : []),
  ...(typeof FRASES_NICOSWEG !== "undefined" ? FRASES_NICOSWEG : []),
  ...(typeof FRASES_NICOSWEG_A2 !== "undefined" ? FRASES_NICOSWEG_A2 : []),
  ...(typeof FRASES_ETAPA4 !== "undefined" ? FRASES_ETAPA4 : []),
  ...(typeof FRASES_MENSCHEN !== "undefined" ? FRASES_MENSCHEN : [])
].map(c => typeof aplicarAjustes === "function" ? aplicarAjustes(c) : c)
  .map(c => typeof aplicarRevisao === "function" ? aplicarRevisao(c) : c);

const REF_GROUPS = [
  {title: "QECR · interação, produção e mediação", items: [
    ["GER_Interlocutor", "Compreender interlocutor"], ["GER_Conversa", "Conversação"], ["GER_DiscussaoInformal", "Discussão informal"],
    ["GER_DiscussaoFormal", "Discussão formal/reuniões"], ["GER_Cooperacao", "Cooperação orientada a objetivos"], ["GER_Servicos", "Obter bens e serviços"],
    ["GER_Informacoes", "Troca de informações"], ["GER_Entrevista", "Entrevistar e ser entrevistado"], ["GER_Telefone", "Telecomunicações"],
    ["GER_Correspondencia", "Correspondência"], ["GER_Notas", "Notas, mensagens e formulários"], ["GER_OnlineConversa", "Discussão online"],
    ["GER_OnlineTarefa", "Transações/colaboração online"], ["GER_Turno", "Tomada de turno"], ["GER_Cooperar", "Estratégia de cooperação"],
    ["GER_Clarificar", "Pedir esclarecimento"], ["GER_Experiencia", "Monólogo: experiência"], ["GER_DarInformacao", "Monólogo: dar informação"],
    ["GER_Argumentar", "Monólogo: defender posição"], ["GER_Vortrag", "Falar ao público"], ["GER_Compensar", "Compensação"],
    ["GER_Reparar", "Monitoramento e reparo"], ["GER_Registro", "Adequação sociolinguística"], ["GER_MediarInfoOral", "Transmitir informação específica: oral"],
    ["GER_MediarInfoEscrita", "Transmitir informação específica: escrita"], ["GER_MediarTextoOral", "Resumir e comentar texto: oral"],
    ["GER_MediarTextoEscrita", "Resumir e comentar texto: escrita"], ["GER_InteracaoGeralOral", "Interação oral geral"],
    ["GER_InteracaoGeralEscrita", "Interação escrita geral"], ["GER_RelatorioEnsaio", "Produção escrita: relatório/ensaio"]]},
  {title: "Profile deutsch · Sprachhandlungen", items: [
    ["PD1", "Informationsaustausch"], ["PD2", "Bewertung, Kommentar"], ["PD3", "Gefühlsausdruck"], ["PD4", "Handlungsregulierung"],
    ["PD5", "Soziale Konventionen"], ["PD6", "Redeorganisation und Verständigungssicherung"]]},
  {title: "Tarefas de prova", items: [
    ["Goethe_S1", "Fórum (~150 palavras, mínimo 150 no modelo)"], ["Goethe_S2", "Mensagem (~100 palavras, mínimo 100 no modelo)"],
    ["Goethe_M1", "Vortrag (~4 min)"], ["Goethe_M2", "Diskussion (~5 min)"], ["telc_Mail_Info", "E-mail pedido de informação (≥150 palavras, 30 min)"],
    ["telc_Mail_Beschwerde", "E-mail reclamação (≥150 palavras, 30 min)"], ["telc_Kennenlernen", "Conhecer o par (sem nota)"],
    ["telc_M1", "Experiência (~1,5 min + perguntas)"], ["telc_M2", "Discussão (resumo de texto + troca)"], ["telc_M3", "Planejar em conjunto"]]},
  {title: "Fachsprachprüfung · alemão médico", items: [
    ["FSP_Anamnese", "Anamnese (Arzt-Patienten-Gespräch)"], ["FSP_Aufklaerung", "Esclarecimento ao paciente (Aufklärung)"],
    ["FSP_Dokumentation", "Documentação e Arztbrief"], ["FSP_Fallvorstellung", "Arzt-Arzt-Gespräch e apresentação de caso"],
    ["FSP_Fachbegriffe", "Termos técnicos ↔ linguagem leiga"]]},
  {title: "Vida na Alemanha", items: [["Ankunft", "Chegada: burocracia, moradia, banco e Approbation"]]},
  {title: "Curso", items: [["NicosWeg", "Reforço do curso A1 e A2 + Wortlisten A1 e A2 do Goethe"], ["Menschen", "Menschen A2.1 e A2.2 (Hueber), livro do curso particular"]]}
];
const REF_LABELS = new Map(REF_GROUPS.flatMap(g => g.items));

// ---------- Rótulos em português ----------
const REGISTER_CHIPS = {
  du: ["du", "informal"], Sie: ["Sie", "formal"], ihr: ["ihr", "plural informal"],
  neutro: ["neutro", "sem tratamento marcado"], escrito: ["escrito", "texto escrito"]
};
const THEME_LABELS = {
  // Tópicos por assunto (revisão das frases, nov/2026). Os antigos ficam para cartões salvos antes (minhas frases, catálogo velho no celular).
  Gespraech: "Conversa e cortesia", Zahlen: "Números, horas e datas", Ich: "Sobre você", Familie: "Família", Freundschaft: "Amigos e vida social",
  Nachbarn: "Vizinhos", Alltag: "Rotina", Wohnen: "Moradia", Ernaehrung: "Comida e restaurante", Einkaufen: "Compras", Dienstleistung: "Serviços",
  Mobilitaet: "Transporte e cidade", Reisen: "Viagem e turismo", Wetter: "Tempo e estações", Freizeit: "Lazer e cultura", Sport: "Esporte",
  Medien: "Celular, internet e mídia", Ankunft: "Chegada na Alemanha", Behoerde: "Repartições", Geld: "Banco e dinheiro", Versicherung: "Seguros e contratos",
  Telefon: "Ao telefone", Arbeit: "Trabalho", Lernen: "Aprender alemão", Bildung: "Escola e formação", Patient: "Saúde como paciente",
  Anamnese: "Consulta: anamnese", Untersuchung: "Consulta: exame e explicação", Klinik: "Hospital com colegas", Fachbegriffe: "Termos médicos",
  Gesellschaft: "Sociedade e opinião", Meine: "Minhas frases",
  Kultur: "Cultura", Gesundheit: "Saúde", Technologie: "Tecnologia", Konsum: "Consumo", Umwelt: "Meio ambiente", Gleichstellung: "Igualdade",
  Migration: "Migração", Ehrenamt: "Voluntariado", Medizin: "Medicina", NicosWeg: "Dia a dia", Menschen: "Dia a dia"
};
// “Medicina” = o que era Medizin/Fachbegriffe antes dos tópicos novos (Bereich::Medizin, posto pela revisão de nov/2026).
const MEDICAL_THEMES = new Set(["Medizin", "Fachbegriffe"]);
const FEATURED_THEMES = ["Meine", "Gespraech", "Anamnese", "Klinik", "Fachbegriffe", "Ankunft"];
const TAG_VALUE_LABELS = {
  Register: {Sie: "Sie · formal", du: "du · informal", neutral: "Neutro", formell: "Formal (escrito)", umgangssprachlich: "Coloquial", ihr: "ihr · plural"},
  Modus: {Produktion: "Produção", Verstehen: "Compreensão"},
  Schicht: {1: "K1 · base", 2: "K2 · intermediária", 3: "K3 · avançada"},
  Prio: {1: "Prioridade 1", 2: "Prioridade 2", 3: "Prioridade 3"},
  Quelle: {Kernliste: "Lista principal", Medizin: "Módulo médico", Ankunft: "Módulo chegada", Meine: "Minhas frases", NicosWeg: "Reforço do curso A1/A2", Menschen: "Reforço Menschen"},
  Thema: THEME_LABELS
};
const FUNCTION_FIXES = {
  NaoSaber: "Não saber", NaoGostar: "Não gostar", Duvida: "Dúvida", Alivio: "Alívio", Tedio: "Tédio", Esperanca: "Esperança",
  Indiferenca: "Indiferença", Condolencias: "Condolências", Importancia: "Importância", PontosFortesFracos: "Pontos fortes e fracos",
  CartaAbertura: "Carta: abertura", CartaFecho: "Carta: fecho", TelefoneAbertura: "Telefone: abertura", TelefoneFecho: "Telefone: fecho",
  ElogiarSocial: "Elogiar (social)", Eigene: "Frase própria"
};
const THEME_NAMES = {"Gespraech": "uma conversa qualquer", "Zahlen": "horários e compromissos", "Ich": "você e seus planos", "Familie": "a sua família", "Freundschaft": "amizades e vida social", "Nachbarn": "vizinhos e convivência", "Alltag": "rotina", "Wohnen": "moradia", "Ernaehrung": "comida e restaurante", "Einkaufen": "compras", "Dienstleistung": "serviços e consertos", "Mobilitaet": "transporte", "Reisen": "viagem", "Wetter": "o tempo", "Freizeit": "lazer, filmes e séries", "Sport": "esportes e atividade física", "Medien": "celular e internet", "Ankunft": "primeiras semanas na Alemanha", "Behoerde": "Bürgeramt", "Geld": "banco", "Versicherung": "seguro", "Telefon": "telefonema", "Arbeit": "emprego", "Lernen": "aprender alemão", "Bildung": "estudos", "Patient": "você como paciente", "Anamnese": "anamnese", "Untersuchung": "explicar um exame ao paciente", "Klinik": "plantão no hospital", "Fachbegriffe": "explicar termos médicos a um paciente", "Gesellschaft": "sociedade e opinião"};
const FILTER_KEYS = [["Schicht", "Camada"], ["Prio", "Prioridade"], ["Modus", "Modo"], ["Niveau", "Nível"], ["Thema", "Tema"], ["Register", "Registro"], ["Funktion", "Função"], ["Bezug", "Referência"]];

// ---------- Estado ----------
const $ = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const GRADES = ["again", "hard", "good", "easy"];
const GRADE_LABELS = {again: "Errei", hard: "Difícil", good: "Bom", easy: "Fácil"};
const GRADE_NUM = {again: 1, hard: 2, good: 3, easy: 4};
const LEECH_LAPSES = 3;
/* IDs de cartão: catálogo (K1-0001…) e “Minhas frases” (M-…). */
const CARD_ID = /^(K[123]-\d{4,}|M-[a-z0-9]{6,20})$/;

let db = null, dataDb = null, cards = [], byId = new Map(), currentView = "home";
const tagIndex = new Map(), searchIndex = new Map();
let progress = emptyProgress();
let settings = {newLimit: 6, reviewLimit: "", newOrder: "recommended", voice: "", rate: .9, retention: .9, theme: "auto", typing: false,
  welcomeDismissed: false, provaPack: false, sounds: false, orderV2: false, audioSource: "neural", alternateVoices: true, medShare: 0, plan: null, fsrsWeights: null, fsrsInfo: null, readingGoal: 60,
  presentNew: true, levelGate: false, unlockV1: false, nwChapter: 7, msLesson: 1, germanSituations: false, genderColors: true, showRubric: "auto", achieved: [], sceneShowOther: true, sceneHelp: "auto",
  convVoice: "thorsten", voiceLocalV1: false, convShowText: true, convAutoSend: false, convHandsFree: false, convCheck: "equilibrado", convBargeIn: false, convKeepRec: false, convTone: "leve"};
const session = {mode: "production", active: false, leech: false, label: "", queue: [], steps: new Map(), card: null, step: "produce", cardVoice: "", revealed: false,
  done: 0, failed: 0, fresh: 0, grades: {}, startedAt: 0, shownAt: 0, undo: [], extraNew: 0, extraReviews: 0, extraReviewsDay: "", speech: "idle", dictation: false, diktat: null};
let templateCard = null, templateVariation = 0, activationCards = [], activationRound = 0;
let catalogPage = 0, examLinkedPage = 0, activeExam = null, examCompleted = false;
let timerEnd = 0, timerLeft = 0, timerTicker = null, timerRunning = false;
let recorder = null, recordPlace = null, voices = [];
let filters = {session: {}, catalog: {}};
let desktopInfo = null, autoBackupTimer = null, optimizerWorker = null;

function emptyProgress() { return {version: 3, cards: {}, days: {}, reviewDays: {}, dayStats: {}, errorStats: {}, practice: {scenes: {}, pron: {}}, schedule: defaultSchedule(), mine: {items: {}}, lastBackupAt: 0, resetAt: 0}; }

// ---------- DOM ----------
function applyStyle(el, css) {
  for (const decl of String(css).split(";")) {
    const i = decl.indexOf(":");
    if (i > 0) el.style.setProperty(decl.slice(0, i).trim(), decl.slice(i + 1).trim());
  }
}
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  if (typeof props === "string") el.className = props;
  else if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (value == null || value === false) continue;
      if (key === "class") el.className = value;
      else if (key === "text") el.textContent = String(value);
      else if (key === "style") applyStyle(el, value);
      else if (key === "dataset") Object.assign(el.dataset, value);
      else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
      else if (key in el && typeof el[key] === "boolean") el[key] = !!value;
      else if (key === "value") el.value = value;
      else el.setAttribute(key, value === true ? "" : value);
    }
  }
  // Campo em alemão: o teclado do iPhone não pode “corrigir” a resposta para outra palavra (o app contaria como erro).
  if ((tag === "input" || tag === "textarea") && el.lang === "de" && !el.hasAttribute("autocorrect")) el.setAttribute("autocorrect", "off");
  for (const child of children.flat()) if (child != null && child !== false) el.append(child instanceof Node ? child : String(child));
  return el;
}
/* replaceChildren sem transformar null/false em texto. */
/* “1 avaliação”, “2 avaliações” (número no formato brasileiro). */
function plural(n, um, varios) { return Number(n).toLocaleString("pt-BR") + " " + (Number(n) === 1 ? um : varios); }
/* “Reduzir movimento” do sistema também vale para o que o JavaScript anima (rolagens, laço da sala). */
function reducedMotion() {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
function scrollBehavior() { return reducedMotion() ? "auto" : "smooth"; }
/* Esqueleto de espera (IA local): linhas ou caixas na forma do que vai chegar, sem texto técnico. */
function skel(kind = "line", extra = "") { return h("span", {class: "skel skel-" + kind + (extra ? " " + extra : ""), "aria-hidden": "true"}); }
/* Tela vazia com convite: ilustração simples (ícone num círculo suave), título, texto curto e um botão claro. */
function emptyState(iconName, title, text, action) {
  return h("div", {class: "empty-state"}, h("span", {class: "empty-art"}, icon(iconName, 34)), h("b", {class: "empty-title", text: title}), h("p", {text}),
    action ? h("button", {class: "primary", type: "button", onclick: action[1]}, action[0]) : null);
}
/* Resposta revelada: cada palavra entra com um pequeno atraso (~150 ms no total). Só o visual; o texto não muda. */
function staggerWords(el) {
  if (!el || typeof window.matchMedia !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let n = 0;
  const walk = node => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType !== 3) { walk(ch); continue; }
      const frag = document.createDocumentFragment();
      for (const part of ch.textContent.split(/(\s+)/)) {
        if (!part) continue;
        if (/^\s+$/.test(part)) { frag.append(part); continue; }
        const s = document.createElement("span");
        s.className = "w-in";
        s.textContent = part;
        s.style.setProperty("--i", String(Math.min(n++, 10)));
        frag.append(s);
      }
      ch.replaceWith(frag);
    }
  };
  walk(el);
}
/* Sons discretos (opcionais, desligados por padrão; cada aparelho escolhe): sintetizados na hora, sem arquivo.
   2.0 (24/11/2026, visual de assinatura, etapa 6): flip (papel cartão ao revelar), tick (pílula, suspeito, limiar do
   deslizar), good (toque duplo amadeirado no Bom/Fácil), stamp (exame destravado, etapa feita, caso resolvido) e meta
   (acorde de marimba ao fechar o dia). force = true toca mesmo com os sons desligados (o “Ouvir exemplo”). */
let uiAudio = null, uiNoiseBuf = null;
function uiNoise(ctx) {
  if (uiNoiseBuf && uiNoiseBuf.sampleRate === ctx.sampleRate) return uiNoiseBuf;
  const n = Math.round(ctx.sampleRate * .06), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = .97 * b + .03 * w; d[i] = w * .6 + b * 3; } // entre branco e rosa
  return (uiNoiseBuf = buf);
}
function uiBurst(ctx, at, dur, freq, q, peak) {
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = uiNoise(ctx);
  bp.type = "bandpass"; bp.frequency.value = freq; bp.Q.value = q;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + Math.min(.003, dur / 4));
  g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start(at); src.stop(at + dur + .02);
}
function uiTone(ctx, at, freq, dur, peak, {tri = .35, lp = 1800, harm = 0} = {}) {
  const f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = "lowpass"; f.frequency.value = lp;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(peak, at + .006);
  g.gain.exponentialRampToValueAtTime(.0001, at + dur);
  f.connect(g).connect(ctx.destination);
  const osc = (type, fr, gain) => { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = type; o.frequency.value = fr; og.gain.value = gain; o.connect(og).connect(f); o.start(at); o.stop(at + dur + .05); };
  osc("sine", freq, 1);
  if (tri) osc("triangle", freq, tri);
  if (harm) osc("sine", freq * 4, harm);
}
const UI_SOUNDS = {
  flip: (c, t) => uiBurst(c, t, .022, 950, 1.4, .035),
  tick: (c, t) => uiBurst(c, t, .008, 1900, 3, .022),
  good: (c, t) => { uiTone(c, t, 440, .09, .04); uiTone(c, t + .05, 587.33, .09, .04); },
  stamp: (c, t) => { uiTone(c, t, 196, .07, .05, {tri: .2, lp: 900}); uiTone(c, t + .035, 293.66, .07, .045, {tri: .2, lp: 900}); },
  meta: (c, t) => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => uiTone(c, t + i * .045, f, .65 - i * .05, .045, {tri: 0, lp: 3200, harm: .12}))
};
function uiSound(kind, force = false) {
  if (!settings.sounds && !force) return;
  try {
    uiAudio = uiAudio || new (window.AudioContext || window.webkitAudioContext)();
    if (uiAudio.state === "suspended") uiAudio.resume().catch(() => {});
    (UI_SOUNDS[kind === "ok" ? "good" : kind] || UI_SOUNDS.good)(uiAudio, uiAudio.currentTime + .01);
  } catch (e) { /* sem áudio: segue em silêncio */ }
}
/* “Ouvir exemplo” nas Configurações: a série inteira, uma vez, mesmo com os sons desligados. */
function uiSoundDemo() {
  ["flip", "tick", "good", "stamp", "meta"].forEach((k, i) => setTimeout(() => uiSound(k, true), i * 420));
}
function fill(el, ...nodes) { el.replaceChildren(...nodes.flat().filter(n => n != null && n !== false)); return el; }
function node(tag, className, value) { return h(tag, className || null, value === undefined ? null : String(value)); }
function setWidth(el, pct) { el.style.width = Math.max(0, Math.min(100, pct)) + "%"; }

const ICONS = {
  volume: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  // Categorias da Conversa (conversa-temas.js)
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5l3.8 2.8-1.4 4.5H9.6l-1.4-4.5z"/><path d="M12 3v4.5M20.6 9.5l-4.8.8M17.3 19.3l-2.9-4.5M6.7 19.3l2.9-4.5M3.4 9.5l4.8.8"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 13h18"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z"/>',
  scale: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-3 6.5a3 3 0 0 0 6 0z"/><path d="M19 7l-3 6.5a3 3 0 0 0 6 0z"/>',
  cart: '<circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17.5" cy="19.5" r="1.5"/><path d="M2.5 3.5h3l2.4 11.5h11l2-8H6.3"/>',
  train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10.5h14M9 14h.01M15 14h.01M8 21l2-4M16 21l-2-4"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.2-9.2A4.8 4.8 0 0 1 12 7.2a4.8 4.8 0 0 1 9.2 3.6C19.5 15.4 12 20 12 20z"/>',
  hospital: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 7v6M9 10h6M10 21v-4h4v4"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M15.5 4.6a3.5 3.5 0 0 1 0 6.8M17.5 14.2A6.5 6.5 0 0 1 21.5 20"/>',
  slow: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l-3.5-4"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  flame: '<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.3 1.8 1.2 2.8 2.3 3.1C11 9 11 6 12 3z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7"/>',
  today: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  minimize: '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  pause: '<rect x="6.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
  skipBack: '<path d="M18 5.5v13L9 12z" fill="currentColor"/><path d="M6 5v14"/>',
  skipFwd: '<path d="M6 5.5v13L15 12z" fill="currentColor"/><path d="M18 5v14"/>',
  pen: '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7.4 18.6l-3.9.9.9-3.9z"/>',
  notebook: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18M12.5 8h3M12.5 12h3"/>',
  bookOpen: '<path d="M12 7v13"/><path d="M3 5.5a1 1 0 0 1 1-1h5a3 3 0 0 1 3 3 3 3 0 0 1 3-3h5a1 1 0 0 1 1 1V17a1 1 0 0 1-1 1h-6a2 2 0 0 0-2 2 2 2 0 0 0-2-2H4a1 1 0 0 1-1-1z"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  pin: '<path d="M9 3h6l-1 6 3 3H7l3-3z"/><path d="M12 12v9"/>',
  repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/>',
  puzzle: '<path d="M10 4h4v2.5a1.5 1.5 0 0 0 3 0V4h3v6h-2.5a1.5 1.5 0 0 0 0 3H20v7h-6v-2.5a1.5 1.5 0 0 0-3 0V20H4v-7h2.5a1.5 1.5 0 0 0 0-3H4V4z"/>',
  speech: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M17 6.5a4 4 0 0 1 0 5M19.5 4a7.5 7.5 0 0 1 0 10"/>',
  chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2.5 21.5z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  lineHeight: '<path d="M11 6h9M11 12h9M11 18h9"/><path d="M5.5 4v16M3 6.5 5.5 4 8 6.5M3 17.5 5.5 20 8 17.5"/>',
  // Estante da Leitura
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  bookmark: '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4.5 6h.01M4.5 12h.01M4.5 18h.01" stroke-width="2.6"/>',
  more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3"/>',
  library: '<path d="M4 4h3.5v16H4zM9.5 4H13v16H9.5z"/><path d="m15.2 5.2 3.3-.9 3 15.4-3.3.9z"/>'
};
/* Ícone + texto como filhos de h(): h("button", null, iconText("play", "Tocar")). */
function iconText(name, text, size = 16) { return [icon(name, size), text]; }
function icon(name, size = 20) {
  const tpl = document.createElement("template");
  tpl.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  return tpl.content.firstChild;
}

// ---------- Avisos e registro de erros ----------
function toast(message, kind = "info", timeout) {
  const box = $("toasts");
  if (!box || !message) return;
  const wait = timeout ?? (kind === "error" ? 9000 : 4500);
  const same = [...box.children].find(t => t.dataset.msg === message);
  if (same) { clearTimeout(same.timer); same.timer = setTimeout(same.dismiss, wait); return; }
  const item = h("div", {class: "toast " + kind, role: kind === "error" ? "alert" : "status", dataset: {msg: message}});
  const dismiss = () => { clearTimeout(item.timer); item.classList.remove("in"); setTimeout(() => item.remove(), 300); };
  item.dismiss = dismiss;
  item.append(h("span", {class: "toast-ico"}, icon(kind === "error" ? "alert" : kind === "success" ? "check" : "info", 15)),
    h("span", {class: "toast-text", text: message}), h("button", {class: "toast-x", "aria-label": "Fechar aviso", onclick: dismiss}, "×"));
  box.append(item);
  requestAnimationFrame(() => item.classList.add("in"));
  item.timer = setTimeout(dismiss, wait);
  while (box.children.length > 2) box.firstChild.remove();
}
function setStatus(message, kind) {
  const status = $("status");
  if (status) status.textContent = message || "";
  if (message) toast(message, kind === "error" ? "error" : kind === "success" ? "success" : "info");
}
function reportError(kind, message, stack) {
  try { if (window.satzDesktop) window.satzDesktop.logError(kind + ": " + String(message).slice(0, 2000) + (stack ? "\n" + String(stack).slice(0, 4000) : "")); }
  catch (e) { /* sem registro disponível */ }
}
window.addEventListener("error", e => reportError("erro", e.message, e.error && e.error.stack));
window.addEventListener("unhandledrejection", e => reportError("promessa", (e.reason && e.reason.message) || e.reason, e.reason && e.reason.stack));

// ---------- Datas ----------
const DAY_MS = 86400000;
function dateKey(d = new Date()) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function dateAfter(days) { const d = new Date(); d.setDate(d.getDate() + days); return dateKey(d); }
function monthsAfter(months) { const d = new Date(); d.setMonth(d.getMonth() + months); return dateKey(d); }
function dayStart(key) { return new Date(key + "T00:00:00").getTime(); }
function addDays(ts, days) { const d = new Date(ts); d.setDate(d.getDate() + days); return d.getTime(); }
function calendarDays(from, to) { return Math.round((dayStart(dateKey(new Date(to))) - dayStart(dateKey(new Date(from)))) / DAY_MS); }
function daysUntil(key) { return key ? calendarDays(Date.now(), dayStart(key)) : 0; }
function formatDate(key, opts = {day: "numeric", month: "short", year: "numeric"}) { return key ? new Date(key + "T12:00:00").toLocaleDateString("pt-BR", opts) : "—"; }
function relativeDay(ts) {
  const diff = calendarDays(Date.now(), ts);
  if (diff <= 0) return "hoje";
  if (diff === 1) return "amanhã";
  if (diff < 31) return "em " + diff + " d";
  if (diff < 365) return "em " + Math.round(diff / 30.4) + " meses";
  return "em " + (diff / 365).toLocaleString("pt-BR", {maximumFractionDigits: 1}) + " anos";
}
function formatDuration(seconds) {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return s + " s";
  const m = Math.floor(s / 60), rest = s % 60;
  if (m < 60) return m + " min" + (rest && m < 10 ? " " + rest + " s" : "");
  return Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") + " min";
}

// ---------- Armazenamento simples (configurações) ----------
function safeRead(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch (e) { return fallback; }
}
function safeWrite(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { setStatus("Não foi possível salvar os dados. Exporte um backup e confira o espaço em disco.", "error"); return false; }
}
/* Configurações que valem em todos os aparelhos (vão junto na sincronização pelo GitHub). Tema, voz e afins ficam em cada um.
   `syncAt` só muda quando uma destas muda: assim, trocar o tema no PC não “ganha” de um capítulo novo marcado no celular. */
// convFlow (modo da Conversa) não tem valor de fábrica de propósito: indefinido fica fora da chave e não muda o syncAt de ninguém.
const SYNCED_SETTINGS = ["newLimit", "reviewLimit", "newOrder", "retention", "medShare", "nwChapter", "msLesson", "levelGate", "mineReview", "plan", "fsrsWeights", "fsrsInfo", "readingGoal", "provaPack", "convFlow"];
function syncedSettings(s = settings) { const out = {}; for (const k of SYNCED_SETTINGS) if (s[k] !== undefined) out[k] = s[k]; return out; }
// Valores de fábrica (lidos antes de init carregar as configurações salvas): um aparelho novo não “ganha” do outro.
const SYNCED_DEFAULT = JSON.stringify(syncedSettings());
function saveSettings() {
  const key = JSON.stringify(syncedSettings());
  if (key !== settings.syncKey) { settings.syncKey = key; settings.syncAt = key === SYNCED_DEFAULT && !settings.syncAt ? 0 : Date.now(); }
  return safeWrite(KEY_SETTINGS, settings);
}

// ---------- Progresso no IndexedDB (um registro por frase + histórico de revisões) ----------
const dirtyCards = new Set(), revlogAdds = [], revlogDeletes = [];
let dirtyAll = false, flushTimer = null, flushing = null;
// Se a leitura do progresso falhar, nada é gravado nesta sessão: gravar o estado vazio apagaria os dados.
let progressReadFailed = false;
const PROGRESS_READ_MSG = "Não consegui ler o seu progresso salvo. Para não apagar nada, o app não vai gravar nesta sessão: feche e abra de novo. Se continuar, restaure um backup (Configurações).";
function hasAnyProgress(p = progress) {
  if (!p) return false;
  const practice = p.practice || {};
  return Object.keys(p.cards || {}).length > 0 || Object.keys(p.days || {}).length > 0 || Object.keys((p.mine || {}).items || {}).length > 0
    || Object.keys(practice.scenes || {}).length > 0 || Object.keys(practice.pron || {}).length > 0
    || ((practice.conversa || {}).sessions || []).length > 0 || ((practice.f432 || {}).sessions || []).length > 0 || Object.keys((practice.reading || {}).days || {}).length > 0
    || !!practice.skills?.length || !!practice.rex?.at || !!practice.gram?.tries?.length || Object.keys((practice.gram || {}).topics || {}).length > 0 || Object.keys((practice.bookWords || {}).items || {}).length > 0 || Object.keys((practice.escrita || {}).texts || {}).length > 0 || !!(p.schedule && p.schedule.updatedAt);
}
function idb(req) { return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); }); }
function openDataDB() {
  return new Promise(resolve => {
    if (!("indexedDB" in window)) { resolve(null); return; }
    let req;
    try { req = indexedDB.open(DATA_DB_NAME, 1); } catch (e) { resolve(null); return; }
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains("cards")) d.createObjectStore("cards", {keyPath: "id"});
      if (!d.objectStoreNames.contains("revlog")) d.createObjectStore("revlog", {keyPath: "id"});
      if (!d.objectStoreNames.contains("meta")) d.createObjectStore("meta", {keyPath: "key"});
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}
async function loadProgressFromDB() {
  const tx = dataDb.transaction(["cards", "meta"], "readonly");
  const [rows, found] = await Promise.all([idb(tx.objectStore("cards").getAll()), idb(tx.objectStore("meta").get("progress"))]);
  // Banco realmente vazio: null. Frases sem o registro geral (gravação interrompida) ainda são progresso.
  if (!found && !rows.length) return null;
  const meta = found || {};
  const raw = {cards: {}, days: meta.days, reviewDays: meta.reviewDays, dayStats: meta.dayStats, errorStats: meta.errorStats, practice: meta.practice, schedule: meta.schedule, mine: meta.mine, lastBackupAt: meta.lastBackupAt, resetAt: meta.resetAt};
  for (const row of rows) { const {id, ...rest} = row; raw.cards[id] = rest; }
  const clean = sanitizeProgress(raw);
  if (Object.keys(clean.cards).length !== rows.length || rows.some(r =>
      ["production","listening"].some(mode => r[mode] && !clean.cards[r.id]?.[mode])))
    throw Error("O banco contém registros de cartões ilegíveis.");
  return clean;
}
function saveProgress(ids) {
  if (ids === "all") dirtyAll = true;
  else if (ids) for (const id of [].concat(ids)) dirtyCards.add(id);
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flushProgress, 250);
  scheduleAutoBackup();
}
let flushRetries = 0;
const WRITE_FAILED = "A gravação local falhou. Mantenha o Satz aberto e exporte um backup.";
async function flushProgress() {
  clearTimeout(flushTimer);
  if (progressReadFailed) { setStatus(PROGRESS_READ_MSG, "error"); return false; }
  while (flushing) await flushing;
  if (!dataDb) {
    if (!safeWrite(KEY_PROGRESS, progress)) return false;
    dirtyCards.clear(); dirtyAll = false; revlogAdds.length = 0; revlogDeletes.length = 0;
    return true;
  }
  const everything = dirtyAll, ids = everything ? Object.keys(progress.cards) : [...dirtyCards];
  const adds = revlogAdds.splice(0), dels = revlogDeletes.splice(0);
  dirtyAll = false;
  dirtyCards.clear();
  // Só o dono da promessa repõe o lote. Um erro de requisição também pode gerar abort.
  flushing = new Promise(resolve => {
    let tx;
    try {
      tx = dataDb.transaction(["cards", "revlog", "meta"], "readwrite");
      tx.oncomplete = () => resolve(true);
      tx.onabort = () => resolve(false);
      tx.onerror = () => {
        try { tx.abort(); } catch { /* cancelamento já em curso */ }
      };
      const store = tx.objectStore("cards"), log = tx.objectStore("revlog");
      if (everything) store.clear();
      for (const id of ids) { const rec = progress.cards[id]; if (rec) store.put({id, ...rec}); else if (!everything) store.delete(id); }
      for (const entry of adds) log.put(entry);
      for (const id of dels) log.delete(id);
      tx.objectStore("meta").put({key: "progress", days: progress.days, reviewDays: progress.reviewDays, dayStats: progress.dayStats,
        errorStats: progress.errorStats || {}, practice: progress.practice || {scenes: {}, pron: {}}, schedule: progress.schedule || defaultSchedule(), mine: progress.mine || {items: {}}, lastBackupAt: progress.lastBackupAt || 0, resetAt: progress.resetAt || 0});
    } catch (e) {
      try { tx?.abort(); } catch { /* transação já encerrada */ }
      reportError("salvar", e.message, e.stack);
      resolve(false);
    }
  });
  const ok = await flushing;
  flushing = null;
  if (ok) { flushRetries = 0; return true; }
  if (everything) dirtyAll = true;
  else for (const id of ids) dirtyCards.add(id);
  // Preserva também alterações feitas enquanto a transação estava em andamento.
  for (const [batch, queue] of [[adds, revlogAdds], [dels, revlogDeletes]]) {
    for (let end = batch.length; end > 0; end -= 4096)
      queue.unshift(...batch.slice(Math.max(0, end - 4096), end));
  }
  if (flushRetries < 2) {
    clearTimeout(flushTimer);
    flushTimer = setTimeout(flushProgress, [500, 2000][flushRetries++]);
  }
  setStatus(WRITE_FAILED, "error");
  return false;
}
async function readRevlog() {
  if (!dataDb) return [];
  await flushProgress();
  return idb(dataDb.transaction("revlog", "readonly").objectStore("revlog").getAll());
}
function reviewReasons(why) {
  return Array.isArray(why) ? ERROR_REASONS.filter(r => why.includes(r.id)).map(r => r.id) : [];
}
function validStudyDay(day, ts) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const midnight = Date.parse(day+"T00:00:00Z");
  return ts >= midnight-14*3600000 && ts < midnight+36*3600000 &&
    new Date(midnight).toISOString().slice(0,10) === day;
}
function sanitizeRevlog(list) {
  if (!Array.isArray(list)) return [];
  const result = [];
  for (const r of list) {
    if (!r || typeof r.id !== "string" || !r.id.length || r.id.length >= 80 || typeof r.cardId !== "string" ||
        !CARD_ID.test(r.cardId) || !["production","listening"].includes(r.mode) || ![1,2,3,4].includes(Number(r.g))) continue;
    const ts = Number(r.ts), ms = Number(r.ms);
    if (!Number.isFinite(ts) || ts < 0 || ts >= 253402214400000) continue;
    const event = {id:r.id, cardId:r.cardId, mode:r.mode, g:Number(r.g), ts, ms:Number.isFinite(ms) ? Math.max(0, ms) : 0};
    const why = reviewReasons(r.why);
    if (why.length) event.why = why;
    if (typeof r.repeat === "boolean") event.repeat = r.repeat;
    // Aceita a data civil do aparelho que registrou o evento, inclusive em viagem.
    if (validStudyDay(r.day, ts)) event.day = r.day;
    result.push(event);
  }
  return result;
}

// Os arquivos de ambos os aparelhos já podem conter as mesmas revisões.
// Preserva campos que uma versão antiga do aplicativo não conhece.
function reviewUnion(local, incoming, deleted = []) {
  const rows = new Map(), writes = new Map();
  for (const r of local) rows.set(r.id, r);
  for (const r of incoming) {
    const old = rows.get(r.id);
    let next = r;
    if (old) {
      if (old.cardId !== r.cardId || old.mode !== r.mode || old.ts !== r.ts) continue;
      next = {...old};
      if (!old.day && r.day) next.day = r.day;
      if (old.repeat == null && r.repeat != null) next.repeat = r.repeat;
      if (r.why?.length) next.why = reviewReasons([...(old.why || []), ...r.why]);
      if (next.day === old.day && next.repeat === old.repeat &&
          (next.why || []).join() === (old.why || []).join()) continue;
    }
    rows.set(r.id, next);
    writes.set(r.id, next);
  }
  for (const id of deleted) { rows.delete(id); writes.delete(id); }
  return {rows, writes};
}

function reconcileReviewTotals(target, incoming, rows) {
  const events = new Map(), errors = new Map();
  for (const r of rows.values()) {
    const day = r.day || dateKey(new Date(r.ts));
    if (!events.has(day)) events.set(day, {reviews:0, again:0, repeat:0, ms:0});
    const e = events.get(day);
    e.reviews++;
    if (r.g === 1) e.again++;
    if (r.repeat) e.repeat++;
    e.ms += r.ms || 0;
    for (const reason of r.why || []) errors.set(reason, (errors.get(reason) || 0) + 1);
  }
  // Apresentações também contam como novas, mesmo sem avaliação.
  const introduced = new Map();
  for (const c of Object.values(target.cards)) if (c.introducedAt > 0 && c.introducedAt < 253402214400000) {
    const day = c.introducedDay || dateKey(new Date(c.introducedAt));
    introduced.set(day, (introduced.get(day) || 0) + 1);
  }
  const days = new Set([...events.keys(), ...Object.keys(incoming.dayStats), ...Object.keys(incoming.days),
    ...Object.keys(incoming.reviewDays), ...introduced.keys()]);
  for (const day of days) {
    const a = target.dayStats[day] || {}, b = incoming.dayStats[day] || {}, e = events.get(day) || {};
    // Histórico parcial ou anterior ao registro de eventos: manter o maior total comprovado.
    const max = key => Math.max(a[key] || 0, b[key] || 0, e[key] || 0);
    const reviews = max("reviews"), fresh = Math.max(max("fresh"), introduced.get(day) || 0);
    const extra = Math.max(0, (target.days[day] || 0) - (a.reviews ?? reviews),
      (incoming.days[day] || 0) - (b.reviews ?? reviews));
    if (reviews || extra) target.days[day] = reviews + extra;
    const repeat = Math.max(target.reviewDays[day] || 0, incoming.reviewDays[day] || 0, e.repeat || 0);
    if (repeat) target.reviewDays[day] = repeat;
    if (reviews || fresh || target.dayStats[day] || incoming.dayStats[day])
      target.dayStats[day] = {reviews, again:max("again"), fresh, ms:max("ms")};
  }
  for (const [key, n] of Object.entries(incoming.errorStats)) errors.set(key, Math.max(n, errors.get(key) || 0));
  for (const [key, n] of errors) target.errorStats[key] = Math.max(target.errorStats[key] || 0, n);
}

// ---------- Tags ----------
function parseTags(tags) {
  const map = {};
  for (const t of tags.trim().split(/\s+/)) {
    const i = t.indexOf("::");
    if (i < 1) continue;
    const key = t.slice(0, i);
    (map[key] || (map[key] = [])).push(t.slice(i + 2));
  }
  return map;
}
const TAG_SLOT = Symbol("tags"), NO_TAGS = Object.freeze([]);
function tagsOf(card) {
  const kept = card[TAG_SLOT];
  if (kept && kept.src === card.tags) return kept.map;
  let entry = tagIndex.get(card.id);
  if (!entry || entry.src !== card.tags) { entry = {src: card.tags, map: parseTags(card.tags)}; tagIndex.set(card.id, entry); }
  if (Object.isExtensible(card)) Object.defineProperty(card, TAG_SLOT, {value: entry, writable: true, configurable: true, enumerable: false});
  return entry.map;
}
function tagValues(card, key) { return tagsOf(card)[key] || NO_TAGS; }
function tag(card, key) { return tagValues(card, key)[0] || ""; }
function hasTag(card, key, value) { return tagValues(card, key).includes(value); }
/* Auditoria do catálogo (out/2026): escondidos não entram como novos (os já estudados seguem nas revisões);
   o pacote Prova Goethe B2 (formato da prova: debate, Vortrag, resumo de texto…) só entra com a opção ligada. */
function isHiddenCard(card) { return hasTag(card, "Ausblenden", "1"); }
function isProvaCard(card) { return hasTag(card, "Paket", "Prova"); }
/* Frase de exercício do Menschen (revisão de nov/2026): fica na aula guiada e em “Estudar estas frases”, fora do treino do dia a dia. */
function isMenschenOnly(card) { return hasTag(card, "Nur", "Menschen"); }
function isMedical(card) { return hasTag(card, "Bereich", "Medizin") || tagValues(card, "Thema").some(t => MEDICAL_THEMES.has(t)); }
function functionLabel(value) {
  if (FUNCTION_FIXES[value]) return FUNCTION_FIXES[value];
  const words = value.replace(/([a-z])([A-Z])/g, "$1 $2");
  return (words.charAt(0) + words.slice(1).toLowerCase()).replace(/cao\b/g, "ção").replace(/coes\b/g, "ções").replace(/ao\b/g, "ão");
}
function tagLabel(key, value) {
  if (key === "Funktion") return functionLabel(value);
  if (key === "Bezug") return REF_LABELS.get(value) || value;
  return (TAG_VALUE_LABELS[key] && TAG_VALUE_LABELS[key][value]) || value;
}
function splitSituation(text) {
  const m = text.match(/^\[(du|Sie|ihr|neutro|escrito)\]\s*/);
  return m ? {reg: m[1], text: text.slice(m[0].length)} : {reg: "", text};
}
function regChip(reg) {
  if (!reg || !REGISTER_CHIPS[reg]) return null;
  const [label, hint] = REGISTER_CHIPS[reg];
  return h("span", {class: "reg reg-" + reg, title: hint}, label, h("small", null, "· " + hint));
}
function normalizeSearch(text) { return text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLocaleLowerCase("de").replace(/ß/g, "ss"); }

// ---------- Progresso por card ----------
function modeProgress(id, mode) { return (progress.cards[id] || {})[mode] || null; }
function cardProgress(id) { return progress.cards[id] || null; }
function studied(card) {
  const p = cardProgress(card.id);
  return !!(p && ((p.production && p.production.lastGrade !== "again") || (p.listening && p.listening.lastGrade !== "again")));
}
function isLeech(card, mode) {
  const p = cardProgress(card.id);
  if (!p) return false;
  return (mode ? [mode] : ["production", "listening"]).some(m => p[m] && (p[m].lapses || 0) >= LEECH_LAPSES);
}
function cardStatus(card) {
  const p = cardProgress(card.id);
  const records = p ? [p.production, p.listening].filter(Boolean) : [];
  if (!records.length) return {key: "new", label: "Nova"};
  if (isLeech(card)) return {key: "leech", label: "Difícil"};
  if (!records.some(r => r.lastGrade !== "again")) return {key: "learning", label: "Aprendendo"};
  return {key: "learned", label: "Revisão " + relativeDay(Math.min(...records.map(r => r.due)))};
}
/* Quantas frases foram apresentadas hoje, por modo do cartão (a cota da Produção não gasta com a compreensão, e vice-versa). */
const LISTEN_NEW_PER_DAY = 3;
function introducedToday(modus = "Produktion") {
  let n = 0;
  const today = dateKey();
  for (const [id, p] of Object.entries(progress.cards)) {
    if (!p || !p.introducedAt || dateKey(new Date(p.introducedAt)) !== today) continue;
    const c = byId.get(id);
    if ((c ? tag(c, "Modus") : "Produktion") === modus) n++;
  }
  return n;
}

// ---------- Agendamento (FSRS) ----------
function currentWeights() { return FSRS.validWeights(settings.fsrsWeights) ? settings.fsrsWeights : FSRS.DEFAULT_W; }
function easeFromDifficulty(d) { return Math.round((1.3 + (10 - d) * 1.9 / 9) * 100) / 100; }
function scheduleAll(prev, now) {
  const w = currentWeights();
  const hasState = !!(prev && prev.stability > 0 && Number.isFinite(prev.lastReviewed));
  const elapsed = hasState ? Math.max(0, calendarDays(prev.lastReviewed, now)) : 0;
  const state = hasState ? {s: prev.stability, d: prev.difficulty} : null;
  const out = {};
  for (const grade of GRADES) {
    const g = GRADE_NUM[grade], next = FSRS.step(w, state, g, elapsed);
    out[grade] = {stability: next.s, difficulty: next.d, interval: g === 1 ? 0 : FSRS.interval(next.s, settings.retention)};
  }
  out.hard.interval = Math.min(out.hard.interval, out.good.interval);
  out.good.interval = Math.max(out.good.interval, out.hard.interval + 1);
  out.easy.interval = Math.max(out.easy.interval, out.good.interval + 1);
  for (const grade of GRADES) out[grade].due = grade === "again" ? now + 60000 : addDays(now, out[grade].interval);
  return out;
}
function formatInterval(days) {
  if (!days) return "< 1 min";
  if (days < 31) return days + " d";
  if (days < 365) { const m = days / 30.4; return m.toLocaleString("pt-BR", {maximumFractionDigits: m < 10 ? 1 : 0}) + (m < 2 ? " mês" : " meses"); }
  const y = days / 365;
  return y.toLocaleString("pt-BR", {maximumFractionDigits: 1}) + (y < 2 ? " ano" : " anos");
}

// ---------- Catálogo ----------
function normalizeCard(row) { return {id: row[0].trim(), situacao: row[1].trim(), frase: row[2].trim(), audio: row[3].trim(), traducao: row[4].trim(), molde: row[5].trim(), alvo: row[6].trim(), tags: row[7].trim()}; }
function parseTSV(text, fileName) {
  const rows = [], errors = [], lines = text.replace(/^﻿/, "").split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], where = fileName + ":" + (i + 1);
    if (!line.trim() || line.startsWith("#")) continue;
    const row = line.split("\t");
    if (row.length !== 8) { errors.push(where + " tem " + row.length + " colunas; esperadas 8."); continue; }
    const card = normalizeCard(row);
    if (!/^K[123]-\d{4,}$/.test(card.id)) { errors.push(where + " tem ID inválido."); continue; }
    if (!card.situacao || !card.frase || !card.traducao) { errors.push(where + " tem campos essenciais vazios."); continue; }
    if (!/^\[(du|Sie|ihr|neutro|escrito)\]/.test(card.situacao)) { errors.push(where + " precisa começar com [du], [Sie], [ihr], [neutro] ou [escrito]."); continue; }
    const tags = parseTags(card.tags), missing = REQUIRED_TAGS.filter(k => !(tags[k] || []).length);
    if (missing.length) { errors.push(where + " sem tags: " + missing.join(", ") + "."); continue; }
    const first = k => (tags[k] || [])[0];
    if (!["Produktion", "Verstehen"].includes(first("Modus")) || !["1", "2", "3"].includes(first("Prio")) || !["1", "2", "3"].includes(first("Schicht")) || !["A1", "A2", "B1", "B2"].includes(first("Niveau"))) {
      errors.push(where + " tem valor inválido em Modus, Prio, Schicht ou Niveau."); continue;
    }
    rows.push(card);
  }
  return {rows, errors};
}
function openCatalogDB() {
  return new Promise(resolve => {
    if (!("indexedDB" in window)) { resolve(null); return; }
    let req;
    try { req = indexedDB.open(DB_NAME, 1); } catch (e) { resolve(null); return; }
    req.onupgradeneeded = () => { const d = req.result; if (!d.objectStoreNames.contains("cards")) d.createObjectStore("cards", {keyPath: "id"}); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
    req.onblocked = () => resolve(null);
  });
}
function readCatalog() {
  return new Promise(resolve => {
    if (!db) { resolve(safeRead(KEY_CATALOG_FALLBACK, [])); return; }
    const req = db.transaction("cards", "readonly").objectStore("cards").getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}
function writeCatalog(rows) {
  return new Promise((resolve, reject) => {
    if (!db) {
      const merged = new Map(cards.map(c => [c.id, c]));
      rows.forEach(c => merged.set(c.id, c));
      if (safeWrite(KEY_CATALOG_FALLBACK, Array.from(merged.values()))) resolve(); else reject(new Error("Limite do armazenamento local."));
      return;
    }
    try {
      const tx = db.transaction("cards", "readwrite"), store = tx.objectStore("cards");
      rows.forEach(c => store.put(c));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error("Falha ao salvar catálogo."));
      tx.onabort = () => reject(tx.error || new Error("Importação interrompida."));
    } catch (e) { reject(e); }
  });
}
function refreshCards() {
  cards.sort((a, b) => compareCardIds(a.id,b.id));
  byId = new Map(cards.map(c => [c.id, c]));
  searchIndex.clear();
  for (const c of cards) searchIndex.set(c.id, normalizeSearch([c.id, c.situacao, c.frase, c.traducao, c.molde, c.alvo].join(" \u0001 ")));
  $("importCount").textContent = cards.length.toLocaleString("pt-BR") + " frases no catálogo";
}
async function importTSV(files) {
  if (!files.length) return;
  const parsed = [], errors = [], seen = new Set();
  for (const f of files) {
    let data;
    try { data = await f.text(); } catch (e) { errors.push("Não consegui ler " + f.name + "."); continue; }
    const result = parseTSV(data, f.name);
    errors.push(...result.errors);
    for (const c of result.rows) {
      if (seen.has(c.id)) errors.push("ID repetido entre os arquivos selecionados: " + c.id + ".");
      seen.add(c.id);
      parsed.push(c);
    }
  }
  if (errors.length) { setStatus("Importação cancelada. " + errors.slice(0, 3).join(" ") + (errors.length > 3 ? " Mais " + (errors.length - 3) + " erro(s)." : ""), "error"); return; }
  if (!parsed.length) { setStatus("Nenhuma frase encontrada nos arquivos.", "error"); return; }
  const oldCount = parsed.filter(c => byId.has(c.id)).length;
  try {
    await writeCatalog(parsed);
    const merged = new Map(cards.map(c => [c.id, c]));
    parsed.forEach(c => merged.set(c.id, c));
    cards = Array.from(merged.values());
    refreshCards();
    refreshAll();
    setStatus("Importadas " + parsed.length + " frases: " + (parsed.length - oldCount) + " novas e " + oldCount + " atualizadas. Progresso preservado.", "success");
  } catch (e) { setStatus("Falha ao salvar os lotes: " + e.message, "error"); }
}

// ---------- Navegação ----------
const VIEWS = ["home", "hub", "practice", "scenes", "conversa", "minhas", "pron", "reading", "escrita", "menschen", "artigos", "plan", "template", "activation", "exam", "catalog", "grammar", "coverage", "settings"];
function showView(view) {
  if (!VIEWS.includes(view)) return;
  // Trocar de tela pelo menu ou por atalho fecha o diálogo aberto (senão ele fica por cima da tela nova).
  if (view !== currentView) document.querySelectorAll("dialog[open]").forEach(d => d.close());
  if (session.active && view !== "practice") endSession();
  if (!$("contPlayer").hidden && view !== "practice") stopContinuous();
  if (speedOpen() && view !== "practice") stopSpeedRound();
  if (currentView === "reading" && view !== "reading") { saveBookPosition(); stopReadingAudio(); }
  if (currentView === "scenes" && view !== "scenes") { scene.token++; if (scene.clip) { scene.clip.stop(); scene.clip = null; } }
  if (currentView === "conversa" && view !== "conversa") convLeave();
  if (currentView === "menschen" && view !== "menschen") msStop();
  if (currentView === "artigos" && view !== "artigos" && art.clip) art.clip.stop();
  if (currentView === "grammar" && view !== "grammar" && typeof gbStop === "function") gbStop();
  if (view !== "grammar" && satz.on) satzPara();
  if (currentView !== view) stopAudio();
  // Medidas do menu antes de mexer na página; as outras (rolagem, pílula) ficam para o fim. Assim a tela é calculada uma vez só.
  navAntes();
  levelMemo = {stats: null};
  try { showViewNow(view); } finally { levelMemo = null; navDepois(); }
}
function showViewNow(view) {
  currentView = view;
  document.body.dataset.view = view;
  all(".view").forEach(e => { e.hidden = e.id !== "view-" + view; e.classList.remove("vt"); });
  updateNav(view);
  if (typeof convOpenMark === "function") convOpenMark();
  if (typeof msOpenMark === "function") msOpenMark();
  if (view === "home") renderHome();
  if (view === "hub") renderHub();
  if (view === "practice") renderPracticeSetup();
  if (view === "plan") { renderPlan(); tutorRender(); }
  if (view === "scenes") renderScenes();
  if (view === "conversa") renderConversa();
  if (view === "minhas") renderMinhas();
  if (view === "pron") renderPron();
  if (view === "escrita") renderEscrita();
  if (view === "menschen") renderMenschen();
  if (view === "artigos") renderArtigos();
  if (view === "reading") renderReading();
  else if (typeof rdApplyFocus === "function") rdApplyFocus();
  if (view === "grammar") renderGrammar();
  if (view === "catalog") renderCatalog();
  if (view === "coverage") renderCoverage();
  if (view === "template") renderTemplateCount();
  if (view === "settings") renderSettings();
}

// ---------- Início ----------
function countDue(mode) {
  const end = dayStart(dateAfter(1));
  let n = 0;
  for (const [id, p] of Object.entries(progress.cards)) {
    const r = p && p[mode];
    if (!r || r.due >= end) continue;
    const c = byId.get(id);
    if (!c || (mode === "production" && tag(c, "Modus") !== "Produktion")) continue;
    n++;
  }
  return n;
}
function newAvailableToday(plan = dayPlan()) {
  const left = Math.max(0, plan.newLimit - introducedToday());
  let unseen = 0;
  for (const c of cards) {
    if (unseen >= left) break;
    if (!progress.cards[c.id] && tag(c, "Modus") === "Produktion") unseen++;
  }
  return Math.min(left, unseen);
}
function pendingToday() { const t = todayLoad(); return t.dueProd + t.dueListen + t.fresh; }
/* Sequência: dias de plantão e pós-plantão sem estudo não quebram a sequência (nem contam). */
function streak() {
  let count = 0;
  const d = new Date();
  if (!intensiveCount(dateKey(d))) d.setDate(d.getDate() - 1);
  for (let guard = 0; guard < 3650; guard++, d.setDate(d.getDate() - 1)) {
    const key = dateKey(d);
    if (intensiveCount(key)) count++;
    else if (!isRestDay(key)) break;
  }
  return count;
}
function bestStreak() {
  const keys = intensiveDates().filter(k => intensiveCount(k)>0).sort();
  if (!keys.length) return 0;
  let best = 0, run = 0;
  const today = dateKey();
  for (let key = keys[0], i = 0; key <= today && i < 7300; key = shiftKey(key, 1), i++) {
    if (intensiveCount(key)>0) best = Math.max(best, ++run);
    else if (!isRestDay(key)) run = 0;
  }
  return best;
}
function averageSeconds() {
  let reviews = 0, ms = 0;
  for (const s of Object.values(progress.dayStats || {})) { reviews += s.reviews || 0; ms += s.ms || 0; }
  return reviews >= 10 ? Math.min(60, Math.max(5, ms / reviews / 1000)) : 12;
}
function accuracy30() {
  let reviews = 0, again = 0;
  for (let i = 0; i < 30; i++) { const s = (progress.dayStats || {})[dateAfter(-i)]; if (s) { reviews += s.reviews || 0; again += s.again || 0; } }
  return {reviews, pct: reviews ? Math.round((reviews - again) / reviews * 100) : null};
}
function forecastCounts(days) {
  const counts = new Array(days).fill(0), todayStart = dayStart(dateKey());
  for (const p of Object.values(progress.cards)) {
    for (const mode of ["production", "listening"]) {
      const r = p && p[mode];
      if (!r) continue;
      const offset = Math.max(0, Math.floor((dayStart(dateKey(new Date(r.due))) - todayStart) / DAY_MS));
      if (offset < days) counts[offset]++;
    }
  }
  return counts;
}
function statTile(iconName, label, value, sub, tone) {
  return h("div", {class: "stat" + (tone ? " " + tone : "")},
    h("span", {class: "stat-icon"}, icon(iconName)),
    h("div", null, h("span", {class: "stat-label", text: label}), h("b", {text: value}), sub ? h("small", {text: sub}) : null));
}
function renderHome() {
  const load = todayLoad(), {dueProd, fresh} = load;
  renderShiftToday(load);
  renderHoje(load);
  const goal = nextCando();
  // Meta concreta (o que você já consegue fazer), com o estado em palavras; o número fica como detalhe.
  if (goal) {
    const state = goal.pct < .1 ? "começando" : goal.pct < .5 ? "em desenvolvimento" : "quase lá";
    const bar = h("i");
    setWidth(bar, goal.pct / CANDO_DONE * 100);
    fill($("heroGoal"), h("span", {class: "goal-label", text: "Próxima meta"}), h("b", {text: goal.text}),
      h("span", {class: "goal-state", title: goal.learned + " de " + goal.total + " frases dessa meta já estudadas; ela fica pronta com " + Math.round(CANDO_DONE * 100) + "%."}, h("span", {class: "goal-bar"}, bar), state));
  } else $("heroGoal").replaceChildren();
  const st = streak(), groups = cardGroups(), learned = cards.filter(studied).length;
  $("homeLearned").textContent = learned.toLocaleString("pt-BR") + (learned === 1 ? " frase" : " frases") + (cards.length ? " · " + (learned / cards.length * 100).toLocaleString("pt-BR", {maximumFractionDigits: 1}) + "% do catálogo" : "");
  // Por nível do Quadro Europeu (A1…B2) + alemão médico; as camadas K1–K3 e as prioridades do catálogo não dizem nada a quem estuda.
  const rows = HOME_LEVELS.map(([lv, name]) => {
    const subset = groups.get("nivel:" + lv) || [];
    return levelRow(lv === "med" ? "FSP" : lv, name, subset.filter(studied).length, subset.length);
  });
  $("layerMetrics").replaceChildren(...rows);
  renderHeatmap();
  renderForecast();
  renderBackupReminder();
  const totalReviews = Object.values(progress.days).reduce((a, b) => a + Number(b || 0), 0);
  $("welcome").hidden = !!settings.welcomeDismissed || totalReviews > 0;
  updateNavBadges(dueProd + fresh, st);
}
const EXT_BACKUP_STALE = 3 * DAY_MS;
/* No computador, o aviso só aparece quando a cópia em outro disco falta, falha ou está velha; no navegador, lembra de exportar. */
function renderBackupReminder() {
  const show = (text, ext) => {
    $("backupReminder").hidden = !text;
    $("backupReminderText").textContent = text || "";
    $("reminderExport").hidden = !!ext;
    $("reminderExtChoose").hidden = !ext;
  };
  if (!hasAnyProgress() || progressReadFailed) { show(""); return; }
  if (window.satzDesktop && desktopInfo) {
    if (desktopInfo.localBackupError) { show("Não foi possível gravar a cópia local. Confira o espaço livre e exporte um backup.", false); return; }
    const ext = desktopInfo.extBackup || {};
    if (!ext.dir) { show("Seu backup automático só existe neste disco. Escolha uma pasta em outro disco (D: ou HD externo) para ele sobreviver a uma formatação.", true); return; }
    if (ext.error || !ext.available) { show("Não consegui copiar o backup para " + ext.dir + (ext.error ? " (" + ext.error.replace(/\.$/, "") + ")" : "") + ". Confira se o disco está conectado.", true); return; }
    // A cópia é feita logo depois de cada estudo; só avisa se houve estudo depois da última cópia e ela já tem dias.
    const lastStudy = Math.max(0, ...Object.keys(progress.days).map(d => dayStart(d)));
    show(lastStudy > ext.last && Date.now() - ext.last > EXT_BACKUP_STALE ? "A última cópia em outro disco é de " + new Date(ext.last).toLocaleDateString("pt-BR") + ". Abra as Configurações e use “Copiar agora”." : "", true);
    return;
  }
  const firstDay = Object.keys(progress.days).sort()[0];
  const last = Number(progress.lastBackupAt || 0) || (firstDay ? dayStart(firstDay) : Date.now());
  show(Date.now() - last < 7 * DAY_MS ? "" : "Lembrete semanal: exporte seu progresso e guarde uma cópia fora deste computador.");
}
async function chooseExtBackup() {
  const info = await window.satzDesktop.chooseExtBackupDir();
  if (!info) return;
  desktopInfo.extBackup = info;
  await flushAutoBackup();
  renderDesktopSettings();
  renderBackupReminder();
  const ext = desktopInfo.extBackup || {};
  if (ext.error) setStatus("A pasta foi escolhida, mas a cópia falhou: " + ext.error, "error");
  else setStatus(hasAnyProgress() ? "Cópia feita em " + ext.dir + ". Daqui para frente, ela é atualizada a cada estudo." : "Pasta escolhida: " + ext.dir + ". A primeira cópia sai depois do seu próximo estudo.", "success");
}

// ---------- Restaurar ao abrir vazio ----------
let restoreCandidate = null;
async function offerRestore() {
  restoreCandidate = null;
  $("restoreOffer").hidden = true;
  // Depois de “Zerar progresso”, abrir vazio é o esperado: não oferece o backup antigo.
  if (!window.satzDesktop || progressReadFailed || hasAnyProgress() || progress.resetAt) return;
  let list = [];
  try { list = await window.satzDesktop.findBackups(); } catch (e) { reportError("procurar backups", e.message, e.stack); return; }
  for (const b of list) {
    // Confere o conteúdo antes de oferecer: um arquivo ilegível ou vazio passa para o próximo.
    try {
      const parsed = await parseBackup(await window.satzDesktop.readBackup(b.id));
      const p = sanitizeProgress(parsed.progress || parsed);
      if (!hasAnyProgress(p)) continue;
      restoreCandidate = {...b, parsed, studied: Object.keys(p.cards).length};
      break;
    } catch (e) { continue; }
  }
  if (!restoreCandidate) return;
  const c = restoreCandidate;
  $("restoreOfferText").textContent = "O app abriu sem progresso, mas encontrei um backup de " + new Date(c.savedAt).toLocaleString("pt-BR")
    + " (" + c.studied.toLocaleString("pt-BR") + " frases estudadas) em " + c.dir + ". Quer restaurar?";
  $("restoreOffer").hidden = false;
}
async function restoreFromOffer() {
  const c = restoreCandidate;
  if (!c) return;
  $("restoreOffer").hidden = true;
  restoreCandidate = null;
  try {
    const n = await restoreBackup(c.parsed);
    refreshAll();
    setStatus("Progresso restaurado do backup de " + new Date(c.savedAt).toLocaleDateString("pt-BR") + ": " + n.toLocaleString("pt-BR") + " frases.", "success");
  } catch (e) { setStatus("Não foi possível restaurar: " + e.message, "error"); }
}
function updateNavBadges(pending, st) {
  const badge = $("navDue");
  badge.textContent = pending > 99 ? "99+" : pending;
  badge.hidden = !pending;
  const hubBadge = $("navDueHub");
  if (hubBadge) { hubBadge.textContent = badge.textContent; hubBadge.hidden = !pending; }
  $("streakMini").textContent = st + (st === 1 ? " dia" : " dias");
  // Barra lateral: ritmo do dia no rodapé (na Hoje), livro em andamento e o selo do nível ao lado da marca.
  if (typeof updateSidebarStatus === "function") { updateSidebarStatus(); updateSidebarNow(); }
  const lv = $("brandLevel"), level = typeof currentLevel === "function" ? currentLevel() : "";
  if (lv && level) { if (lv.textContent !== level) lv.textContent = level; lv.title = "Seu nível atual: " + level; lv.hidden = false; }
}
/* As frases por nível (e as médicas) e por referência (Bezug): só muda quando o catálogo muda. */
let cardGroupsKept = {src: null, n: 0, map: null};
function cardGroups() {
  if (cardGroupsKept.src !== cards || cardGroupsKept.n !== cards.length) {
    const map = new Map(), put = (key, c) => { const l = map.get(key); if (l) l.push(c); else map.set(key, [c]); };
    for (const c of cards) {
      put("nivel:" + (isMedical(c) ? "med" : tag(c, "Niveau")), c);
      for (const code of new Set(tagValues(c, "Bezug"))) put("ref:" + code, c);
    }
    cardGroupsKept = {src: cards, n: cards.length, map};
  }
  return cardGroupsKept.map;
}
const HOME_LEVELS = [["A1", "Iniciante"], ["A2", "Básico"], ["B1", "Intermediário"], ["B2", "Avançado"], ["med", "Alemão médico"]];
function levelRow(code, name, done, total) {
  const bar = h("span"), pct = total ? done / total * 100 : 0;
  setWidth(bar, pct);
  return h("div", {class: "progress-row level-row" + (done ? "" : " is-empty")},
    h("span", {class: "pr-label"}, h("span", {class: "lv-pill", text: code}), h("span", {text: name})),
    h("span", {class: "pr-value", text: done ? done.toLocaleString("pt-BR") + " de " + total.toLocaleString("pt-BR") : total.toLocaleString("pt-BR") + " frases"}),
    h("div", {class: "track", role: "img", "aria-label": Math.round(pct) + "%"}, bar));
}
function progressRow(label, done, total) {
  const bar = h("span");
  setWidth(bar, total ? done / total * 100 : 0);
  return h("div", {class: "progress-row"},
    h("span", {class: "pr-label", text: label}),
    h("span", {class: "pr-value", text: done.toLocaleString("pt-BR") + " / " + total.toLocaleString("pt-BR")}),
    h("div", {class: "track", role: "img", "aria-label": Math.round(total ? done / total * 100 : 0) + "%"}, bar));
}
function renderHeatmap() {
  // Começa com 8 semanas e cresce com o histórico (até 26): um muro de dias vazios no começo só desanima.
  const first = intensiveDates().filter(k => intensiveCount(k)>0).sort()[0];
  const since = first ? Math.ceil((Date.now() - new Date(first + "T12:00:00").getTime()) / (7 * 86400000)) : 0;
  const box = $("heatmap"), weeks = Math.min(26, Math.max(8, since + 2)), today = new Date();
  box.style.setProperty("--hm", weeks <= 10 ? "26px" : weeks <= 16 ? "21px" : "18px");
  today.setHours(12, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - today.getDay() - (weeks - 1) * 7);
  const cells = [];
  let max = 0;
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const v = d > today ? -1 : intensiveCount(dateKey(d));
    cells.push([d, v]);
    max = Math.max(max, v);
  }
  box.replaceChildren(...cells.map(([d, v]) => {
    const level = v < 0 ? "future" : v === 0 ? 0 : Math.min(4, Math.ceil(v / Math.max(4, max) * 4));
    const shift = v < 0 ? "normal" : dayType(dateKey(d));
    const label = v < 0 ? "" : (v || "Nenhuma") + " atividade" + (v === 1 ? "" : "s") + " · " + d.toLocaleDateString("pt-BR", {weekday: "short", day: "numeric", month: "short"})
      + (shift !== "normal" ? " · " + SHIFT_LABELS[shift].toLowerCase() : "");
    return h("span", {class: "hm l" + level + (v === 0 && (shift === "plantao" || shift === "pos") ? " hm-plantao" : "") + (dateKey(d) === dateKey(today) ? " hm-today" : ""),
      title: label || null, role: label ? "img" : null, "aria-label": label || null, "data-label": label || null});
  }));
  // Ao lado: o número grande e dois fatos tirados das mesmas células (nada estimado).
  const studied = cells.filter(([, v]) => v > 0), active = studied.length;
  const week = cells.filter(([, v]) => v >= 0).slice(-7).filter(([, v]) => v > 0).length;
  const avg = active ? Math.round(studied.reduce((s, [, v]) => s + v, 0) / active) : 0;
  const info = $("heatmapInfo");
  if (!active) fill(info, h("span", {class: "heat-sub", text: "Seus dias de estudo aparecerão aqui."}));
  else fill(info, h("span", {class: "heat-big"}, h("b", {text: active}), " " + (active === 1 ? "dia" : "dias") + " com estudo"), h("span", {class: "sr-only", text: " "}),
    h("span", {class: "heat-sub", text: "nas últimas " + weeks + " semanas"}), h("span", {class: "sr-only", text: ". "}),
    h("span", {class: "heat-facts"},
      h("span", null, h("b", {text: week}), " dos últimos 7 dias", h("span", {class: "sr-only", text: "; "})),
      h("span", null, h("b", {text: avg}), " " + (avg === 1 ? "atividade" : "atividades") + " por dia de estudo")),
    h("span", {class: "heat-day", "aria-live": "polite"}));
  // Calendário recolhido por padrão: o resumo ao lado basta no dia a dia; abrir fica guardado.
  const open = localStorage.getItem("satzbausteine.heatOpen") === "1";
  $("homeHeat").classList.toggle("collapsed", !open);
  $("heatToggle").textContent = open ? "Recolher" : "Ver calendário";
  $("heatToggle").setAttribute("aria-expanded", String(open));
  if (!box.dataset.bound) {
    box.dataset.bound = "1";
    $("heatToggle").addEventListener("click", () => { localStorage.setItem("satzbausteine.heatOpen", $("homeHeat").classList.contains("collapsed") ? "1" : "0"); renderHeatmap(); });
    // Passar o mouse ou tocar num dia mostra o detalhe embaixo do resumo (o title continua para quem usa o mouse).
    const show = e => { const c = e.target.closest(".hm[data-label]"), out = info.querySelector(".heat-day"); if (c && out) out.textContent = c.dataset.label; };
    box.addEventListener("pointerover", show);
    box.addEventListener("click", show);
  }
}
function renderForecast() {
  const counts = forecastCounts(7), max = Math.max(1, ...counts);
  $("forecast").classList.toggle("empty", !counts.some(Boolean));
  $("forecast").replaceChildren(...counts.map((n, i) => {
    const d = new Date(dateAfter(i) + "T12:00:00"), bar = h("i");
    bar.style.height = Math.max(3, n / max * 100) + "%";
    return h("div", {class: "bar-col" + (i === 0 ? " today" : "")},
      h("b", {text: n}), bar,
      h("span", {text: i === 0 ? "Hoje" : d.toLocaleDateString("pt-BR", {weekday: "short"}).replace(".", "")}));
  }));
}

// ---------- Meu plano ----------
function planSettings() {
  const p = settings.plan && typeof settings.plan === "object" ? settings.plan : {};
  const plan = {move: p.move || monthsAfter(24), b1: p.b1 || monthsAfter(10), b2: p.b2 || monthsAfter(16), fsp: p.fsp || monthsAfter(27)};
  if (!settings.plan || Object.keys(plan).some(k => plan[k] !== p[k])) { settings.plan = plan; saveSettings(); }
  return plan;
}
function planNumbers() {
  const plan = planSettings();
  const production = cards.filter(c => tag(c, "Modus") === "Produktion");
  const unseen = production.filter(c => !cardProgress(c.id) || !cardProgress(c.id).introducedAt);
  const generalUnseen = unseen.filter(c => !isMedical(c)).length, medUnseen = unseen.filter(isMedical).length;
  // Só contam os dias em que entram frases novas (plantão e pós-plantão valem 0; folga vale mais).
  const dGeneral = Math.max(1, studyWeightUntil(plan.b2)), dMed = Math.max(1, studyWeightUntil(plan.fsp));
  const needGeneral = generalUnseen ? Math.ceil(generalUnseen / dGeneral) : 0;
  const needMed = medUnseen ? Math.ceil(medUnseen / dMed) : 0;
  let recentFresh = 0;
  for (let i = 0; i < 14; i++) recentFresh += ((progress.dayStats || {})[dateAfter(-i)] || {}).fresh || 0;
  const pace = recentFresh / 14, limit = Math.max(0, Number(settings.newLimit) || 0);
  const finishDays = daysToFinish(unseen.length, limit);
  return {plan, production: production.length, unseen: unseen.length, generalUnseen, medUnseen, needGeneral, needMed, need: needGeneral + needMed, pace, limit, finishDays};
}
function renderPlan() {
  const n = planNumbers(), plan = n.plan;
  for (const k of ["move", "b1", "b2", "fsp"]) $("plan-" + k).value = plan[k];
  $("planMedShare").value = Math.round((Number(settings.medShare) || 0) * 100);
  $("planMedShareValue").textContent = Math.round((Number(settings.medShare) || 0) * 100) + "%";
  const onTrack = n.limit >= n.need;
  const finish = Number.isFinite(n.finishDays) ? formatDate(dateAfter(n.finishDays), {month: "long", year: "numeric"}) : "—";
  const perDay = scheduleActive() ? " por dia comum" : " por dia";
  $("planSummary").replaceChildren(
    statTile("target", "Novas por dia necessárias", n.need ? String(n.need) : "0", n.need ? n.needGeneral + " gerais até o B2 + " + n.needMed + " médicas até a FSP" + (scheduleActive() ? " (por dia comum; a escala já está descontada)" : "") : "Catálogo inteiro já iniciado", onTrack ? "" : "warm"),
    statTile("today", "Seu limite atual", n.limit + perDay, "Média real nos últimos 14 dias: " + n.pace.toLocaleString("pt-BR", {maximumFractionDigits: 1})),
    statTile("book", "Frases ainda não vistas", n.unseen.toLocaleString("pt-BR"), n.generalUnseen.toLocaleString("pt-BR") + " gerais · " + n.medUnseen.toLocaleString("pt-BR") + " médicas"),
    statTile("flame", "No ritmo atual, termina em", finish, onTrack ? "Dentro do plano" : "Atrás do plano: aumente as novas por dia", onTrack ? "" : "warm"));
  $("planApply").hidden = n.limit === n.need || !n.need;
  $("planApply").textContent = "Usar " + n.need + " novas" + perDay;
  renderTimeline(plan);
  renderSchedule();
  const open = unlockedLevels();
  const levels = ["A1", "A2", "B1", "B2"].map(lv => {
    const subset = cards.filter(c => tag(c, "Niveau") === lv && !isMedical(c) && !nwLocked(c) && !msLocked(c));
    return progressRow("Nível " + lv + (settings.levelGate ? (open.has(lv) ? "" : " · bloqueado") : ""), subset.filter(studied).length, subset.length);
  });
  const med = cards.filter(isMedical);
  levels.push(progressRow("Alemão médico (FSP)", med.filter(studied).length, med.length));
  $("planLevels").replaceChildren(...levels);
  renderNicosWeg();
  renderCando();
  renderDiagnosis();
  renderDiktatStats();
}
function renderNicosWeg() {
  const select = $("nwChapter");
  if (!select.options.length) {
    const opts = names => names.map((name, i) => {
      const n = names === NW2_CHAPTERS ? NW_A2_BASE + i : i;
      return h("option", {value: String(n), text: (i ? "Capítulo " + i : "Início") + " · " + name});
    });
    select.append(h("optgroup", {label: "A1"}, ...opts(NW_CHAPTERS)), h("optgroup", {label: "A2"}, ...opts(NW2_CHAPTERS)));
  }
  select.value = String(Number.isFinite(Number(settings.nwChapter)) ? settings.nwChapter : 18);
  const nw = cards.filter(c => nwChapter(c) !== null);
  const open = nw.filter(c => !nwLocked(c)), seen = open.filter(c => cardProgress(c.id) && cardProgress(c.id).introducedAt).length;
  const later = nw.length - open.length;
  $("nwInfo").textContent = plural(open.length, "frase liberada", "frases liberadas") + ", " + plural(seen, "já apresentada", "já apresentadas") + (later ? " · " + plural(later, "espera", "esperam") + " os próximos capítulos." : " · todos os capítulos liberados.");
}
function renderTimeline(plan) {
  const today = dateKey(), points = [["Hoje", today, "now"], ["B1", plan.b1, "b1"], ["Certificado B2", plan.b2, "b2"], ["Mudança", plan.move, "move"], ["FSP", plan.fsp, "fsp"]]
    .filter(p => p[1]).sort((a, b) => a[1].localeCompare(b[1]));
  const start = dayStart(points[0][1]), end = dayStart(points[points.length - 1][1]), span = Math.max(1, end - start);
  const line = h("div", {class: "tl-line"});
  const fill = h("div", {class: "tl-fill"});
  setWidth(fill, (dayStart(today) - start) / span * 100);
  line.append(fill);
  // Rótulos a menos de ~110 px um do outro alternam em cima/embaixo (16% numa tela larga, bem mais no celular). Sem medir a página.
  const minGap = Math.max(16, 11000 / (navPhone() ? 330 : 860));
  let prevPos = -100, flipped = false;
  for (const [label, key, cls] of points) {
    const pos = (dayStart(key) - start) / span * 100;
    flipped = pos - prevPos < minGap ? !flipped : false;
    const mark = h("div", {class: "tl-mark tl-" + cls + (flipped ? " tl-flip" : "")}, h("i"), h("b", {text: label}), h("span", {text: formatDate(key, {month: "short", year: navPhone() ? "2-digit" : "numeric"})}));
    mark.style.left = pos + "%";
    line.append(mark);
    prevPos = pos;
  }
  $("planTimeline").replaceChildren(line);
}

// ---------- Filtros ----------
function buildFilters(kind) {
  const box = $(kind + "Filters");
  box.replaceChildren();
  for (const [key, label] of FILTER_KEYS) {
    const id = kind + "Filter" + key;
    const values = [...new Set(cards.flatMap(c => tagValues(c, key)))].sort((a, b) => tagLabel(key, a).localeCompare(tagLabel(key, b), "pt-BR", {numeric: true}));
    const select = h("select", {id}, new Option("Todos", ""), values.map(v => new Option(tagLabel(key, v), v)));
    select.value = filters[kind][key] || "";
    select.addEventListener("change", () => {
      filters[kind][key] = select.value;
      if (kind === "catalog") { catalogPage = 0; renderCatalog(); }
      else renderPracticeSetup();
    });
    box.append(h("div", {class: "field"}, h("label", {for: id, text: label}), select));
  }
}
function syncFilterSelects(kind) {
  for (const [key] of FILTER_KEYS) { const s = $(kind + "Filter" + key); if (s) s.value = filters[kind][key] || ""; }
}
function activeFilterCount(kind) { return Object.values(filters[kind]).filter(Boolean).length; }
function matches(card, selected) { for (const [key, val] of Object.entries(selected)) if (val && !hasTag(card, key, val)) return false; return true; }
function themeChips(kind, onChange) {
  const counts = new Map();
  for (const c of cards) for (const t of tagValues(c, "Thema")) counts.set(t, (counts.get(t) || 0) + 1);
  const rank = t => { const i = FEATURED_THEMES.indexOf(t); return i < 0 ? 99 : i; };
  const themes = [...counts.keys()].sort((a, b) => rank(a) - rank(b) || counts.get(b) - counts.get(a));
  const current = filters[kind].Thema || "";
  const chip = (value, label) => h("button", {class: "chip" + (FEATURED_THEMES.includes(value) ? " chip-featured" : ""), "aria-pressed": String(current === value), onclick: () => {
    filters[kind].Thema = value; syncFilterSelects(kind); onChange();
  }}, label);
  // Só os 5 primeiros (os em destaque vêm antes) e o escolhido; o resto atrás de “Mais temas”.
  const shown = themeChipsOpen[kind] ? themes : themes.filter((t, i) => i < 5 || t === current), hidden = themes.length - shown.length;
  return [chip("", "Todos"), ...shown.map(t => chip(t, tagLabel("Thema", t))),
    hidden > 0 ? h("button", {class: "chip chip-more", type: "button", onclick: () => { themeChipsOpen[kind] = true; onChange(); }}, "Mais " + hidden + " temas")
      : themeChipsOpen[kind] ? h("button", {class: "chip chip-more", type: "button", onclick: () => { themeChipsOpen[kind] = false; onChange(); }}, "Menos temas") : null].filter(Boolean);
}
const themeChipsOpen = {};

// ---------- Treino: fila ----------
const compareCardIds = new Intl.Collator("en", {numeric:true}).compare;
/* As três ordens de cada frase, lidas das etiquetas uma vez só (a comparação roda dezenas de milhares de vezes). */
const sortKeys = new WeakMap();
function sortKey(c) {
  let k = sortKeys.get(c);
  if (!k || k.tags !== c.tags) sortKeys.set(c, k = {tags: c.tags, layer: Number(tag(c, "Schicht")), prio: Number(tag(c, "Prio")), ordem: Number(tag(c, "Ordem")) || Infinity});
  return k;
}
function sortNew(a, b) {
  const ka = sortKey(a), kb = sortKey(b), aLayer = ka.layer, bLayer = kb.layer, aPrio = ka.prio, bPrio = kb.prio;
  // Ordem revisada na auditoria: dentro de cada nível, as frases mais úteis primeiro.
  if (settings.newOrder === "recommended" && ka.ordem !== kb.ordem) return ka.ordem - kb.ordem;
  if (settings.newOrder === "priority") return aPrio - bPrio || aLayer - bLayer || compareCardIds(a.id, b.id);
  if (settings.newOrder === "id") return compareCardIds(a.id, b.id);
  return aLayer - bLayer || aPrio - bPrio || compareCardIds(a.id, b.id);
}
/* Modos: produção, escuta e ditado (escuta em que você escreve a frase exata; usa o agendamento da escuta). */
function setSessionMode(mode) {
  const dictation = mode === "dictation", real = dictation ? "listening" : mode;
  if (session.active && (real !== session.mode || dictation !== !!session.dictation)) endSession();
  session.mode = real;
  session.dictation = dictation;
  $("modeProduction").setAttribute("aria-pressed", String(real === "production"));
  $("modeListening").setAttribute("aria-pressed", String(real === "listening" && !dictation));
  $("modeDictation").setAttribute("aria-pressed", String(dictation));
  $("typingTitle").textContent = "Responder digitando";
  $("typingHint").textContent = "Compara sua resposta palavra por palavra. Aceita ae/oe/ue/ss no lugar de ä/ö/ü/ß.";
  $("typingRow").title = $("typingHint").textContent;
  if (currentView === "practice") renderPracticeSetup();
}
function buildSessionQueue() {
  const mode = session.mode;
  const eligible = cards.filter(c => (mode === "listening" || tag(c, "Modus") === "Produktion") && matches(c, filters.session));
  const due = [], known = [], unseen = [], endOfToday = dayStart(dateAfter(1));
  for (const c of eligible) {
    const p = modeProgress(c.id, mode);
    if (p) { if (p.due < endOfToday) due.push(c); }
    else if (cardProgress(c.id) && cardProgress(c.id).introducedAt) known.push(c);
    else unseen.push(c);
  }
  // Com teto no dia (plantão, acúmulo pós-plantão ou limite de revisões), vêm primeiro as de menor chance de lembrar.
  const plan = dayPlan(), reviewLimit = reviewsLeftToday(plan);
  const now = Date.now();
  if (due.length > reviewLimit) due.sort((a, b) => retrievabilityNow(modeProgress(a.id, mode), now) - retrievabilityNow(modeProgress(b.id, mode), now));
  else due.sort((a, b) => modeProgress(a.id, mode).due - modeProgress(b.id, mode).due);
  known.sort(sortNew);
  if (plan.type === "plantao" || plan.type === "pos") known.length = 0;
  // Escuta: os cartões de compreensão (o que você vai ouvir dos outros) entram aos poucos, até LISTEN_NEW_PER_DAY por dia;
  // os de produção entram pela Produção e só depois aparecem na escuta.
  const newLimit = mode === "production" ? Math.max(0, freshLimitToday(plan) + session.extraNew - introducedToday())
    : restrictedToday(plan) ? 0 : Math.max(0, LISTEN_NEW_PER_DAY - introducedToday("Verstehen"));
  const pool = mode === "listening" ? unseen.filter(c => tag(c, "Modus") === "Verstehen") : unseen;
  // Progressão por nível: sem filtro de nível ou tema, as novas vêm só dos níveis já abertos.
  const allowed = orderNew(pool, settings.levelGate && !filters.session.Niveau && !filters.session.Thema);
  if (newLimit) intensivePrioritize(allowed);
  let fresh;
  const share = Math.min(.5, Math.max(0, Number(settings.medShare) || 0));
  if (mode === "production" && share && !filters.session.Thema && newLimit) {
    const med = unseen.filter(isMedical), general = allowed.filter(c => !isMedical(c));
    const nMed = Math.min(med.length, Math.round(newLimit * share));
    fresh = [...general.slice(0, newLimit - nMed), ...med.slice(0, nMed)];
    if (fresh.length < newLimit) fresh.push(...med.slice(nMed, nMed + newLimit - fresh.length));
  } else fresh = allowed.slice(0, newLimit);
  return {due: due.slice(0, reviewLimit).map(c => c.id), known: known.map(c => c.id), fresh: fresh.map(c => c.id), unseenLeft: allowed.length,
    held: Math.max(0, due.length - reviewLimit), plan};
}
/* Ordem das frases novas (a fila do treino e o áudio guardado no celular usam a mesma): próprias primeiro, depois o reforço
   do Nicos Weg na ordem do curso, depois o resto. Ordena `unseen` e tira dele os capítulos futuros; devolve as permitidas. */
function orderNew(unseen, gated) {
  // O livro do curso particular (Menschen) vem antes do Nicos Weg: é o que está sendo visto nas aulas agora. Lições e capítulos
  // depois do seu não ficam bloqueados: só vêm depois, misturados ao resto pela ordem recomendada.
  // A lista original também é usada ao aplicar a cota de medicina.
  const ranked = [];
  for (const c of unseen) {
    if (isHiddenCard(c) || isMenschenOnly(c) || (!settings.provaPack && isProvaCard(c))) continue;
    const lesson = msLesson(c), chapter = nwChapter(c);
    const rank = lesson !== null && !msLocked(c) ? lesson - 100 : chapter === null || nwLocked(c) ? 99 : chapter;
    ranked.push({c, mine:Number(isMine(c)), rank});
  }
  ranked.sort((a,b) => b.mine-a.mine || a.rank-b.rank || sortNew(a.c,b.c));
  unseen.length = ranked.length;
  for (let i = 0; i < ranked.length; i++) unseen[i] = ranked[i].c;
  const open = gated ? unlockedLevels() : null;
  // O reforço do curso já liberado pelo capítulo (“Estou no capítulo”, “Estou na Lektion”) não espera a progressão por nível.
  return open ? unseen.filter(c => isMine(c) || nwChapter(c) !== null || msLesson(c) !== null || open.has(tag(c, "Niveau"))) : unseen;
}
/* Em plantão e pós-plantão, a sessão vazia não puxa frases novas sozinha. */
function restrictedToday(plan = dayPlan()) { return plan.type === "plantao" || plan.type === "pos"; }
function addExtraReviews(n) {
  if (session.extraReviewsDay !== dateKey()) { session.extraReviewsDay = dateKey(); session.extraReviews = 0; }
  session.extraReviews += n;
}
function leechCards(mode) {
  return cards.filter(c => (mode === "listening" || tag(c, "Modus") === "Produktion") && isLeech(c, mode))
    .sort((a, b) => (modeProgress(b.id, mode).lapses || 0) - (modeProgress(a.id, mode).lapses || 0));
}
function renderPracticeSetup() {
  $("modeDesc").textContent = session.dictation ? "Ouça a frase em alemão e escreva exatamente o que ouviu." : session.mode === "listening" ? "Ouça a frase em alemão e confira se entendeu." : "Leia a situação em português e responda em alemão, em voz alta.";
  $("themeChips").replaceChildren(...themeChips("session", renderPracticeSetup));
  const n = activeFilterCount("session");
  $("sessionFilterCount").textContent = n ? n + (n === 1 ? " ativo" : " ativos") : "";
  $("sessionFilterCount").hidden = !n;
  $("typingMode").checked = !!settings.typing;
  $("typingRow").hidden = session.mode !== "production";
  $("presentNew").checked = settings.presentNew !== false;
  $("presentRow").hidden = session.mode !== "production";
  $("dictationInfo").hidden = !session.dictation;
  $("speedStart").hidden = session.mode !== "production";
  const leeches = leechCards(session.mode);
  $("leechBox").hidden = !leeches.length;
  $("leechButton").textContent = "Treinar frases difíceis (" + leeches.length + ")";
  $("levelInfo").textContent = settings.levelGate ? levelSummary().text : "";
  const q = buildSessionQueue(), total = q.due.length + q.known.length + q.fresh.length;
  const parts = [];
  if (q.due.length) parts.push(q.due.length + (q.due.length === 1 ? " revisão" : " revisões"));
  if (q.known.length) parts.push(q.known.length + " em aprendizado");
  if (q.fresh.length) parts.push(q.fresh.length + (q.fresh.length === 1 ? " nova" : " novas"));
  const shift = q.plan.type !== "normal" || q.plan.recovery ? (q.plan.recovery && q.plan.type === "normal" ? "Depois do plantão" : SHIFT_LABELS[q.plan.type]) + " · " : "";
  $("sessionPreview").textContent = shift + (total ? "Esta sessão: " + parts.join(" · ") + " · cerca de " + Math.max(1, Math.ceil(total * averageSeconds() / 60)) + " min" : "Nada pendente com esses filtros hoje.")
    + (q.held ? " · " + q.held + (q.held === 1 ? " revisão fica" : " revisões ficam") + " para os próximos dias" : "");
  $("startSession").textContent = total ? "Iniciar sessão" : (session.mode === "production" && q.unseenLeft && !restrictedToday(q.plan) ? "Estudar mais 5 novas" : "Iniciar sessão");
}
/* Etapa inicial de cada cartão na escada: apresentar (nova) → lacuna (primeira tentativa ou reaprender) → produzir. */
function initialStep(id) {
  if (session.mode !== "production") return "produce";
  const card = byId.get(id), p = modeProgress(id, "production"), introduced = cardProgress(id) && cardProgress(id).introducedAt;
  const cloze = card && clozeParts(card) ? "cloze" : "produce";
  if (!p && !introduced) return settings.presentNew !== false ? "present" : cloze;
  if (!p) return cloze;
  return p.lastGrade === "again" ? cloze : "produce";
}
function startSession(options = {}) {
  if (!cards.length) { setStatus("O catálogo está vazio. Importe um lote em Configurações.", "error"); return; }
  let queue;
  session.leech = !!options.leech;
  session.label = options.label || "";
  if (options.custom) queue = options.custom.filter(id => byId.has(id));
  else if (session.leech) queue = leechCards(session.mode).slice(0, 20).map(c => c.id);
  else {
    let q = buildSessionQueue();
    if (!q.due.length && !q.known.length && !q.fresh.length && session.mode === "production" && q.unseenLeft && !restrictedToday(q.plan)) { session.extraNew += 5; q = buildSessionQueue(); }
    queue = [...q.due, ...q.known, ...q.fresh];
  }
  $("sessionDone").hidden = true;
  $("contPlayer").hidden = true;
  if (!queue.length) { showSessionEmpty(options.custom || session.leech ? null : dayPlan()); return; }
  session.resume = null;
  beginSession(queue, new Map(queue.map(id => [id, initialStep(id)])));
}
/* Liga a sessão com a fila e as etapas (nova ou retomada depois de “Encerrar”). */
function beginSession(queue, steps, resumed = false) {
  Object.assign(session, {active: true, resumed, queue, steps, card: null, revealed: false, done: 0, failed: 0, fresh: 0, intro: 0,
    grades: {again: 0, hard: 0, good: 0, easy: 0}, startedAt: Date.now(), undo: [], diktat: null, gapPick: new Map()});
  $("sessionDone").hidden = true;
  document.body.classList.add("focus");
  $("focusBar").hidden = false;
  $("sessionStage").hidden = false;
  $("sessionKind").textContent = session.label || (session.leech ? "Frases difíceis" : session.mode === "production" ? "Produção" : session.dictation ? "Ditado" : "Escuta");
  window.scrollTo({top: 0});
  renderSessionCard();
}
/* Ditado fora da fila do dia: frases já estudadas, das menos revisadas na escuta para as mais revisadas. */
function startExtraDictation() {
  const pool = cards.filter(c => cardProgress(c.id) && cardProgress(c.id).introducedAt && matches(c, filters.session));
  if (!pool.length) { setStatus("Estude algumas frases no treino de produção antes do ditado extra.", "error"); return; }
  const ids = shuffled(pool).sort((a, b) => ((modeProgress(a.id, "listening") || {}).reviews || 0) - ((modeProgress(b.id, "listening") || {}).reviews || 0)).slice(0, 10).map(c => c.id);
  startSession({custom: ids, label: "Ditado extra"});
}
function showSessionEmpty(plan) {
  const other = session.mode === "production" ? "listening" : "production";
  const held = plan ? buildSessionQueue().held : 0;
  if (plan && (restrictedToday(plan) || held)) {
    fill($("sessionDone"),
      h("div", {class: "summary-icon"}, icon("check", 30)),
      h("h2", {text: held ? (plan.type === "plantao" ? "Meta do plantão cumprida" : "Meta de hoje cumprida") : "Sessão em dia"}),
      h("p", {class: "muted", text: held
        ? held + (held === 1 ? " revisão ficou" : " revisões ficaram") + " para os próximos dias, começando pelas mais urgentes. " + (plan.type === "plantao" ? "Bom plantão!" : "Descanse.")
        : "Nada urgente hoje. " + (plan.type === "plantao" ? "Bom plantão!" : "Aproveite para descansar.")}),
      h("div", {class: "row center"},
        held ? h("button", {class: "primary", onclick: () => { addExtraReviews(10); startSession(); }}, "Fazer mais 10 revisões") : null,
        session.mode === "production" ? h("button", {onclick: () => { session.extraNew += 5; startSession(); }}, "Estudar 5 novas mesmo assim") : null,
        h("button", {onclick: () => showView("home")}, "Voltar ao início")));
    $("sessionDone").hidden = false;
    return;
  }
  fill($("sessionDone"),
    h("div", {class: "summary-icon"}, icon("check", 30)),
    h("h2", {text: "Sessão em dia"}),
    h("p", {class: "muted", text: "Não há cartões pendentes com esses filtros hoje."}),
    h("div", {class: "row center"},
      session.dictation ? h("button", {class: "primary", onclick: startExtraDictation}, "Ditar 10 frases já estudadas") : null,
      h("button", {class: session.dictation ? "" : "primary", onclick: () => { setSessionMode(other); startSession(); }}, other === "listening" ? "Treinar escuta" : "Treinar produção"),
      h("button", {onclick: () => showView("scenes")}, "Praticar uma cena"),
      h("button", {onclick: () => showView("template")}, "Praticar um molde")));
  $("sessionDone").hidden = false;
}

// ---------- Treino: cartão ----------
function situationNodes(card) {
  const {text} = splitSituation(card.situacao), de = germanSituation(card);
  if (!de) return [card.tags.includes("Thema::Fachbegriffe") ? genderize(text) : text];
  const pt = h("span", {class: "sit-pt", hidden: true, text: text});
  return [h("span", {lang: "de", text: de}), " ", h("button", {class: "quiet small sit-toggle", type: "button", onclick: e => { pt.hidden = !pt.hidden; e.currentTarget.textContent = pt.hidden ? "ver em português" : "ocultar"; }}, "ver em português"), pt];
}
/* Física da frase no cartão (24/11/2026, visual de assinatura, etapa 4.2): cartão com demonstração válida (gfCardDemo:
   v2, separáveis, modais, Perfekt, subordinada) ganha um chip discreto “Ver ordem” na resposta; Errei ou Difícil abre o
   palco sozinho. Nada disso fica na frente do cartão nem atrasa o Bom. */
function cardOrderBox() {
  let box = $("cardOrder");
  if (!box && $("cardMore")) { box = h("div", {id: "cardOrder", class: "card-order", hidden: true}); $("cardMore").after(box); }
  return box;
}
function cardOrderClear() { const box = $("cardOrder"); if (box) { box.replaceChildren(); box.hidden = true; } session.orderDemo = null; }
function cardOrderSetup(card) {
  const box = cardOrderBox(), d = typeof gfCardDemo === "function" && session.mode === "production" ? gfCardDemo(card) : null;
  session.orderDemo = d;
  if (!box || !d) return;
  fill(box, gfMiniButton(null, card.frase, d.topic, d.demo, "Ver ordem"));
  box.hidden = false;
}
function cardOrderPlay() {
  const box = $("cardOrder"), btn = box && box.querySelector(".gf-mini-btn");
  if (session.orderDemo && btn && btn.getAttribute("aria-expanded") !== "true") btn.click();
}
function renderSessionCard() {
  cardOrderClear();
  const id = session.queue[0];
  const card = byId.get(id) || null;
  if (!card) { session.queue.shift(); if (session.queue.length) renderSessionCard(); else finishSession(); return; }
  session.card = card;
  session.revealed = false;
  session.shownAt = Date.now();
  session.step = session.steps.get(card.id) || "produce";
  if (session.step === "cloze" && !clozeParts(card)) session.step = "produce";
  const listening = session.mode === "listening", present = session.step === "present", cloze = session.step === "cloze";
  const typing = (session.dictation || (!!settings.typing && !listening)) && !present;
  session.cardVoice = voiceForSession(card);
  const {reg} = splitSituation(card.situacao);
  const prev = modeProgress(card.id, session.mode);
  $("cardRegister").replaceChildren(listening ? h("span", {class: "reg reg-listen"}, "Escuta" + (session.cardVoice ? " · " + voiceLabel(session.cardVoice) : "")) : regChip(reg) || "");
  $("cardBadges").replaceChildren(...[
    "K" + tag(card, "Schicht"), tag(card, "Niveau"), tagLabel("Thema", tag(card, "Thema")), tag(card, "Modus") === "Verstehen" ? "Compreensão" : ""
  ].filter(v => v && v !== "K").map(v => h("span", {class: "tag", text: v})));
  $("cardMore").open = !!session.moreOpen;
  session.pendingGrade = null;
  $("flashCard").classList.remove("revealed");
  all("[data-grade]").forEach(b => b.classList.remove("picked"));
  const state = present ? ["new", "Nova · conheça"] : cloze ? ["learning", prev ? "Reaprender · lacuna" : "Lacuna"] : !prev ? ["new", "Nova"]
    : isLeech(card, session.mode) ? ["leech", "Difícil"] : prev.lastGrade === "again" ? ["learning", "Reaprender"] : ["review", "Revisão"];
  $("cardState").className = "state s-" + state[0];
  $("cardState").textContent = state[1];
  $("cardState").hidden = !["leech", "learning"].includes(state[0]) || state[1] === "Lacuna";
  if (listening) $("cardPrompt").textContent = session.dictation ? "Ouça e escreva exatamente o que ouviu: maiúsculas, ä, ö, ü e ß contam." : "Ouça e tente entender antes de revelar.";
  else fill($("cardPrompt"), ...situationNodes(card),
    // Situação que só dá o contexto (limpa de 18/11/2026): a frente diz também o que falar, senão a resposta vira adivinhação.
    !present && hasTag(card, "Pista", "Traducao") ? h("span", {class: "say-cue"}, h("span", {class: "say-label", text: "Diga"}), " ", card.traducao) : null);
  $("cardPrompt").classList.toggle("listen-prompt", listening);
  $("clozeBox").hidden = !cloze;
  if (cloze) fill($("clozeBox"), h("span", {class: "cloze-label", text: "Complete e diga a frase inteira:"}), h("p", {class: "cloze-text", lang: "de"}, ...moldNodes(clozeParts(card).display)));
  $("listenPad").hidden = !listening;
  $("typingBox").hidden = !typing;
  const input = $("typingInput");
  input.value = "";
  input.readOnly = false;
  $("umlautKeys").hidden = !typing;
  input.placeholder = listening ? "Escreva o que ouviu e pressione Enter · Ctrl+Espaço repete" : cloze ? "Digite o que falta (ou a frase inteira) e pressione Enter" : "Escreva em alemão e pressione Enter";
  $("typingDiff").hidden = true;
  $("shadowPanel").hidden = true;
  $("cardAnswerBox").hidden = true;
  $("gradeRow").hidden = true;
  $("rubric").hidden = true;
  $("swipeTip").hidden = true;
  $("reasonRow").hidden = true;
  $("presentActions").hidden = !present;
  $("revealCard").hidden = present;
  // Uma linha só dizendo o que fazer agora (a lista de atalhos fica embaixo).
  $("cardStep").textContent = present ? "" : typing ? (listening ? "Escreva o que ouviu" : "Escreva a resposta em alemão") : listening ? "Ouça e diga o que entendeu" : cloze ? "Diga a frase com a parte que falta, em voz alta" : "Responda em voz alta, depois revele";
  $("shadowButton").hidden = true;
  sessionHint(present ? "present" : typing ? "typing" : "ask");
  setSpeechState(present || session.dictation ? "hidden" : "idle");
  const total = session.done + session.queue.length;
  $("cardCounter").textContent = (session.done + 1) + " de " + total;
  setWidth($("sessionBar"), total ? session.done / total * 100 : 0);
  $("undoRating").disabled = !session.undo.length;
  const flash = $("flashCard");
  // Pilha física: quantas folhas aparecem embaixo (gestos.js, flashRemaining).
  const rem = typeof flashRemaining === "function" ? flashRemaining(session.queue.length - 1) : "0";
  flash.dataset.remaining = rem;
  if (flash.parentElement && flash.parentElement.classList.contains("flash-stack")) flash.parentElement.dataset.remaining = rem;
  flash.classList.remove("enter");
  // Vindo de uma avaliação, a cópia do cartão anterior sai por cima e este já está no lugar (cardGhost).
  if (session.ghosted) session.ghosted = false;
  else { void flash.offsetWidth; flash.classList.add("enter"); }
  if (present) showAnswer(card, null);
  if (typing) input.focus(); else flash.focus({preventScroll: true});
  if (listening || present) speakSession();
  const next = byId.get(session.queue[1]);
  if (next) preloadCard(next, voiceForSession(next, true));
}
/* Atalhos só da etapa atual embaixo do cartão; a lista completa abre no “Todos os atalhos”. */
const SESSION_HINTS = {
  present: [["Espaço", "continuar"], ["K", "já conheço"], ["R", "ouvir"], ["D", "devagar"]],
  ask: [["Espaço", "revelar"], ["F", "falar e conferir"], ["R", "ouvir"], ["D", "devagar"]],
  typing: [["Enter", "conferir"], ["Esc", "encerrar"]],
  grade: [["1–4", "avaliar"], ["Espaço", "Bom"], ["R", "ouvir"], ["Z", "desfazer"]]
};
const SESSION_HINT_ALL = "Espaço revela · Espaço de novo = Bom · 1–4 avalia (1 e 2 pedem o motivo; repita a tecla para seguir) · R repete · D devagar · F fala e confere · S shadowing · K já conheço · Z desfaz · Esc encerra";
function sessionHint(step) {
  const box = document.querySelector("#sessionStage .hint");
  if (!box) return;
  box.dataset.step = step;
  const list = (SESSION_HINTS[step] || []).filter(([k]) => !(k === "F" && !speechAvailable()));
  const all = h("span", {class: "hint-all", hidden: !session.hintAll, text: SESSION_HINT_ALL});
  fill(box,
    h("span", {class: "hint-now"}, ...list.flatMap(([k, what], i) => [i ? " · " : "", h("kbd", {text: k}), " " + what])),
    h("button", {class: "quiet small hint-more", type: "button", "aria-expanded": String(!!session.hintAll),
      onclick: e => { session.hintAll = !session.hintAll; all.hidden = !session.hintAll; e.currentTarget.setAttribute("aria-expanded", String(session.hintAll)); }}, "Todos os atalhos"),
    all);
}
function escapeRegExp(text) { return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
const PT_SHORT = new Set(["em", "da", "de", "do", "no", "na", "se", "um", "ao", "as", "os", "ou", "eu", "tu", "me", "te", "já", "é", "e", "o", "a", "só", "há", "lá"]);
const PT_STOP = new Set(["com", "sem", "para", "por", "que", "não", "uma", "uns", "dos", "das", "nos", "nas", "pelo", "pela", "como", "mais", "muito", "após", "antes", "depois", "quando", "isso", "esse", "essa", "este", "esta", "aqui", "verbo", "forma", "fim", "primeira", "posição", "dativo", "acusativo", "genitivo", "nominativo", "plural", "singular", "feminino", "masculino", "neutro", "rege", "pede", "infinitivo", "particípio", "separável", "modo", "tempo", "sujeito", "objeto", "artigo", "formal", "informal", "termo", "leigo", "técnico"]);
function targetWords(card) {
  const words = new Set();
  for (const w of (card.alvo || "").match(/[\p{L}]+/gu) || []) {
    const lower = w.toLocaleLowerCase("de");
    if (lower.length < 2 || PT_SHORT.has(lower) || PT_STOP.has(lower)) continue;
    words.add(lower);
  }
  return words;
}
function answerNodes(card) {
  if (card.tags.includes("Thema::Fachbegriffe")) return genderize(card.frase);
  const text = card.frase, len = text.length;
  const slot = new Array(len).fill(false), target = new Array(len).fill(false), gender = new Array(len).fill("");
  const re = moldRegex(card), m = re && text.match(re);
  if (m && m.indices) for (let i = 1; i < m.length; i++) { const [s, e] = m.indices[i] || []; if (s != null) for (let k = s; k < e; k++) slot[k] = true; }
  const words = targetWords(card);
  if (words.size) for (const w of text.matchAll(/[\p{L}]+/gu)) if (words.has(w[0].toLocaleLowerCase("de"))) for (let k = w.index; k < w.index + w[0].length; k++) target[k] = true;
  const g = genderFromTarget(card);
  if (g) for (const w of text.matchAll(new RegExp("(?:\\b(?:der|die|das|dem|den|des|ein|eine|einen|einem|einer)\\s+)?" + escapeRegExp(g.word), "gu"))) for (let k = w.index; k < w.index + w[0].length; k++) gender[k] = g.cls;
  const out = [];
  let i = 0;
  while (i < len) {
    let j = i;
    while (j < len && slot[j] === slot[i] && target[j] === target[i] && gender[j] === gender[i]) j++;
    const piece = text.slice(i, j);
    let el = piece;
    if (gender[i]) el = h("span", {class: "gender " + gender[i]}, piece);
    else if (target[i]) el = h("mark", null, piece);
    if (slot[i]) el = h("span", {class: "slot"}, el);
    out.push(el);
    i = j;
  }
  return out;
}
function moldNodes(molde) {
  const parts = molde.split("___"), out = [];
  parts.forEach((p, i) => { out.push(p); if (i < parts.length - 1) out.push(h("span", {class: "blank", "aria-label": "lacuna"})); });
  return out;
}
function normWord(w) {
  return w.toLocaleLowerCase("de").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/[^\p{L}\p{N}]/gu, "");
}
function similarity(a, b) {
  if (a === b) return 1;
  const m = a.length, n = b.length;
  if (!m || !n) return 0;
  let prev = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}
function wordsMatch(a, b) { return a === b || (a.length >= 5 && b.length >= 4 && similarity(a, b) >= .8); }
function wordDiff(expected, typed, written = false) {
  const a = expected.split(/\s+/).filter(w => normWord(w)), b = typed.split(/\s+/).filter(w => normWord(w));
  const A = a.map(normWord), B = b.map(normWord);
  const dp = Array.from({length: a.length + 1}, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = wordsMatch(A[i], B[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const ops = [];
  let i = 0, j = 0, near = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && wordsMatch(A[i], B[j])) {
      const caseMismatch = written && A[i] === "sie" && /Sie/.test(a[i]) !== /Sie/.test(b[j]);
      if (A[i] === B[j] && !caseMismatch) ops.push(["eq", a[i], b[j]]); else { ops.push(["near", a[i], b[j]]); near++; }
      i++; j++;
    } else if (j < b.length && (i >= a.length || dp[i][j + 1] >= dp[i + 1][j])) { ops.push(["del", b[j]]); j++; }
    else { ops.push(["ins", a[i]]); i++; }
  }
  return {ops, correct: dp[0][0], exact: dp[0][0] - near, near, total: a.length};
}
/* Na lacuna, uma resposta curta é comparada só com o que falta; uma resposta longa, com a frase inteira. */
function expectedAnswer(card, typed) {
  if (session.step !== "cloze") return card.frase;
  const parts = clozeParts(card);
  if (!parts) return card.frase;
  const missing = parts.fillers.join(" "), typedWords = typed.split(/\s+/).filter(Boolean).length;
  return typedWords <= missing.split(/\s+/).length + 2 ? missing : card.frase;
}
function renderAnswerDiff(typed, source) {
  const box = $("typingDiff");
  $("typingInput").readOnly = true;
  $("umlautKeys").hidden = true;
  const heard = source === "voice";
  if (!typed) { fill(box, h("p", {class: "muted", text: heard ? "Não consegui entender a gravação. Tente falar mais perto do microfone." : "Você não digitou uma resposta."})); box.hidden = false; return; }
  if (session.dictation && !heard) { renderDiktatDiff(box, session.card.frase, typed); return; }
  const {ops, exact: correct, total} = wordDiff(heard ? session.card.frase : expectedAnswer(session.card, typed), typed, !heard);
  const perfect = correct === total && !ops.some(o => o[0] === "del" || o[0] === "near");
  const line = h("p", {class: "diff-line", lang: "de"});
  ops.forEach(([type, word, got], k) => {
    if (k) line.append(" ");
    if (type === "eq") line.append(word);
    else if (type === "near") line.append(h("span", {class: "near", title: (heard ? "O app ouviu: " : "Você escreveu: ") + got}, got + " → " + word));
    else line.append(h(type, {title: type === "ins" ? "faltou" : "não está na frase do catálogo"}, word));
  });
  fill(box,
    h("div", {class: "diff-head"}, h("span", {text: heard ? "O app ouviu" : "Sua resposta"}), h("span", {class: "diff-score " + (perfect ? "ok" : "partial"), text: perfect ? "Coincide com o modelo" : correct + " de " + total + " coincidem"})),
    heard ? h("p", {class: "heard", lang: "de", text: "“" + typed + "”"}) : null,
    line,
    perfect ? null : h("p", {class: "diff-note", text: heard
      ? "A transcrição automática é só uma dica: ela pode errar termos técnicos. Outra formulação natural também vale."
      : "Outra formulação natural também pode estar certa. Avalie o sentido, não só as palavras."}));
  box.hidden = false;
}
/* Mostra a resposta completa (usada ao revelar e na apresentação de frases novas). */
function showAnswer(card, answer) {
  if (answer && answer.source === "voice") renderAnswerDiff(answer.text, "voice");
  else if (answer && answer.source === "typed") renderAnswerDiff(answer.text, "typed");
  $("cardAnswer").replaceChildren(...answerNodes(card));
  staggerWords($("cardAnswer"));
  $("cardTranslation").textContent = card.traducao;
  $("moldRow").hidden = !card.molde;
  $("cardMold").replaceChildren(...(card.molde ? moldNodes(card.molde) : []));
  $("targetRow").hidden = !card.alvo;
  $("cardTarget").textContent = card.alvo;
  if (session.mode === "listening" || session.step === "present" && germanSituation(card)) {
    const {reg, text} = splitSituation(card.situacao);
    $("cardSituation").replaceChildren(regChip(reg) || "", " ", text);
    $("situationRow").hidden = false;
  } else $("situationRow").hidden = true;
  fill($("cardErro"), mineErrorNode(card));
  fill($("grammarChips"), ...grammarChips(card));
  $("genderLegend").hidden = !(settings.genderColors && (card.tags.includes("Thema::Fachbegriffe") || genderFromTarget(card)));
  $("cardAnswerBox").hidden = false;
}
function revealCard(answer) {
  const card = session.card;
  if (!card || session.revealed || session.step === "present") return;
  session.revealed = true;
  const typed = !$("typingBox").hidden ? {source: "typed", text: $("typingInput").value.trim()} : null;
  showAnswer(card, answer && answer.source === "voice" ? answer : typed);
  const preview = scheduleAll(modeProgress(card.id, session.mode), Date.now());
  for (const g of GRADES) $("ivl-" + g).textContent = formatInterval(preview[g].interval);
  renderReasonChips();
  cardOrderSetup(card);
  $("flashCard").classList.add("revealed");
  uiSound("flip");
  $("gradeRow").hidden = false;
  $("rubric").hidden = !showRubric();
  $("swipeTip").hidden = !(showRubric() && window.matchMedia("(pointer: coarse)").matches);
  $("revealCard").hidden = true;
  $("cardStep").textContent = "Confira com a resposta e avalie como saiu";
  sessionHint("grade");
  $("shadowButton").hidden = !(usesNeural(card) && canRecord());
  setSpeechState("hidden");
  $("flashCard").focus({preventScroll: true});
  if (session.mode === "production" && !(answer && answer.source === "voice")) speakSession();
}
/* Depois de conhecer a frase nova: ela volta daqui a pouco para o primeiro teste (lacuna ou frase inteira). */
function continuePresentation(skip = false) {
  const card = session.card;
  if (!card || session.step !== "present") return;
  const now = Date.now(), day = dateKey(), record = progress.cards[card.id] || {};
  if (!record.introducedAt) {
    record.introducedAt = now;
    record.introducedDay = day;
    progress.cards[card.id] = record;
    progress.dayStats = progress.dayStats || {};
    const stats = progress.dayStats[day] || (progress.dayStats[day] = {reviews: 0, again: 0, fresh: 0, ms: 0});
    stats.fresh++;
    session.fresh++;
    saveProgress([card.id]);
  }
  session.steps.set(card.id, skip ? "produce" : (clozeParts(card) ? "cloze" : "produce"));
  session.queue.shift();
  session.queue.splice(Math.min(skip ? 5 : 3, session.queue.length), 0, card.id);
  session.done++;
  session.intro++;
  session.ghosted = cardGhost();
  renderSessionCard();
}
function rateCard(grade) {
  const card = session.card;
  if (!card || !session.revealed || !GRADES.includes(grade)) return;
  if (grade === "good" || grade === "easy") uiSound("good");
  const id = card.id, mode = session.mode, now = Date.now(), day = dateKey();
  progress.dayStats = progress.dayStats || {};
  progress.reviewDays = progress.reviewDays || {};
  const logId = globalThis.crypto?.randomUUID?.() || now + "-" + id + "-" + mode + "-" + Math.random().toString(36).slice(2);
  const why = grade === "again" || grade === "hard" ? selectedReasons() : [];
  session.undo.push({id, day, logId, record: progress.cards[id] ? JSON.stringify(progress.cards[id]) : null, days: progress.days[day], reviewDays: progress.reviewDays[day],
    dayStats: progress.dayStats[day] ? {...progress.dayStats[day]} : null, errorStats: {...(progress.errorStats || {})}, steps: new Map(session.steps),
    queue: session.queue.slice(), done: session.done, failed: session.failed, fresh: session.fresh, grades: {...session.grades}});
  if (session.undo.length > 30) session.undo.shift();
  const record = progress.cards[id] || {}, prev = record[mode] || null;
  const next = scheduleAll(prev, now)[grade];
  const isFresh = !record.introducedAt;
  const ms = Math.min(60000, Math.max(0, now - session.shownAt));
  if (isFresh) { record.introducedAt = now; record.introducedDay = day; }
  record[mode] = {interval: next.interval, ease: easeFromDifficulty(next.difficulty), stability: next.stability, difficulty: next.difficulty, due: next.due, lastGrade: grade,
    reviews: Number(prev?.reviews || 0) + 1, lapses: Number(prev?.lapses || 0) + (grade === "again" && prev && prev.lastGrade !== "again" ? 1 : 0), lastReviewed: now};
  if (why.length) recordReasons(record[mode], why); else if (prev && prev.why && grade !== "again") record[mode].why = prev.why;
  progress.cards[id] = record;
  progress.days[day] = Number(progress.days[day] || 0) + 1;
  if (prev) progress.reviewDays[day] = Number(progress.reviewDays[day] || 0) + 1;
  const stats = progress.dayStats[day] || (progress.dayStats[day] = {reviews: 0, again: 0, fresh: 0, ms: 0});
  stats.reviews++;
  if (grade === "again") stats.again++;
  if (isFresh) stats.fresh++;
  stats.ms += ms;
  revlogAdds.push({id: logId, cardId: id, mode, day, repeat: !!prev, g: GRADE_NUM[grade], ts: now, ms, ...(why.length ? {why} : {})});
  saveProgress([id]);
  session.grades[grade]++;
  if (isFresh) session.fresh++;
  session.queue.shift();
  session.done++;
  if (grade === "again") {
    session.failed++;
    session.steps.set(id, mode === "production" && clozeParts(card) ? "cloze" : "produce");
    session.queue.splice(Math.min(2, session.queue.length), 0, id);
  } else session.steps.set(id, "produce");
  // A conta das metas leva ~150 ms: fica para depois da troca de cartão.
  if (grade !== "again" && !prev) setTimeout(checkAchievements, 300);
  session.ghosted = session.queue.length ? cardGhost(grade) : false;
  if (session.queue.length) renderSessionCard(); else finishSession();
}
/* Bom e Fácil seguem na hora; Errei e Difícil abrem antes os motivos (opcionais). */
function gradeTap(grade) {
  if (!session.revealed) return;
  if ((grade === "again" || grade === "hard") && session.pendingGrade !== grade) {
    session.pendingGrade = grade;
    all("[data-grade]").forEach(b => b.classList.toggle("picked", b.dataset.grade === grade));
    cardOrderPlay();
    $("reasonRow").hidden = false;
    return;
  }
  rateCard(grade);
}
function undoRating() {
  const u = session.undo.pop();
  if (!u || !session.active) return;
  if (u.record) progress.cards[u.id] = JSON.parse(u.record); else delete progress.cards[u.id];
  const restore = (obj, value) => { if (value == null) delete obj[u.day]; else obj[u.day] = value; };
  restore(progress.days, u.days);
  restore(progress.reviewDays, u.reviewDays);
  restore(progress.dayStats, u.dayStats);
  progress.errorStats = u.errorStats;
  const pending = revlogAdds.findIndex(r => r.id === u.logId);
  if (pending >= 0) revlogAdds.splice(pending, 1); else revlogDeletes.push(u.logId);
  Object.assign(session, {queue: u.queue, steps: u.steps, done: u.done, failed: u.failed, fresh: u.fresh, grades: u.grades});
  saveProgress([u.id]);
  renderSessionCard();
  toast("Última avaliação desfeita.");
}
function exitFocus() {
  session.active = false;
  session.card = null;
  // Fim do treino: sincroniza com o GitHub e, no celular, guarda o áudio do que vence nos próximos dias.
  if (typeof cloudSyncSoon === "function") cloudSyncSoon();
  if (typeof offlinePrefetchSoon === "function") offlinePrefetchSoon();
  if (session.clip) { session.clip.stop(); session.clip = null; }
  document.body.classList.remove("focus");
  $("focusBar").hidden = true;
  $("sessionStage").hidden = true;
  stopAudio();
}
function endSession() {
  if (!session.active) return;
  // Encerrar no meio: o resumo diz o que foi feito e oferece continuar de onde parou.
  if (session.done) finishSession({stopped: session.queue.length > 0});
  else {
    // Retomou e saiu sem fazer nada: a fila guardada continua valendo.
    if (session.resumed && session.resumeFrom) session.resume = session.resumeFrom;
    exitFocus(); renderPracticeSetup(); renderHome();
  }
}
/* Cartões que ficaram na fila ao encerrar (com a etapa de cada um), para “Continuar treino”. */
function resumeInfo() {
  const r = session.resume;
  if (!r || r.day !== dateKey() || r.mode !== session.mode || r.dictation !== !!session.dictation) return null;
  const queue = r.queue.filter(id => byId.has(id));
  return queue.length ? {...r, queue} : null;
}
function resumeSession() {
  const r = resumeInfo();
  session.resume = null;
  if (!r) { startSession(); return; }
  session.leech = r.leech;
  session.label = r.label;
  $("contPlayer").hidden = true;
  beginSession(r.queue, new Map(r.queue.map(id => [id, r.steps[id] || initialStep(id)])), true);
  session.resumeFrom = r;
}
/* Texto curto do que a sessão fez (resumo e “Agora há pouco” da Hoje). */
function sessionDoneText(reviews, fresh) {
  const parts = [];
  if (reviews) parts.push(plural(reviews, "avaliação", "avaliações"));
  if (fresh) parts.push(plural(fresh, "frase nova", "frases novas"));
  return parts.length ? parts.join(" e ") : "nenhuma avaliação";
}
function finishSession(opts = {}) {
  const stopped = !!opts.stopped && session.queue.length > 0;
  const left = stopped ? session.queue.length : 0;
  session.resume = stopped ? {day: dateKey(), mode: session.mode, dictation: !!session.dictation, leech: session.leech, label: session.label,
    queue: session.queue.slice(), steps: Object.fromEntries(session.queue.map(id => [id, session.steps.get(id) || "produce"]))} : null;
  exitFocus();
  const reviews = GRADES.reduce((a, g) => a + (session.grades[g] || 0), 0);
  const pct = reviews ? Math.round((reviews - (session.grades.again || 0)) / reviews * 100) : null;
  const secs = (Date.now() - session.startedAt) / 1000;
  const tomorrow = forecastCounts(2)[1];
  if (typeof hoje !== "undefined") hoje.last = {at: Date.now(), day: dateKey(), reviews, fresh: session.fresh, secs, left};
  const dist = h("div", {class: "dist", role: "img", "aria-label": GRADES.map(g => GRADE_LABELS[g] + ": " + (session.grades[g] || 0)).join(", ")},
    ...GRADES.filter(g => session.grades[g]).map(g => h("span", {class: "d-" + g, style: "flex:" + session.grades[g], title: GRADE_LABELS[g] + ": " + session.grades[g]})));
  // Terminou a fila: o próximo passo vem do roteiro da Hoje (leitura, diário…), não um “volte amanhã” genérico.
  const next = !stopped && typeof hojeRoute === "function" ? hojeNext(hojeRoute(todayLoad()).filter(i => i.id !== "cards" || !i.done)) : null;
  const nextBtn = next && (next.block || next.id !== "cards")
    ? h("button", {class: "primary", onclick: () => hojeGo(next.id,next)}, icon("play", 16), "Próximo: " + next.title + (next.time ? " · " + next.time : ""))
    : null;
  const title = stopped ? "Treino pausado" : session.leech ? "Frases difíceis revisadas" : "Sessão concluída";
  const sub = stopped
    ? "Você fez " + sessionDoneText(reviews, session.intro) + ". " + (left === 1 ? "Falta 1 cartão" : "Faltam " + left + " cartões") + " desta sessão."
    : next ? "Próximo passo · "+next.title+"."
    : profPause()||intensiveToday()?.rest ? "Roteiro em pausa. Seu progresso está salvo."
    : streak() > 1 ? "Tudo feito por hoje. Sequência de " + streak() + " dias." : "Tudo feito por hoje.";
  const box = $("sessionDone");
  box.classList.toggle("paused", stopped);
  fill(box,
    h("div", {class: "summary-icon"}, icon(stopped ? "pause" : "check", 30)),
    h("h2", {text: title}),
    h("p", {class: "muted summary-sub", text: sub}),
    h("div", {class: "summary-stats"},
      h("div", null, h("b", {text: reviews}), h("span", {text: reviews === 1 ? "avaliação" : "avaliações"})),
      pct == null ? null : h("div", null, h("b", {text: pct + "%"}), h("span", {text: "de acerto"})),
      h("div", null, h("b", {text: formatDuration(secs)}), h("span", {text: "de treino"})),
      h("div", null, h("b", {text: session.fresh}), h("span", {text: session.fresh === 1 ? "frase nova" : "frases novas"}))),
    reviews ? dist : null,
    reviews ? h("div", {class: "dist-legend"}, ...GRADES.map(g => h("span", null, h("i", {class: "d-" + g}), GRADE_LABELS[g] + " " + (session.grades[g] || 0)))) : null,
    diktatSessionNode(),
    stopped ? null : h("p", {class: "muted", text: tomorrow ? "Amanhã: " + tomorrow + (tomorrow === 1 ? " revisão prevista." : " revisões previstas.") : "Nenhuma revisão prevista para amanhã."}),
    h("div", {class: "row center summary-actions"},
      stopped ? h("button", {id: "resumeSession", class: "primary", onclick: resumeSession}, icon("play", 16), "Continuar treino") : nextBtn,
      !stopped && !profPause() && !intensiveToday()?.rest && !nextBtn && (!next || next.id === "cards") ? h("button", {class: "primary", onclick: () => startSession()}, "Outra sessão") : null,
      h("button", {onclick: () => showView("home")}, "Voltar ao início")));
  box.hidden = false;
  window.scrollTo({top: 0});
  renderPracticeSetup();
  renderHome();
  flushAll();
  const first = box.querySelector("button.primary");
  if (first && currentView === "practice") first.focus({preventScroll: true});
}

// ---------- Microfone: clipes curtos ----------
function canRecord() { return !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder); }
async function startClip(maxMs) {
  if (recorder && recorder.state === "recording") { setStatus("Pare a gravação atual antes de começar outra.", "error"); return null; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); }
  catch (e) { setStatus("Acesso ao microfone negado ou indisponível. Verifique o microfone nas configurações de privacidade do Windows.", "error"); return null; }
  const mr = new MediaRecorder(stream), chunks = [];
  let resolveDone;
  const done = new Promise(r => { resolveDone = r; });
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); resolveDone(new Blob(chunks, {type: mr.mimeType || "audio/webm"})); };
  mr.start();
  const timer = setTimeout(() => { if (mr.state === "recording") mr.stop(); }, maxMs);
  return {done, stop() { clearTimeout(timer); if (mr.state === "recording") mr.stop(); return done; }};
}
/* range = {from, to} em segundos: só esse trecho (a Conversa manda só a parte em que você falou). */
async function blobToWav16k(blob, range) {
  const ctx = new AudioContext();
  let audio;
  try { audio = await ctx.decodeAudioData(await blob.arrayBuffer()); } finally { ctx.close(); }
  const frames = Math.max(1, Math.ceil(audio.duration * 16000));
  const off = new OfflineAudioContext(1, frames, 16000), src = off.createBufferSource();
  src.buffer = audio;
  src.connect(off.destination);
  src.start();
  let data = (await off.startRendering()).getChannelData(0);
  if (range) {
    const a = Math.max(0, Math.floor((range.from || 0) * 16000)), b = Math.min(data.length, Math.ceil((range.to == null ? audio.duration : range.to) * 16000));
    if (b - a >= 8000) data = data.subarray(a, b);
  }
  const view = new DataView(new ArrayBuffer(44 + data.length * 2));
  const text = (o, s) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  text(0, "RIFF"); view.setUint32(4, 36 + data.length * 2, true); text(8, "WAVE"); text(12, "fmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true); text(36, "data"); view.setUint32(40, data.length * 2, true);
  for (let i = 0; i < data.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, data[i])) * 0x7fff, true);
  return view.buffer;
}
function speechAvailable() { return !!(window.satzDesktop && desktopInfo && desktopInfo.speech && desktopInfo.speech.available) && canRecord(); }
/* opts.fast = modelo pequeno mesmo com o “mais preciso” escolhido (Conversa: tempo de resposta); opts.range = trecho em segundos.
   Fora do modo longo, a janela do Whisper (-ac) acompanha a duração: ~50 quadros por segundo + folga, mínimo 384
   (com menos, ele fica mais lento e corta; medido com as falas do usuário em 10/11/2026). */
function whisperCtx(seconds) { return Math.min(1500, Math.max(384, Math.ceil(seconds * 50) + 100)); }
async function transcribeBlob(blob, long, opts = {}) {
  const wav = await blobToWav16k(blob, opts.range);
  const seconds = (wav.byteLength - 44) / 32000;
  const result = await window.satzDesktop.transcribe(wav, {long: !!long, fast: !!opts.fast, ac: long ? 0 : whisperCtx(seconds)});
  return (result && result.text || "").trim();
}

// ---------- Treino: falar e conferir ----------
function setSpeechState(state) {
  session.speech = state;
  const btn = $("speakCheck"), status = $("speechStatus");
  const usable = speechAvailable() && session.active && !session.revealed;
  btn.hidden = !usable || state === "hidden";
  status.hidden = btn.hidden || state === "idle";
  btn.disabled = state === "busy";
  btn.classList.toggle("danger-solid", state === "recording");
  btn.replaceChildren(icon(state === "recording" ? "stop" : "mic", 18), state === "recording" ? "Parar e conferir" : state === "busy" ? "Transcrevendo…" : "Falar e conferir", h("kbd", null, "F"));
  status.textContent = state === "recording" ? "Gravando… fale a frase em alemão (até 15 s)." : state === "busy" ? "Transcrevendo sua fala neste computador…" : "";
}
async function toggleSpeechCheck() {
  if (!speechAvailable() || !session.active || session.revealed) return;
  if (session.speech === "recording" && session.clip) { session.clip.stop(); return; }
  if (session.speech !== "idle") return;
  stopAudio();
  const clip = await startClip(15000);
  if (!clip) return;
  session.clip = clip;
  setSpeechState("recording");
  const card = session.card;
  const blob = await clip.done;
  session.clip = null;
  if (!session.active || session.card !== card) return;
  setSpeechState("busy");
  let text = "";
  try { text = await transcribeBlob(blob, false); }
  catch (e) { reportError("fala", e.message, e.stack); setStatus("Não foi possível transcrever a fala: " + e.message, "error"); setSpeechState("idle"); return; }
  if (session.active && session.card === card) revealCard({source: "voice", text});
}

// ---------- Treino: shadowing ----------
async function shadowing() {
  const card = session.card;
  if (!card || !session.revealed || !usesNeural(card) || session.clip) return;
  const btn = $("shadowButton");
  const clip = await startClip(20000);
  if (!clip) return;
  session.clip = clip;
  const label = btn.querySelector(".label");
  btn.disabled = true;
  label.textContent = "Repita junto…";
  const player = speakSession();
  await new Promise(resolve => {
    if (!player) { setTimeout(resolve, 4000); return; }
    const finish = () => { player.removeEventListener("ended", finish); setTimeout(resolve, 900); };
    player.addEventListener("ended", finish);
    setTimeout(resolve, 20000);
  });
  const blob = await clip.stop();
  session.clip = null;
  btn.disabled = false;
  label.textContent = "Shadowing";
  if (session.card !== card) return;
  const url = URL.createObjectURL(blob);
  const mine = h("audio", {controls: true, src: url});
  $("shadowPanel").replaceChildren(
    h("div", {class: "shadow-head"}, h("b", {text: "Compare"}), h("span", {class: "muted small-text", text: "Ouça o original e a sua versão. Repare no ritmo e na melodia."})),
    h("div", {class: "row"}, h("button", {class: "small", onclick: () => speakSession()}, icon("volume", 16), "Original"), mine));
  $("shadowPanel").hidden = false;
  mine.play().catch(() => {});
}

// ---------- Molde ----------
/* Variar frases: frase inteira do nível dele, uma parte marcada para trocar, conferida pelo molde e pelo corretor. */
function templateFits(card, level = "A2") {
  const levels = ["A1", "A2", "B1", "B2"], f = moldFillers(card);
  return tag(card, "Modus") === "Produktion" && !isHiddenCard(card) && !isMenschenOnly(card)
    && levels.includes(tag(card, "Niveau")) && levels.indexOf(tag(card, "Niveau")) <= levels.indexOf(level) && !!f && f.length === 1 && f[0].split(/\s+/).length <= 4
    // A parte que troca é uma coisa, pessoa ou lugar: palavrinha fixa (dir, ob, gibt) não tem troca útil.
    && !card.molde.startsWith("___") && f[0].split(/\s+/).some(w => /^\p{Lu}/u.test(w) && !/^(Sie|Ihnen|Ihre?[nmrs]?)$/.test(w))
    && card.molde.replace("___", " ").split(/\s+/).filter(w => /\p{L}/u.test(w)).length >= 2 && !/[.!?]\s+\p{L}/u.test(card.frase);
}
/* Conferir o molde de 8 mil frases é caro: a lista por nível fica pronta até o catálogo mudar. */
let templateKept = {src: null, n: 0, by: {}};
function templateCards() {
  const level = convLevel() === "A1" ? "A2" : convLevel();
  if (templateKept.src !== cards || templateKept.n !== cards.length) templateKept = {src: cards, n: cards.length, by: {}};
  return templateKept.by[level] || (templateKept.by[level] = cards.filter(c => templateFits(c, level)));
}
/* Uma variação: {ok, part} quando só a parte marcada mudou; senão, por quê. */
function templateCheck(card, typed, used = []) {
  const clean = t => String(t || "").trim().replace(/[.!?…]+$/, "").replace(/\s+/g, " ");
  const low = t => clean(t).toLocaleLowerCase("de");
  const [pre, post] = card.molde.split("___").map(low), text = clean(typed), t = text.toLocaleLowerCase("de");
  if (!t) return {ok: false, why: "Escreva ou fale a frase inteira."};
  if (!t.startsWith(pre) || !t.endsWith(post) || t.length < pre.length + post.length + 1) return {ok: false, why: "O resto da frase tem de ficar igual. Mude só a parte marcada."};
  const part = text.slice(pre.length, text.length - post.length).trim();
  if (!part) return {ok: false, why: "Falta a parte nova."};
  if ([...moldFillers(card), ...used].some(x => low(x) === low(part))) return {ok: false, why: "Essa parte já apareceu. Tente outra."};
  return {ok: true, part};
}
function renderTemplateCount() { $("templateCount").textContent = plural(templateCards().length, "frase", "frases") + " até o seu nível"; }
let templateUsed = [], templateClip = null, templateNote = null;
function nextTemplate() {
  const eligible = templateCards(), alternatives = eligible.length > 1 ? eligible.filter(c => c.id !== templateCard?.id) : eligible;
  if (!eligible.length) { setStatus("Ainda não há frases com parte trocável no catálogo.", "error"); return; }
  if (templateClip) templateClip.stop();
  templateCard = alternatives[Math.floor(Math.random() * alternatives.length)];
  templateVariation = 0; templateUsed = []; templateNote = null;
  $("templateStage").hidden = false;
  renderVariations();
}
function renderVariations() {
  const c = templateCard, part = moldFillers(c)[0], [pre, post] = c.molde.split("___"), done = templateVariation >= 3;
  const input = h("textarea", {id: "templateInput", lang: "de", rows: "2", spellcheck: "false", autocomplete: "off", placeholder: "A frase inteira em alemão, com outra parte"});
  input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); markVariation(); } });
  fill($("templateStage"),
    h("p", {class: "label", text: "Troque só a parte marcada e diga a frase inteira"}),
    h("p", {class: "prompt mold-big", lang: "de"}, pre, h("mark", {class: "aula-mark", text: part}), post),
    h("p", {class: "muted", text: c.traducao}),
    h("div", {class: "row"}, h("button", {class: "small", type: "button", onclick: () => speakCard(c)}, iconText("volume", "Ouvir"))),
    ...templateUsed.map(x => h("p", {class: "example-de", lang: "de"}, "✓ " + x)),
    done ? h("p", {class: "aula-status", text: "Três variações certas. Leia as três em voz alta e pegue outra frase."}) : input,
    templateNote,
    h("div", {class: "row"}, done ? h("button", {class: "primary", type: "button", onclick: nextTemplate}, "Outra frase")
      : [h("button", {id: "markVariation", class: "primary", type: "button", onclick: markVariation}, "Conferir (" + (templateVariation + 1) + " de 3)"),
        speechAvailable() ? h("button", {type: "button", class: templateClip ? "danger-solid" : "", onclick: templateVoice}, icon(templateClip ? "stop" : "mic", 18), templateClip ? "Parar" : "Falar") : null,
        h("button", {class: "quiet small", type: "button", onclick: nextTemplate}, "Pular para outra frase")]));
}
async function templateVoice() {
  if (templateClip) { templateClip.stop(); return; }
  stopAudio();
  const card = templateCard, clip = await startClip(12000);
  if (!clip) return;
  templateClip = clip; renderVariations();
  const blob = await clip.done;
  templateClip = null;
  if (card !== templateCard) return;
  renderVariations();
  try { const text = await transcribeBlob(blob, false); if (card === templateCard && $("templateInput")) { $("templateInput").value = text; setStatus("Confira o que o app ouviu e aperte Conferir.", "info"); } }
  catch (e) { setStatus("Não foi possível transcrever a fala: " + e.message, "error"); }
}
async function markVariation() {
  const card = templateCard, input = $("templateInput");
  if (!card || !input || $("markVariation").disabled) return;
  const typed = input.value.trim(), r = templateCheck(card, typed, templateUsed.map(x => templateCheck(card, x).part));
  const again = note => { templateNote = note; renderVariations(); $("templateInput").value = typed; $("templateInput").focus(); };
  if (!r.ok) return again(h("p", {class: "aula-status", text: r.why}));
  $("markVariation").disabled = true;
  const errs = ((await ltCheck(typed)) || []).filter(m => m.cat !== "STYLE");
  if (card !== templateCard) return;
  if (errs.length) return again(h("div", {class: "aula-result quase"}, h("p", {class: "aula-status", text: "Quase: ajuste e confira de novo."}), ltList(typed, errs)));
  templateUsed.push(typed); templateVariation++; templateNote = null;
  if (templateVariation === 3) {
    profRecord("molde", card.id, 2, false);
    progress.days[dateKey()] = Number(progress.days[dateKey()] || 0) + 1;
    saveProgress();
    renderHome();
  }
  renderVariations();
  $("templateInput")?.focus();
}

// ---------- Ativação ----------
function shuffled(items) { const a = items.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function startActivation() {
  $("profSelfCheck")?.remove();
  const learned = cards.filter(c => tag(c, "Modus") === "Produktion" && modeProgress(c.id, "production") && modeProgress(c.id, "production").lastGrade !== "again");
  if (learned.length < 10) { setStatus("A ativação precisa de 10 frases de produção já acertadas. Você tem " + learned.length + ".", "error"); return; }
  activationRound++;
  const themeCounts = new Map();
  for (const c of learned) for (const t of tagValues(c, "Thema")) themeCounts.set(t, (themeCounts.get(t) || 0) + 1);
  const topics = [...themeCounts.entries()].filter(([, n]) => n >= 10).sort((a, b) => b[1] - a[1]);
  let theme;
  if (topics.length) { theme = topics[Math.floor(Math.random() * Math.min(5, topics.length))][0]; activationCards = shuffled(learned.filter(c => hasTag(c, "Thema", theme))).slice(0, 10); }
  else { activationCards = shuffled(learned).slice(0, 10); theme = "Alltag"; }
  const frame = topics.length ? "Fale de 1 a 2 minutos: 1) conte uma situação que aconteceu com você; 2) diga do que gosta e do que não gosta; 3) diga o que quer fazer da próxima vez." : "Fale de 1 a 2 minutos: 1) onde você está e com quem; 2) o que faz de manhã, à tarde e à noite; 3) um problema que apareceu e como resolveu.";
  $("activationTheme").textContent = "Tema: " + (topics.length ? (THEME_NAMES[theme] || theme) : "uma semana na Alemanha");
  $("activationFrame").textContent = frame;
  $("activationList").replaceChildren(...activationCards.map(catalogItem));
  $("activationStage").hidden = false;
  $("copyActivation").hidden = false;
  $("finishActivation").disabled = false;
  buildRecorder("activationRecorder");
}
async function copyActivation() {
  if (!activationCards.length) return;
  const txt = "Ativação semanal · " + $("activationTheme").textContent + ". " + $("activationFrame").textContent + "\n\n" + activationCards.map(c => c.id + " · " + c.frase + " — " + c.traducao).join("\n");
  try { await navigator.clipboard.writeText(txt); setStatus("Lista copiada para levar ao tutor.", "success"); }
  catch (e) {
    const t = h("textarea");
    t.value = txt;
    document.body.append(t);
    t.select();
    const copied = document.execCommand("copy");
    t.remove();
    setStatus(copied ? "Lista copiada para levar ao tutor." : "Não foi possível copiar; selecione a lista manualmente.", copied ? "success" : "error");
  }
}
function finishActivation() {
  if (!activationCards.length || $("finishActivation").disabled) return;
  $("finishActivation").disabled = true;
  profSelfCheck($("finishActivation"),"ativação",activationCards[0].id);
  progress.days[dateKey()] = Number(progress.days[dateKey()] || 0) + 1;
  saveProgress();
  renderHome();
  setStatus("Ativação registrada. Leve a lista ao tutor e use as frases livremente.", "success");
}

// ---------- Modo Prova ----------
const CHECKS = {
  vortrag: ["Abri e anunciei o tema", "Organizei a apresentação", "Mostrei alternativas", "Detalhei uma alternativa", "Comparei vantagens e desvantagens", "Avaliei e concluí", "Respondi a uma pergunta", "Formulei uma pergunta ao parceiro"],
  goetheTalk: ["Apresentei uma posição", "Justifiquei com exemplo", "Reagi ao argumento do parceiro", "Concordei ou discordei com nuance", "Pedi ou ofereci esclarecimento", "Resumi minha posição no fim"],
  kennenlernen: ["Apresentei-me brevemente", "Expliquei por que aprendo alemão", "Mencionei interesses", "Contei como me preparei", "Fiz uma pergunta ao parceiro"],
  experience: ["Situei a experiência no tempo e lugar", "Narrei os acontecimentos em sequência", "Descrevi pessoas ou aspectos concretos", "Avaliei a experiência", "Fiz uma pergunta de acompanhamento", "Respondi a uma pergunta de acompanhamento"],
  telcTalk: ["Resumi o texto com minhas palavras", "Relacionei o tema a uma experiência", "Argumentei e reagi ao parceiro", "Pedi esclarecimento quando necessário", "Propus solução ou meio-termo", "Concluí minha posição"],
  planning: ["Abri o planejamento", "Propus opções", "Perguntei e reagi à opinião do parceiro", "Negociei data, local e orçamento", "Distribuí tarefas", "Confirmei o acordo final"],
  forum: ["Introduzi o tema e minha posição", "Fundamentei com motivos", "Apresentei vantagens e desvantagens", "Dei exemplo", "Propus medida ou solução", "Usei conectivos com naturalidade", "Concluí sem empilhar fórmulas"],
  message: ["Usei saudação e despedida adequadas", "Expliquei motivo e contexto", "Fiz pedido ou proposta com cortesia", "Mantive registro consistente", "Liguei os pontos com clareza"],
  info: ["Incluí assunto, saudação e despedida", "Expliquei por que escrevo", "Cobri os três pontos-guia", "Fiz perguntas indiretas educadas", "Liguei os pontos em parágrafos", "Mantive registro semiformal ou formal"],
  complaint: ["Incluí assunto, saudação e despedida", "Descrevi o problema concretamente", "Cobri os três pontos-guia", "Expressei insatisfação com firmeza e cortesia", "Pedi providência ou solução", "Liguei os pontos em parágrafos"],
  anamnese: ["Cumprimentei, apresentei-me e expliquei o objetivo", "Confirmei nome, idade, altura e peso", "Explorei a queixa principal: local, início, caráter, intensidade e irradiação", "Perguntei o que piora, o que alivia e os sintomas associados", "Perguntei antecedentes, cirurgias, medicamentos e alergias", "Perguntei tabagismo, álcool e drogas", "Perguntei história familiar e social", "Fiz a anamnese vegetativa (apetite, peso, sono, evacuação, diurese)", "Resumi e confirmei com o paciente", "Expliquei os próximos passos em linguagem leiga", "Evitei jargão técnico com o paciente"],
  documentation: ["Dados do paciente e motivo da consulta", "Queixa principal com cronologia", "Sintomas associados e negados", "Antecedentes, medicação e alergias", "Hábitos e história social e familiar", "Suspeita diagnóstica e diagnósticos diferenciais", "Conduta diagnóstica e terapêutica planejada", "Terminologia técnica e estilo nominal corretos"],
  caseReport: ["Apresentei paciente, idade e motivo da consulta", "Descrevi a queixa principal com termos técnicos", "Relatei antecedentes, medicação, alergias e hábitos", "Formulei a suspeita diagnóstica com justificativa", "Citei diagnósticos diferenciais", "Propus exames complementares", "Propus terapia inicial", "Respondi às perguntas com segurança", "Admiti incerteza de forma profissional quando necessário"],
  consent: ["Expliquei o motivo do exame", "Descrevi o procedimento passo a passo em linguagem leiga", "Expliquei o preparo (jejum, medicamentos)", "Mencionei riscos frequentes e riscos graves raros", "Citei alternativas", "Verifiquei a compreensão e as dúvidas", "Mencionei o termo de consentimento"]
};
const FSP_BECKER = "Klaus Becker, 58 Jahre, 1,78 m, 96 kg, Lagerist. Seit zwei Stunden drückender Schmerz hinter dem Brustbein mit Ausstrahlung in den linken Arm, Beginn in Ruhe beim Fernsehen, Stärke 8/10, dazu Schweißausbruch und Übelkeit. Vorerkrankungen: arterielle Hypertonie, Diabetes mellitus Typ 2. Medikamente: Ramipril 5 mg, Metformin 1000 mg. Allergie: Penicillin (Hautausschlag). Raucher seit 30 Jahren, eine Schachtel pro Tag; am Wochenende zwei Bier. Vater mit 62 Jahren an Herzinfarkt verstorben. Verheiratet, zwei erwachsene Kinder.";
const FSP_SCHULZ = "Anna Schulz, 34 Jahre, 1,68 m, 72 kg, Grundschullehrerin. Seit gestern Abend nach einem fettigen Essen krampfartige Schmerzen im rechten Oberbauch mit Ausstrahlung in die rechte Schulter, Stärke 7/10, Übelkeit, zweimal Erbrechen, Fieber bis 38,4 °C. Keine Vorerkrankungen, keine Operationen. Medikamente: orale Kontrazeption. Keine Allergien. Nichtraucherin, Alkohol gelegentlich. Mutter mit Gallensteinen. Lebt mit ihrem Partner. Letzte Regelblutung vor zwei Wochen.";
const FSP_WAGNER = "Helga Wagner, 72 Jahre, Rentnerin, früher Verkäuferin. Seit einer Woche zunehmende Atemnot, zuerst beim Treppensteigen, jetzt schon beim Anziehen; nachts schläft sie mit drei Kissen. Geschwollene Beine, drei Kilo Gewichtszunahme. Herzinfarkt vor fünf Jahren. Medikamente: ASS 100 mg, Bisoprolol 5 mg, Torasemid 10 mg — Torasemid vor zehn Tagen selbst abgesetzt, weil sie so oft auf die Toilette musste. Keine Allergien. Nie geraucht. Verwitwet, lebt allein im zweiten Stock ohne Aufzug.";
const EXAMS = [
  {id: "g-v-1", kind: "vortrag", type: "oral", ref: "Goethe_M1", seconds: 240, title: "Goethe · Vortrag · mobilidade urbana", prompt: "Bereiten Sie einen kurzen Vortrag vor: Wie kann man sich in einer Stadt ohne eigenes Auto bewegen? Stellen Sie verschiedene Möglichkeiten vor, erläutern Sie eine genauer und wägen Sie Vor- und Nachteile ab. Schließen Sie mit Ihrer Einschätzung.", question: "Welche Möglichkeit wäre für jemanden mit wechselnden Arbeitszeiten am besten? Antworten Sie frei und stellen Sie anschließend eine Frage zum Vortrag Ihres Partners."},
  {id: "g-v-2", kind: "vortrag", type: "oral", ref: "Goethe_M1", seconds: 240, title: "Goethe · Vortrag · alimentação no trabalho", prompt: "Halten Sie einen kurzen Vortrag über gesunde Ernährung während eines langen Arbeitstags. Nennen Sie mehrere Möglichkeiten, beschreiben Sie eine genauer, vergleichen Sie Vor- und Nachteile und ziehen Sie ein Fazit.", question: "Wie lässt sich diese Gewohnheit beibehalten, wenn sich der Dienstplan jede Woche ändert? Antworten Sie und stellen Sie Ihrem Partner eine Frage zu seinem Vortrag."},
  {id: "g-d-1", kind: "goetheTalk", type: "oral", ref: "Goethe_M2", seconds: 300, title: "Goethe · Diskussion · pagamentos digitais", prompt: "Diskutieren Sie mit einem Partner: Sollten kleine Geschäfte weiterhin Bargeld annehmen? Begründen Sie Ihre Meinung, reagieren Sie auf Gegenargumente und versuchen Sie, am Ende eine differenzierte Position zu formulieren.", support: "Position des Partners: Digitale Zahlungen machen den Alltag leichter; Bargeld scheint überflüssig."},
  {id: "g-d-2", kind: "goetheTalk", type: "oral", ref: "Goethe_M2", seconds: 300, title: "Goethe · Diskussion · inteligência artificial", prompt: "Diskutieren Sie: Sollte eine Schule Lernenden erlauben, KI-Werkzeuge für Hausaufgaben zu verwenden? Vergleichen Sie Chancen und Risiken und reagieren Sie auf den Partner.", support: "Position des Partners: Ohne ein klares Verbot lernt niemand mehr, selbstständig zu schreiben."},
  {id: "g-f-1", kind: "forum", type: "written", ref: "Goethe_S1", seconds: 1800, words: 150, title: "Goethe · fórum · minimalismo", prompt: "Schreiben Sie einen Forumsbeitrag über die Frage, ob weniger Besitz den Alltag erleichtert. Stellen Sie Ihre Meinung dar, nennen Sie Gründe, wägen Sie Vor- und Nachteile ab und schlagen Sie eine praktische Idee vor."},
  {id: "g-f-2", kind: "forum", type: "written", ref: "Goethe_S1", seconds: 1800, words: 150, title: "Goethe · fórum · redes sociais", prompt: "Schreiben Sie einen Forumsbeitrag: Können soziale Netzwerke Freundschaften stärken? Begründen Sie Ihre Meinung, bringen Sie Beispiele ein, besprechen Sie Gegenargumente und schließen Sie mit einem Vorschlag."},
  {id: "g-n-1", kind: "message", type: "written", ref: "Goethe_S2", seconds: 1200, words: 100, title: "Goethe · mensagem · escala de trabalho", prompt: "Sie können an einer angekündigten Fortbildung wegen einer Änderung Ihres Dienstplans nicht teilnehmen. Schreiben Sie Ihrer Vorgesetzten eine höfliche Nachricht: Erklären Sie die Situation, zeigen Sie Verständnis und schlagen Sie eine Lösung vor."},
  {id: "g-n-2", kind: "message", type: "written", ref: "Goethe_S2", seconds: 1200, words: 100, title: "Goethe · mensagem · moradia", prompt: "In Ihrer Wohnung funktioniert die Heizung seit gestern nicht richtig. Schreiben Sie der Hausverwaltung eine höfliche Nachricht: Beschreiben Sie das Problem, erklären Sie die Dringlichkeit und bitten Sie um einen Termin."},
  {id: "t-k-1", kind: "kennenlernen", type: "oral", ref: "telc_Kennenlernen", seconds: 90, title: "telc · conhecer o parceiro · aquecimento sem nota", prompt: "Stellen Sie sich kurz vor. Erzählen Sie, warum Sie Deutsch lernen, was Sie in Ihrer Freizeit gern machen und wie Sie sich auf die Prüfung vorbereitet haben. Stellen Sie Ihrem Partner anschließend eine Frage."},
  {id: "t-e-1", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · filme", prompt: "Erzählen Sie von einem Film, der Sie lange beschäftigt hat. Wann und mit wem haben Sie ihn gesehen? Was war besonders und würden Sie ihn empfehlen?", question: "Was hätten Sie am Ende des Films verändert? Antworten Sie und stellen Sie Ihrem Partner danach eine Frage."},
  {id: "t-e-2", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · viagem", prompt: "Berichten Sie von einer Reise, bei der etwas anders lief als geplant. Beschreiben Sie Ort, Ablauf, Ihre Reaktion und das, was Sie daraus gelernt haben.", question: "Würden Sie diese Reise noch einmal machen? Antworten Sie und stellen Sie danach eine Nachfrage."},
  {id: "t-e-3", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · noite de jogos", prompt: "Erzählen Sie von einem Spieleabend, an den Sie sich gern erinnern. Beschreiben Sie die Menschen, den Ablauf und Ihre Bewertung.", question: "Wie haben Sie die anderen Menschen kennengelernt? Antworten Sie und fragen Sie danach nach der Erfahrung Ihres Partners."},
  {id: "t-e-4", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · livro", prompt: "Erzählen Sie von einem Buch, das Sie gern gelesen haben. Beschreiben Sie das Thema, eine wichtige Figur und was Ihnen daran gefallen oder nicht gefallen hat.", question: "Wem würden Sie dieses Buch empfehlen? Antworten Sie und stellen Sie Ihrem Partner eine Frage."},
  {id: "t-e-5", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · música", prompt: "Berichten Sie von einem Konzert oder einer musikalischen Veranstaltung. Wann und wo fand sie statt? Beschreiben Sie die Stimmung und Ihre eigene Reaktion.", question: "Würden Sie noch einmal zu einer ähnlichen Veranstaltung gehen? Fragen Sie danach Ihren Partner nach seiner Erfahrung."},
  {id: "t-e-6", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · esporte", prompt: "Erzählen Sie von einem Sportereignis, das Sie erlebt oder verfolgt haben. Beschreiben Sie den Ablauf und erklären Sie, warum es Ihnen in Erinnerung geblieben ist.", question: "Was war für Sie spannender: das Ergebnis oder die gemeinsame Erfahrung? Stellen Sie Ihrem Partner danach eine Frage."},
  {id: "t-e-7", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · pessoa importante", prompt: "Erzählen Sie von einer Person, die Sie positiv beeinflusst hat. Beschreiben Sie eine konkrete Begegnung und erklären Sie, was Sie daraus mitgenommen haben.", question: "Welche Eigenschaft dieser Person schätzen Sie besonders? Antworten Sie und fragen Sie Ihren Partner nach einer wichtigen Person."},
  {id: "t-e-8", kind: "experience", type: "oral", ref: "telc_M1", seconds: 90, title: "telc · experiências · momento marcante", prompt: "Berichten Sie von einer Erfahrung, die Ihre Sicht auf ein Thema verändert hat. Beschreiben Sie die Situation, Ihre damalige Reaktion und Ihre heutige Einschätzung.", question: "Würden Sie heute genauso handeln? Antworten Sie und stellen Sie Ihrem Partner eine Frage zu seiner Erfahrung."},
  {id: "t-d-1", kind: "telcTalk", type: "oral", ref: "telc_M2", seconds: 300, title: "telc · discussão · embalagens", prompt: "Fassen Sie den kurzen Text zusammen und diskutieren Sie mit einem Partner. Bringen Sie eigene Erfahrungen ein, reagieren Sie auf seine Argumente und schlagen Sie eine Lösung vor.", support: "Texto original de treino (cenário fictício): In einer Wohnanlage soll der kleine Laden im Erdgeschoss Produkte ohne Verpackung anbieten. Einige Bewohner freuen sich über weniger Müll und wollen eigene Behälter mitbringen. Andere haben wenig Zeit und befürchten höhere Preise. Die Ladenbesitzerin überlegt deshalb, nur einen Teil des Sortiments umzustellen. Ein Bewohner schlägt vor, zuerst drei Monate lang zu testen, welche Produkte tatsächlich gekauft werden. Danach könnte die Hausgemeinschaft gemeinsam entscheiden, ob das Angebot erweitert wird."},
  {id: "t-d-2", kind: "telcTalk", type: "oral", ref: "telc_M2", seconds: 300, title: "telc · discussão · trabalho remoto", prompt: "Fassen Sie den kurzen Text zusammen und diskutieren Sie. Reagieren Sie auf den Partner, nennen Sie Erfahrungen und suchen Sie einen Mittelweg.", support: "Texto original de treino (cenário fictício): Ein kleines Unternehmen möchte seine Beschäftigten an drei Tagen pro Woche von zu Hause arbeiten lassen. Manche begrüßen die ruhigere Umgebung und den kürzeren Arbeitsweg. Andere vermissen den direkten Austausch und finden es schwierig, nach Feierabend abzuschalten. Die Leitung denkt über gemeinsame Bürotage und klare Zeiten für Besprechungen nach. Noch ist offen, ob dieselben Regeln für alle Abteilungen sinnvoll sind. Vor einer Entscheidung sollen die Beschäftigten ihre Erfahrungen schildern und Vorschläge machen."},
  {id: "t-p-1", kind: "planning", type: "oral", ref: "telc_M3", seconds: 300, title: "telc · planejamento · evento de bairro", prompt: "Planen Sie mit einem Partner einen kleinen Nachbarschaftsabend für neu zugezogene Menschen. Klären Sie Termin, Ort, Budget, Programm, Einladungen und Aufgabenverteilung.", support: "Ihr Partner schlägt ein teures Restaurant vor. Sie bevorzugen eine günstigere Lösung und handeln einen Kompromiss aus."},
  {id: "t-p-2", kind: "planning", type: "oral", ref: "telc_M3", seconds: 300, title: "telc · planejamento · visita cultural", prompt: "Organisieren Sie mit einem Partner einen gemeinsamen Besuch für Ihre Lerngruppe. Wählen Sie ein Ziel, besprechen Sie Anreise, Kosten, Zeitplan und wer welche Aufgabe übernimmt.", support: "Einige Personen in der Gruppe sind in ihrer Mobilität eingeschränkt. Finden Sie gemeinsam einen passenden Plan."},
  {id: "t-i-1", kind: "info", type: "written", ref: "telc_Mail_Info", seconds: 1800, words: 150, title: "telc · e-mail · curso de idiomas", prompt: "Sie interessieren sich für einen Abendkurs in Ihrer neuen Stadt. Schreiben Sie eine E-Mail an die Sprachschule. Fragen Sie nach Einstufung, Unterrichtszeiten und Möglichkeiten, versäumte Termine nachzuholen. Erklären Sie kurz Ihre Situation."},
  {id: "t-i-2", kind: "info", type: "written", ref: "telc_Mail_Info", seconds: 1800, words: 150, title: "telc · e-mail · moradia compartilhada", prompt: "Eine Anzeige für ein Zimmer in einer Wohngemeinschaft passt zu Ihrer Situation. Schreiben Sie der Kontaktperson. Fragen Sie nach Nebenkosten, Einzugstermin und Regeln für gemeinsame Räume. Stellen Sie sich kurz vor."},
  {id: "t-b-1", kind: "complaint", type: "written", ref: "telc_Mail_Beschwerde", seconds: 1800, words: 150, title: "telc · e-mail · viagem", prompt: "Nach einer gebuchten Zugreise mussten Sie wegen einer kurzfristigen Änderung einen anderen Anschluss nehmen und zusätzliche Kosten tragen. Schreiben Sie dem Anbieter. Beschreiben Sie Buchung und Problem, erklären Sie die Folgen und fordern Sie eine angemessene Lösung."},
  {id: "t-b-2", kind: "complaint", type: "written", ref: "telc_Mail_Beschwerde", seconds: 1800, words: 150, title: "telc · e-mail · serviço", prompt: "Ein bezahlter Reparaturdienst kam deutlich später als vereinbart und konnte das Problem nicht beheben. Schreiben Sie dem Unternehmen. Nennen Sie Termin und Leistung, schildern Sie die Folgen und bitten Sie um eine konkrete Nachbesserung oder Erstattung."},
  {id: "fsp-a-1", kind: "anamnese", type: "oral", ref: "FSP_Anamnese", seconds: 1200, title: "FSP · Anamnese · dor torácica", prompt: "Führen Sie ein vollständiges Anamnesegespräch. Erheben Sie die aktuelle Anamnese, Vorerkrankungen, Medikation, Allergien, Noxen, Familien- und Sozialanamnese sowie die vegetative Anamnese. Fassen Sie am Ende zusammen und erklären Sie das weitere Vorgehen in laienverständlicher Sprache.", support: "Rolle für den Tutor (Patient): " + FSP_BECKER, question: "Der Patient fragt: „Ist das etwas Schlimmes, Herr Doktor?“ Antworten Sie ehrlich, einfühlsam und laienverständlich."},
  {id: "fsp-a-2", kind: "anamnese", type: "oral", ref: "FSP_Anamnese", seconds: 1200, title: "FSP · Anamnese · dor abdominal", prompt: "Führen Sie ein vollständiges Anamnesegespräch mit der Patientin. Denken Sie auch an die gynäkologische Anamnese. Fassen Sie am Ende zusammen und erklären Sie das weitere Vorgehen.", support: "Rolle für den Tutor (Patientin): " + FSP_SCHULZ, question: "Die Patientin fragt: „Muss ich jetzt operiert werden?“ Antworten Sie ehrlich und verständlich, ohne eine sichere Diagnose vorwegzunehmen."},
  {id: "fsp-a-3", kind: "anamnese", type: "oral", ref: "FSP_Anamnese", seconds: 1200, title: "FSP · Anamnese · falta de ar", prompt: "Führen Sie ein vollständiges Anamnesegespräch mit der Patientin. Klären Sie besonders die Medikamenteneinnahme und die häusliche Situation.", support: "Rolle für den Tutor (Patientin): " + FSP_WAGNER, question: "Die Patientin sagt: „Die Wassertabletten nehme ich nicht mehr, ich muss ja ständig aufs Klo.“ Reagieren Sie verständnisvoll und erklären Sie, warum das Medikament wichtig ist."},
  {id: "fsp-u-1", kind: "consent", type: "oral", ref: "FSP_Aufklaerung", seconds: 600, title: "FSP · Aufklärung · endoscopia digestiva alta", prompt: "Klären Sie den Patienten laienverständlich über eine Magenspiegelung (Gastroskopie) auf: Grund, Ablauf, Vorbereitung, Risiken und Alternativen. Prüfen Sie am Ende, ob er alles verstanden hat.", support: "Patient: Mehmet Yilmaz, 45 Jahre, seit sechs Wochen Oberbauchschmerzen nach dem Essen, Verdacht auf ein Magengeschwür. Nimmt wegen Rückenschmerzen regelmäßig Ibuprofen. Hat Angst vor dem Würgereiz.", question: "Der Patient fragt: „Und wenn ich die Untersuchung nicht machen möchte?“ Antworten Sie respektvoll und erklären Sie die Folgen."},
  {id: "fsp-d-1", kind: "documentation", type: "written", ref: "FSP_Dokumentation", seconds: 1200, words: 150, title: "FSP · documentação · dor torácica", prompt: "Verfassen Sie auf Grundlage der Informationen eine strukturierte schriftliche Anamnese im medizinischen Fachstil: Personalien, aktuelle Anamnese, Vorerkrankungen, Medikation, Allergien, Noxen, Familien- und Sozialanamnese, Verdachtsdiagnose, Differenzialdiagnosen und geplantes Vorgehen.", support: "Informationen: " + FSP_BECKER},
  {id: "fsp-d-2", kind: "documentation", type: "written", ref: "FSP_Dokumentation", seconds: 1200, words: 150, title: "FSP · documentação · dor abdominal", prompt: "Dokumentieren Sie den Fall schriftlich im medizinischen Fachstil mit Verdachtsdiagnose, Differenzialdiagnosen und geplanter Diagnostik und Therapie.", support: "Informationen: " + FSP_SCHULZ},
  {id: "fsp-f-1", kind: "caseReport", type: "oral", ref: "FSP_Fallvorstellung", seconds: 1200, title: "FSP · apresentação de caso · dor torácica", prompt: "Stellen Sie Ihrer Oberärztin den Fall vor: Personalien, Leitsymptom, relevante Anamnese, Verdachtsdiagnose, Differenzialdiagnosen, geplante Diagnostik und Therapie. Beantworten Sie anschließend ihre Rückfragen.", support: "Fall: " + FSP_BECKER, question: "Die Oberärztin fragt: „Warum haben Sie an eine Aortendissektion gedacht, und wie würden Sie sie ausschließen?“"},
  {id: "fsp-f-2", kind: "caseReport", type: "oral", ref: "FSP_Fallvorstellung", seconds: 1200, title: "FSP · apresentação de caso · insuficiência cardíaca", prompt: "Stellen Sie Ihrem Oberarzt die Patientin vor und begründen Sie Ihre Verdachtsdiagnose. Schlagen Sie Diagnostik und Therapie vor und gehen Sie auf die Entlassungsplanung ein.", support: "Fall: " + FSP_WAGNER, question: "Der Oberarzt fragt: „Was ist die wahrscheinlichste Ursache der Dekompensation, und was ändern Sie an der Medikation?“"}
];
const EXAM_GROUPS = [["Goethe B2", "Goethe"], ["telc Deutsch B2", "telc"], ["Fachsprachprüfung (medicina)", "FSP"]];
function populateExams() {
  const sel = $("examSelect");
  sel.replaceChildren(...EXAM_GROUPS.map(([label, prefix]) => {
    const group = h("optgroup", {label});
    EXAMS.filter(e => e.ref.startsWith(prefix)).forEach(e => group.append(new Option(e.title, e.id)));
    return group;
  }));
  fill($("examList"), ...EXAM_GROUPS.map(([label, prefix]) => h("section", {class: "exam-group"}, h("h2", {class: "label", text: label}),
    h("div", {class: "exam-rows"}, ...EXAMS.filter(e => e.ref.startsWith(prefix)).map(e => h("button", {class: "exam-row", type: "button", dataset: {exam: e.id}, onclick: () => {
      sel.value = e.id;
      loadExam();
      $("examStage").scrollIntoView({behavior: scrollBehavior(), block: "start"});
    }}, e.title.replace(/^(Goethe|telc|FSP) · /, "").replace(/^./, c => c.toUpperCase()))))))); // o grupo já diz qual é a prova
}
function formatTime(seconds) { const s = Math.max(0, Math.ceil(seconds)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
function paintTimer() {
  $("examTimer").textContent = formatTime(timerLeft);
  setWidth($("examTimerBar"), activeExam ? timerLeft / activeExam.seconds * 100 : 0);
  $("examTimerWrap").classList.toggle("low", !!activeExam && timerLeft <= Math.min(60, activeExam.seconds * .15));
}
function stopTimer() { clearInterval(timerTicker); timerTicker = null; timerRunning = false; $("timerStart").hidden = false; $("timerPause").hidden = true; }
function updateTimer() { if (!timerRunning) return; timerLeft = Math.max(0, (timerEnd - Date.now()) / 1000); paintTimer(); if (timerLeft <= 0) { stopTimer(); finishExam(true); } }
function startTimer() { if (!activeExam || timerRunning || timerLeft <= 0) return; timerRunning = true; timerEnd = Date.now() + timerLeft * 1000; $("timerStart").hidden = true; $("timerPause").hidden = false; timerTicker = setInterval(updateTimer, 250); }
function pauseTimer() { if (!timerRunning) return; timerLeft = Math.max(0, (timerEnd - Date.now()) / 1000); stopTimer(); paintTimer(); }
function resetTimer() { if (!activeExam) return; stopTimer(); timerLeft = activeExam.seconds; paintTimer(); }
function loadExam() {
  const chosen = EXAMS.find(e => e.id === $("examSelect").value);
  if (!chosen) return;
  activeExam = chosen;
  examCompleted = false;
  $("finishExam").disabled = false;
  resetTimer();
  $("examStage").hidden = false;
  $("examResult").hidden = true;
  $("examMeta").textContent = (chosen.type === "oral" ? "Oral" : "Escrita") + " · " + (chosen.seconds / 60).toLocaleString("pt-BR") + " min · " + (REF_LABELS.get(chosen.ref) || chosen.ref);
  $("examTitle").textContent = chosen.title;
  $("examPrompt").textContent = chosen.prompt;
  $("examSupport").hidden = !chosen.support;
  $("examSupport").textContent = chosen.support || "";
  // Anamnese da FSP com caso estruturado: a IA local pode fazer o paciente (só no PC, com a parceira instalada).
  $("examAiPatient").hidden = !(typeof FSP_CASOS !== "undefined" && FSP_CASOS.some(c => c.exam === chosen.id) && convAvailable());
  $("examOral").hidden = chosen.type !== "oral";
  $("examWritten").hidden = chosen.type !== "written";
  if (chosen.type === "oral") buildRecorder("examRecorder");
  else { $("examWriting").value = safeRead("satzbausteine.examDraft." + chosen.id, ""); countExamWords(); }
  $("examStage").scrollIntoView({behavior: scrollBehavior(), block: "start"});
}
function wordCount(text) { return (text.trim().match(/\S+/g) || []).length; }
function countExamWords() {
  if (!activeExam) return;
  const count = wordCount($("examWriting").value), target = activeExam.words || 0;
  $("examWords").textContent = count + " palavras · " + (count >= target ? "meta alcançada" : "faltam " + (target - count) + " para a meta de " + target);
  $("examWords").classList.toggle("ok", count >= target);
}
function renderExamLinked() {
  if (!activeExam) return;
  const linked = cards.filter(c => hasTag(c, "Bezug", activeExam.ref));
  $("examLinkedCount").textContent = plural(linked.length, "frase ligada", "frases ligadas") + " a " + (REF_LABELS.get(activeExam.ref) || activeExam.ref);
  const limit = (examLinkedPage + 1) * 50;
  $("examLinked").replaceChildren(...linked.slice(0, limit).map(catalogItem));
  $("moreExamLinked").hidden = linked.length <= limit;
}
function finishExam(byTime = false) {
  if (!activeExam || $("examStage").hidden || examCompleted) return;
  examCompleted = true;
  $("finishExam").disabled = true;
  stopTimer();
  if (recorder && recordPlace === "examRecorder" && recorder.state === "recording") recorder.stop();
  $("examResult").hidden = false;
  const type = activeExam.type, count = type === "written" ? wordCount($("examWriting").value) : 0;
  $("examOutcome").textContent = (byTime ? "Tempo esgotado. " : "") + (type === "written" ? "Você escreveu " + count + " palavras; mínimo: " + activeExam.words + "." : "Ouça sua gravação e avalie estrutura, interação, registro e clareza.");
  const q = $("examQuestion");
  q.replaceChildren();
  q.hidden = !activeExam.question;
  if (activeExam.question) {
    q.append(h("strong", {text: "Pergunta de acompanhamento"}), h("p", {lang: "de", text: activeExam.question}), h("div", {id: "examFollowupRecorder"}));
    buildRecorder("examFollowupRecorder");
  }
  const list = h("ul", {class: "checklist"});
  const total = CHECKS[activeExam.kind].length, score = $("examScore");
  // Só uma autoavaliação explícita gera evidência, nunca o estado inicial das caixas.
  const evaluate=h("button",{type:"button",class:"quiet",onclick:()=>{
    const n=list.querySelectorAll("input:checked").length;
    profRecord("prova",activeExam.id,type==="written"?5:2,n===total);
    evaluate.disabled=true;
    evaluate.textContent="Autoavaliação registrada";
    list.querySelectorAll("input").forEach(el=>el.disabled=true);
  }},"Registrar autoavaliação");
  const update = () => { const n = list.querySelectorAll("input:checked").length; score.textContent = n + " de " + total + " itens cumpridos"; };
  for (const item of CHECKS[activeExam.kind]) {
    const input = h("input", {type: "checkbox", onchange: update});
    list.append(h("li", null, h("label", null, input, h("span", {text: item}))));
  }
  $("examChecklist").replaceChildren(list,evaluate);
  update();
  examLinkedPage = 0;
  renderExamLinked();
  progress.days[dateKey()] = Number(progress.days[dateKey()] || 0) + 1;
  saveProgress();
  renderHome();
  $("examResult").scrollIntoView({behavior: scrollBehavior(), block: "start"});
}

// ---------- Lista de frases ----------
function catalogItem(card) {
  const {reg, text} = splitSituation(card.situacao), st = cardStatus(card);
  const tags = h("div", {class: "tagline"}, ...[
    tag(card, "Niveau"), tag(card, "Modus") === "Verstehen" ? tagLabel("Modus", "Verstehen") : "", tagLabel("Thema", tag(card, "Thema"))
  ].filter(Boolean).map(v => h("span", {class: "tag", text: v})));
  return h("article", {class: "item", title: card.id},
    h("div", {class: "item-main"},
      h("div", {class: "item-top"}, regChip(reg), h("span", {class: "status s-" + st.key, text: st.label})),
      h("p", {class: "item-de", lang: "de", text: card.frase}),
      h("p", {class: "item-pt", text: card.traducao}),
      h("p", {class: "item-sit", text: text}),
      tags),
    h("button", {class: "icon-btn", title: "Ouvir", "aria-label": "Ouvir: " + card.frase, onclick: () => speakCard(card)}, icon("volume")));
}
function filteredCatalog() {
  const q = normalizeSearch($("searchCards").value.trim()), onlyLeech = $("catalogLeeches").getAttribute("aria-pressed") === "true";
  return cards.filter(c => matches(c, filters.catalog) && (!q || searchIndex.get(c.id).includes(q)) && (!onlyLeech || isLeech(c)));
}
function renderCatalog() {
  $("catalogThemeChips").replaceChildren(...themeChips("catalog", () => { catalogPage = 0; renderCatalog(); }));
  const n = activeFilterCount("catalog");
  $("catalogFilterCount").textContent = n ? n + (n === 1 ? " ativo" : " ativos") : "";
  $("catalogFilterCount").hidden = !n;
  const leechTotal = cards.filter(c => isLeech(c)).length;
  $("catalogLeeches").hidden = !leechTotal;
  $("catalogLeeches").textContent = "Só difíceis (" + leechTotal + ")";
  const filtered = filteredCatalog();
  $("catalogCount").textContent = filtered.length.toLocaleString("pt-BR") + " de " + cards.length.toLocaleString("pt-BR") + " frases";
  $("exportAnkiFiltered").textContent = "Exportar " + filtered.length.toLocaleString("pt-BR") + " para o Anki";
  $("exportAnkiFiltered").disabled = !filtered.length;
  const limit = (catalogPage + 1) * 60, frag = document.createDocumentFragment();
  filtered.slice(0, limit).forEach(c => frag.append(catalogItem(c)));
  $("catalogList").replaceChildren(frag);
  if (!filtered.length) $("catalogList").append(h("p", {class: "empty", text: "Nenhuma frase encontrada. Tente outra busca ou limpe os filtros."}));
  $("moreCatalog").hidden = filtered.length <= limit;
}

// ---------- Cobertura ----------
function renderCoverage() {
  const box = $("coverageContent");
  box.replaceChildren();
  const known = new Set(REF_GROUPS.flatMap(g => g.items.map(x => x[0])));
  const byCode = cardGroups(), extra = [...byCode.keys()].filter(k => k.startsWith("ref:")).map(k => k.slice(4)).filter(x => !known.has(x)).sort();
  const groups = extra.length ? [...REF_GROUPS, {title: "Outras referências presentes nos lotes", items: extra.map(x => [x, x])}] : REF_GROUPS;
  for (const group of groups) {
    const body = h("tbody");
    for (const [code, label] of group.items) {
      const subset = byCode.get("ref:" + code) || [], learned = subset.filter(studied).length, bar = h("span");
      setWidth(bar, subset.length ? learned / subset.length * 100 : 0);
      body.append(h("tr", null,
        h("td", null, h("span", {text: label}), h("small", {class: "code", text: code})),
        h("td", {text: subset.length}),
        h("td", {text: learned}),
        h("td", {class: "bar-cell"}, h("div", {class: "track"}, bar))));
    }
    box.append(h("section", {class: "panel"},
      h("h2", {text: group.title}),
      h("div", {class: "scroll"}, h("table", {class: "coverage-table"},
        h("thead", null, h("tr", null, h("th", {text: "Referência"}), h("th", {text: "Frases"}), h("th", {text: "Aprendidas"}), h("th", {text: "Progresso"}))),
        body))));
  }
}

// ---------- Gravação (ativação e prova) ----------
const recordings = new Map();
function recordingKey(id) {
  if (id === "activationRecorder") return id + "::" + activationRound;
  if (id === "examRecorder" || id === "examFollowupRecorder") return id + "::" + (activeExam?.id || "");
  return id;
}
function hasUnsavedRecordings() { for (const r of recordings.values()) if (!r.saved) return true; return false; }
function buildRecorder(id) {
  const box = $(id);
  if (!box) return;
  const start = h("button", {class: "primary", onclick: () => startRecording(id)}, icon("mic", 18), "Gravar voz");
  const stop = h("button", {class: "danger-solid", hidden: true, onclick: stopRecording}, icon("stop", 16), "Parar gravação");
  const label = h("span", {class: "muted small-text", text: "A gravação fica no aplicativo até você baixá-la."});
  const audio = h("audio", {controls: true, hidden: true});
  const download = h("button", {hidden: true, onclick: () => downloadRecording(id)}, icon("download", 18), "Baixar gravação");
  const transcribe = h("button", {hidden: true, onclick: () => transcribeRecording(id)}, icon("text", 18), "Transcrever");
  const transcript = h("div", {class: "transcript", hidden: true, lang: "de"});
  box.replaceChildren(h("div", {class: "recorder"}, h("div", {class: "row"}, start, stop, label), audio, h("div", {class: "row"}, download, transcribe), transcript));
  box._controls = {start, stop, label, audio, download, transcribe, transcript};
  renderRecorder(id);
}
function renderRecorder(id) {
  const box = $(id);
  if (!box || !box._controls) return;
  const c = box._controls, record = recordings.get(recordingKey(id)), recording = !!(recorder && recordPlace === id && recorder.state === "recording");
  c.start.hidden = recording;
  c.stop.hidden = !recording;
  c.label.className = recording ? "recording small-text" : "muted small-text";
  c.label.textContent = recording ? "Gravando…" : record && !record.saved ? "Gravação ainda não baixada." : "A gravação fica no aplicativo até você baixá-la.";
  c.audio.hidden = !record;
  c.download.hidden = !record;
  c.transcribe.hidden = !record || !speechAvailable();
  if (record && c.audio.src !== record.url) c.audio.src = record.url;
  if (record && record.transcript) { c.transcript.hidden = false; c.transcript.replaceChildren(h("b", {text: "Transcrição automática"}), h("p", {text: record.transcript})); }
  else c.transcript.hidden = true;
}
async function startRecording(id) {
  if (recorder && recorder.state === "recording") { setStatus("Pare a gravação atual antes de começar outra.", "error"); return; }
  if (!canRecord()) { setStatus("A gravação por microfone não está disponível neste computador.", "error"); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio: true});
    const localRecorder = new MediaRecorder(stream), chunks = [], key = recordingKey(id);
    recorder = localRecorder;
    recordPlace = id;
    localRecorder.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    localRecorder.onstop = () => {
      const mime = localRecorder.mimeType || "audio/webm", blob = new Blob(chunks, {type: mime}), old = recordings.get(key);
      if (old) URL.revokeObjectURL(old.url);
      recordings.set(key, {url: URL.createObjectURL(blob), blob, saved: false});
      stream.getTracks().forEach(t => t.stop());
      if (recorder === localRecorder) { recorder = null; recordPlace = null; }
      renderRecorder(id);
      setStatus("Gravação pronta para ouvir e baixar.", "success");
    };
    localRecorder.onerror = () => setStatus("A gravação falhou. Tente novamente.", "error");
    localRecorder.start();
    renderRecorder(id);
  } catch (e) { setStatus("Acesso ao microfone negado ou indisponível. Verifique o microfone nas configurações de privacidade do Windows.", "error"); }
}
function stopRecording() { if (recorder && recorder.state === "recording") recorder.stop(); }
function downloadRecording(id) {
  const record = recordings.get(recordingKey(id));
  if (!record) return;
  const ext = record.blob.type.includes("mp4") ? "m4a" : record.blob.type.includes("ogg") ? "ogg" : "webm";
  const a = h("a", {href: record.url, download: "satzbausteine-" + id + "-" + dateKey() + "." + ext});
  document.body.append(a);
  a.click();
  a.remove();
  record.saved = true;
  renderRecorder(id);
}
async function transcribeRecording(id) {
  const record = recordings.get(recordingKey(id)), box = $(id);
  if (!record || !box || !box._controls) return;
  const btn = box._controls.transcribe;
  btn.disabled = true;
  btn.lastChild.textContent = "Transcrevendo… (pode levar alguns minutos)";
  try { record.transcript = await transcribeBlob(record.blob, true) || "(nada reconhecido)"; }
  catch (e) { reportError("transcrição", e.message, e.stack); setStatus("Não foi possível transcrever: " + e.message, "error"); }
  btn.disabled = false;
  btn.lastChild.textContent = "Transcrever";
  renderRecorder(id);
}

// ---------- Áudio ----------
const AUDIO_VOICES = (() => {
  const idx = typeof AUDIO_INDEX !== "undefined" ? AUDIO_INDEX : null, out = {};
  if (idx && idx.voices) for (const [key, v] of Object.entries(idx.voices)) out[key] = {label: v.label, dir: v.dir, ids: new Set(v.ids || [])};
  else if (idx && Array.isArray(idx.ids)) out.florian = {label: idx.voice || "Florian", dir: "audio", ids: new Set(idx.ids)};
  return out;
})();
const PRIMARY_VOICE = Object.keys(AUDIO_VOICES)[0] || "";
const NEURAL_AUDIO = new Set(Object.values(AUDIO_VOICES).flatMap(v => [...v.ids]));
/* A voz de cada cartão é a primeira do índice que tem o áudio dele: as do ElevenLabs (Otto, Helmut, Mila, Lisa, Elisabeth)
   vêm antes; o Charon fica com os cartões que não ganharam voz nova. */
function mainVoice(card) { for (const [key, v] of Object.entries(AUDIO_VOICES)) if (v.ids.has(card.id)) return key; return PRIMARY_VOICE; }
const audioCache = new Map();
let audioPlayer = null;
function voiceLabel(voice) { return (AUDIO_VOICES[voice] || {}).label || ""; }
function usesNeural(card) { return settings.audioSource !== "system" && !!card && NEURAL_AUDIO.has(card.id); }
function voiceForSession(card, peek) {
  if (!usesNeural(card)) return "";
  if (session.mode === "listening" && settings.alternateVoices) {
    const options = Object.keys(AUDIO_VOICES).filter(v => AUDIO_VOICES[v].ids.has(card.id));
    if (options.length > 1) {
      let hash = 0;
      for (const ch of card.id + dateKey()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
      return options[hash % options.length];
    }
  }
  return PRIMARY_VOICE;
}
function audioUrl(card, voice) { const v = AUDIO_VOICES[voice] && AUDIO_VOICES[voice].ids.has(card.id) ? voice : mainVoice(card); return AUDIO_VOICES[v].dir + "/" + card.id + ".mp3"; }
function cachedPlayer(url) {
  let player = audioCache.get(url);
  if (!player) {
    player = new Audio();
    player.preload = "auto";
    player.src = url;
    audioCache.set(url, player);
    while (audioCache.size > 6) { const oldest = audioCache.keys().next().value; if (audioCache.get(oldest) === audioPlayer) break; audioCache.delete(oldest); }
  }
  return player;
}
function preloadCard(card, voice) { if (usesNeural(card)) cachedPlayer(audioUrl(card, voice || PRIMARY_VOICE)); }
function stopAudio() {
  if (typeof convInterrupt === "function") convInterrupt();
  localSpeech.seq++;
  if (audioPlayer) audioPlayer.pause();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}
function speakSession(slow = false) { return session.card ? speakCard(session.card, slow, session.cardVoice) : null; }
function speakCard(card, slow = false, voice) {
  if (!card) return null;
  if (!usesNeural(card)) { if (isMine(card)) mineSpeak(card.frase, slow); else speak(card.frase, slow); return null; }
  stopAudio();
  const player = cachedPlayer(audioUrl(card, voice || PRIMARY_VOICE)), rate = (Number(settings.rate) || .9) * (slow ? .75 : 1);
  audioPlayer = player;
  player.onerror = () => speak(card.frase, slow);
  try { player.currentTime = 0; } catch (e) { /* ainda carregando */ }
  player.defaultPlaybackRate = rate;
  player.playbackRate = rate;
  player.play().catch(e => { if (e.name !== "AbortError") speak(card.frase, slow); });
  return player;
}
function renderVoices() {
  const select = $("voiceSelect");
  if (!select) return;
  select.replaceChildren();
  voices = "speechSynthesis" in window ? window.speechSynthesis.getVoices().filter(v => /^de(?:-|_)/i.test(v.lang) && v.localService) : [];
  const local = [["thorsten", "Thorsten · neste computador"], ["kerstin", "Kerstin · neste computador"]].filter(([v]) => localSpeech.voices[v]);
  local.forEach(([v, label]) => select.append(new Option(label, "piper:" + v)));
  voices.forEach(v => select.append(new Option(v.name.replace(/^Microsoft /, "") + " (" + v.lang + ")", v.voiceURI)));
  if (!select.options.length) {
    select.append(new Option("speechSynthesis" in window ? "Nenhuma voz alemã disponível" : "Síntese de voz indisponível", ""));
    $("voiceWarning").hidden = NEURAL_AUDIO.size > 0 && settings.audioSource !== "system";
    return;
  }
  $("voiceWarning").hidden = true;
  const values = [...select.options].map(o => o.value);
  if (settings.voice && values.includes(settings.voice)) select.value = settings.voice;
  else {
    // Sem escolha válida: Thorsten quando existe; senão a 1ª voz do Windows. No PC, só grava depois de saber se o Piper está instalado.
    select.value = values[0];
    if (!window.satzDesktop || localSpeech.loaded) { settings.voice = select.value; saveSettings(); }
  }
}
/* Voz do computador para o que não tem áudio gravado: no PC, o Piper (Thorsten ou Kerstin, resources\piper) no lugar
   da voz do Windows (este PC nem tem voz alemã do Windows); sem o Piper (ou no celular), a voz do sistema.
   settings.voice = "piper:thorsten" | "piper:kerstin" | voiceURI de uma voz do Windows. */
const localSpeech = {voices: {}, cache: new Map(), seq: 0};
function localSpeechVoice() {
  if (!window.satzDesktop || !window.satzDesktop.ttsLocal) return "";
  const m = /^piper:(thorsten|kerstin)$/.exec(settings.voice || "");
  if (m) return localSpeech.voices[m[1]] ? m[1] : "";
  if (settings.voice && voices.some(v => v.voiceURI === settings.voice)) return "";
  return localSpeech.voices.thorsten ? "thorsten" : "";
}
async function loadLocalSpeech() {
  if (!window.satzDesktop || !window.satzDesktop.ttsLocalStatus) return;
  try { const s = await window.satzDesktop.ttsLocalStatus(); localSpeech.voices = {thorsten: !!s.thorsten, kerstin: !!s.kerstin}; } catch (e) { localSpeech.voices = {}; }
  localSpeech.loaded = true;
  renderVoices();
}
function speakLocal(text, slow, voice) {
  stopAudio();
  const my = ++localSpeech.seq, key = voice + "|" + text;
  const done = (async () => {
    let url = localSpeech.cache.get(key);
    if (!url) {
      const r = await window.satzDesktop.ttsLocal(text, {voice});
      if (!r || !r.audio) return;
      url = URL.createObjectURL(new Blob([r.audio], {type: "audio/wav"}));
      localSpeech.cache.set(key, url);
      if (localSpeech.cache.size > 300) { const [k, u] = localSpeech.cache.entries().next().value; localSpeech.cache.delete(k); URL.revokeObjectURL(u); }
    }
    if (my !== localSpeech.seq) return;
    const player = new Audio(url), rate = (Number(settings.rate) || .9) * (slow ? .75 : 1);
    player.defaultPlaybackRate = rate; player.playbackRate = rate;
    audioPlayer = player;
    await player.play();
    await waitForEnd(player, 400);
  })().catch(e => {
    if (my !== localSpeech.seq || (e && e.name === "AbortError")) return;
    if (/não está instalada|parou/.test(String(e && e.message))) localSpeech.voices[voice] = false;
    speakSystem(text, slow);
  });
  return {done};
}
function speak(text, slow = false) {
  const clean = String(text || "").replace(/<[^>]*>/g, "");
  const voice = localSpeechVoice();
  if (voice && clean.trim()) return speakLocal(clean, slow, voice);
  speakSystem(clean, slow);
  return null;
}
function speakSystem(text, slow = false) {
  if (audioPlayer) audioPlayer.pause();
  if (!("speechSynthesis" in window)) { setStatus("Síntese de voz indisponível neste computador.", "error"); return; }
  const utterance = new SpeechSynthesisUtterance(text.replace(/<[^>]*>/g, ""));
  utterance.lang = "de-DE";
  utterance.rate = (Number(settings.rate) || .9) * (slow ? .7 : 1);
  const voice = voices.find(v => v.voiceURI === settings.voice);
  if (voice) utterance.voice = voice;
  else if (!voices.length && !speak.warned) { speak.warned = true; setStatus("Esta frase não tem áudio gravado e o Windows não tem voz alemã. Veja Configurações → Áudio."); }
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

// ---------- Backup, sincronização e importação ----------
function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob), a = h("a", {href: url, download: name});
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
// Os arquivos de recuperação têm integridade própria. A sincronização continua na versão 3.
async function backupDigest(text) {
  const bytes = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,"0")).join("");
}
async function encodeBackup(payload) {
  const body = JSON.stringify({...payload, version:4});
  const sha256 = await backupDigest(body);
  return body.slice(0,-1) + ',"sha256":"' + sha256 + '"}';
}
async function parseBackup(text) {
  const parsed = JSON.parse(text);
  const object = v => v && typeof v === "object" && !Array.isArray(v);
  if (!object(parsed)) throw Error("Arquivo de progresso inválido.");
  if (parsed.version > 4) throw Error("Esta cópia exige uma versão mais recente do Satz.");
  if (parsed.version === 4 || "sha256" in parsed) {
    const {sha256, ...body} = parsed;
    if (parsed.version !== 4 || typeof sha256 !== "string" || sha256 !== await backupDigest(JSON.stringify(body)))
      throw Error("O arquivo está incompleto ou foi alterado. Escolha outra cópia.");
  }
  const raw = "progress" in parsed ? parsed.progress : parsed;
  if (!object(raw) || !object(raw.cards) || (parsed.version === 4 && (!parsed.progress || !Array.isArray(parsed.revlog))) ||
      ("revlog" in parsed && (!Array.isArray(parsed.revlog) || sanitizeRevlog(parsed.revlog).length !== parsed.revlog.length)))
    throw Error("A estrutura do backup está incompleta.");
  const clean = sanitizeProgress(raw);
  if (Object.keys(clean.cards).length !== Object.keys(raw.cards).length ||
      Object.entries(raw.cards).some(([id,c]) => ["production","listening"].some(mode => c?.[mode] && !clean.cards[id]?.[mode])) ||
      Object.values(clean.cards).some(c => !c.introducedAt && !c.production && !c.listening))
    throw Error("Há cartões inválidos no backup. Escolha outra cópia.");
  if (!hasAnyProgress(clean) && !parsed.revlog?.length) throw Error("O arquivo não contém progresso recuperável.");
  return parsed;
}
async function restoreBackup(parsed) {
  const blocked = progressReadFailed;
  if (blocked && !dataDb && "indexedDB" in window) throw Error("O banco local está indisponível. Reabra o Satz antes de restaurar.");
  // Nunca substituir a última cópia diária para fazer a cópia preventiva.
  if (!blocked && window.satzDesktop && hasAnyProgress()) {
    const before = await encodeBackup(await backupPayload());
    await window.satzDesktop.saveAutoBackup(before, "antes-de-importar");
  }
  try {
    progressReadFailed = false;
    return await mergeIncoming(parsed, {settings:true, force:true});
  } catch (error) {
    if (blocked) progressReadFailed = true;
    throw error;
  }
}
async function backupPayload(withSettings = true, emergency = false) {
  if (progressReadFailed) throw new Error(PROGRESS_READ_MSG);
  const saved = await flushProgress();
  if (!saved && !emergency) throw new Error(WRITE_FAILED);
  const snapshot = structuredClone(progress);
  const adds = revlogAdds.slice(), dels = revlogDeletes.slice();
  const entries = dataDb ? await idb(dataDb.transaction("revlog", "readonly").objectStore("revlog").getAll()) : [];
  const log = new Map(entries.map(r => [r.id, r]));
  for (const r of adds) log.set(r.id, r);
  for (const id of dels) log.delete(id);
  return {version: 3, app: APP_VERSION, exportedAt: new Date().toISOString(), progress: snapshot, revlog: [...log.values()],
    ...(!saved ? {emergency:true} : {}), settings: withSettings ? settings : undefined};
}
async function exportProgress() {
  progress.lastBackupAt = Date.now();
  saveProgress();
  let payload, encoded;
  try { payload = await backupPayload(true, true); encoded = await encodeBackup(payload); }
  catch (e) { setStatus("Não foi possível exportar o backup. " + e.message, "error"); return; }
  downloadBlob("satzbausteine-progresso-" + dateKey() + ".json", new Blob([encoded], {type: "application/json;charset=utf-8"}));
  renderHome();
  renderSettings();
  if (payload.emergency) setStatus("Exportação de emergência iniciada com as revisões pendentes. A gravação local ainda falhou.", "error");
  else setStatus("Backup do progresso exportado, com o histórico de revisões.", "success");
}
function scheduleAutoBackup() {
  if (!window.satzDesktop) return;
  clearTimeout(autoBackupTimer);
  autoBackupTimer = setTimeout(flushAutoBackup, 8000);
}
async function flushAutoBackup() {
  clearTimeout(autoBackupTimer);
  // Qualquer atividade conta (cenas, conversa, minhas frases…); só não se salva um backup vazio ou de uma leitura que falhou.
  if (!window.satzDesktop || progressReadFailed || !hasAnyProgress()) return null;
  try {
    const result = await window.satzDesktop.saveAutoBackup(await encodeBackup(await backupPayload()));
    if (desktopInfo) desktopInfo.localBackupError = result.localError || "";
    if (!result.localError) safeWrite(KEY_AUTO_BACKUP, result.savedAt);
    const ext = result.external || {};
    if (desktopInfo && ext.dir) desktopInfo.extBackup = {dir: ext.dir, available: ext.ok, last: ext.ok ? result.savedAt : (desktopInfo.extBackup || {}).last || 0, error: ext.error || ""};
    if (currentView === "settings") renderDesktopSettings();
    if (currentView === "home") renderBackupReminder();
    return result.savedAt;
  } catch (e) {
    reportError("backup", e.message, e.stack);
    if (desktopInfo) desktopInfo.localBackupError = e.message;
    if (currentView === "home") renderBackupReminder();
    return null;
  }
}
async function syncNow(quiet = true) {
  if (!window.satzDesktop || !desktopInfo || !desktopInfo.sync || !desktopInfo.sync.dir) return false;
  // Com a leitura local falhando, escrever na pasta sincronizada espalharia um progresso incompleto.
  if (progressReadFailed) { if (!quiet) setStatus(PROGRESS_READ_MSG, "error"); return false; }
  try {
    const text = await window.satzDesktop.syncRead();
    if (text) { const parsed = JSON.parse(text); await mergeIncoming(parsed, {settings: false}); }
    await window.satzDesktop.syncWrite(JSON.stringify(await backupPayload(false)));
    safeWrite(KEY_LAST_SYNC, Date.now());
    if (!quiet) setStatus("Progresso sincronizado com a pasta escolhida.", "success");
    if (currentView === "settings") renderDesktopSettings();
    return true;
  } catch (e) {
    reportError("sincronização", e.message, e.stack);
    if (!quiet) setStatus("Não foi possível sincronizar: " + e.message, "error");
    return false;
  }
}
async function flushAll() {
  if (!await flushProgress()) return false;
  await syncNow(true);
  return flushAutoBackup();
}
function sanitizeProgress(source) {
  if (!source || typeof source !== "object" || !source.cards || typeof source.cards !== "object") throw new Error("JSON sem progresso de cards.");
  const result = emptyProgress();
  result.lastBackupAt = Number(source.lastBackupAt) || 0;
  // Quando o progresso foi zerado (Configurações → Zerar progresso): dados de antes disso não voltam pela sincronização.
  result.resetAt = Math.max(0, Number(source.resetAt) || 0);
  for (const [id, p] of Object.entries(source.cards)) {
    if (!CARD_ID.test(id) || !p || typeof p !== "object") continue;
    const item = {};
    if (Number.isFinite(Number(p.introducedAt))) item.introducedAt = Number(p.introducedAt);
    if (validStudyDay(p.introducedDay, item.introducedAt)) item.introducedDay = p.introducedDay;
    for (const mode of ["production", "listening"]) {
      const x = p[mode];
      if (!x || typeof x !== "object") continue;
      const due = Number(x.due), last = Number(x.lastReviewed);
      if (!Number.isFinite(due) || !Number.isFinite(last)) continue;
      const interval = Math.max(0, Number(x.interval) || 0), ease = Math.min(3.2, Math.max(1.3, Number(x.ease) || 2.5));
      let stability = Number(x.stability), difficulty = Number(x.difficulty);
      if (!(stability > 0)) stability = interval > 0 ? interval : 0.4;
      if (!(difficulty >= 1 && difficulty <= 10)) difficulty = FSRS.clampD(10 - (ease - 1.3) * 9 / 1.9);
      item[mode] = {interval, ease, stability: FSRS.clampS(stability), difficulty, due,
        lastGrade: GRADES.includes(x.lastGrade) ? x.lastGrade : "good", reviews: Math.max(0, Number(x.reviews) || 0), lapses: Math.max(0, Number(x.lapses) || 0), lastReviewed: last};
      if (Array.isArray(x.why)) item[mode].why = x.why.filter(r => typeof r === "string" && r.length < 20).slice(0, 7);
    }
    result.cards[id] = item;
  }
  for (const key of ["days", "reviewDays"]) {
    if (source[key] && typeof source[key] === "object") for (const [day, n] of Object.entries(source[key])) if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Number(n))) result[key][day] = Math.max(0, Number(n));
  }
  if (source.dayStats && typeof source.dayStats === "object") {
    for (const [day, s] of Object.entries(source.dayStats)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !s || typeof s !== "object") continue;
      result.dayStats[day] = {reviews: Math.max(0, Number(s.reviews) || 0), again: Math.max(0, Number(s.again) || 0), fresh: Math.max(0, Number(s.fresh) || 0), ms: Math.max(0, Number(s.ms) || 0)};
    }
  }
  if (source.errorStats && typeof source.errorStats === "object") {
    for (const [reason, n] of Object.entries(source.errorStats)) if (/^[a-z]{2,15}$/.test(reason) && Number.isFinite(Number(n))) result.errorStats[reason] = Math.max(0, Number(n));
  }
  const practice = source.practice && typeof source.practice === "object" ? source.practice : {};
  for (const [id, s] of Object.entries(practice.scenes || {})) {
    if (/^c\d{2,}$/.test(id) && s && typeof s === "object") result.practice.scenes[id] = {best: Math.min(1, Math.max(0, Number(s.best) || 0)), last: Math.min(1, Math.max(0, Number(s.last) || 0)), plays: Math.max(0, Number(s.plays) || 0), at: Number(s.at) || 0};
  }
  for (const [id, v] of Object.entries(practice.pron || {})) if (/^[a-z]{1,10}$/.test(id) && Number.isFinite(Number(v))) result.practice.pron[id] = Math.min(1, Math.max(0, Number(v)));
  if (practice.pronStat) result.practice.pronStat = sanitizePronStat(practice.pronStat);
  if (practice.pronCal && sanitizePronCal(practice.pronCal)) result.practice.pronCal = sanitizePronCal(practice.pronCal);
  if (practice.diktat) result.practice.diktat = sanitizeDiktat(practice.diktat);
  if (practice.speed) result.practice.speed = sanitizeSpeed(practice.speed);
  if (practice.conversa) result.practice.conversa = sanitizeConversa(practice.conversa);
  if (practice.f432) result.practice.f432 = sanitizeF432(practice.f432);
  if (practice.reading) result.practice.reading = sanitizeReadingLog(practice.reading);
  if (practice.skills) result.practice.skills = compMerge(practice.skills);
  if (practice.professor) result.practice.professor=profMerge(practice.professor);
  if (practice.intensive) result.practice.intensive = intensiveMerge(practice.intensive);
  if (practice.rex) result.practice.rex = rexState(practice.rex);
  if (practice.gram) result.practice.gram = sanitizeGram(practice.gram);
  if (practice.artigos) result.practice.artigos = sanitizeArtigos(practice.artigos);
  if (practice.menschen && typeof sanitizeMenschen === "function") result.practice.menschen = sanitizeMenschen(practice.menschen);
  if (practice.bookWords) result.practice.bookWords = sanitizeBookWords(practice.bookWords);
  if (practice.escrita) result.practice.escrita = sanitizeEscrita(practice.escrita);
  result.schedule = sanitizeSchedule(source.schedule);
  result.mine = sanitizeMine(source.mine);
  return result;
}
function applyImportedSettings(s) {
  if (!s || typeof s !== "object") return;
  if (Number.isInteger(Number(s.newLimit))) settings.newLimit = Math.max(0, Math.min(100, Number(s.newLimit)));
  if (s.reviewLimit === "" || Number.isInteger(Number(s.reviewLimit))) settings.reviewLimit = s.reviewLimit === "" ? "" : Math.max(0, Number(s.reviewLimit));
  if (["recommended", "layer", "priority", "id"].includes(s.newOrder)) settings.newOrder = s.newOrder;
  if (typeof s.provaPack === "boolean") settings.provaPack = s.provaPack;
  if (Number(s.rate) >= .6 && Number(s.rate) <= 1.3) settings.rate = Number(s.rate);
  if (Number(s.retention) >= .8 && Number(s.retention) <= .97) settings.retention = Number(s.retention);
  if (["auto", "light", "dark"].includes(s.theme)) settings.theme = s.theme;
  if (typeof s.voice === "string") settings.voice = s.voice;
  if (typeof s.typing === "boolean") settings.typing = s.typing;
  if (["neural", "system"].includes(s.audioSource)) settings.audioSource = s.audioSource;
  if (typeof s.alternateVoices === "boolean") settings.alternateVoices = s.alternateVoices;
  if (Number(s.medShare) >= 0 && Number(s.medShare) <= .5) settings.medShare = Number(s.medShare);
  if ([15, 30, 60, 90, 120, 180].includes(Number(s.readingGoal))) settings.readingGoal = Number(s.readingGoal);
  if (Number.isInteger(Number(s.nwChapter)) && Number(s.nwChapter) >= 0 && Number(s.nwChapter) <= 37) settings.nwChapter = Number(s.nwChapter);
  if (Number.isInteger(Number(s.msLesson)) && Number(s.msLesson) >= 1 && Number(s.msLesson) <= 24) settings.msLesson = Number(s.msLesson);
  if (typeof s.levelGate === "boolean") settings.levelGate = s.levelGate;
  if (typeof s.mineReview === "boolean") settings.mineReview = s.mineReview;
  if (["charon", "aoede", "system", "thorsten", "kerstin"].includes(s.convVoice)) settings.convVoice = s.convVoice;
  if (["curto", "classico"].includes(s.f432Mode)) settings.f432Mode = s.f432Mode;
  if (s.plan && typeof s.plan === "object") {
    const plan = {};
    for (const k of ["move", "b1", "b2", "fsp"]) if (/^\d{4}-\d{2}-\d{2}$/.test(s.plan[k] || "")) plan[k] = s.plan[k];
    settings.plan = {...(settings.plan || {}), ...plan};
  }
  if (FSRS.validWeights(s.fsrsWeights)) { settings.fsrsWeights = s.fsrsWeights.slice(); settings.fsrsInfo = s.fsrsInfo && typeof s.fsrsInfo === "object" ? s.fsrsInfo : null; }
  saveSettings();
}
async function mergeIncoming(parsed, {settings: withSettings, force = false}) {
  const incoming = sanitizeProgress(parsed.progress || parsed), changed = [];
  // Zerar progresso vale em todos os aparelhos: o lado zerado depois descarta o outro; o lado mais antigo zera também.
  const inReset = incoming.resetAt || 0, myReset = progress.resetAt || 0;
  // Um arquivo importado mescla dados. Só a sincronização propaga o comando de zerar.
  if (!force && inReset > myReset) await wipeProgress(inReset);
  else if (inReset < myReset && !force) {
    if (withSettings) { applyImportedSettings(parsed.settings); applyTheme(); }
    return 0;
  }
  const beforeRead = progress;
  const received = sanitizeRevlog(parsed.revlog);
  // Uma leitura com falha deve interromper a mescla antes de alterar os cartões.
  const local = dataDb ? await idb(dataDb.transaction("revlog", "readonly").objectStore("revlog").getAll()) : [];
  if (progress !== beforeRead) throw new Error("O progresso mudou durante a leitura. Sincronize novamente.");
  const {rows, writes} = reviewUnion(local.concat(revlogAdds), received, revlogDeletes);
  for (const [id, p] of Object.entries(incoming.cards)) {
    const old = progress.cards[id] || {}, merged = {...old};
    let touched = !progress.cards[id];
    if (p.introducedAt && (!old.introducedAt || p.introducedAt < old.introducedAt ||
        (p.introducedAt === old.introducedAt && p.introducedDay && !old.introducedDay))) {
      merged.introducedAt = p.introducedAt;
      if (p.introducedDay) merged.introducedDay = p.introducedDay; else delete merged.introducedDay;
      touched = true;
    }
    for (const mode of ["production", "listening"]) if (p[mode] && (!old[mode] || p[mode].lastReviewed > old[mode].lastReviewed)) { merged[mode] = p[mode]; touched = true; }
    if (touched) { progress.cards[id] = merged; changed.push(id); }
  }
  reconcileReviewTotals(progress, incoming, rows);
  progress.lastBackupAt = Math.max(Number(progress.lastBackupAt || 0), incoming.lastBackupAt);
  progress.practice = progress.practice || {scenes: {}, pron: {}};
  progress.practice.scenes = progress.practice.scenes || {};
  progress.practice.pron = progress.practice.pron || {};
  for (const [id, s] of Object.entries(incoming.practice.scenes)) {
    const old = progress.practice.scenes[id];
    if (!old || s.best > old.best || s.at > old.at) progress.practice.scenes[id] = {best: Math.max(s.best, old ? old.best : 0), last: s.at >= (old ? old.at : 0) ? s.last : old.last, plays: Math.max(s.plays, old ? old.plays : 0), at: Math.max(s.at, old ? old.at : 0)};
  }
  for (const [id, v] of Object.entries(incoming.practice.pron)) progress.practice.pron[id] = Math.max(progress.practice.pron[id] || 0, v);
  if (incoming.practice.pronStat) progress.practice.pronStat = mergePronStat(progress.practice.pronStat, incoming.practice.pronStat);
  if (incoming.practice.pronCal) { const cal = mergePronCal(progress.practice.pronCal, incoming.practice.pronCal); if (cal) progress.practice.pronCal = cal; }
  if (incoming.practice.diktat) progress.practice.diktat = mergeDiktat(progress.practice.diktat, incoming.practice.diktat);
  if (incoming.practice.speed) progress.practice.speed = mergeSpeed(progress.practice.speed, incoming.practice.speed);
  if (incoming.practice.conversa) progress.practice.conversa = mergeConversa(progress.practice.conversa, incoming.practice.conversa);
  if (incoming.practice.f432) progress.practice.f432 = mergeF432(progress.practice.f432, incoming.practice.f432);
  if (incoming.practice.reading) progress.practice.reading = mergeReadingLog(progress.practice.reading, incoming.practice.reading);
  if (incoming.practice.skills) progress.practice.skills = compMerge(progress.practice.skills, incoming.practice.skills);

  if(incoming.practice.professor)progress.practice.professor=profMerge(progress.practice.professor,incoming.practice.professor);

  if (incoming.practice.intensive) progress.practice.intensive = intensiveMerge(progress.practice.intensive,incoming.practice.intensive);
  if (incoming.practice.rex) progress.practice.rex = rexMerge(progress.practice.rex, incoming.practice.rex);
  if (incoming.practice.gram) progress.practice.gram = mergeGram(progress.practice.gram, incoming.practice.gram);
  if (incoming.practice.artigos) progress.practice.artigos = mergeArtigos(progress.practice.artigos, incoming.practice.artigos);
  if (incoming.practice.menschen && typeof mergeMenschen === "function") progress.practice.menschen = mergeMenschen(progress.practice.menschen, incoming.practice.menschen);
  if (incoming.practice.bookWords) progress.practice.bookWords = mergeBookWords(progress.practice.bookWords, incoming.practice.bookWords);
  if (incoming.practice.escrita) progress.practice.escrita = mergeEscrita(progress.practice.escrita, incoming.practice.escrita);
  if (incoming.schedule.updatedAt > ((progress.schedule || {}).updatedAt || 0)) progress.schedule = incoming.schedule;
  progress.mine = mergeMine(progress.mine, incoming.mine);
  applyMine();
  for (const entry of writes.values()) revlogAdds.push(entry);
  if (withSettings) { applyImportedSettings(parsed.settings); applyTheme(); }
  saveProgress(changed);
  if (!await flushProgress()) throw new Error(WRITE_FAILED);
  if ((changed.length || writes.size) && !session.active) refreshAll();
  else if (currentView==="home" && !session.active && $("homeRoute")) renderHome();
  if (incoming.practice.escrita && typeof escritaAfterMerge === "function") escritaAfterMerge();
  return changed.length;
}
/* Zera o progresso (cartões, dias, revisões, prática, minhas frases), guardando antes um backup com nome próprio.
   As configurações (plano, escala, capítulo) ficam. Marca resetAt, que os outros aparelhos respeitam ao sincronizar. */
async function wipeProgress(at) {
  const keepBackup = progress.lastBackupAt || 0;
  progress = emptyProgress();
  progress.resetAt = at;
  progress.lastBackupAt = keepBackup;
  revlogAdds.length = 0; revlogDeletes.length = 0;
  if (dataDb) await new Promise(resolve => { try { const tx = dataDb.transaction("revlog", "readwrite"); tx.objectStore("revlog").clear(); tx.oncomplete = tx.onerror = tx.onabort = () => resolve(); } catch (e) { resolve(); } });
  if (typeof applyMine === "function") applyMine();
  saveProgress("all");
  await flushProgress();
}
async function resetProgress() {
  if (progressReadFailed) { setStatus(PROGRESS_READ_MSG, "error"); return; }
  if (!window.confirm("Zerar todo o progresso? Cartões, revisões, dias de estudo, conversas, textos, leitura e minhas frases voltam ao zero (as configurações e o plano ficam). Antes, o app guarda um backup completo. Os outros aparelhos zeram também na próxima sincronização.")) return;
  try {
    const payload = await encodeBackup(await backupPayload());
    if (window.satzDesktop) await window.satzDesktop.saveAutoBackup(payload, "antes-de-zerar");
    else downloadBlob("satzbausteine-antes-de-zerar-" + dateKey() + ".json", new Blob([payload], {type: "application/json;charset=utf-8"}));
  } catch (e) { setStatus("Não consegui guardar o backup antes de zerar; nada foi apagado. " + e.message, "error"); return; }
  await wipeProgress(Date.now());
  refreshAll();
  setStatus("Progresso zerado. O backup de antes ficou guardado " + (window.satzDesktop ? "na pasta de backups." : "nos downloads.") + " Bom começo!", "success");
  if (typeof syncNow === "function") syncNow();
  if (typeof cloudSync === "function") cloudSync({force: true});
}
async function importProgress(file) {
  if (!file) return;
  try {
    const parsed = await parseBackup(await file.text());
    const n = await restoreBackup(parsed);
    refreshAll();
    setStatus("Progresso importado e mesclado: " + n + " frases atualizadas.", "success");
  } catch (e) { setStatus("Não foi possível importar: " + e.message, "error"); }
}
function exportAnki(list) {
  if (!list.length) return;
  const clean = v => String(v || "").replace(/[\t\r\n]+/g, " ").trim();
  const lines = ["#separator:tab", "#html:false", "#tags column:7", "#columns:Situação\tFrase\tTradução\tMolde\tFoco\tID\tTags"];
  for (const c of list) lines.push([c.situacao, c.frase, c.traducao, c.molde, c.alvo, c.id, "Satzbausteine " + c.tags].map(clean).join("\t"));
  downloadBlob("satzbausteine-anki-" + dateKey() + ".txt", new Blob([lines.join("\n") + "\n"], {type: "text/plain;charset=utf-8"}));
  setStatus(list.length.toLocaleString("pt-BR") + " frases exportadas para o Anki (só texto). O baralho com áudio está em Configurações → Catálogo.", "success");
}

// ---------- Otimizador FSRS ----------
async function optimizerSequences() {
  const log = (await readRevlog()).sort((a, b) => a.ts - b.ts), groups = new Map();
  for (const r of log) {
    const key = r.cardId + "|" + r.mode;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  const sequences = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    sequences.push(list.map((r, i) => ({g: r.g, elapsed: i ? Math.max(0, calendarDays(list[i - 1].ts, r.ts)) : 0})));
  }
  const terms = sequences.reduce((n, seq) => n + seq.slice(1).filter(r => r.elapsed > 0).length, 0);
  return {sequences, terms, total: log.length};
}
const OPTIMIZER_MIN_TERMS = 300;
async function renderOptimizer() {
  const info = settings.fsrsInfo;
  const custom = FSRS.validWeights(settings.fsrsWeights);
  const {terms, total} = await optimizerSequences();
  $("optStatus").textContent = (custom && info
    ? "Parâmetros personalizados desde " + new Date(info.date).toLocaleDateString("pt-BR") + " (ajustados com " + info.terms.toLocaleString("pt-BR") + " revisões; erro de previsão " + info.lossDefault.toFixed(3) + " → " + info.lossOptimized.toFixed(3) + ")."
    : "Usando os parâmetros padrão do FSRS.")
    + " Histórico: " + total.toLocaleString("pt-BR") + " avaliações, " + terms.toLocaleString("pt-BR") + " com intervalo de pelo menos um dia"
    + (terms < OPTIMIZER_MIN_TERMS ? " (o ajuste precisa de " + OPTIMIZER_MIN_TERMS + ")." : ".");
  $("optRun").disabled = terms < OPTIMIZER_MIN_TERMS || !!optimizerWorker;
  $("optReset").hidden = !custom;
}
async function runOptimizer() {
  if (optimizerWorker) return;
  const {sequences, terms} = await optimizerSequences();
  if (terms < OPTIMIZER_MIN_TERMS) return;
  $("optRun").disabled = true;
  $("optProgress").hidden = false;
  setWidth($("optBar"), 0);
  optimizerWorker = new Worker("optimizer-worker.js");
  optimizerWorker.onmessage = e => {
    const msg = e.data;
    if (msg.type === "progress") { setWidth($("optBar"), msg.value * 100); return; }
    optimizerWorker.terminate();
    optimizerWorker = null;
    $("optProgress").hidden = true;
    if (msg.type === "error") { reportError("otimizador", msg.message); setStatus("O ajuste falhou: " + msg.message, "error"); renderOptimizer(); return; }
    const r = msg.result;
    if (FSRS.validWeights(r.weights) && r.lossOptimized < r.lossDefault - 0.0005) {
      settings.fsrsWeights = r.weights;
      settings.fsrsInfo = {date: Date.now(), terms, lossDefault: r.lossDefault, lossOptimized: r.lossOptimized};
      saveSettings();
      setStatus("Pronto! O agendamento agora usa parâmetros ajustados à sua memória.", "success");
    } else setStatus("Os parâmetros padrão já descrevem bem a sua memória. Nada foi alterado.", "info");
    renderOptimizer();
  };
  optimizerWorker.onerror = e => {
    if (optimizerWorker) optimizerWorker.terminate();
    optimizerWorker = null;
    $("optProgress").hidden = true;
    reportError("otimizador", e.message);
    setStatus("O ajuste falhou.", "error");
    renderOptimizer();
  };
  optimizerWorker.postMessage({sequences});
}
function resetOptimizer() {
  settings.fsrsWeights = null;
  settings.fsrsInfo = null;
  saveSettings();
  renderOptimizer();
  setStatus("Parâmetros padrão do FSRS restaurados.", "success");
}

// ---------- Configurações e tema ----------
function renderDesktopSettings() {
  const panel = $("desktopPanel");
  if (!window.satzDesktop || !desktopInfo) { panel.hidden = true; return; }
  panel.hidden = false;
  const prefs = desktopInfo.prefs || {};
  $("reminderEnabled").checked = !!(prefs.reminder && prefs.reminder.enabled);
  $("reminderTime").value = (prefs.reminder && prefs.reminder.time) || "19:00";
  $("reminderTime").disabled = !$("reminderEnabled").checked;
  $("trayMode").checked = !!prefs.tray;
  $("openAtLogin").checked = !!prefs.openAtLogin;
  const last = Number(safeRead(KEY_AUTO_BACKUP, 0));
  $("autoBackupText").textContent = (last ? "Última cópia automática: " + new Date(last).toLocaleString("pt-BR") + "." : "A primeira cópia automática será feita após sua próxima avaliação.")
    + (desktopInfo.backupDir ? " Pasta: " + desktopInfo.backupDir : "");
  const ext = desktopInfo.extBackup || {};
  $("extBackupText").textContent = !ext.dir
    ? "Desligada. O backup acima fica no mesmo disco do Windows: se ele for formatado, as cópias se perdem. Escolha uma pasta em outro disco (D:, HD externo) ou no OneDrive."
    : ext.error || !ext.available
      ? "Não consegui gravar em " + ext.dir + (ext.error ? ": " + ext.error.replace(/\.$/, "") : " (disco ou pasta indisponível)") + "."
      : "Copiando para " + ext.dir + (ext.last ? " · última cópia " + new Date(ext.last).toLocaleString("pt-BR") : " · a primeira cópia sai depois do próximo estudo") + ". Guarda as últimas 30 cópias diárias e uma de cada mês.";
  $("extBackupInfo").classList.toggle("warn", !ext.dir || !!ext.error || !ext.available);
  $("extBackupChoose").textContent = ext.dir ? "Trocar pasta" : "Escolher pasta";
  $("extBackupOpen").hidden = !ext.dir || !ext.available;
  $("extBackupNow").hidden = !ext.dir || !hasAnyProgress();
  $("extBackupClear").hidden = !ext.dir;
  const sync = desktopInfo.sync || {}, lastSync = Number(safeRead(KEY_LAST_SYNC, 0));
  $("syncStatus").textContent = sync.dir
    ? "Sincronizando com: " + sync.dir + (lastSync ? " · última vez " + new Date(lastSync).toLocaleString("pt-BR") : "")
    : "Desligada. Escolha uma pasta sincronizada (por exemplo, dentro do OneDrive) para manter vários computadores iguais.";
  $("syncClear").hidden = !sync.dir;
  $("syncNow").hidden = !sync.dir;
  const speech = desktopInfo.speech || {};
  $("speechInfo").textContent = speech.available
    ? "Conferência de fala offline ativa (Whisper " + (speech.model || "") + "). No treino de produção, use “Falar e conferir” ou a tecla F. Tudo roda neste computador."
    : "Conferência de fala indisponível: arquivos do Whisper não encontrados na pasta resources\\whisper.";
  $("whisperModelRow").hidden = !(speech.available && speech.precise);
  $("whisperModel").value = speech.mode === "precise" ? "precise" : "fast";
}
function renderSettings() {
  if (typeof renderOffline === "function") renderOffline();
  if (typeof renderCloud === "function") renderCloud();
  $("newLimit").value = settings.newLimit;
  $("reviewLimit").value = settings.reviewLimit;
  $("newOrder").value = settings.newOrder;
  $("retention").value = String(settings.retention);
  $("themeSelect").value = settings.theme;
  $("speechRate").value = settings.rate;
  $("speechRateValue").textContent = Number(settings.rate).toLocaleString("pt-BR") + "×";
  $("storageInfo").textContent = "Último backup exportado: " + (progress.lastBackupAt ? new Date(progress.lastBackupAt).toLocaleString("pt-BR") : "ainda não exportado") + "."
    + (dataDb ? "" : " Atenção: banco de dados indisponível, usando armazenamento simples.");
  $("audioSource").value = settings.audioSource === "system" || !NEURAL_AUDIO.size ? "system" : "neural";
  $("audioSource").disabled = !NEURAL_AUDIO.size;
  const voiceNames = Object.values(AUDIO_VOICES).map(v => v.label);
  $("audioSourceInfo").textContent = NEURAL_AUDIO.size
    ? NEURAL_AUDIO.size.toLocaleString("pt-BR") + " frases com áudio neural embutido (vozes " + new Intl.ListFormat("pt-BR", {type: "conjunction"}).format(voiceNames) + "). Frases importadas depois usam a voz do computador."
    : "Áudio neural não encontrado nesta instalação; usando a voz do computador.";
  $("alternateVoices").checked = !!settings.alternateVoices;
  $("setLevelGate").checked = !!settings.levelGate;
  $("setProvaPack").checked = !!settings.provaPack;
  $("setSounds").checked = !!settings.sounds;
  $("setPresentNew").checked = settings.presentNew !== false;
  $("setGermanSituations").checked = !!settings.germanSituations;
  $("setGenderColors").checked = !!settings.genderColors;
  $("setRubric").value = settings.showRubric || "auto";
  $("alternateRow").hidden = Object.keys(AUDIO_VOICES).length < 2;
  $("ankiDeckRow").hidden = !window.satzDesktop;
  renderDesktopSettings();
  renderConvSettings();
  renderOptimizer();
  renderVoices();
}
function applyTheme() {
  const t = ["light", "dark"].includes(settings.theme) ? settings.theme : "auto";
  if (t === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
  try { localStorage.setItem(KEY_THEME, t); } catch (e) { /* sem armazenamento */ }
  const labels = {auto: "Tema automático", light: "Tema claro", dark: "Tema escuro"};
  const btn = $("themeToggle");
  btn.replaceChildren(icon(t === "auto" ? "auto" : t === "light" ? "sun" : "moon"));
  btn.title = labels[t] + " (clique para alternar)";
  btn.setAttribute("aria-label", labels[t] + ". Alternar tema");
  if (window.satzDesktop) window.satzDesktop.setTheme(t).catch(() => {});
  syncTitleBar();
}
/* Cor da barra de título do Windows igual à do menu lateral (claro, escuro ou automático). */
function syncTitleBar() {
  if (!window.satzDesktop || !window.satzDesktop.setTitleBar) return;
  requestAnimationFrame(() => {
    const cs = getComputedStyle(document.documentElement);
    window.satzDesktop.setTitleBar(cs.getPropertyValue("--sidebar-bg").trim(), cs.getPropertyValue("--ink-2").trim()).catch(() => {});
  });
}
function cycleTheme() {
  const order = ["auto", "light", "dark"];
  settings.theme = order[(order.indexOf(settings.theme) + 1) % order.length];
  saveSettings();
  const set = () => { applyTheme(); if (currentView === "settings") $("themeSelect").value = settings.theme; };
  if (typeof themeReveal === "function") themeReveal(set); else set();
}
async function saveDesktopPrefs() {
  if (!window.satzDesktop) return;
  const prefs = {reminder: {enabled: $("reminderEnabled").checked, time: $("reminderTime").value || "19:00"}, tray: $("trayMode").checked, openAtLogin: $("openAtLogin").checked};
  try { desktopInfo.prefs = await window.satzDesktop.setDesktopPrefs(prefs); }
  catch (e) { setStatus("Não foi possível salvar essa preferência: " + e.message, "error"); }
  renderDesktopSettings();
}
function refreshAll() {
  buildFilters("session");
  buildFilters("catalog");
  renderHome();
  if (currentView === "practice" && !session.active) renderPracticeSetup();
  if (currentView === "plan") renderPlan();
  if (currentView === "catalog") renderCatalog();
  if (currentView === "coverage") renderCoverage();
  if (currentView === "template") renderTemplateCount();
  if (currentView === "settings") renderSettings();
}

// ---------- Eventos ----------
function bindEvents() {
  initNav();
  if (typeof initBusca === "function") initBusca();
  $("themeToggle").addEventListener("click", cycleTheme);
  $("navSettings").addEventListener("click", () => navGo("settings", "fade"));
  $("appMenuBtn").addEventListener("click", () => { if (window.satzDesktop && window.satzDesktop.appMenu) window.satzDesktop.appMenu().catch(() => {}); });
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", syncTitleBar);
  $("tsvInput").addEventListener("change", async e => { await importTSV(Array.from(e.target.files)); e.target.value = ""; });
  $("homeProduction").addEventListener("click", () => {
    showView("practice");
    if (resumeInfo()) { resumeSession(); return; }
    setSessionMode("production"); startSession();
  });
  $("homeListening").addEventListener("click", () => { showView("practice"); setSessionMode("listening"); startSession(); });
  $("dismissWelcome").addEventListener("click", () => { settings.welcomeDismissed = true; saveSettings(); $("welcome").hidden = true; });
  $("reminderExport").addEventListener("click", exportProgress);
  $("modeProduction").addEventListener("click", () => setSessionMode("production"));
  $("modeListening").addEventListener("click", () => setSessionMode("listening"));
  $("typingMode").addEventListener("change", e => { settings.typing = e.target.checked; saveSettings(); });
  $("presentNew").addEventListener("change", e => { settings.presentNew = e.target.checked; saveSettings(); });
  $("presentContinue").addEventListener("click", () => continuePresentation(false));
  $("presentSkip").addEventListener("click", () => continuePresentation(true));
  $("grammarDialogClose").addEventListener("click", () => $("grammarDialog").close());
  $("grammarDialog").addEventListener("click", e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
  $("contStart").addEventListener("click", startContinuous);
  $("contPause").addEventListener("click", toggleContinuousPause);
  $("contNext").addEventListener("click", skipContinuous);
  $("contStop").addEventListener("click", stopContinuous);
  $("sceneBack").addEventListener("click", closeScene);
  $("sceneSpeak").addEventListener("click", sceneSpeechCheck);
  $("sceneReveal").addEventListener("click", () => revealSceneLine());
  $("sceneOk").addEventListener("click", () => gradeSceneLine(true));
  $("sceneMiss").addEventListener("click", () => gradeSceneLine(false));
  $("sceneShowOther").addEventListener("change", e => { settings.sceneShowOther = e.target.checked; saveSettings(); });
  $("sceneHelp").addEventListener("change", e => { settings.sceneHelp = e.target.value; saveSettings(); setSceneHelp(); });
  if ($("soundDemo")) $("soundDemo").addEventListener("click", uiSoundDemo);
  for (const [id, key] of [["setLevelGate", "levelGate"], ["setPresentNew", "presentNew"], ["setGermanSituations", "germanSituations"], ["setGenderColors", "genderColors"], ["setProvaPack", "provaPack"], ["setSounds", "sounds"]]) {
    $(id).addEventListener("change", e => { settings[key] = e.target.checked; saveSettings(); });
  }
  $("setRubric").addEventListener("change", e => { settings.showRubric = e.target.value; saveSettings(); });
  $("clearSessionFilters").addEventListener("click", () => { filters.session = {}; syncFilterSelects("session"); renderPracticeSetup(); });
  $("startSession").addEventListener("click", () => startSession());
  $("leechButton").addEventListener("click", () => startSession({leech: true}));
  $("stopSession").addEventListener("click", endSession);
  $("undoRating").addEventListener("click", undoRating);
  $("revealCard").addEventListener("click", () => revealCard());
  $("speakCheck").addEventListener("click", toggleSpeechCheck);
  $("shadowButton").addEventListener("click", shadowing);
  $("playAudio").addEventListener("click", () => speakSession());
  $("playSlow").addEventListener("click", () => speakSession(true));
  $("bigPlay").addEventListener("click", () => speakSession());
  $("answerPlay").addEventListener("click", () => speakSession());
  $("typingInput").addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); revealCard(); }
    else if (e.ctrlKey && e.code === "Space") { e.preventDefault(); speakSession(e.shiftKey); }
  });
  $("modeDictation").addEventListener("click", () => setSessionMode("dictation"));
  $("speedStart").addEventListener("click", () => startSpeedRound());
  $("speedStop").addEventListener("click", () => { if (speed.active && speed.results.length) finishSpeedRound(); else stopSpeedRound(); });
  bindUmlautKeys();
  bindReading();
  bindConversa();
  all("[data-grade]").forEach(b => b.addEventListener("click", () => gradeTap(b.dataset.grade)));
  $("reasonGo").addEventListener("click", () => { if (session.pendingGrade) rateCard(session.pendingGrade); });
  $("cardMore").addEventListener("toggle", e => { session.moreOpen = e.currentTarget.open; });
  // Tocar no cartão revela a resposta (com digitação, não; palavras e botões continuam funcionando).
  $("flashCard").addEventListener("click", e => {
    if (session.revealed || session.step === "present" || !$("typingBox").hidden || $("revealCard").hidden) return;
    if (e.target.closest("button, a, input, summary, details") || String(getSelection())) return;
    revealCard();
  });
  $("sessionStage").addEventListener("click", e => { const b = e.target.closest("button"); if (b && e.detail > 0 && session.active) $("flashCard").focus({preventScroll: true}); });
  for (const k of ["move", "b1", "b2", "fsp"]) $("plan-" + k).addEventListener("change", e => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) return;
    settings.plan = {...planSettings(), [k]: e.target.value};
    saveSettings();
    renderPlan();
  });
  $("planMedShare").addEventListener("input", e => { settings.medShare = Number(e.target.value) / 100; $("planMedShareValue").textContent = e.target.value + "%"; saveSettings(); });
  $("planMedShare").addEventListener("change", renderPlan);
  $("nwChapter").addEventListener("change", e => { settings.nwChapter = Number(e.target.value); saveSettings(); renderPlan(); });
  bindScheduleEvents();
  $("heroScene").addEventListener("click", () => showView("scenes"));
  $("heroExam").addEventListener("click", () => showView("exam"));
  $("planApply").addEventListener("click", () => { settings.newLimit = Math.min(100, planNumbers().need); saveSettings(); renderPlan(); renderHome(); setStatus("Frases novas por dia ajustadas para " + settings.newLimit + ".", "success"); });
  $("nextTemplate").addEventListener("click", nextTemplate);
  $("startActivation").addEventListener("click", startActivation);
  $("copyActivation").addEventListener("click", copyActivation);
  $("finishActivation").addEventListener("click", finishActivation);
  $("loadExam").addEventListener("click", loadExam);
  $("timerStart").addEventListener("click", startTimer);
  $("timerPause").addEventListener("click", pauseTimer);
  $("timerReset").addEventListener("click", resetTimer);
  $("finishExam").addEventListener("click", () => finishExam(false));
  $("examWriting").addEventListener("input", () => { countExamWords(); if (activeExam) safeWrite("satzbausteine.examDraft." + activeExam.id, $("examWriting").value); });
  $("moreExamLinked").addEventListener("click", () => { examLinkedPage++; renderExamLinked(); });
  let searchDebounce;
  $("searchCards").addEventListener("input", () => { clearTimeout(searchDebounce); searchDebounce = setTimeout(() => { catalogPage = 0; renderCatalog(); }, 140); });
  $("moreCatalog").addEventListener("click", () => { catalogPage++; renderCatalog(); });
  $("catalogLeeches").addEventListener("click", e => { e.currentTarget.setAttribute("aria-pressed", String(e.currentTarget.getAttribute("aria-pressed") !== "true")); catalogPage = 0; renderCatalog(); });
  $("clearCatalogFilters").addEventListener("click", () => { filters.catalog = {}; $("searchCards").value = ""; $("catalogLeeches").setAttribute("aria-pressed", "false"); syncFilterSelects("catalog"); catalogPage = 0; renderCatalog(); });
  $("exportAnkiFiltered").addEventListener("click", () => exportAnki(filteredCatalog()));
  $("exportAnkiAll").addEventListener("click", () => exportAnki(cards));
  $("newLimit").addEventListener("change", e => { settings.newLimit = Math.max(0, Math.min(100, Number(e.target.value) || 0)); saveSettings(); renderSettings(); renderHome(); });
  $("reviewLimit").addEventListener("change", e => { settings.reviewLimit = e.target.value === "" ? "" : Math.max(0, Math.min(10000, Number(e.target.value) || 0)); saveSettings(); renderSettings(); });
  $("newOrder").addEventListener("change", e => { settings.newOrder = e.target.value; saveSettings(); });
  $("retention").addEventListener("change", e => { settings.retention = Number(e.target.value); saveSettings(); });
  $("optRun").addEventListener("click", runOptimizer);
  $("optReset").addEventListener("click", resetOptimizer);
  $("themeSelect").addEventListener("change", e => { settings.theme = e.target.value; saveSettings(); applyTheme(); });
  $("whisperModel").addEventListener("change", async e => {
    try { desktopInfo.speech = await window.satzDesktop.setWhisperModel(e.target.value); } catch (err) { setStatus("Não foi possível trocar o modelo de transcrição.", "error"); }
    renderDesktopSettings();
  });
  $("audioSource").addEventListener("change", e => { settings.audioSource = e.target.value; saveSettings(); renderSettings(); });
  $("alternateVoices").addEventListener("change", e => { settings.alternateVoices = e.target.checked; saveSettings(); });
  $("voiceSelect").addEventListener("change", e => { settings.voice = e.target.value; saveSettings(); });
  $("speechRate").addEventListener("input", e => { settings.rate = Number(e.target.value); $("speechRateValue").textContent = settings.rate.toLocaleString("pt-BR") + "×"; saveSettings(); });
  $("testVoice").addEventListener("click", () => { const sample = byId.get("K3-9001"); if (usesNeural(sample)) speakCard(sample); else speak("Guten Tag! Ich bin Ihre deutsche Stimme. Eins, zwei, drei."); });
  $("exportProgress").addEventListener("click", exportProgress);
  $("resetProgress").addEventListener("click", resetProgress);
  $("progressInput").addEventListener("change", async e => { await importProgress(e.target.files[0]); e.target.value = ""; });
  $("openBackups").addEventListener("click", () => window.satzDesktop?.openPath("backups"));
  $("examAiPatientBtn").addEventListener("click", () => { if (activeExam) fspFromExam(activeExam.id); });
  $("extBackupChoose").addEventListener("click", chooseExtBackup);
  $("reminderExtChoose").addEventListener("click", chooseExtBackup);
  $("extBackupOpen").addEventListener("click", () => window.satzDesktop?.openPath("extBackups"));
  $("extBackupNow").addEventListener("click", async () => {
    await flushAutoBackup();
    const ext = (desktopInfo && desktopInfo.extBackup) || {};
    setStatus(ext.error || !ext.available ? "A cópia em outro disco falhou: " + (ext.error || "pasta indisponível") : "Cópia feita em " + ext.dir + ".", ext.error || !ext.available ? "error" : "success");
  });
  $("extBackupClear").addEventListener("click", async () => {
    desktopInfo.extBackup = await window.satzDesktop.clearExtBackupDir();
    renderDesktopSettings();
    renderBackupReminder();
  });
  $("restoreYes").addEventListener("click", restoreFromOffer);
  $("restoreNo").addEventListener("click", () => { $("restoreOffer").hidden = true; });
  $("openAppFolder").addEventListener("click", () => window.satzDesktop?.openPath("app"));
  $("openLogs").addEventListener("click", () => window.satzDesktop?.openPath("logs"));
  for (const id of ["reminderEnabled", "reminderTime", "trayMode", "openAtLogin"]) $(id).addEventListener("change", saveDesktopPrefs);
  $("syncChoose").addEventListener("click", async () => {
    const dir = await window.satzDesktop.chooseSyncDir();
    if (!dir) return;
    desktopInfo.sync = {dir};
    renderDesktopSettings();
    await syncNow(false);
  });
  $("syncClear").addEventListener("click", async () => { await window.satzDesktop.clearSyncDir(); desktopInfo.sync = {dir: ""}; renderDesktopSettings(); });
  $("syncNow").addEventListener("click", () => syncNow(false));
  window.addEventListener("beforeunload", e => { if (hasUnsavedRecordings()) { e.preventDefault(); e.returnValue = ""; } });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushProgress(); });
  document.addEventListener("keydown", onKeyDown);
  document.addEventListener("pointerdown", () => { session.viaKey = false; }, true);
}
function onKeyDown(e) {
  const t = e.target;
  if ($("grammarDialog").open) return;
  if (e.key === "Escape" && session.active) { e.preventDefault(); endSession(); return; }
  // Esc pausa a escuta das mãos livres mesmo com o cursor na caixa de texto da conversa.
  if (e.key === "Escape" && currentView === "conversa" && conv.clip) { e.preventDefault(); conv.handsFreePaused = true; conv.clip.stop(); return; }
  if (t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
  if (e.altKey || e.metaKey || e.ctrlKey && currentView !== "practice") return;
  if (currentView === "reading") { if (!(t.tagName === "BUTTON" && (e.code === "Space" || e.key === "Enter"))) readingKey(e); return; }
  if (currentView === "conversa") { if (!(t.tagName === "BUTTON" && (e.code === "Space" || e.key === "Enter"))) convKey(e); return; }
  if (currentView === "practice" && speedOpen()) { if (!(t.tagName === "BUTTON" && (e.code === "Space" || e.key === "Enter"))) speedKey(e); return; }
  if (currentView === "scenes" && !$("scenePlayer").hidden && t.tagName !== "BUTTON") { sceneKey(e); return; }
  if (currentView === "pron") { if (t.tagName !== "BUTTON" || /^[12]$/.test(e.key)) pronKey(e); return; }
  if (currentView === "grammar") { if (t.tagName !== "BUTTON" || /^[1-9]$/.test(e.key) || e.key === "Backspace") exKey(e); return; }
  if (!session.active || !session.card || currentView !== "practice") return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey) { if (key === "z") { e.preventDefault(); undoRating(); } return; }
  const onButton = t.tagName === "BUTTON";
  // Pelo teclado a troca de cartão é na hora (avaliação se repete centenas de vezes por dia); o toque apaga a marca.
  session.viaKey = true;
  if (session.step === "present") {
    if ((e.code === "Space" || e.key === "Enter") && !onButton) { e.preventDefault(); continuePresentation(false); }
    else if (key === "k") { e.preventDefault(); continuePresentation(true); }
    else if (key === "r") { e.preventDefault(); speakSession(); }
    else if (key === "d") { e.preventDefault(); speakSession(true); }
    return;
  }
  if (e.code === "Space" || e.key === "Enter") {
    if (onButton) return;
    e.preventDefault();
    if (!session.revealed) revealCard(); else rateCard(session.pendingGrade || "good");
  } else if (/^[1-4]$/.test(e.key)) {
    e.preventDefault();
    gradeTap(GRADES[Number(e.key) - 1]);
  } else if (key === "r") { e.preventDefault(); speakSession(); }
  else if (key === "d") { e.preventDefault(); speakSession(true); }
  else if (key === "z") { e.preventDefault(); undoRating(); }
  else if (key === "f") { e.preventDefault(); toggleSpeechCheck(); }
  else if (key === "s") { e.preventDefault(); shadowing(); }
}

// ---------- Início do app ----------
async function loadProgress() {
  dataDb = await openDataDB();
  if (!dataDb && "indexedDB" in window) {
    // Uma falha na abertura não significa que o banco esteja vazio.
    progressReadFailed = true;
    setStatus(PROGRESS_READ_MSG, "error");
    return;
  }
  const legacy = safeRead(KEY_PROGRESS, null);
  if (dataDb) {
    let loaded = null, failed = null;
    // Uma segunda tentativa cobre travas passageiras do IndexedDB; se falhar de novo, não grava nada.
    for (let attempt = 0; attempt < 2; attempt++) {
      try { loaded = await loadProgressFromDB(); failed = null; break; }
      catch (e) { failed = e; if (!attempt) await new Promise(r => setTimeout(r, 500)); }
    }
    if (failed) {
      reportError("carregar", failed.message, failed.stack);
      progressReadFailed = true;
      setStatus(PROGRESS_READ_MSG, "error");
      return;
    }
    if (loaded) { progress = loaded; return; }
    if (legacy) {
      // Cópia antiga ilegível: não grava por cima nem a apaga.
      try { progress = sanitizeProgress(legacy); } catch (e) { progressReadFailed = true; setStatus(PROGRESS_READ_MSG, "error"); return; }
    }
    dirtyAll = true;
    if (await flushProgress() && legacy) { try { localStorage.removeItem(KEY_PROGRESS); } catch (e) { /* mantém a cópia antiga */ } }
    return;
  }
  if (legacy) {
    try { progress = sanitizeProgress(legacy); } catch (e) { progressReadFailed = true; setStatus(PROGRESS_READ_MSG, "error"); }
  }
}
/* Com o app já pronto e parado, deixa feitas as contas pesadas das telas que ainda não foram abertas, em fatias de ~8 ms. */
function prepararAntes() {
  const idle = f => typeof requestIdleCallback === "function" ? requestIdleCallback(f, {timeout: 4000}) : setTimeout(f, 200);
  let i = 0;
  const list = cards;
  const step = () => {
    if (list !== cards) return;
    const end = performance.now() + 8;
    while (i < list.length && performance.now() < end) { sortKey(list[i]); moldFillers(list[i]); i++; }
    if (i < list.length) idle(step); else idle(cardGroups);
  };
  setTimeout(() => idle(step), 1500);
}
async function init() {
  const savedSettings = safeRead(KEY_SETTINGS, null);
  if (savedSettings && typeof savedSettings === "object") settings = {...settings, ...savedSettings};
  // Auditoria do catálogo (out/2026): quem estava na ordem padrão antiga passa para a ordem revisada (uma vez só).
  if (!settings.orderV2) { if (settings.newOrder === "priority") settings.newOrder = "recommended"; settings.orderV2 = true; }
  // Nada bloqueado (pedido do usuário em 26/10/2026): a progressão por nível vira só ordem. Uma vez; vale nos outros aparelhos.
  if (!settings.unlockV1) { settings.levelGate = false; settings.unlockV1 = true; saveSettings(); settings.syncAt = Date.now(); safeWrite(KEY_SETTINGS, settings); }
  // Sem Google Cloud (11/11/2026: o usuário desativou o faturamento): a parceira da Conversa passa para o Piper, uma vez.
  if (!settings.voiceLocalV1) { if (settings.convVoice === "charon") settings.convVoice = "thorsten"; else if (settings.convVoice === "aoede") settings.convVoice = "kerstin"; settings.voiceLocalV1 = true; safeWrite(KEY_SETTINGS, settings); }
  applyTheme();
  await loadProgress();
  db = await openCatalogDB();
  cards = await readCatalog();
  if (!Array.isArray(cards)) cards = [];
  if (BUNDLED_CARDS.length && safeRead(KEY_CATALOG_VERSION, "") !== BUNDLED_VERSION) {
    try {
      await writeCatalog(BUNDLED_CARDS);
      const merged = new Map(cards.map(c => [c.id, c]));
      BUNDLED_CARDS.forEach(c => merged.set(c.id, c));
      cards = Array.from(merged.values());
      safeWrite(KEY_CATALOG_VERSION, BUNDLED_VERSION);
    } catch (e) { setStatus("Não foi possível armazenar as frases embutidas.", "error"); }
  }
  if (!cards.length && BUNDLED_CARDS.length) cards = BUNDLED_CARDS.slice();
  cards = cards.filter(c => !isMine(c) && (!isHiddenCard(c) || cardProgress(c.id))).concat(mineCards());
  refreshCards();
  populateExams();
  bindEvents();
  initGestures();
  if ("speechSynthesis" in window) {
    renderVoices();
    window.speechSynthesis.addEventListener?.("voiceschanged", renderVoices);
    setTimeout(renderVoices, 600);
  }
  loadLocalSpeech();
  $("appVersion").textContent = APP_VERSION;
  if (window.satzDesktop) {
    try { desktopInfo = await window.satzDesktop.info(); } catch (e) { desktopInfo = null; }
    if (desktopInfo && desktopInfo.sync && desktopInfo.sync.dir) await syncNow(true);
  }
  refreshAll();
  setSessionMode("production");
  showView("home");
  await intensiveRefresh();
  // GitHub em paralelo: se trouxer progresso, o aviso de restauração some sozinho.
  if (typeof cloudSync === "function") cloudSync({force: true});
  // Textos da Escrita que ficaram sem correção (o app fechou no meio, ou vieram do celular sem sincronização nova).
  if (typeof escritaPump === "function") setTimeout(escritaPump, 6000);
  // Os tópicos do catálogo já vêm indexados. Só frases personalizadas precisam de detecção.
  await offerRestore();
  prepararAntes();
  window.satzDesktop?.onBlitz?.(async()=>{await intensiveRefresh();cloudSyncSoon();});
}
init().then(() => { document.documentElement.dataset.ready = "true"; }).catch(e => {
  document.documentElement.dataset.ready = "true";
  window.satzStartupError = e.message;
  reportError("inicialização", e.message, e.stack);
  setStatus("Não foi possível iniciar: " + e.message, "error");
});
