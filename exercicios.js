"use strict";
/* Exercícios de gramática gerados a partir das frases do catálogo (sem conteúdo escrito à mão):
   - Montar a frase: as palavras vêm embaralhadas e o usuário coloca na ordem (verbo em 2º, verbo no fim…).
   - Escolha a forma certa: a frase certa contra uma versão com o erro típico de brasileiro, criada por regras
     conservadoras (troca de artigo, haben × sein, kein × nicht, ordem na subordinada…). Cada regra só gera a
     versão errada em contextos em que ela é com certeza agramatical.
   Acertos por tópico em progress.practice.gram = {topics: {id: {ok, n, at}}}.
   Carregado antes de app.js; usa o estado e as funções de app.js e didatica.js apenas quando chamado. */

const EX_PRON = ["ich", "du", "er", "sie", "es", "wir", "ihr", "man"];
const EX_TWO_WAY = ["in", "an", "auf", "über", "unter", "vor", "hinter", "neben", "zwischen"];
const EX_DAT_PREP = ["mit", "bei", "von", "zu", "aus", "nach", "seit", "gegenüber"];
const EX_MODALS = ["kann", "kannst", "können", "muss", "musst", "müssen", "darf", "darfst", "dürfen", "will", "willst", "wollen", "möchte", "möchtest", "möchten", "soll", "sollst", "sollen"];
const EX_SUB = ["weil", "dass", "wenn", "ob", "obwohl", "damit", "bevor", "nachdem", "falls", "sobald"];
const EX_PREFIX = ["an", "auf", "aus", "ein", "mit", "zu", "ab", "vor", "zurück", "fern", "los", "weg", "nach", "um", "vorbei", "fest", "teil"];
const EX_V2_START = ["heute", "morgen", "gestern", "jetzt", "dann", "danach", "deshalb", "trotzdem", "leider", "vielleicht", "zuerst", "später", "hier", "dort",
  "außerdem", "abends", "morgens", "manchmal", "oft", "bald", "zurzeit", "meistens", "sonntags", "nachher", "gleich", "natürlich"];
const EX_SEIN_PART = ["gegangen", "gefahren", "gekommen", "geflogen", "gelaufen", "geblieben", "gewesen", "geworden", "passiert", "gestorben", "eingezogen", "umgezogen",
  "ausgezogen", "aufgestanden", "angekommen", "eingeschlafen", "aufgewacht", "gestiegen", "eingestiegen", "ausgestiegen", "umgestiegen", "zurückgekommen", "mitgekommen",
  "gereist", "gelandet", "geschwommen", "gewandert", "gerannt", "losgefahren", "abgefahren", "abgeflogen", "hingefallen", "verschwunden", "vorbeigekommen", "zurückgefahren",
  "gestürzt", "gefolgt", "begegnet", "gesprungen", "eingetreten", "ausgegangen", "weggegangen", "hingegangen", "spazieren gegangen"];
const EX_SEIN_TO_HABEN = {bin: "habe", bist: "hast", ist: "hat", sind: "haben", seid: "habt"};
const EX_ORDER_TOPICS = ["v2", "nebensatz", "trennbar", "modal", "perfekt", "konnektoren", "wfragen", "imperativ", "reflexiv",
  "indirekt", "relativ", "deshalb", "umzu", "zweiobjekt", "doppelkonj", "obwohl", "temporal", "indem", "zuinf", "futur", "plusquam", "konj2verg", "passiv2", "lassen", "konnektb2", "konj1", "vermutung", "passivers", "nominal"];
const ex = {kind: null, topic: null, items: [], i: 0, score: 0, answered: false, picked: [], label: ""};

// ---------- Utilidades de texto ----------
const exCore = t => t.replace(/^[„“"(]+|[.,!?;:…"“”)]+$/g, "");
const exLow = t => exCore(t).toLocaleLowerCase("de");
const exCap = (orig, repl) => /^[A-ZÄÖÜ]/.test(exCore(orig)) ? repl.charAt(0).toUpperCase() + repl.slice(1) : repl;
/* Troca o miolo de um token mantendo a pontuação em volta. */
function exSwap(token, repl) { const core = exCore(token), i = token.indexOf(core); return token.slice(0, i) + exCap(token, repl) + token.slice(i + core.length); }
function exTokens(frase) { return frase.trim().split(/\s+/); }
function exEndPunct(tokens) { const m = tokens[tokens.length - 1].match(/[.!?…]+$/); return m ? m[0] : ""; }
/* Move a pontuação final para o novo último token (ao reordenar). */
function exJoin(tokens, punct) { const out = tokens.map(x => x.replace(/[.!?…]+$/, "")); out[out.length - 1] += punct; return out.join(" "); }

// ---------- Escolha a forma certa: geradores ----------
const EX_RULES = {
  artigo(t) {
    for (let k = 1; k < t.length; k++) {
      const w = exLow(t[k]), m = w.match(/^(d|ein|mein|dein|sein|ihr|unser|kein)e([nm])$/);
      if (!m) continue;
      const prev = exLow(t[k - 1]);
      if (EX_TWO_WAY.includes(prev) || /,$/.test(t[k - 1]) || !t[k + 1]) continue;
      const other = m[1] + "e" + (m[2] === "n" ? "m" : "n");
      const topic = EX_DAT_PREP.includes(prev) || m[2] === "m" ? "dativ" : "akkusativ";
      const out = t.slice(); out[k] = exSwap(t[k], other);
      return {topic, wrong: out};
    }
    return null;
  },
  perfekt(t) {
    const words = t.map(exLow), joined = words.join(" ");
    const aux = words.findIndex(w => EX_SEIN_TO_HABEN[w]);
    if (aux < 0 || !EX_SEIN_PART.some(p => (" " + joined + " ").includes(" " + p + " "))) return null;
    if (/\b(worden|wird|werden|wurde)\b/.test(joined)) return null;
    const out = t.slice(); out[aux] = exSwap(t[aux], EX_SEIN_TO_HABEN[words[aux]]);
    return {topic: "perfekt", wrong: out};
  },
  negacao(t) {
    const k = t.findIndex((x, i) => i < t.length - 1 && /^kein(e|en|em|er|es)?$/.test(exLow(x)));
    if (k < 0 || !/^[A-ZÄÖÜa-zäöü]/.test(t[k + 1])) return null;
    const out = t.slice(); out[k] = exSwap(t[k], "nicht");
    return {topic: "negacao", wrong: out};
  },
  modal(t) {
    if (t.some(x => /,$/.test(x)) || t.length < 4) return null;
    const words = t.map(exLow), m = EX_MODALS.includes(words[0]) ? 0 : EX_MODALS.includes(words[1]) ? 1 : -1;
    const last = t.length - 1, inf = exCore(t[last]);
    if (m < 0 || !/^[a-zäöü]\p{L}*en$/u.test(inf) || last < 3 || EX_MODALS.includes(words[last])) return null;
    const punct = exEndPunct(t), body = t.map(x => x.replace(/[.!?…]+$/, ""));
    // O infinitivo vai para logo depois do modal (ou do sujeito, na pergunta): o erro típico.
    const moved = body.slice(0, 2).concat([body[last]], body.slice(2, last));
    return {topic: "modal", wrong: exTokens(exJoin(moved, punct))};
  },
  nebensatz(t) {
    const c = t.findIndex((x, i) => i > 0 && /,$/.test(t[i - 1]) && EX_SUB.includes(exLow(x)));
    if (c < 0 || t.slice(c).some(x => /,$/.test(x))) return null;
    const clause = t.slice(c), last = clause.length - 1;
    if (clause.length < 4 || !EX_PRON.includes(exLow(clause[1])) || !/^[a-zäöü]/.test(exCore(clause[last]))) return null;
    const punct = exEndPunct(t), body = clause.map(x => x.replace(/[.!?…]+$/, ""));
    const moved = [body[0], body[1], body[last], ...body.slice(2, last)];
    return {topic: "nebensatz", wrong: t.slice(0, c).concat(exTokens(exJoin(moved, punct)))};
  },
  trennbar(t) {
    if (t.some(x => /,$/.test(x)) || t.length < 4) return null;
    const last = t.length - 1, pre = exLow(t[last]);
    if (!EX_PRON.includes(exLow(t[0])) || !EX_PREFIX.includes(pre) || !/^[a-zäöü]/.test(exCore(t[last])) || !/^[a-zäöü]/.test(t[1])) return null;
    if (EX_MODALS.includes(exLow(t[1])) || ["habe", "hast", "hat", "haben", "habt", "bin", "bist", "ist", "sind", "seid", "werde", "wird", "werden"].includes(exLow(t[1]))) return null;
    const punct = exEndPunct(t), body = t.map(x => x.replace(/[.!?…]+$/, ""));
    const moved = [body[0], pre + body[1], ...body.slice(2, last)];
    return {topic: "trennbar", wrong: exTokens(exJoin(moved, punct))};
  },
  v2(t) {
    if (t.length < 4 || !EX_V2_START.includes(exLow(t[0])) || /,$/.test(t[0]) || !EX_PRON.includes(exLow(t[2])) || !/^[a-zäöü]/.test(t[1])) return null;
    const out = t.slice(); out[1] = t[2].replace(/[.!?…]+$/, ""); out[2] = t[1];
    if (/[.!?…]$/.test(t[2])) { out[2] = t[1] + exEndPunct([t[2]]); }
    return {topic: "v2", wrong: out};
  },
  konnektoren(t) {
    for (let k = 1; k < t.length - 2; k++) {
      if (!/,$/.test(t[k - 1]) || !["denn", "aber", "und", "oder", "sondern"].includes(exLow(t[k]))) continue;
      if (!EX_PRON.includes(exLow(t[k + 1])) || !/^[a-zäöü]/.test(t[k + 2]) || /[.!?…,]$/.test(t[k + 1])) continue;
      const out = t.slice(), verb = t[k + 2].replace(/[.!?…]+$/, ""), subj = t[k + 1];
      out[k + 1] = verb; out[k + 2] = subj + (t[k + 2].match(/[.!?…]+$/) || [""])[0];
      return {topic: "konnektoren", wrong: out};
    }
    return null;
  },
  komparativ(t) {
    const k = t.findIndex((x, i) => i > 0 && exLow(x) === "als" && /^\p{Ll}\p{L}{2,}er$/u.test(exCore(t[i - 1]))
      && !["immer", "aber", "oder", "wieder", "sondern", "unter", "über", "hinter"].includes(exLow(t[i - 1])));
    if (k < 0) return null;
    const out = t.slice(); out[k] = exSwap(t[k], "wie");
    return {topic: "komparativ", wrong: out};
  },
  adjektiv(t) {
    const det = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|kein\p{L}*|mein\p{L}*|dein\p{L}*|sein\p{L}*|ihr\p{L}*|unser\p{L}*|dies\p{L}*)$/iu;
    for (let k = 1; k < t.length - 1; k++) {
      const adj = exCore(t[k]);
      if (!det.test(exCore(t[k - 1])) || !/^\p{Ll}\p{L}{3,}(e|en|er|es|em)$/u.test(adj) || !/^[A-ZÄÖÜ]/.test(exCore(t[k + 1])) || ["bisschen", "paar"].includes(adj)) continue;
      const base = adj.replace(/(en|er|es|em|e)$/, "");
      // Base terminada em -er (früher, höher, teuer) pode ser uma forma certa (“ein früher Termin”).
      if (base.length < 3 || /er$/.test(base) ||/^(ander|nächst|erst|zweit|dritt|letzt|jed|welch|viel|all|beid|einig|manch)/.test(base)) continue;
      const out = t.slice(); out[k] = exSwap(t[k], base);
      return {topic: "adjektiv", wrong: out};
    }
    return null;
  },
  possessiv(t) {
    for (let k = 0; k < t.length - 1; k++) {
      const w = exCore(t[k]), low = w.toLocaleLowerCase("de");
      if (!/^[A-ZÄÖÜ]\p{Ll}/u.test(exCore(t[k + 1])) || /[.!?,]$/.test(t[k]) || (k > 0 && EX_PRON.includes(exLow(t[k - 1])))) continue;
      let repl = null;
      if (["mein", "dein", "unser"].includes(low) || (low === "sein" && k > 0)) repl = low + "e";
      else if (["meine", "deine", "seine", "unsere"].includes(low)) repl = low.replace(/e$/, "");
      if (!repl) continue;
      const out = t.slice(); out[k] = exSwap(t[k], repl);
      return {topic: "possessiv", wrong: out};
    }
    return null;
  },
  wfragen(t) {
    const w = exLow(t[0]);
    if (!/\?$/.test(t[t.length - 1])) return null;
    const out = t.slice();
    // wo com verbo de lugar (wohnen, liegen, sein…) × wohin: “Wohin wohnst du?” é errado.
    const still = /^(wohnst|wohnt|wohnen|wohne|arbeitest|arbeitet|arbeiten|liegt|liegen|ist|sind|bist|steht|stehen|finde|finden|findet|gibt|kann|bekomme|bekommt)$/;
    if (w === "wo" && still.test(exLow(t[1])) && !/^(hin|her)$/.test(exLow(t[t.length - 1]))) out[0] = exSwap(t[0], "wohin");
    else if (["woher", "wohin"].includes(w)) out[0] = exSwap(t[0], "wo");
    else return null;
    return {topic: "wfragen", wrong: out};
  },
  imperativ(t) {
    if (/\?$/.test(t[t.length - 1]) || t.length < 3) return null;
    const k = exLow(t[0]) === "bitte" ? 1 : 0;
    if (!/^\p{L}+en$/u.test(exCore(t[k])) || exCore(t[k + 1]) !== "Sie" || /[.!?,]$/.test(t[k + 1]) || ["sie", "die", "wie"].includes(exLow(t[k]))) return null;
    const out = t.slice(); out.splice(k + 1, 1);
    return {topic: "imperativ", wrong: out};
  },
  reflexiv(t) {
    const pairs = {ich: "mich", du: "dich", wir: "uns"}, subj = exLow(t[0]), refl = pairs[subj];
    // Com sehen, hören e lassen o pronome pode ser objeto comum (“Ich lasse mich untersuchen”).
    if (!refl || t.some(x => /,$/.test(x)) || ["sehe", "sehen", "siehst", "höre", "hören", "hörst", "lasse", "lassen", "lässt"].includes(exLow(t[1]))) return null;
    // Verbos em que o pronome é opcional (entscheiden, ändern, waschen…): sem ele a frase continua certa.
    if (t.some(x => /^(entschei|änder|geänder|beweg|wasch|gewasch|zieh|gezog|dusch|rasier|fahr|gefahr)/.test(exLow(x)))) return null;
    const k = t.findIndex((x, i) => i > 1 && exLow(x) === refl);
    if (k < 0 || EX_TWO_WAY.concat(EX_DAT_PREP, ["für", "ohne", "gegen", "um", "durch"]).includes(exLow(t[k - 1]))) return null;
    const out = t.slice(), punct = (t[k].match(/[.!?…]+$/) || [""])[0];
    out.splice(k, 1);
    if (punct) out[k - 1] = out[k - 1].replace(/[.!?…]+$/, "") + punct;
    return {topic: "reflexiv", wrong: out};
  },
  praeteritum(t) {
    const subj = exLow(t[0]), verb = exLow(t[1]);
    const aux = {ich: {war: "habe"}, er: {war: "hat"}, sie: {war: "hat", waren: "haben"}, es: {war: "hat"}, wir: {waren: "haben"}}[subj];
    if (!aux || !aux[verb] || t.length < 3 || t.length > 7 || t.some(x => /,$/.test(x))) return null;
    const punct = exEndPunct(t), body = t.map(x => x.replace(/[.!?…]+$/, ""));
    const moved = [body[0], aux[verb], ...body.slice(2), "gewesen"];
    return {topic: "praeteritum", wrong: exTokens(exJoin(moved, punct))};
  },
  // ---------- A2 ----------
  zweiobjekt(t) {
    // “es ihm” → “ihm es”: com dois pronomes o acusativo vem sempre antes. Só com verbos de dar/mostrar.
    if (!t.some(x => EX_GIVE.test(exLow(x)))) return null;
    const k = t.findIndex((x, i) => i > 0 && i < t.length - 1 && ["es", "ihn"].includes(exLow(x)) && !/[.!?,;]$/.test(x)
      && ["mir", "dir", "ihm", "uns", "euch", "ihnen"].includes(exLow(t[i + 1])));
    if (k < 0) return null;
    const out = t.slice(), punct = (t[k + 1].match(/[.!?…,]+$/) || [""])[0];
    out[k] = exCore(t[k + 1]); out[k + 1] = exCore(t[k]) + punct;
    return {topic: "zweiobjekt", wrong: out};
  },
  umzu(t) {
    // “um … zu arbeiten” → “um … arbeiten”: sem o zu, a oração de finalidade fica agramatical.
    const u = t.findIndex((x, i) => exLow(x) === "um" && (i === 0 || /,$/.test(t[i - 1])));
    if (u < 0) return null;
    for (let k = u + 2; k < t.length - 1; k++) {
      if (/[.!?,;]$/.test(t[k - 1]) && k - 1 > u) return null;
      if (exLow(t[k]) !== "zu" || /[.!?,;]$/.test(t[k])) continue;
      const inf = t[k + 1];
      if (!/^\p{Ll}\p{L}*n[.!?,…]*$/u.test(inf) || !(k + 1 === t.length - 1 || /,$/.test(inf))) return null;
      const out = t.slice(); out.splice(k, 1);
      return {topic: "umzu", wrong: out};
    }
    return null;
  },
  deshalb(t) {
    // “…, deshalb gehe ich” → “…, deshalb ich gehe”: advérbio na 1ª posição exige a inversão.
    for (let k = 1; k < t.length - 2; k++) {
      if (!["deshalb", "deswegen", "trotzdem"].includes(exLow(t[k])) || /[.!?,;]$/.test(t[k])) continue;
      if (!(/[,;]$/.test(t[k - 1]) || ["und", "aber"].includes(exLow(t[k - 1])))) continue;
      if (!/^[a-zäöü]/.test(t[k + 1]) || /[.!?…,]$/.test(t[k + 1]) || !EX_PRON.includes(exLow(t[k + 2]))) continue;
      const out = t.slice(), verb = t[k + 1], subj = exCore(t[k + 2]);
      out[k + 1] = subj; out[k + 2] = verb + (t[k + 2].match(/[.!?…,]+$/) || [""])[0];
      return {topic: "deshalb", wrong: out};
    }
    return null;
  },
  indirekt(t) {
    // “Weißt du, wann der Zug kommt?” → “…, wann kommt der Zug?”: na pergunta indireta o verbo fica no fim.
    const c = t.findIndex((x, i) => i > 1 && /,$/.test(t[i - 1]) && /^(wann|wo|wohin|woher|was|warum|wie|wer|welche\p{L}*)$/u.test(exLow(x)));
    if (c < 0 || !t.slice(0, c).some(x => EX_ASK.test(exLow(x))) || t.slice(c, -1).some(x => /[,;]$/.test(x))) return null;
    let w = 1;
    if (exLow(t[c]) === "wie" && /^(viel|viele|lange|oft|spät|alt|weit|schnell|genau)$/.test(exLow(t[c + 1]))) w = 2;
    else if (/^welche/.test(exLow(t[c])) && /^[A-ZÄÖÜ]/.test(t[c + 1])) w = 2;
    const clause = t.slice(c), last = clause.length - 1;
    if (last < w + 1 || !/^[a-zäöü]/.test(exCore(clause[last]))) return null;
    const punct = exEndPunct(t), body = clause.map(x => x.replace(/[.!?…]+$/, ""));
    const moved = [...body.slice(0, w), body[last], ...body.slice(w, last)];
    return {topic: "indirekt", wrong: t.slice(0, c).concat(exTokens(exJoin(moved, punct)))};
  }
};
// ---------- B1 (25/10/2026) ----------
const EX_N_NOUNS = {Patienten: "Patient", Kollegen: "Kollege", Kunden: "Kunde", Studenten: "Student", Praktikanten: "Praktikant", Assistenten: "Assistent",
  Touristen: "Tourist", Polizisten: "Polizist", Nachbarn: "Nachbar", Menschen: "Mensch", Zeugen: "Zeuge", Experten: "Experte", Neffen: "Neffe"};
const EX_N_DET = /^(den|dem|des|einen|einem|eines|diesen|diesem|jeden|jedem|keinen|keinem|meinen|meinem|deinen|deinem|seinen|seinem|ihren|ihrem|unseren|unserem)$/i;
/* Subordinada (no meio, depois de vírgula, ou abrindo a frase até a vírgula) com sujeito pronome: o verbo do fim vai para
   logo depois do sujeito, o erro típico (“obwohl ich bin müde”). */
function exSubMove(t, conjs, topic) {
  let c = t.findIndex((x, i) => i > 0 && /,$/.test(t[i - 1]) && conjs.includes(exLow(x)));
  let end = c < 0 ? -1 : t.length - 1;
  if (c >= 0 && t.slice(c, -1).some(x => /[,;]$/.test(x))) return null;
  if (c < 0 && conjs.includes(exLow(t[0]))) { c = 0; end = t.findIndex(x => /,$/.test(x)); if (end < 2 || t.slice(0, end).some(x => /[;.!?]$/.test(x))) return null; }
  if (c < 0) return null;
  const clause = t.slice(c, end + 1), last = clause.length - 1;
  if (clause.length < 4 || !EX_PRON.includes(exLow(clause[1])) || !/^[a-zäöü]/.test(exCore(clause[last]))) return null;
  // Com duas orações coordenadas (und, oder, aber) a versão errada sairia embaralhada.
  if (clause.some(x => ["und", "oder", "aber", "sowie"].includes(exLow(x)))) return null;
  const tail =(clause[last].match(/[.!?…,]+$/) || [""])[0], body = clause.map(x => x.replace(/[.!?…,]+$/, ""));
  const moved = [body[0], body[1], body[last], ...body.slice(2, last)];
  moved[moved.length - 1] += tail;
  return {topic, wrong: t.slice(0, c).concat(moved, t.slice(end + 1))};
}
const EX_PLUS_STOP = ["und", "aber", "oder", "denn", "bin", "bist", "ist", "sind", "seid", "habe", "hast", "hat", "haben", "habt", "hatte", "hatten", "hätte", "hätten", "wird", "werden"];
const EX_RULES_B1 = {
  obwohl(t) { return exSubMove(t, ["obwohl"], "obwohl"); },
  temporal(t) { return exSubMove(t, ["nachdem", "bevor", "seitdem", "sobald", "während", "bis", "seit"], "temporal"); },
  indem(t) { return exSubMove(t, ["indem", "sodass"], "indem"); },
  plusquam(t) {
    // “war … abgefahren” → “hatte … abgefahren”: com verbo de sein, o Plusquamperfekt usa war.
    const words = t.map(exLow), swap = {war: "hatte", waren: "hatten", warst: "hattest"};
    const p = words.findIndex(w => EX_SEIN_PART.includes(w));
    if (p < 0 || words.some(w => ["worden", "wurde", "wurden"].includes(w))) return null;
    // O war tem de ser o auxiliar desse particípio: para em vírgula, conjunção ou outro auxiliar no caminho.
    let k = -1;
    for (let i = p - 1; i >= 0; i--) {
      if (swap[words[i]]) { k = i; break; }
      if (/[,;]$/.test(t[i]) || EX_PLUS_STOP.includes(words[i])) break;
    }
    if (k < 0) return null;
    const out = t.slice(); out[k] = exSwap(t[k], swap[words[k]]);
    return {topic: "plusquam", wrong: out};
  },
  konj2verg(t) {
    // “wären … gekommen” → “hätten … gekommen”.
    const words = t.map(exLow), swap = {wäre: "hätte", wären: "hätten", wärst: "hättest"};
    const p = words.findIndex(w => EX_SEIN_PART.includes(w));
    if (p < 0 || words.some(w => ["worden", "geworden"].includes(w))) return null;
    let k = -1;
    for (let i = p - 1; i >= 0; i--) {
      if (swap[words[i]]) { k = i; break; }
      if (/[,;]$/.test(t[i]) || EX_PLUS_STOP.includes(words[i])) break;
    }
    if (k < 0) return null;
    const out = t.slice(); out[k] = exSwap(t[k], swap[words[k]]);
    return {topic: "konj2verg", wrong: out};
  },
  passiv2(t) {
    // “ist … operiert worden” → “… operiert geworden”: na passiva, o Perfekt de werden é worden.
    const k = t.findIndex((x, i) => i > 1 && exLow(x) === "worden" && /^(\p{Ll}*ge\p{Ll}+(t|en)|\p{Ll}+iert)$/u.test(exCore(t[i - 1])));
    if (k < 0) return null;
    const out = t.slice(); out[k] = exSwap(t[k], "geworden");
    return {topic: "passiv2", wrong: out};
  },
  ndekl(t) {
    // “den Patienten” → “den Patient”: fora do nominativo, esses masculinos levam -(e)n.
    for (let k = 1; k < t.length; k++) {
      const w = exCore(t[k]);
      if (w === "Herrn") { const out = t.slice(); out[k] = t[k].replace("Herrn", "Herr"); return {topic: "ndekl", wrong: out}; }
      if (!EX_N_NOUNS[w]) continue;
      const d = EX_N_DET.test(exCore(t[k - 1])) ? k - 1 : (k > 1 && EX_N_DET.test(exCore(t[k - 2])) && /^\p{Ll}+en$/u.test(exCore(t[k - 1])) ? k - 2 : -1);
      if (d < 0 || /[,;.!?]$/.test(t[k - 1])) continue;
      const out = t.slice(); out[k] = t[k].replace(w, EX_N_NOUNS[w]);
      return {topic: "ndekl", wrong: out};
    }
    return null;
  },
  zuinf(t) {
    // “…, die Tabletten zu nehmen.” → “…, die Tabletten nehmen.”; “mitzubringen” → “mitbringen”. Fora do um … zu (tópico próprio).
    if (t.some((x, i) => exLow(x) === "um" && (i === 0 || /,$/.test(t[i - 1])))) return null;
    for (let k = 0; k < t.length; k++) {
      const w = exCore(t[k]), m = w.match(/^(an|auf|aus|ein|mit|ab|vor|zurück|nach|weg|teil|fest|los|vorbei)zu(\p{Ll}{2,}en)$/u);
      if (m && !["zuzu"].includes(w)) { const out = t.slice(); out[k] = t[k].replace(w, m[1] + m[2]); return {topic: "zuinf", wrong: out}; }
    }
    for (let k = 1; k < t.length - 1; k++) {
      if (exLow(t[k]) !== "zu" || /[,.!?;]$/.test(t[k])) continue;
      const inf = t[k + 1];
      if (!/^\p{Ll}+(en|ern|eln)[.!?,…]*$/u.test(inf) || !(k + 1 === t.length - 1 || /,$/.test(inf))) continue;
      // Só dentro de uma oração de infinitivo aberta por vírgula (ou ohne/statt), sem sujeito: senão “zu” pode ser outra coisa.
      let s = k; while (s > 0 && !/,$/.test(t[s - 1])) s--;
      const clause = t.slice(s, k).map(exLow);
      if (s === 0 || clause.some(w => EX_PRON.includes(w) || EX_SUB.includes(w) || ["und", "aber", "oder", "denn", "sondern"].includes(w))) continue;
      const out = t.slice(); out.splice(k, 1);
      return {topic: "zuinf", wrong: out};
    }
    return null;
  },
  lassen(t) {
    // “Ich lasse das Auto reparieren.” → “… zu reparieren.”: com lassen o infinitivo vem sem zu.
    if (t.some(x => /[,;]$/.test(x)) || t.length < 3) return null;
    const words = t.map(exLow), l = words.findIndex((w, i) => i <= 2 && /^(lass|lasse|lässt|lasst|lassen|ließ|ließen)$/.test(w));
    const last = t.length - 1, inf = exCore(t[last]);
    if (l < 0 || l === last || !/^\p{Ll}{3,}en$/u.test(inf) || /^(lassen|offen|liegen|stehen|eben)$/.test(inf) || /^ge/.test(inf)) return null;
    const out = t.slice(); out.splice(last, 0, "zu");
    return {topic: "lassen", wrong: out};
  },
  futur(t) {
    // “Ich werde dich morgen anrufen.” → “Ich werde anrufen dich morgen.”: o infinitivo vai para o fim.
    if (t.some(x => /,$/.test(x)) || t.length < 4 || t.some(x => ["und", "oder", "aber"].includes(exLow(x)))) return null;
    const words = t.map(exLow), w = ["werde", "wirst", "wird", "werden", "werdet"].includes(words[1]) ? 1 : -1;
    const last = t.length - 1, inf = exCore(t[last]);
    if (w < 0 || last < 3 || !/^\p{Ll}{3,}en$/u.test(inf) || (/^ge/.test(inf) && !["gehen", "geben"].includes(inf)) || /\?$/.test(t[last])) return null;
    const punct = exEndPunct(t), body = t.map(x => x.replace(/[.!?…]+$/, ""));
    return {topic: "futur", wrong: exTokens(exJoin([body[0], body[1], body[last], ...body.slice(2, last)], punct))};
  }
};
Object.assign(EX_RULES, EX_RULES_B1);
// ---------- B2 (25/10/2026) ----------
const EX_RULES_B2 = {
  konnektb2(t) { return exSubMove(t, ["sofern", "zumal", "wohingegen", "wenngleich"], "konnektb2"); },
  partizip(t) {
    // “der gestern aufgenommene Patient” → “der gestern aufgenommen Patient”: antes do substantivo, o particípio leva terminação.
    const det = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer|eines|bei|mit)$/i;
    for (let k = 1; k < t.length - 1; k++) {
      const w = exCore(t[k]), m = w.match(/^(\p{Ll}+end|\p{Ll}*ge\p{Ll}+t|\p{Ll}*ge\p{Ll}+en|\p{Ll}+iert|(be|ver|er|ent|emp|zer)\p{Ll}{3,}t)(e|en|er|es|em)$/u);
      if (!m || !/^\p{Lu}/u.test(exCore(t[k + 1])) || /^(Sie|Ihnen|Ihr|Ihre)$/.test(exCore(t[k + 1])) || /[,.;!?]$/.test(t[k])) continue;
      // Artigo até 4 palavras antes, sem pontuação no caminho; só particípio estendido (com algo no meio) ou particípio I.
      let d = -1;
      for (let i = k - 1; i >= Math.max(0, k - 5); i--) { if (/[,.;!?]$/.test(t[i])) break; if (det.test(exCore(t[i]))) { d = i; break; } }
      if (d < 0 || (k - d < 2 && !/end$/.test(m[1]))) continue;
      const out = t.slice(); out[k] = t[k].replace(w, m[1]);
      return {topic: "partizip", wrong: out};
    }
    return null;
  },
  passivers(t) {
    // “Die Tabletten sind nüchtern einzunehmen.” → “… einnehmen.”: sein + zu + infinitivo sem o zu fica agramatical.
    const words = t.map(exLow);
    if (!words.some(w => ["ist", "sind", "war", "waren"].includes(w)) || t.some(x => /,$/.test(x)) || words.slice(-4).includes("als")) return null;
    const last = t.length - 1, end = exCore(t[last]), m = end.match(/^(an|auf|aus|ein|mit|ab|vor|zurück|nach|weg|teil|fest|los|vorbei)zu(\p{Ll}{2,}en)$/u);
    if (m) { const out = t.slice(); out[last] = t[last].replace(end, m[1] + m[2]); return {topic: "passivers", wrong: out}; }
    if (last > 1 && words[last - 1] === "zu" && /^\p{Ll}{3,}en$/u.test(end) && !/^(offen|eben|eigen)$/.test(end)) {
      const out = t.slice(); out.splice(last - 1, 1);
      return {topic: "passivers", wrong: out};
    }
    return null;
  }
};
Object.assign(EX_RULES, EX_RULES_B2);
const EX_GIVE = /^(gebe|gibst|gibt|geben|gib|schenke|schenkst|schenkt|schenken|zeige|zeigst|zeigt|zeigen|schicke|schickst|schickt|schicken|bringe|bringst|bringt|bringen|erkläre|erklärst|erklärt|erklären|empfehle|empfiehlt|empfehlen|leihe|leihst|leiht|leihen|gegeben|geschenkt|gezeigt|geschickt|gebracht|empfohlen|geliehen)$/;
const EX_ASK = /^(weiß|weißt|wissen|wisst|frage|fragst|fragt|fragen|sagen|sag|sagst|erklären|zeigen|verstehe|verstehen|ahnung|mitteilen|beschreiben|erzählen)$/;
const EX_RULE_TOPICS = {artigo: ["akkusativ", "dativ"], perfekt: ["perfekt"], negacao: ["negacao"], modal: ["modal"], nebensatz: ["nebensatz"], trennbar: ["trennbar"],
  v2: ["v2"], konnektoren: ["konnektoren"], komparativ: ["komparativ"], adjektiv: ["adjektiv"], possessiv: ["possessiv"], wfragen: ["wfragen"], imperativ: ["imperativ"],
  reflexiv: ["reflexiv"], praeteritum: ["praeteritum"], zweiobjekt: ["zweiobjekt"], umzu: ["umzu"], deshalb: ["deshalb"], indirekt: ["indirekt"],
  obwohl: ["obwohl"], temporal: ["temporal"], indem: ["indem"], plusquam: ["plusquam"], konj2verg: ["konj2verg"], passiv2: ["passiv2"], ndekl: ["ndekl"],
  zuinf: ["zuinf"], lassen: ["lassen"], futur: ["futur"], konnektb2: ["konnektb2"], partizip: ["partizip"], passivers: ["passivers"]};
/* Tópicos que têm exercício de escolha. */
const EX_FORM_TOPICS = [...new Set(Object.values(EX_RULE_TOPICS).flat())];
const exFormCounts = new Map();
/* Quantas frases do seu nível geram escolha para o tópico (o botão só aparece com 5 ou mais). */
function exFormCount(topic) {
  if (!EX_FORM_TOPICS.includes(topic)) return 0;
  if (!exFormCounts.has(topic)) exFormCounts.set(topic, exPool(topic).length);
  return exFormCounts.get(topic);
}
/* Lacuna digitada: só os itens de escolha em que uma única palavra muda (artigo, terminação, als/wie…); você escreve
   a palavra em vez de escolher. Quando a certa e a errada começam igual (dem/den), o começo já vem escrito. */
function typeItem(card, topic) {
  const it = formItem(card, topic);
  if (!it || !it.blank) return null;
  const r = it.blank.right.replace(/[.,!?…]+$/, ""), w = it.blank.wrong.replace(/[.,!?…]+$/, "");
  let k = 0;
  while (k < r.length && k < w.length && r[k].toLowerCase() === w[k].toLowerCase()) k++;
  return {...it, kind: "type", word: r, prefix: k < r.length ? r.slice(0, k) : ""};
}
/* Gera o item de escolha para uma frase (opcionalmente só de um tópico). */
function formItem(card, topic) {
  if (!card || !card.frase || /\n/.test(card.frase)) return null;
  const t = exTokens(card.frase);
  // Uma oração só: frases com ponto ou ponto e vírgula no meio confundem as regras.
  if (t.length < 3 || t.length > 16 || t.slice(0, -1).some(x => /[.!?;:]$/.test(x))) return null;
  for (const [name, rule] of Object.entries(EX_RULES)) {
    if (topic && !EX_RULE_TOPICS[name].includes(topic)) continue;
    let r = null;
    try { r = rule(t); } catch (e) { r = null; }
    if (!r || (topic && r.topic !== topic)) continue;
    const wrong = r.wrong.join(" ");
    if (wrong === card.frase.trim()) continue;
    const diff = r.wrong.length === t.length ? t.map((x, k) => x !== r.wrong[k] ? k : -1).filter(k => k >= 0) : [];
    const blank = diff.length === 1 ? {index: diff[0], right: t[diff[0]], wrong: r.wrong[diff[0]]} : null;
    return {kind: "form", card, topic: r.topic, correct: card.frase.trim(), wrong, tokens: t, blank};
  }
  return null;
}

// ---------- Montar a frase ----------
function buildItem(card) {
  const t = exTokens(card.frase);
  if (t.length < 4 || t.length > 11 || /\n/.test(card.frase) || t.slice(0, -1).some(x => /[.!?;:]$/.test(x))) return null;
  const punct = exEndPunct(t), words = t.map(x => x.replace(/[.!?…]+$/, ""));
  let bank = words.map((w, k) => ({w, k}));
  for (let tries = 0; tries < 8 && bank.every((x, k) => x.k === k); tries++) bank = shuffled(bank);
  if (bank.every((x, k) => x.k === k)) return null;
  const topics = topicsFor(card).filter(x => EX_ORDER_TOPICS.includes(x));
  return {kind: "build", card, words, punct, bank, topics};
}

// ---------- Escolha das frases ----------
/* Frases “do seu tamanho” para os exercícios: até um nível acima do seu, mais as que você já estudou. Não é bloqueio:
   tópico de nível mais alto usa as frases dele mesmo quando no seu tamanho há poucas (gramWindow). */
function gramLevels() {
  const cur = typeof currentLevel === "function" ? currentLevel() : "A1", i = Math.max(0, LEVELS.indexOf(cur));
  return new Set(LEVELS.slice(0, i + 2));
}
function gramWindow(list, min = 8, lv = gramLevels()) {
  const near = list.filter(c => lv.has(tag(c, "Niveau")) || studied(c) || nwChapter(c) !== null || msLesson(c) !== null);
  return near.length >= min ? near : list;
}
/* O que não depende do progresso fica guardado até o catálogo mudar: as frases dos exercícios e as de cada tópico
   (rodar as regras do formItem em milhares de frases é o que custa caro). */
const exBase = {src: null, n: 0, all: [], topics: new Map()};
function exBaseList() {
  if (exBase.src !== cards || exBase.n !== cards.length) {
    exBase.src = cards; exBase.n = cards.length; exBase.topics.clear();
    exBase.all = cards.filter(c => tag(c, "Modus") === "Produktion" && !isMedical(c) && !isMine(c) && !isHiddenCard(c) && !isMenschenOnly(c));
  }
  return exBase.all;
}
function exTopicList(topic) {
  const all = exBaseList();
  if (!exBase.topics.has(topic)) exBase.topics.set(topic, all.filter(c => {
    const {topics, forms} = topicData(c);
    return topics.includes(topic) || (forms ? forms.includes(topic) : EX_FORM_TOPICS.includes(topic) && formItem(c, topic));
  }));
  return exBase.topics.get(topic);
}
function exPool(topic) {
  const list = topic ? gramWindow(exTopicList(topic)) : gramWindow(exBaseList());
  const seen = shuffled(list.filter(c => cardProgress(c.id) && cardProgress(c.id).introducedAt));
  const rest = shuffled(list.filter(c => !(cardProgress(c.id) && cardProgress(c.id).introducedAt)));
  return seen.concat(rest);
}
function exItems(kind, topic, n = 10) {
  // O “Transforme” parte de frases comuns (sujeito no começo), que o detector de tópico não marca: usa todas do seu nível.
  const out = [], pool = exPool(kind === "transform" ? null : topic);
  const weak = kind !== "build" && !topic ? gramWeakTopics().map(w => w.id) : [];
  const make = (c, t) => kind === "build" ? buildItem(c) : kind === "type" ? typeItem(c, t) : kind === "transform" ? transformItem(c, t) : formItem(c, t);
  // Sem tópico: metade das escolhas vem dos pontos fracos.
  if (weak.length) for (const c of pool) { if (out.length >= n / 2) break; const it = make(c); if (it && weak.includes(it.topic)) out.push(it); }
  for (const c of pool) {
    if (out.length >= n) break;
    if (out.some(x => x.card.id === c.id)) continue;
    const it = make(c, topic);
    if (it) out.push(it);
  }
  return shuffled(out);
}

// ---------- Dados ----------
function gramData() {
  progress.practice = progress.practice || {scenes: {}, pron: {}};
  return progress.practice.gram || (progress.practice.gram = {topics: {}});
}
function sanitizeGram(src) {
  const out = {topics: {}};
  if (!src || typeof src.topics !== "object") return out;
  for (const [id, s] of Object.entries(src.topics)) {
    if (!/^[a-z][a-z0-9]{1,19}$/.test(id) || !s) continue;
    const n = Math.max(0, Math.round(Number(s.n) || 0)), ok = Math.min(n, Math.max(0, Math.round(Number(s.ok) || 0)));
    const r = typeof s.r === "string" && /^[01]*$/.test(s.r) ? s.r.slice(-GRAM_RECENT_KEEP) : "";
    // h = ajuda nas últimas respostas da aula (s sozinho, 1/2 com pista, m vendo o modelo; gramatica-correcao.js).
    const hl = typeof s.h === "string" && /^[s12m]*$/.test(s.h) ? s.h.slice(-20) : "";
    if (n) out.topics[id] = Object.assign({ok, n, at: Number(s.at) || 0}, r ? {r} : {}, hl ? {h: hl} : {});
  }
  const tries = motorHistory(src.tries);
  if (tries.length) out.tries = tries;
  // Seus erros já reescritos certo (gramatica-erros.js): chave curta → quantas vezes.
  if (src.fixed && typeof src.fixed === "object") for (const [k, f] of Object.entries(src.fixed)) {
    const n = Math.max(0, Math.round(Number(f && f.n) || 0));
    if (/^[a-z0-9]{1,12}$/.test(k) && n) (out.fixed || (out.fixed = {}))[k] = {n, at: Number(f.at) || 0};
  }
  return sanitizeTrilha(src, out);
}
/* Diagnóstico pelo que é recente: além dos totais, cada tópico guarda as últimas respostas (r = "0101…",
   mais nova no fim). O acerto que vale para pontos fracos é o das últimas 10; assim melhora e recaída aparecem logo. */
const GRAM_RECENT = 10, GRAM_RECENT_KEEP = 20;
/* Contadores só crescem: vale o registro com mais respostas. */
function mergeGram(local, incoming) {
  const out = sanitizeGram(local);
  const inc = sanitizeGram(incoming);
  const tries = motorHistory([...(out.tries || []), ...(inc.tries || [])]);
  if (tries.length) out.tries = tries;
  mergeTrilha(local, incoming, out);
  for (const [id, s] of Object.entries(inc.topics)) if (!out.topics[id] || s.n > out.topics[id].n) out.topics[id] = s;
  for (const [k, f] of Object.entries(inc.fixed || {})) if (!(out.fixed || {})[k] || f.n > out.fixed[k].n) (out.fixed || (out.fixed = {}))[k] = f;
  return out;
}
function gramRecord(topics, ok) {
  const d = gramData();
  for (const id of new Set(topics)) {
    const s = d.topics[id] || {ok: 0, n: 0, at: 0};
    d.topics[id] = Object.assign({}, s, {ok: s.ok + (ok ? 1 : 0), n: s.n + 1, at: Date.now(), r: ((s.r || "") + (ok ? "1" : "0")).slice(-GRAM_RECENT_KEEP)});
  }
}
/* pct = acerto recente (últimas 10) quando já há 5 respostas recentes; senão, o total. all = acerto de sempre.
   trend: "up"/"down" quando o recente se afasta 15 pontos ou mais do total (com 10+ respostas). */
function gramStat(id) {
  const s = gramData().topics[id];
  if (!s || !s.n) return null;
  const all = s.ok / s.n, last = (s.r || "").slice(-GRAM_RECENT);
  const recent = last.length >= 5 ? [...last].filter(x => x === "1").length / last.length : null;
  const pct = recent == null ? all : recent;
  const trend = recent != null && s.n >= 10 ? (recent - all >= .15 ? "up" : all - recent >= .15 ? "down" : null) : null;
  return {pct, all, recent, recentN: last.length, n: s.n, trend};
}
function gramStatText(s) {
  if (!s) return "";
  const base = s.recent != null && s.n > s.recentN ? Math.round(s.recent * 100) + "% nas últimas " + s.recentN + " (" + Math.round(s.all * 100) + "% de " + s.n + ")"
    : Math.round(s.pct * 100) + "% de " + s.n;
  return base + (s.trend === "up" ? " · melhorando" : s.trend === "down" ? " · piorou" : "");
}
/* Pontos fracos: acerto recente abaixo de 80% com pelo menos 5 respostas nos exercícios. */
function gramWeakTopics() {
  const out = [];
  for (const t of GRAMMAR_BY_ID.values()) {
    const s = gramStat(t.id);
    if (s && s.n >= 5 && s.pct < .8) out.push({id: t.id, title: t.title, pct: s.pct, n: s.n, trend: s.trend});
  }
  return out.sort((a, b) => a.pct - b.pct).slice(0, 3);
}

// ---------- Tela ----------
function startExercise(kind, topic) {
  exBegin(kind, topic, exItems(kind, topic), ({build: "Montar a frase", type: "Completar digitando", transform: "Transforme"}[kind] || "Escolha a forma certa") +(topic ? ": " + GRAMMAR_BY_ID.get(topic).title : ""));
}
/* “5 minutos”: escolha e montagem misturadas, só dos tópicos de “Agora” (pontos fracos primeiro). */
function startGramQuick() {
  exBegin("mix", null, gramQuickItems(), "5 minutos");
}
function exBegin(kind, topic, items, label, min = 3) {
  if (items.length < min) { setStatus("Ainda não há frases suficientes para este exercício no seu nível.", "error"); return; }
  trilha.mix = false;
  Object.assign(ex, {kind, topic, items, i: 0, score: 0, answered: false, picked: [], label});
  stopAudio();
  $("grammarList").hidden = true;
  $("grammarTrain").hidden = true;
  $("grammarDetail").hidden = false;
  renderExercise();
  window.scrollTo({top: 0});
}
function exHeader() {
  return [h("button", {class: "quiet small", type: "button", onclick: exClose}, "← Voltar"), h("h2", {text: ex.label}),
    h("p", {class: "counter", text: "Pergunta " + (ex.i + 1) + " de " + ex.items.length + " · acertos: " + ex.score})];
}
function exClose() { stopAudio(); if (trilha.mix && ex.kind) trilhaTempo(true); trilha.mix = false; ex.kind = null; if (ex.topic) renderGrammarTopic(ex.topic); else renderGrammar(); }
function exSituation(card) {
  const {text} = splitSituation(card.situacao);
  return h("div", {class: "ex-situation"}, h("p", {text}), h("p", {class: "muted small-text", text: card.traducao}));
}
function renderExercise() {
  const item = ex.items[ex.i];
  ex.answered = false;
  if (item.kind === "type") { renderTypeItem(item); return; }
  if (item.kind === "fix") { renderFixItem(item); return; }
  if (item.kind === "transform") { renderTransformItem(item); return; }
  if (item.kind === "build") {
    ex.picked = [];
    const answer = h("div", {class: "ex-answer", id: "exAnswer"}), bank = h("div", {class: "ex-bank", id: "exBank"});
    fill($("grammarDetail"), ...exHeader(), exSituation(item.card),
      h("p", {class: "muted small-text", text: "Toque nas palavras na ordem certa (ou digite o número). Toque numa palavra da resposta para devolvê-la."}),
      answer, bank,
      h("div", {class: "row"}, h("button", {class: "primary", type: "button", id: "exCheck", disabled: true, onclick: checkBuild}, "Conferir", h("kbd", null, "Enter")),
        h("button", {class: "quiet", type: "button", onclick: () => { ex.picked = []; drawBuild(); }}, "Limpar"),
        h("button", {class: "quiet", type: "button", onclick: () => { if (ex.answered) return; ex.picked = []; exGrade(false); }}, "Não sei")),
      h("div", {id: "exFeedback", class: "pron-feedback"}));
    drawBuild();
  } else {
    const options = shuffled([["right", item.blank ? item.blank.right : item.correct], ["wrong", item.blank ? item.blank.wrong : item.wrong]]);
    const prompt = item.blank
      ? h("p", {class: "ex-cloze", lang: "de"}, ...item.tokens.map((x, k) => k === item.blank.index ? h("span", {class: "ex-gap", text: "___" + (x.match(/[.,!?…]+$/) || [""])[0]}) : x).flatMap((x, k) => k ? [" ", x] : [x]))
      : h("p", {class: "muted", text: "Qual destas frases está certa?"});
    fill($("grammarDetail"), ...exHeader(), exSituation(item.card), prompt,
      h("div", {class: "pron-options ex-options" + (item.blank ? "" : " ex-sentences")}, ...options.map(([side, text], k) => h("button", {class: "pron-option", type: "button", dataset: {side},
        onclick: () => answerForm(side)}, h("kbd", null, String(k + 1)), h("b", {lang: "de", text: item.blank ? exCore(text) : text})))),
      h("div", {id: "exFeedback", class: "pron-feedback"}));
  }
}
/* Campo de uma linha com Enter para conferir; depois de conferir sai do foco, para Espaço/Enter irem à próxima. */
function exInput(attrs, check) {
  const input = h("input", {id: "exInput", type: "text", autocomplete: "off", autocapitalize: "off", spellcheck: "false", lang: "de", ...attrs});
  input.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); check(); } });
  return input;
}
function renderTypeItem(item) {
  const input = exInput({class: "ex-type-input", "aria-label": "Palavra que falta", size: Math.max(3, item.word.length - item.prefix.length + 1)}, checkType);
  const end = (item.tokens[item.blank.index].match(/[.,!?…]+$/) || [""])[0];
  const gap = h("span", {class: "ex-type-gap"}, item.prefix ? h("span", {class: "ex-type-prefix", text: item.prefix}) : null, input, end);
  fill($("grammarDetail"), ...exHeader(), exSituation(item.card),
    h("p", {class: "ex-cloze", lang: "de"}, ...item.tokens.map((x, k) => k === item.blank.index ? gap : x).flatMap((x, k) => k ? [" ", x] : [x])),
    umlautRow(input),
    h("div", {class: "row"}, h("button", {class: "primary", type: "button", onclick: checkType}, "Conferir", h("kbd", null, "Enter")),
      h("button", {class: "quiet", type: "button", onclick: () => { if (ex.answered) return; input.readOnly = true; exGrade(false); }}, "Não sei")),
    h("div", {id: "exFeedback", class: "pron-feedback"}));
  input.focus();
}
function checkType() {
  const item = ex.items[ex.i], input = $("exInput");
  if (ex.answered || !input || !input.value.trim()) return;
  let typed = input.value.trim().replace(/[.,!?…]+$/, "");
  if (item.prefix && !typed.toLowerCase().startsWith(item.prefix.toLowerCase())) typed = item.prefix + typed;
  input.readOnly = true;
  input.blur();
  exGrade(typed.toLowerCase() === item.word.toLowerCase(), typed);
}
function drawBuild() {
  const item = ex.items[ex.i];
  fill($("exAnswer"), ...(ex.picked.length ? ex.picked.map((b, k) => h("button", {class: "chip ex-chip", type: "button", lang: "de", onclick: () => { if (ex.answered) return; ex.picked.splice(k, 1); drawBuild(); }}, item.bank[b].w))
    : [h("span", {class: "muted small-text", text: "Sua frase aparece aqui."})]), item.punct ? h("span", {class: "ex-punct", text: item.punct}) : null);
  fill($("exBank"), ...item.bank.map((x, b) => ex.picked.includes(b) ? h("span", {class: "chip ex-chip used", text: x.w}) : h("button", {class: "chip ex-chip", type: "button", lang: "de",
    onclick: () => { if (ex.answered) return; ex.picked.push(b); drawBuild(); }}, h("small", {text: String(b + 1)}), x.w)));
  $("exCheck").disabled = ex.picked.length !== item.bank.length || ex.answered;
}
function checkBuild() {
  const item = ex.items[ex.i];
  if (ex.answered || ex.picked.length !== item.bank.length) return;
  const mine = ex.picked.map(b => item.bank[b].w).join(" "), right = item.words.join(" ");
  exGrade(mine === right, mine);
}
function answerForm(side) {
  if (ex.answered) return;
  all(".ex-options .pron-option").forEach(b => { b.disabled = true; b.classList.add(b.dataset.side === "right" ? "right" : b.dataset.side === side ? "wrong" : "dim"); });
  exGrade(side === "right");
}
function exGrade(ok, mine) {
  const item = ex.items[ex.i];
  ex.answered = true;
  if (ok) ex.score++;
  const topics = item.kind === "build" ? (ex.topic ? [ex.topic] : item.topics) : item.kind === "fix" ? item.topics : [item.topic];
  gramRecord(topics, ok);
  if(topics?.[0])profRecord("exercicio",topics[0],3,!!ok);
  saveProgress();
  if (item.card && item.kind !== "transform") speakCard(item.card);
  const t = GRAMMAR_BY_ID.get(item.kind === "build" || item.kind === "fix" ? topics[0] : item.topic);
  const allowOwn = ["build", "fix", "transform"].includes(item.kind) && !ok && mine;
  fill($("exFeedback"),
    h("p", {class: ok ? "fb-ok" : "fb-bad", text: ok ? "Isso!" : item.kind === "build" ? "A frase é:" : item.kind === "fix" ? "A frase corrigida:" : "A certa é:"}),
    typeof gfFeedback === "function" ? gfFeedback(item, ok, mine) : null,
    !ok ? h("p", {class: "ex-right", lang: "de", text: item.correct || item.card.frase}) : null,
    item.kind === "form" && !ok ? h("p", {class: "small-text"}, h("s", {lang: "de", text: item.wrong})) : null,
    ["type", "fix", "transform"].includes(item.kind) && !ok && mine ? h("p", {class: "small-text"}, "Você escreveu ", h("s", {lang: "de", text: mine})) : null,
    item.kind === "fix" && item.explicacao ? h("p", {class: "small-text", text: item.explicacao}) : null,
    t ? h("p", {class: "muted small-text"}, t.short + " ", h("button", {class: "quiet small", type: "button", onclick: () => openGrammarDialog(t.id)}, iconText("book", t.title, 15))) : null,
    h("div", {class: "row center"},
      allowOwn ? h("button", {class: "small", type: "button", onclick: e => { e.currentTarget.remove(); ex.score++; gramRecord(topics, true); if(topics?.[0])profRecord("exercicio",topics[0],3,true); gramUndoMiss(topics); if (item.kind === "fix") gramMarkFixed(item.key); saveProgress(); }}, item.kind === "build" ? "A minha ordem também está certa" : "A minha versão também está certa") : null,
      h("button", {class: "primary", type: "button", onclick: nextExercise}, ex.i + 1 < ex.items.length ? "Próxima" : "Ver resultado", h("kbd", null, "Espaço"))));
  if (item.kind === "build") drawBuild();
}
/* “A minha ordem também está certa”: desfaz o erro contado (o acerto já foi somado). */
function gramUndoMiss(topics) {
  const d = gramData();
  for (const id of new Set(topics)) {
    const s = d.topics[id];
    if (s && s.n > 0) { s.n--; s.ok = Math.min(s.ok, s.n); }
    // Tira o “0” que ficou antes do acerto recém-somado.
    if (s && s.r && s.r.endsWith("01")) s.r = s.r.slice(0, -2) + "1";
  }
}
function nextExercise() {
  if (!ex.answered) return;
  ex.i++;
  if (trilha.mix) trilhaTempo(ex.i >= ex.items.length);
  if (ex.i < ex.items.length) { renderExercise(); return; }
  progress.days[dateKey()] = Number(progress.days[dateKey()] || 0) + 1;
  saveProgress();
  const pct = ex.score / ex.items.length, kind = ex.kind, topic = ex.topic;
  // Revisão que abre a etapa de gramática: o próximo passo é a aula nova.
  const seg = trilha.mix ? trilhaPlano().next : null;
  fill($("grammarDetail"), h("button", {class: "quiet small", type: "button", onclick: exClose}, "← Voltar"),
    h("div", {class: "summary"}, h("div", {class: "summary-icon"}, icon("check", 30)), h("h2", {text: ex.score + " de " + ex.items.length + " acertos"}),
      h("p", {class: "muted", text: pct >= .9 ? "Muito bem! Esse ponto já está firme." : pct >= .6 ? "Bom caminho. Repita daqui a pouco para fixar." : "Leia a nota de gramática e tente de novo: o erro de hoje é o acerto de amanhã."}),
      h("div", {class: "row center"}, seg ? h("button", {class: "primary", type: "button", onclick: () => trilhaAula(seg)}, "Próxima aula: " + GRAMMAR_BY_ID.get(seg).title) : null,
        h("button", {class: seg ? "" : "primary", type: "button", onclick: () => trilha.mix ? trilhaRevisao() || exClose() : kind === "mix" ? startGramQuick() : kind === "fix" ? startGramFix(topic) : startExercise(kind, topic)}, "De novo"),
        ["mix", "fix", "type", "transform"].includes(kind) ? null : h("button", {type: "button", onclick: () => startExercise(kind === "build" ? "form" : "build", topic && (kind === "build" ? EX_FORM_TOPICS : EX_ORDER_TOPICS).includes(topic) ? topic : null)}, kind === "build" ? "Escolha a forma certa" : "Montar a frase"),
        h("button", {class: "quiet", type: "button", onclick: exClose}, "Voltar"))));
  ex.kind = null;
}
function exKey(e) {
  if (!ex.kind || $("grammarDetail").hidden) return false;
  const item = ex.items[ex.i];
  if ((e.code === "Space" || e.key === "Enter") && ex.answered) { e.preventDefault(); nextExercise(); return true; }
  if (item.kind === "form" && (e.key === "1" || e.key === "2")) { e.preventDefault(); const b = all(".ex-options .pron-option")[Number(e.key) - 1]; if (b) answerForm(b.dataset.side); return true; }
  if (item.kind === "build" && !ex.answered) {
    if (e.key === "Enter") { e.preventDefault(); checkBuild(); return true; }
    if (e.key === "Backspace") { e.preventDefault(); ex.picked.pop(); drawBuild(); return true; }
    const n = Number(e.key);
    if (n >= 1 && n <= 9 && n <= item.bank.length && !ex.picked.includes(n - 1)) { e.preventDefault(); ex.picked.push(n - 1); drawBuild(); return true; }
  }
  if (e.key === "Escape") { e.preventDefault(); exClose(); return true; }
  return false;
}
/* Topo da tela Gramática: a Aula de hoje (gramatica-aula.js). */
function renderGrammarTrain(infos) {
  const box = $("grammarTrain");
  if (box) aulaHero(box, infos);
}
/* ---------- Tela inicial da Gramática (24/10/2026): “Agora”, “Em seguida” e as famílias recolhidas ----------
   Capítulo do Nicos Weg (índice global: A1 1–18, A2 = 19 + cap.) em que cada tópico entra. É aproximado: alguns aparecem aos
   poucos desde o começo; vale o capítulo em que a armadilha aparece (a inversão do v2 no cap. 7, o Präteritum de haben no 8). */
const GRAM_CHAPTER = {genero: 1, falsos: 1, sie: 2, konnektoren: 3, negacao: 5, akkusativ: 5, possessiv: 6, v2: 7, trennbar: 7,
  modal: 8, praeteritum: 8, dativ: 9, praep: 10, wfragen: 10, komparativ: 11, perfekt: 13, adjektiv: 14, imperativ: 16, konjunktiv: 18,
  nebensatz: 19, indirekt: 19, doppelkonj: 19, daworter: 22, reflexiv: 24, deshalb: 25, relativ: 27, alswenn: 30, zweiobjekt: 34,
  genitiv: 35, passiv: 37, umzu: 37,
  // B1: não há curso; 38–40 vêm depois do fim do Nicos Weg A2 (o “capítulo” passa a ser o nível aberto, ver gramCurrentChapter).
  obwohl: 38, temporal: 38, zuinf: 38, futur: 38, plusquam: 39, ndekl: 39, lassen: 39, konj2verg: 40, passiv2: 40, indem: 40,
  // B2: 41–43, depois do B1.
  // Tópicos A1 novos (26/10/2026).
  // Tópicos A2 novos (26/10/2026).
  // Tópicos B1 novos (26/10/2026).
  konj2irreal: 38, praetall: 38, werden3: 39, ohnezu: 39, adjsubst: 40,
  zeitpraep: 20, partikeln: 21, demonstr: 23, verbpaare: 24, wortbildung: 26,
  praesens: 1, janeindoch: 2, vokalwechsel: 3, man: 4, plural: 5, uhrzeit: 8, praepakk: 10, praepdat: 10, richtung: 10, perspron: 15,
  konnektb2: 41, genpraep: 41, vermutung: 41, konj1: 42, passivers: 42, fvg: 42, partizip: 43, nominal: 43};
const GRAM_B1_BASE = 38, GRAM_B2_BASE = 41;
const GRAM_FAMILIES = [
  ["ordem", "Ordem das palavras", ["v2", "trennbar", "modal", "negacao", "konnektoren", "nebensatz", "indirekt", "deshalb", "relativ", "umzu", "doppelkonj", "obwohl", "temporal", "zuinf", "indem", "konnektb2", "partizip"]],
  ["verbo", "Verbo e tempo", ["praeteritum", "perfekt", "imperativ", "konjunktiv", "reflexiv", "alswenn", "passiv", "futur", "plusquam", "lassen", "konj2verg", "passiv2", "konj1", "vermutung", "passivers"]],
  ["caso", "Casos e artigos", ["genero", "akkusativ", "possessiv", "dativ", "praep", "adjektiv", "daworter", "zweiobjekt", "genitiv", "ndekl", "genpraep"]],
  ["palavras", "Palavras e tratamento", ["sie", "falsos", "wfragen", "komparativ", "fvg", "nominal"]]];
// Estados simples (26/10/2026): “Em contato” e “Firmando” viraram “Treinando”.
const GRAM_STATES = {novo: "Novo", contato: "Treinando", firmando: "Treinando", firme: "Firme", revisar: "Revisar"};
function gramCurrentChapter() {
  const n = Number(settings.nwChapter), cur = Number.isFinite(n) ? n : 7;
  // Com o B1 aberto (60% do A2 dominado), os tópicos do B1 (38–40) passam a ser “o seu capítulo”.
  const open = typeof unlockedLevels === "function" ? unlockedLevels() : new Set();
  return open.has("B2") ? Math.max(cur, 43) : open.has("B1") ? Math.max(cur, 40) : cur;
}
/* Estado de um tópico pelo que é do seu nível (nunca pelo catálogo inteiro): frases liberadas que você já estudou
   e o acerto recente nos exercícios. “Ainda não visto” é um fato, não um fracasso. */
function gramTopicState(learned, total, s) {
  const share = total ? learned / total : 0, ex5 = !!(s && s.n >= 5);
  if (ex5 && (s.pct < .8 || s.trend === "down")) return "revisar";
  if ((ex5 && s.pct >= .9 && share >= .3) || (learned >= 5 && share >= .8)) return "firme";
  if (share >= .3 || ex5) return "firmando";
  if (learned || (s && s.n)) return "contato";
  return "novo";
}
function gramInfos() {
  const errs = typeof gramErrorsByTopic === "function" ? gramErrorsByTopic() : new Map(), lv = gramLevels();
  return [...GRAMMAR_BY_ID.values()].map(t => {
    const scope = gramWindow(topicCards(t.id).filter(c => !isMine(c) && !isHiddenCard(c) && !isMenschenOnly(c)), 1, lv);
    const learned = scope.filter(studied).length, stat = gramStat(t.id), due = gramReviewDue(t.id);
    let state = gramTopicState(learned, scope.length, stat);
    if (due && (state === "firme" || state === "firmando")) state = "revisar";
    return {t, scope, learned, stat, ch: GRAM_CHAPTER[t.id] ?? 0, state, due, errs: errs.get(t.id) || 0};
  });
}
/* Revisão espaçada por tópico (não por frase): depois de N acertos seguidos nos exercícios, o tópico volta em
   1, 2, 4, 7, 14 ou 30 dias. Vencido, ele vira “Revisar” e entra em “Agora” e no “5 minutos” (com frases variadas do exPool).
   Devolve há quantos dias foi o último exercício, ou 0 se ainda não venceu. */
const GRAM_REVIEW_DAYS = [1, 2, 4, 7, 14, 30];
function gramReviewDue(id, now = Date.now()) {
  const s = gramData().topics[id];
  if (!s || s.n < 5 || !s.at) return 0;
  const streak = ((s.r || "").match(/1*$/) || [""])[0].length, wait = GRAM_REVIEW_DAYS[Math.min(streak, GRAM_REVIEW_DAYS.length - 1)];
  const days = Math.floor((now - s.at) / 864e5);
  return days >= wait ? days : 0;
}
/* Agora: até 2 pontos fracos + o que o seu capítulo e o anterior trazem (até 4). Em seguida: os 3 capítulos seguintes. */
function gramZones(infos, cur) {
  const now = infos.filter(x => x.state === "revisar").sort((a, b) => a.stat.pct - b.stat.pct).slice(0, 2);
  // Depois dos pontos fracos, os tópicos em que você errou nesta semana (na Conversa ou na Escrita).
  for (const x of infos.filter(y => y.errs && !now.includes(y)).sort((a, b) => b.errs - a.errs)) { if (now.length >= 3) break; now.push(x); }
  const open = infos.filter(x => x.ch <= cur && !now.includes(x) && x.state !== "firme").sort((a, b) => b.ch - a.ch);
  for (const x of open) {
    if (now.length >= 4 || (x.ch < cur - 1 && now.length >= 2)) break;
    now.push(x);
  }
  const next = infos.filter(x => x.ch > cur && x.ch <= cur + 3).sort((a, b) => a.ch - b.ch).slice(0, 4);
  return {now, next};
}
function gramChapterText(ch) {
  if (ch >= GRAM_B2_BASE) return "B2";
  if (ch >= GRAM_B1_BASE) return "B1";
  const a2 = ch >= NW_A2_BASE, n = a2 ? ch - NW_A2_BASE : ch;
  return (n ? "cap. " + n + " do " : "início do ") + (a2 ? "A2" : "A1");
}
function gramCountText(x) {
  return x.scope.length ? x.learned + " de " + x.scope.length + " no seu nível" : "chega no " + gramChapterText(x.ch);
}
function gramBadge(state) {
  return h("span", {class: "gram-state s-" + state, text: GRAM_STATES[state]});
}
/* Uma frase curta do seu nível para o cartão: de preferência uma em que a regra aparece com certeza (a regra do “Escolha a
   forma certa” consegue estragá-la) e que você já estudou. A detecção de tópico sozinha às vezes erra (wiederholen não é separável). */
function gramExample(x) {
  const short = x.scope.filter(c => c.frase && !/\n/.test(c.frase) && c.frase.split(/\s+/).length <= 8);
  const sure = EX_FORM_TOPICS.includes(x.t.id) ? short.filter(c => formItem(c, x.t.id)) : [];
  const pick = sure.find(studied) || sure[0] || short.find(studied) || short[0];
  return pick ? h("p", {class: "gram-ex", lang: "de", text: pick.frase}) : null;
}
function gramWhy(x, cur) {
  if (x.errs) return x.errs + (x.errs === 1 ? " erro seu" : " erros seus") + " nesta semana";
  if (x.state === "revisar" && x.due && x.stat.pct >= .8) return "Hora de revisar: o último treino foi há " + x.due + (x.due === 1 ? " dia" : " dias");
  if (x.state === "revisar") return Math.round(x.stat.pct * 100) + "% nas últimas " + x.stat.recentN + " respostas";
  if (x.ch === cur) return "Do seu capítulo";
  return null;
}
function gramNowCard(x, cur) {
  const bar = h("span"), why = gramWhy(x, cur);
  setWidth(bar, x.scope.length ? x.learned / x.scope.length * 100 : 0);
  return h("button", {class: "gram-now" + (x.state === "revisar" || x.errs ? " weak" : ""), type: "button", dataset: {topic: x.t.id}, onclick: () => renderGrammarTopic(x.t.id)},
    h("span", {class: "gram-top"}, h("b", {text: x.t.title}), gramBadge(x.state)),
    why ? h("span", {class: "gram-why", text: why}) : null,
    gramExample(x),
    h("span", {class: "muted small-text gram-short", text: x.t.short}),
    h("span", {class: "gram-foot"}, x.learned ? h("span", {class: "track"}, bar) : null, h("span",{class: "small-text muted", text: gramCountText(x)})));
}
function gramNextCard(x) {
  return h("button", {class: "gram-next", type: "button", dataset: {topic: x.t.id}, onclick: () => renderGrammarTopic(x.t.id)},
    h("span", {class: "gram-when", text: gramChapterText(x.ch)}), h("b", {text: x.t.title}), h("span", {class: "muted small-text", text: x.t.short}));
}
function gramRow(x, cur) {
  const later = x.ch > cur && !x.learned && !x.stat;
  return h("button", {class: "gram-row" + (later ? " later" : ""), type: "button", dataset: {topic: x.t.id}, onclick: () => renderGrammarTopic(x.t.id)},
    h("span", {class: "gram-row-main"}, h("b", {text: x.t.title}), h("span", {class: "muted small-text", text: (later ? "chega no " + gramChapterText(x.ch) : gramCountText(x)) + (x.errs ? " · " + x.errs + (x.errs === 1 ? " erro seu" : " erros seus") : "")})),
    later ? null : gramBadge(x.state));
}
function gramFamilyNote(list) {
  const firm = list.filter(x => x.state === "firme").length, rev = list.filter(x => x.state === "revisar").length;
  const parts = [firm ? firm + (firm === 1 ? " firme" : " firmes") : "", rev ? rev + " para revisar" : ""].filter(Boolean);
  return parts.length ? parts.join(" · ") : list.length + " tópicos";
}
/* Lista de todos os tópicos, abertos e agrupados pelo que você quer fazer (gramatica-aula.js). */
function renderGrammarHome(box, infos) { gramGoalsList(box, infos); }
const gram = {familiesOpen: null};
/* Linha de estado no topo do tópico aberto. */
function gramInfoLine(id) {
  const x = gramInfos().find(y => y.t.id === id);
  if (!x) return null;
  return h("p", {class: "gram-info"}, gramBadge(x.state), h("span", {class: "muted small-text", text: x.learned ? "Você já estudou " + x.learned + " de " + x.scope.length + " frases com esta regra" : ""}), x.stat ? h("span", {class: "muted small-text", text: "Exercícios: " + gramStatText(x.stat)}) : null);
}
/* Itens do “5 minutos”: por rodada, de cada tópico de “Agora”, uma escolha (se o tópico tem regra) e uma montagem
   (se é de ordem das palavras); completa com exercícios gerais do seu nível. Nunca repete a frase na mesma sessão. */
function gramQuickItems(n = 8) {
  const topics = gramZones(gramInfos(), gramCurrentChapter()).now.map(x => x.t.id), out = [], used = new Set();
  // Primeiro, até 2 frases suas (do último mês) ainda não reescritas.
  const mine = typeof gramMyErrors === "function" ? gramMyErrors().filter(x => !gramFixed(x.key) && Date.now() - x.at < 30 * 864e5).slice(0, 2).map(fixItem) : [];
  n -= mine.length;
  const add = it => {
    if (!it || used.has(it.card.id) || out.length >= n) return false;
    used.add(it.card.id);
    // Lacuna de uma palavra: você escreve em vez de escolher.
    out.push((it.kind === "form" && it.blank && typeItem(it.card, it.topic)) || it);
    return true;
  };
  const pools = new Map(topics.map(id => [id, exPool(id)]));
  for (const id of topics.filter(x => x === "v2" || x === "nebensatz")) for (const c of exPool(null)) { if (!used.has(c.id) && add(transformItem(c, id))) break; }
  for (let round = 0; round < 3 && out.length < n; round++) {
    for (const id of topics) {
      const pool = pools.get(id);
      if (EX_FORM_TOPICS.includes(id)) for (const c of pool) { if (!used.has(c.id) && add(formItem(c, id))) break; }
      if (EX_ORDER_TOPICS.includes(id)) for (const c of pool) {
        if (used.has(c.id)) continue;
        const it = buildItem(c);
        if (it) { it.topics = [id]; if (add(it)) break; }
      }
    }
  }
  for (const it of [...exItems("form", null, n), ...exItems("build", null, n)]) add(it);
  return [...mine, ...shuffled(out)];
}
function renderGrammarTables() {
  stopAudio();
  $("grammarList").hidden = true;
  $("grammarTrain").hidden = true;
  $("grammarDetail").hidden = false;
  // Tabelas vivas: tocar numa forma mostra uma frase do seu nível com ela; as formas que você já errou ficam em âmbar.
  const pool = exPool(null), errForms = gramTableErrForms();
  const table = tb => {
    const out = h("div", {class: "gram-table-ex", "aria-live": "polite"});
    const cell = x => {
      if (!gramTableClickable(x)) return h("td", {text: x, lang: "de"});
      const err = errForms.has(x.toLocaleLowerCase("de"));
      return h("td", {lang: "de", class: err ? "err" : ""}, h("button", {class: "gram-cell", type: "button", title: err ? "Você já errou esta forma" : "Ver um exemplo",
        onclick: e => { all(".gram-cell.on").forEach(b => b.classList.remove("on")); e.currentTarget.classList.add("on"); fill(out, gramTableExample(x, pool)); }}, x));
    };
    return h("div", {class: "gram-table-wrap"}, h("h3", {text: tb.title}), tb.note ? h("p", {class: "muted small-text", text: tb.note}) : null,
      h("div", {class: "gram-table-scroll"}, h("table", {class: "gram-table"}, h("thead", null, h("tr", null, ...tb.head.map(x => h("th", {text: x})))),
        h("tbody", null, ...tb.rows.map(r => h("tr", null, ...r.map((x, k) => !k ? h("th", {text: x}) : tb.head[k] === "Tradução" ? h("td", {text: x}) : cell(x))))))), out);
  };
  fill($("grammarDetail"), h("button", {class: "quiet small", type: "button", onclick: renderGrammar}, "← Todos os tópicos"),
    h("h2", {text: "Tabelas de consulta"}),
    h("p", {class: "muted small-text", text: "Toque numa forma para ver uma frase do seu nível com ela." + (errForms.size ? " Em âmbar: formas que você já errou na Conversa ou na Escrita." : "")}),
    ...GRAM_TABLES.map(table));
  window.scrollTo({top: 0});
}
/* Forma de verdade (uma ou duas palavras, sem “-en” nem listas): dá para procurar nas frases. */
function gramTableClickable(x) { return /^\p{L}+( \p{L}+)?$/u.test(x) && x.length > 1; }
function gramTableErrForms() {
  const out = new Set();
  if (typeof gramMyErrors !== "function") return out;
  for (const e of gramMyErrors()) {
    const a = gramErrTok(e.errado).map(w => w.toLocaleLowerCase("de")), b = gramErrTok(e.certo).map(w => w.toLocaleLowerCase("de"));
    for (const w of gramMinus(b, a)) out.add(w);
  }
  return out;
}
function gramTableExample(x, pool) {
  // x só tem letras e espaço (gramTableClickable), então entra direto na expressão.
  const re = new RegExp("(^|[^\\p{L}])" + x + "(?=[^\\p{L}]|$)", "iu");
  const hits = pool.filter(c => c.frase && !/\n/.test(c.frase) && re.test(c.frase));
  const c = hits.find(studied) || hits.find(c => c.frase.length <= 60) || hits[0];
  if (!c) return [h("p", {class: "muted small-text", text: "Ainda não há frase do seu nível com “" + x + "”."})];
  const m = re.exec(c.frase), at = m.index + m[1].length;
  return [h("p", {class: "gram-table-de", lang: "de"}, c.frase.slice(0, at), h("mark", {text: c.frase.slice(at, at + x.length)}), c.frase.slice(at + x.length)),
    h("p", {class: "muted small-text", text: c.traducao})];
}
