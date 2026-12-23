/* Revisor da IA (23/12/2026, Claude). A IA aponta o erro; aqui o app decide se ele aparece e explica a regra.
   1) revFiltro: por regra, barra o que não é erro dele (gaguejo, palavra inventada pela IA, correção que é alemão errado).
   2) revMensagens/revLe: segunda análise da IA, que só confere a correção proposta (na dúvida, não mostra).
   3) revExplica: a explicação sai de regra escrita aqui, com as palavras dele; sem regra, vale a da IA.
   Usado pela página (script clássico) e pelo processo principal (module.exports, no fim). Sem tela e sem estado. */
const REV_PRON = new Set(["ich", "du", "er", "sie", "es", "wir", "ihr", "man"]);
const REV_SUB = new Set(["weil", "dass", "wenn", "ob", "obwohl", "als", "damit", "bevor", "nachdem", "während", "bis", "seit", "seitdem", "falls", "sobald"]);
const REV_WFRAGE = new Set(["wo", "wohin", "woher", "wer", "wen", "wem", "was", "wann", "warum", "wie", "welche", "welcher", "welches", "wieso"]);
const REV_KOORD = new Set(["und", "aber", "oder", "denn", "sondern"]);
const REV_MODAL = /^(kann|kannst|können|könnt|konnte\w*|könnte\w*|muss|musst|müssen|müsst|musste\w*|müsste\w*|will|willst|wollen|wollt|wollte\w*|soll|sollst|sollen|sollt|sollte\w*|darf|darfst|dürfen|dürft|durfte\w*|möchte\w*)$/;
const REV_HABEN = /^(habe|hast|hat|haben|habt|hatte\w*)$/, REV_SEIN = /^(bin|bist|ist|sind|seid|war|warst|waren|wart)$/;
/* Particípios que pedem sein sem dúvida (fahren, laufen etc. com objeto são raros no nível dele). */
const REV_PSEIN = {gegangen: "gehen", gefahren: "fahren", geflogen: "fliegen", gekommen: "kommen", angekommen: "ankommen", mitgekommen: "mitkommen", zurückgekommen: "zurückkommen", gelaufen: "laufen", gereist: "reisen", geblieben: "bleiben",
  gewesen: "sein", geworden: "werden", aufgestanden: "aufstehen", eingeschlafen: "einschlafen", aufgewacht: "aufwachen", passiert: "passieren", gestorben: "sterben", geboren: "geboren werden", umgezogen: "umziehen", ausgegangen: "ausgehen",
  gefallen: "fallen", gerannt: "rennen", gewandert: "wandern", geschwommen: "schwimmen", abgefahren: "abfahren", weggegangen: "weggehen", ausgerutscht: "ausrutschen", gestiegen: "steigen", eingestiegen: "einsteigen", ausgestiegen: "aussteigen"};
const REV_PDAT = new Set(["mit", "nach", "aus", "zu", "von", "bei", "seit", "gegenüber"]), REV_PAKK = new Set(["für", "ohne", "durch", "gegen", "um"]);
const REV_P2 = new Set(["in", "an", "auf", "über", "unter", "vor", "hinter", "neben", "zwischen"]);
const REV_CONTR = {im: ["in", "dem"], am: ["an", "dem"], zum: ["zu", "dem"], zur: ["zu", "der"], vom: ["von", "dem"], beim: ["bei", "dem"], ins: ["in", "das"], ans: ["an", "das"]};
/* Verbos com dativo: raiz das formas → infinitivo. “geben, schenken…” têm pessoa no dativo e coisa no acusativo. */
const REV_VDAT = [[/^(helf|hilf|half|geholfen)/, "helfen"], [/^(gefall|gefäll|gefiel)/, "gefallen"], [/^(gehör)/, "gehören"], [/^(dank|gedankt)/, "danken"], [/^(schmeck|geschmeckt)/, "schmecken"], [/^(pass|gepasst)/, "passen"], [/^(antwort|geantwortet)/, "antworten"], [/^(glaub|geglaubt)/, "glauben"], [/^(folg|gefolgt)/, "folgen"]];
const REV_VPESSOA = [[/^(geb|gib|gab|gegeben)/, "geben"], [/^(schenk|geschenkt)/, "schenken"], [/^(zeig|gezeigt)/, "zeigen"], [/^(sag|gesagt)/, "sagen"], [/^(erklär)/, "erklären"], [/^(erzähl)/, "erzählen"], [/^(bring|gebracht|brachte)/, "bringen"], [/^(schick|geschickt)/, "schicken"], [/^(kauf|gekauft)/, "kaufen"]];
/* Verbo + preposição fixa: [raiz, preposição, nome, caso]. */
const REV_VPREP = [[/^(wart|gewartet)/, "auf", "warten auf (esperar por)", "akk"], [/^(freu|gefreut)/, "auf", "sich freuen auf (algo que vai acontecer)", "akk"], [/^(freu|gefreut)/, "über", "sich freuen über (algo que já existe)", "akk"], [/^(interessier)/, "für", "sich interessieren für", "akk"],
  [/^(denk|gedacht)/, "an", "denken an (pensar em)", "akk"], [/^(erinner)/, "an", "sich erinnern an", "akk"], [/^(sprech|sprich|sprach|gesprochen)/, "über", "sprechen über (falar sobre)", "akk"], [/^(erzähl)/, "über", "erzählen über (contar sobre)", "akk"], [/^(such|gesucht)/, "nach", "suchen nach", "dat"]];
const REV_ART = {nom: {m: "der", f: "die", n: "das", p: "die"}, akk: {m: "den", f: "die", n: "das", p: "die"}, dat: {m: "dem", f: "der", n: "dem", p: "den"}};
const REV_EIN = {nom: {m: "", f: "e", n: "", p: "e"}, akk: {m: "en", f: "e", n: "", p: "e"}, dat: {m: "em", f: "er", n: "em", p: "en"}};
const REV_DIES = {nom: {m: "er", f: "e", n: "es", p: "e"}, akk: {m: "en", f: "e", n: "es", p: "e"}, dat: {m: "em", f: "er", n: "em", p: "en"}};
const REV_GEN = {m: "der", f: "die", n: "das"}, REV_GPT = {m: "masculino", f: "feminino", n: "neutro"};
const REV_DIAS = /^(montag|dienstag|mittwoch|donnerstag|freitag|samstag|sonntag|wochenende|abend|morgen|nachmittag|vormittag)$/;
const REV_MESES = /^(januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|sommer|winter|herbst|frühling)$/;

const revTok = s => (String(s || "").match(/[\p{L}\p{N}]+(?:[:.'’-][\p{L}\p{N}]+)*/gu) || []);
const revLow = s => String(s || "").toLocaleLowerCase("de");
const revBare = s => revTok(s).map(revLow).join(" ");
/* Alinha as duas frases em ordem: lista de trechos trocados {del, ins, a, b} (a, b = onde começam em cada frase). */
function revDiff(said, fixed) {
  const A = revTok(said), B = revTok(fixed), x = A.map(revLow), y = B.map(revLow);
  const dp = Array.from({length: x.length + 1}, () => new Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) dp[i][j] = x[i] === y[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = []; let i = 0, j = 0, cur = null;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) { cur = null; i++; j++; continue; }
    if (!cur) { cur = {del: [], ins: [], a: i, b: j}; out.push(cur); }
    if (j >= y.length || (i < x.length && dp[i + 1][j] >= dp[i][j + 1])) cur.del.push(A[i++]); else cur.ins.push(B[j++]);
  }
  return {A, B, x, y, hunks: out};
}
function revNear(a, b) {
  a = revLow(a); b = revLow(b);
  if (a === b) return true;
  const n = Math.min(a.length, b.length); let k = 0;
  while (k < n && a[k] === b[k]) k++;
  if (k >= 3 || (n <= 4 && k >= 2)) return true;
  const row = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { let p = row[0]; row[0] = i; for (let j = 1; j <= b.length; j++) { const t = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
  return row[b.length] <= (n < 4 ? 1 : Math.ceil(Math.max(a.length, b.length) * .4));
}
/* Palavras pequenas que a correção pode acrescentar sem inventar conteúdo. */
const REV_FUNC = /^(der|die|das|den|dem|des|(k?ein|mein|dein|sein|ihr|unser|eur)(e[nmrs]?)?|euer|es|mich|dich|sich|uns|euch|mir|dir|zu|an|auf|aus|ein|mit|vor|ab|um|in|im|am|bei|beim|von|vom|zum|zur|nach|für|über|seit|bin|bist|ist|sind|seid|habe|hast|hat|haben|habt|alt|geht|dass|wie|als|so|haus|hause|nicht|k?eine?n?|was|wer|wo|wann|warum|welche[mnrs]?|deren|dessen|denen|hätte\w*|wäre\w*|würde\w*|möchte\w*|wird|werden|wurde\w*)$/;
/* Por regra, antes de gastar a segunda análise: "" = pode seguir; senão, o motivo para não mostrar. */
function revFiltro(said, fixed) {
  const a = revTok(said).map(revLow), b = revTok(fixed).map(revLow);
  if (!b.length || a.join(" ") === b.join(" ")) return "igual";
  if (a.filter((w, i) => w !== a[i - 1]).join(" ") === b.join(" ")) return "gaguejo";
  // A correção usa haben com um particípio de sein (ou o contrário nos mais claros).
  const psein = b.find(w => REV_PSEIN[w] && w !== "gefallen");
  if (psein && b.some(w => REV_HABEN.test(w)) && !b.some(w => REV_SEIN.test(w) || /^(wäre|sei)/.test(w))) return "correção errada";
  // Palavra de conteúdo que ele não disse, sem nada parecido no lugar: a IA adivinhou.
  const inv = revDiff(said, fixed).hunks.filter(h => h.ins.some(w => !REV_FUNC.test(revLow(w)) && !a.includes(revLow(w)) && !a.some(x => revNear(x, w))) && !h.del.some(w => !REV_FUNC.test(revLow(w)) && !b.includes(revLow(w))));
  if (inv.length) return "palavra inventada";
  // Outra pessoa no lugar (sie → mich) ou uma frase refeita: isso muda o que ele quis dizer.
  const pes = w => /^(ich|mich|mir)$/.test(w) ? 1 : /^(du|dich|dir)$/.test(w) ? 2 : /^(wir|uns)$/.test(w) ? 4 : w === "euch" ? 5 : /^(er|ihn|ihm|sie|es|ihnen)$/.test(w) ? 3 : 0;
  if (revDiff(said, fixed).hunks.some(h => h.del.length === 1 && h.ins.length === 1 && pes(revLow(h.del[0])) && pes(revLow(h.ins[0])) && pes(revLow(h.del[0])) !== pes(revLow(h.ins[0])))) return "muda o sentido";
  if (a.length >= 5 && a.filter(w => b.some(x => x === w || revNear(x, w))).length < a.length * .6) return "frase refeita";
  return "";
}

// ---------- Segunda análise ----------
const REV_SCHEMA = {type: "object", properties: {analise: {type: "string"}, original_aceitavel: {type: "boolean"}, texto_confuso: {type: "boolean"}, proposta_correta: {type: "boolean"}, vale: {type: "boolean"}},
  required: ["analise", "original_aceitavel", "texto_confuso", "proposta_correta", "vale"]};
function revMensagens({antes = "", said, fixed, escrita = false}) {
  return [{role: "system", content: `You are a strict examiner of German corrections. A learner (Brazilian, A2) ${escrita ? "wrote a sentence" : "said a line in a spoken conversation; the text comes from speech recognition, so it may contain noise"}. Another program proposes a correction. Decide if the learner should see it. Many proposals are wrong, so check carefully.
Reject ("vale": false) when:
- the learner's line is acceptable in everyday ${escrita ? "" : "spoken "}German, also as a short answer, with an ellipsis ("Nein, ich war nicht."), a plural he may have meant, or colloquial ("Und was geht bei dir?"): then nothing is wrong;
- the proposed German is itself wrong, unidiomatic or incomplete (for example "habe ... gegangen", or a remaining word that makes no sense);
- the line is garbled, stuttered or cut off, and the proposal guesses what he meant or adds words or facts he did not say;
- the change is only taste.
Accept ("vale": true) when his line breaks a rule of German or uses a wrong word, and the proposal is correct German and keeps his meaning.
In "analise" (at most 40 words, English) test the original first (verb position, verb form, case and gender, auxiliary, word choice), then the proposal the same way. Then answer.`},
    {role: "user", content: (antes ? "Partner's line before (context only): " + String(antes).slice(0, 400) + "\n" : "") + "Learner: " + said + "\nProposal: " + fixed}];
}
const REV_OPTS = {kind: "verify", temperature: 0, maxTokens: 320, schema: REV_SCHEMA};
/* true = mostrar; false = não mostrar; null = a resposta não veio inteira. */
function revLe(text) {
  try {
    const s = String(text || ""), j = JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1));
    return typeof j.vale === "boolean" ? j.vale && !j.original_aceitavel && j.proposta_correta : null;
  } catch (e) { return null; }
}

// ---------- Explicação por regra ----------
/* Substantivo → {g: m|f|n, pl: bool, base}. A lista é a do treino de artigos; compostas herdam da última parte. */
function revNomes(artigos) {
  const map = new Map(), G = {der: "m", die: "f", das: "n"};
  for (const [art, n, pl] of artigos || []) if (!/\s/.test(n)) {
    const k = revLow(n), p = revLow(pl);
    if (!map.has(k)) map.set(k, {g: G[art], pl: false, base: n, same: p === k});
    if (p && p !== k) for (const f of [p, /[ns]$/.test(p) ? null : p + "n"]) if (f && !map.has(f)) map.set(f, {g: G[art], pl: true, base: n});
  }
  for (const w of ["Patient", "Student", "Herr", "Kollege", "Junge", "Nachbar", "Name"]) { const k = revLow(w), n = {g: "m", pl: null, base: w}; if (!map.has(k)) map.set(k, {...n, pl: false}); map.set(/e$/.test(k) ? k + "n" : k === "herr" ? "herrn" : k === "nachbar" ? "nachbarn" : k + "en", n); }
  const FIM = [[/(ung|heit|keit|schaft|tion|tät)$/, "f"], [/chen$/, "n"], [/in$/, null]];
  return word => {
    const k = revLow(word);
    if (!/^\p{Lu}/u.test(word)) { const e = map.get(k); if (!e) return null; return e; }
    if (map.has(k)) return map.get(k);
    for (let i = 3; i <= k.length - 4; i++) { const e = map.get(k.slice(i)); if (e && k.length - i >= 4) return {...e, base: word}; }
    for (const [re, g] of FIM) if (g && re.test(k) && k.length > 5) return {g, pl: false, base: word};
    return null;
  };
}
const revQ = s => "“" + s + "”";
/* Artigo e família (ein, kein, mein…): raiz + terminação. */
function revArtigo(w) {
  const k = revLow(w), m = /^(k?ein|mein|dein|sein|ihr|unser|euer|eur)(e|en|em|er|es)?$/.exec(k), d = /^(dies|jed|welch)(e|en|em|er|es)$/.exec(k);
  if (/^(der|die|das|den|dem)$/.test(k)) return {tipo: "def", k};
  return m ? {tipo: "ein", stem: m[1], end: m[2] || ""} : d ? {tipo: "dies", stem: d[1], end: d[2]} : null;
}
const revForma = (a, c, g) => a.tipo === "def" ? REV_ART[c][g] : a.stem + (a.tipo === "ein" ? REV_EIN : REV_DIES)[c][g];
function revCasoTxt(D, i, art, nomes) {
  const w = D.B[i], a = revArtigo(w), old = art;
  if (!a) return null;
  let n = i + 1;
  while (n < D.B.length && n < i + 4 && !(/^\p{Lu}/u.test(D.B[n]) && nomes(D.B[n]))) n++;
  const info = n < D.B.length ? nomes(D.B[n]) : null;
  if (!info || !info.g) return null;
  const noun = D.B[n], plural = info.pl === true || (info.same && /^(die|den)$/.test(a.k || "") && info.g !== "f"), g = plural ? "p" : info.g;
  const casos = ["nom", "akk", "dat"].filter(c => revForma(a, c, g) === revLow(w));
  if (!casos.length) return null;
  const prevW = D.y[i - 1] || "", prep = REV_PDAT.has(prevW) || REV_PAKK.has(prevW) || REV_P2.has(prevW) ? prevW : "";
  const nome = plural ? "die " + noun : REV_GEN[info.g] + " " + info.base;
  // Caso pedido: pela preposição, pelo verbo ou pela própria forma.
  let caso = "", porque = "";
  const vp = REV_VPREP.find(([re, p]) => p === prep && D.y.some(v => re.test(v)));
  if (REV_PDAT.has(prep)) { caso = "dat"; porque = `depois de ${revQ(prep)} vem sempre o dativo`; }
  else if (REV_PAKK.has(prep)) { caso = "akk"; porque = `depois de ${revQ(prep)} vem sempre o acusativo`; }
  else if (vp && casos.includes("akk")) { caso = "akk"; porque = `${vp[2]} pede acusativo`; }
  else if (REV_P2.has(prep) && casos.length === 1 && casos[0] === "dat") { caso = "dat"; porque = `aqui ${revQ(prep)} responde a “onde?” (wo?), sem movimento: dativo`; }
  else if (REV_P2.has(prep) && !casos.includes("dat")) { caso = "akk"; porque = prep === "über" ? "über com o sentido de “sobre” um assunto pede acusativo" : `aqui ${revQ(prep)} responde a “para onde?” (wohin?): acusativo`; }
  else if (!prep) {
    const dv = REV_VDAT.find(([re]) => D.y.some(v => re.test(v))), pv = REV_VPESSOA.find(([re]) => D.y.some(v => re.test(v)));
    if (casos.length === 1 && casos[0] === "dat") {
      if (dv) { caso = "dat"; porque = `${dv[1]} pede dativo`; }
      else if (pv) { caso = "dat"; porque = `com ${pv[1]}, a pessoa que recebe vai para o dativo`; }
    } else if (casos.length === 1 && casos[0] === "akk") { caso = "akk"; porque = "aqui é o objeto direto (acusativo)"; }
    else if (casos.includes("nom") && D.y.some(v => REV_SEIN.test(v) || /^heiß/.test(v))) { caso = "nom"; porque = ""; }
    else if (casos.includes("akk") && casos.includes("nom")) caso = "akk";
  }
  if (!caso || !casos.includes(caso)) return null;
  const oa = revArtigo(old), outros = oa ? ["m", "f", "n"].filter(x => x !== info.g && revForma({...oa, ...(oa.tipo === a.tipo ? {} : {})}, caso, x) === revLow(old)) : [];
  // O artigo dele estaria certo com outro gênero no mesmo caso: o erro é de gênero.
  const oldCerto = oa && oa.tipo === a.tipo && ["nom", "akk", "dat"].some(c => revForma(oa, c, g) === revLow(old));
  if (plural) return {txt: `${revQ(noun)} aqui é plural${caso === "dat" ? ", e " + porque : ""}: ${revQ(w + " " + D.B.slice(i + 1, n + 1).join(" "))}.`, topico: caso === "dat" ? "dativ" : "plural"};
  const frase = revQ(D.B.slice(prep ? i - 1 : i, n + 1).join(" "));
  const topico = REV_PDAT.has(prep) ? "praepdat" : REV_PAKK.has(prep) ? "praepakk" : REV_P2.has(prep) ? "praep" : caso === "dat" ? "dativ" : caso === "akk" ? "akkusativ" : "genero";
  if (outros.length && !oldCerto && caso === "akk" && info.g === "m" && !prep && a.stem !== "jed") return {txt: `${noun} é masculino (${nome}) e aqui é o objeto direto, então o artigo ganha -en: ${frase}.`, topico: "akkusativ"};
  if (outros.length && !oldCerto) return {txt: `${noun} é ${REV_GPT[info.g]} (${nome}), por isso ${frase}.`, topico: "genero"};
  if (caso === "nom") return {txt: `${noun} é ${REV_GPT[info.g]} (${nome}), e depois de sein o artigo não muda: ${frase}.`, topico: "genero"};
  if (!porque) return {txt: `${noun} é ${REV_GPT[info.g]} (${nome}), por isso ${frase}.`, topico: "genero"};
  const muda = REV_ART[caso][info.g] !== REV_GEN[info.g] ? `, e ${nome} vira ${REV_ART[caso][info.g]} ${info.pl === null ? noun : info.base}` : "";
  return {txt: porque.charAt(0).toUpperCase() + porque.slice(1) + muda + `. Por isso ${frase}.`, topico};
}
/* Só a ordem mudou. */
function revOrdemTxt(D) {
  const {y, B, x} = D;
  // A oração (na frase certa) em que algo saiu do lugar.
  let p = 0; while (p < y.length && x[p] === y[p]) p++;
  let ini = p;
  while (ini > 0 && !REV_SUB.has(y[ini]) && !REV_KOORD.has(y[ini - 1]) && !(REV_SUB.has(y[ini - 1]))) ini--;
  const con = REV_SUB.has(y[ini - 1]) ? y[ini - 1] : REV_SUB.has(y[ini]) ? y[ini] : "";
  // Verbo que foi para o fim da oração com conjunção: na frase dele vinha logo depois do sujeito.
  const fim = k => k === y.length - 1 || REV_KOORD.has(y[k + 1]) || REV_SUB.has(y[k + 1]);
  const verbo = w => REV_MODAL.test(w) || REV_HABEN.test(w) || REV_SEIN.test(w) || /(e|st|t|en)$/.test(w);
  if (con) for (let k = p; k < y.length; k++) if (fim(k) || REV_PRON.has(y[k + 1]) || verbo(y[k + 1] || "")) {
    const w = y[k], xi = x.indexOf(w, Math.max(0, x.indexOf(con)));
    if (verbo(w) && xi >= 0 && xi < k && !REV_PRON.has(w)) return {txt: `Com ${revQ(con)}, o verbo conjugado vai para o fim: ${revQ(B.slice(y.lastIndexOf(con, k), k + 1).join(" "))}.`, topico: "nebensatz"};
  }
  // Sujeito e verbo trocaram de lugar: verbo em 2º.
  for (let i = 0; i + 1 < x.length; i++) {
    const k = y.findIndex((w, j) => w === x[i + 1] && y[j + 1] === x[i]);
    if (k < 0 || !verbo(x[i + 1])) continue;
    if (!REV_PRON.has(x[i]) && !/^\p{Lu}/u.test(D.A[i])) continue;
    let s = k; while (s > 0 && !REV_KOORD.has(y[s - 1]) && !/^(ja|nein|nee|also|gut|okay|danke)$/.test(y[s - 1])) s--;
    const antes = B.slice(s, k);
    if (!antes.length) return null;
    if (REV_WFRAGE.has(revLow(antes[0])) && !REV_SUB.has(revLow(antes[0]))) return {txt: `Na pergunta, o verbo vem logo depois de ${revQ(antes.join(" "))}: ${revQ(B.slice(s, k + 2).join(" "))}.`, topico: "wfragen"};
    if (REV_SUB.has(revLow(antes[0]))) return {txt: `A parte com ${revQ(revLow(antes[0]))} ocupa o 1º lugar, então a outra parte começa pelo verbo: ${revQ("…, " + B[k] + " " + B[k + 1])}.`, topico: "nebensatz"};
    return {txt: `A frase começa com ${revQ(antes.join(" "))}, então o verbo vem logo depois e só aí vem ${revQ(B[k + 1])}: ${revQ(B.slice(s, k + 2).join(" "))}.`, topico: "v2"};
  }
  // Pergunta indireta: Ich weiß nicht, wo er wohnt.
  const wi = y.findIndex((w, i) => i > 1 && REV_WFRAGE.has(w));
  if (wi > 0 && p >= wi && verbo(y[y.length - 1])) return {txt: `A pergunta está dentro de outra frase, então o verbo vai para o fim: ${revQ(B.slice(wi).join(" "))}.`, topico: "indirekt"};
  const po = y.findIndex((w, k) => /^(es|ihn|sie)$/.test(w) && /^(mir|dir|ihm|ihr|uns|euch|ihnen)$/.test(y[k + 1] || ""));
  if (po > 0 && x[po] === y[po + 1] && x[po + 1] === y[po]) return {txt: `Com dois pronomes, ${revQ(y[po])} vem antes: ${revQ(y[po] + " " + y[po + 1])}.`, topico: "zweiobjekt"};
  const mod = y.find(w => REV_MODAL.test(w)), last = y[y.length - 1], lastX = x.indexOf(last);
  if (mod && /(en|ern|eln|sein|tun)$/.test(last) && lastX < x.length - 1) return {txt: `Com ${revQ(mod)}, o segundo verbo vai para o fim: ${revQ(B.slice(y.indexOf(mod)).join(" "))}.`, topico: "modal"};
  const aux = y.find(w => REV_HABEN.test(w) || REV_SEIN.test(w));
  if (aux && /^(\p{L}*ge\p{L}+(t|en)|(be|er|ver|ent|zer)\p{L}+(t|en)|\p{L}+iert)$/u.test(last) && lastX < x.length - 1) return {txt: `No Perfekt, o particípio vai para o fim: ${revQ(aux + " … " + last)}.`, topico: "perfekt"};
  return null;
}
/* said = a frase dele; fixed = a mesma frase só com ESTA correção. Devolve {txt, topico} ou null (sem regra segura). */
function revExplica(said, fixed, nomes) {
  const D = revDiff(said, fixed), {y, B, hunks} = D;
  if (!hunks.length) return null;
  if ([...D.x].sort().join(" ") === [...y].sort().join(" ")) return revOrdemTxt(D);
  const h = hunks[0], um = hunks.length === 1 && h.del.length <= 1 && h.ins.length <= 1;
  const d = revLow(h.del[0] || ""), n = revLow(h.ins[0] || ""), i = h.b, prox = y[i + 1] || "", ant = y[i - 1] || "";
  const tem = re => y.find(w => re.test(w));
  // Prefixo separável que foi para o fim: aufstehe → stehe … auf.
  const sep = D.x.find(w => hunks.some(q => q.del.map(revLow).includes(w)) && /^(an|auf|aus|ein|mit|vor|zu|zurück|ab|fern|weg|los)/.test(w) && y.some((v, k) => v.length > 2 && w.endsWith(v) && w !== v && y.slice(k + 1).includes(w.slice(0, -v.length))));
  if (sep) { const v = y.find(q => q.length > 2 && sep.endsWith(q) && sep !== q); const px = sep.slice(0, -v.length); return {txt: `O verbo se separa: ${revQ(v)} fica no lugar do verbo e ${revQ(px)} vai para o fim da frase.`, topico: "trennbar"}; }
  const troca = (de, para) => hunks.some(q => q.del.some(w => de.test(revLow(w)))) && hunks.some(q => q.ins.some(w => para.test(revLow(w))));
  if (tem(/^(mir|dir|ihm|ihr)$/) && tem(/^ist$/) && tem(/^(kalt|warm|heiß|schlecht|übel|langweilig|schwindlig)$/) && !D.x.some(w => /^(mir|dir|ihm|ihr)$/.test(w)))
    return {txt: `O que você sente (frio, calor, enjoo, tédio) é com mir ist: ${revQ("mir ist " + tem(/^(kalt|warm|heiß|schlecht|übel|langweilig|schwindlig)$/))}. “ich bin kalt” fala da sua temperatura ou do seu jeito.`, topico: "dativ"};
  if (tem(/^jahre$/) && troca(REV_HABEN, REV_SEIN)) return {txt: "Idade em alemão é com sein: “ich bin 31 (Jahre alt)”.", topico: "falsos"};
  // Artigo e adjetivo mudam juntos (ein neuer → einen neuen): explica o artigo, e a frase mostra os dois.
  if (!um && nomes && hunks.every((q, k) => q.del.length === q.ins.length && q.b < h.b + 4) && revArtigo(n) && revArtigo(d)) {
    const ate = hunks[hunks.length - 1].b + hunks[hunks.length - 1].ins.length;
    if (B.slice(i + 1, ate).every(w => !revArtigo(w) && /^\p{Ll}/u.test(w))) { const c = revCasoTxt(D, i, d, nomes); if (c) return {...c, txt: c.txt.replace(/\.$/, ", com o adjetivo acompanhando.")}; }
  }
  if (!um) return null;
  if (REV_HABEN.test(d) && REV_SEIN.test(n)) {
    const pt = y.find(w => REV_PSEIN[w]);
    if (pt === "geboren") return {txt: "Nascer é uma expressão fixa com sein: “ich bin geboren”.", topico: "perfekt"};
    if (pt) return {txt: /^(bleiben|sein)$/.test(REV_PSEIN[pt]) ? `${REV_PSEIN[pt]} é uma exceção: não tem movimento, mas faz o passado com sein: ${revQ(n + " … " + pt)}.` : `${REV_PSEIN[pt]} é movimento ou mudança, e esses verbos fazem o passado com sein: ${revQ(n + " … " + pt)}.`, topico: "perfekt"};
    if (tem(/^jahre$/)) return {txt: "Idade em alemão é com sein: “ich bin 31 (Jahre alt)”.", topico: "falsos"};
    if (tem(/^(müde|krank|satt|fertig|froh|traurig|nervös|wach|zufrieden|gesund)$/)) return {txt: `${revQ(tem(/^(müde|krank|satt|fertig|froh|traurig|nervös|wach|zufrieden|gesund)$/))} é adjetivo, e adjetivo vem com sein: ${revQ("ich bin …")}.`, topico: "falsos"};
    return null;
  }
  if (REV_SEIN.test(d) && REV_HABEN.test(n) && tem(/^(hunger|durst|angst|zeit|lust|glück|recht|urlaub|fieber|schmerzen|heimweh|\p{L}+schmerzen)$/u)) { const s = B[y.indexOf(tem(/^(hunger|durst|angst|zeit|lust|glück|recht|urlaub|fieber|schmerzen|heimweh|\p{L}+schmerzen)$/u))]; return {txt: `${revQ(s)} é substantivo, por isso vem com haben: ${revQ(s + " haben")}.`, topico: "falsos"}; }
  if (d === "nicht" && /^kein/.test(n)) return {txt: `Antes de substantivo sem artigo, a negação é kein, não nicht: ${revQ(B.slice(i, i + 2).join(" "))}.`, topico: "negacao"};
  if (d === "wie" && n === "als") return {txt: "Na comparação com diferença (größer, besser, mehr) usa-se als. wie é para igualdade: so groß wie.", topico: "komparativ"};
  if (d === "als" && n === "wie") return {txt: "Na igualdade (so … wie, genauso … wie) usa-se wie. als é para diferença: größer als.", topico: "komparativ"};
  if (d === "wenn" && n === "als") return {txt: "Algo que aconteceu uma vez no passado é com als. wenn serve para o presente, o futuro ou o que se repete.", topico: "alswenn"};
  if (d === "uhr" && !n && y.includes("halb")) return {txt: "Com halb não se diz Uhr: “halb zehn” já é a hora inteira (9h30).", topico: "uhrzeit"};
  if (!d && n === "zu") return y.includes("um") ? {txt: `Finalidade (“para fazer algo”) é um … zu + verbo: ${revQ("um … zu " + prox)}.`, topico: "umzu"} : {txt: `Aqui o segundo verbo vem com zu: ${revQ("zu " + prox)}.`, topico: "zuinf"};
  if (d === "zu" && !n && tem(REV_MODAL)) return {txt: `Depois de ${revQ(tem(REV_MODAL))} o segundo verbo vem sem zu.`, topico: "modal"};
  if (!d && /^(mich|dich|sich|uns|euch)$/.test(n)) { const v = [...y.slice(0, i)].reverse().find(w => !REV_PRON.has(w)); return v && /(e|st|t|en)$/.test(v) ? {txt: `Este verbo é reflexivo, precisa do pronome: ${revQ(v + " " + n)}.`, topico: "reflexiv"} : null; }
  // Lugar e tempo.
  if (n === "am" && REV_DIAS.test(prox)) return {txt: `Dia da semana e parte do dia vêm com am: ${revQ("am " + B[i + 1])}.`, topico: "zeitpraep"};
  if (n === "im" && REV_MESES.test(prox)) return {txt: `Mês e estação do ano vêm com im: ${revQ("im " + B[i + 1])}.`, topico: "zeitpraep"};
  if (n === "um" && (/^\d/.test(prox) || y.includes("uhr"))) return {txt: "Hora certa vem com um: “um sieben Uhr”.", topico: "uhrzeit"};
  if (prox === "hause" && n === "nach") return {txt: "Ir para casa é “nach Hause”. “zu Hause” é estar em casa.", topico: "richtung"};
  if (prox === "hause" && n === "zu") return {txt: "Estar em casa é “zu Hause”. “nach Hause” é ir para casa.", topico: "richtung"};
  if (n === "seit" && /^(für|vor)$/.test(d)) return {txt: "Algo que começou no passado e continua hoje é com seit + presente. vor é “há” para algo que já acabou.", topico: "zeitpraep"};
  const vp = REV_VPREP.find(([re, p]) => p === n && y.some(v => re.test(v)));
  if (vp && (REV_PAKK.has(d) || REV_PDAT.has(d) || REV_P2.has(d))) return {txt: `O verbo tem preposição fixa: ${vp[2]}. Vale decorar junto.`, topico: "praep"};
  // Pronomes.
  const PD = /^(mir|dir|ihm|ihr|uns|euch|ihnen)$/, PA = /^(mich|dich|ihn|sie|es)$/;
  if (PD.test(n) && /^(mich|dich|ihn|sie|er|ich|du)$/.test(d) && !(nomes && nomes(B[i + 1] || "") && n === "ihr")) {
    const dv = REV_VDAT.find(([re]) => tem(re)), pv = REV_VPESSOA.find(([re]) => tem(re));
    if (REV_PDAT.has(ant)) return {txt: `Depois de ${revQ(ant)} vem sempre o dativo: ${revQ(ant + " " + n)}.`, topico: "dativ"};
    if (dv) return {txt: `${dv[1]} pede dativo: ${revQ(n)}, não ${revQ(d)}.`, topico: "dativ"};
    if (pv) return {txt: `Com ${pv[1]}, a pessoa que recebe vai para o dativo: ${revQ(n)}, não ${revQ(d)}.`, topico: "dativ"};
    return null;
  }
  if (d === "er" && n === "ihn" && !REV_PAKK.has(ant)) return {txt: "Aqui ele é o objeto direto, não o sujeito: “ihn”, não “er”.", topico: "perspron"};
  if (/^(ihn|mich|dich)$/.test(n) && /^(er|ich|du|ihm|mir|dir)$/.test(d) && PA.test(n)) return REV_PAKK.has(ant) ? {txt: `Depois de ${revQ(ant)} vem sempre o acusativo: ${revQ(ant + " " + n)}.`, topico: "akkusativ"} : null;
  if (tem(/^(wird|werden|wurde|wurden)$/) && /^(\p{L}*ge\p{L}+(t|en)|(be|er|ver|ent|zer|unter|über)\p{L}+(t|en)|\p{L}+iert)$/u.test(n) && /en$/.test(d) && revNear(d, n)) return {txt: `Para dizer que algo é feito (passiva), werden vem com o particípio: ${revQ(tem(/^(wird|werden|wurde|wurden)$/) + " … " + n)}.`, topico: "passiv"};
  if (/^\p{L}*ge\p{L}+(t|en)$|^(be|er|ver|ent|zer|unter|über)\p{L}+(t|en)$|iert$/u.test(n) && d && y.some(w => REV_HABEN.test(w) || REV_SEIN.test(w)) && !y.slice(0, i).some(w => REV_MODAL.test(w)) && revNear(d, n)) return {txt: `O particípio deste verbo é ${revQ(n)}. Vale decorar a forma: ${revQ((y.find(w => REV_HABEN.test(w) || REV_SEIN.test(w))) + " … " + n)}.`, topico: "perfekt"};
  // Substantivo: plural, dativo plural, n-Deklination, trema.
  if (d && n && /^\p{Lu}/u.test(h.ins[0]) && revNear(d, n)) {
    const sem = w => w.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "ss");
    const num = y.slice(Math.max(0, i - 2), i).find(w => /^(zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|zwanzig|dreißig|\d+|viele|vielen|ein paar|einige)$/.test(w) && w !== "1");
    const nd = /^(patient|student|kollege|junge|nachbar|herr|name)$/.exec(d);
    if (num && nd) return {txt: `Depois de ${revQ(num)} vem o plural: ${revQ(num + " " + h.ins[0])}.`, topico: "plural"};
    if (nd && /^(den|dem|einen|einem|\p{L}+en|\p{L}+em)$/u.test(ant)) return {txt: `${h.del[0]} ganha -n ou -en sempre que não é o sujeito: ${revQ(ant + " " + h.ins[0])}.`, topico: "ndekl"};
    if (n === d + "n" && y.slice(0, i).some(w => REV_PDAT.has(w) || /^(in|an|auf|vor)$/.test(w))) return {txt: `No dativo, o plural ganha mais um -n: ${revQ((num ? num + " " : "") + h.ins[0])}.`, topico: "dativ"};
    if (num) return {txt: `Depois de ${revQ(num)} vem o plural: ${revQ(num + " " + h.ins[0])}.`, topico: "plural"};
    if (d !== n && sem(d) === sem(n)) return {txt: `Falta o trema: ${revQ(h.ins[0])}. Ele muda o som e às vezes o sentido.`, topico: null};
  }
  // Cidade e país: sem artigo, e nach para ir.
  if (/^\p{Lu}/u.test(B[i + 1] || "") && n === "nach" && /^(zu|in|zur|zum)$/.test(d) && nomes && (!nomes(B[i + 1]) || /(?<!aus|in)land$/.test(prox))) return {txt: `Para ir a uma cidade ou a um país sem artigo usa-se nach: ${revQ("nach " + B[i + 1])}.`, topico: "richtung"};
  if (!n && /^(der|die|das|dem|den)$/.test(d) && /^(in|nach|aus|von)$/.test(ant) && nomes && B[i] && !nomes(B[i])) return {txt: `Cidade não leva artigo: ${revQ(ant + " " + B[i])}.`, topico: "richtung"};
  // Relativo: der Arzt, den ich gesehen habe.
  if (/^(der|die|das)$/.test(d) && n === "den" && REV_PRON.has(prox) && i > 2) return {txt: `${revQ("den")} é o objeto da segunda parte (${prox} já é o sujeito), por isso acusativo: ${revQ("…, den " + prox + " …")}.`, topico: "relativ"};
  // Adjetivo antes do substantivo.
  if (d && n && /^\p{Ll}/u.test(h.ins[0]) && !revArtigo(n) && /^\p{Lu}/u.test(B[i + 1] || "") && /(e|en|er|es|em)$/.test(n) && (n.replace(/(e|en|er|es|em)$/, "") === d.replace(/(e|en|er|es|em)$/, "") || n.replace(/(e|en|er|es|em)$/, "") === d)) {
    const inf = nomes && nomes(B[i + 1]), forte = inf && !inf.pl && !/^(der|die|das|den|dem)$/.test(ant) && {m: "er", n: "es"}[inf.g];
    return {txt: forte && n.endsWith(forte) ? `Sem der ou das à vista, o adjetivo mostra o gênero: ${REV_GEN[inf.g]} ${inf.base}, então ${revQ((revArtigo(ant) ? ant + " " : "") + n + " " + B[i + 1])}.` : `Adjetivo antes do substantivo sempre ganha terminação: ${revQ((revArtigo(ant) ? ant + " " : "") + n + " " + B[i + 1])}.`, topico: "adjektiv"};
  }
  // Verbo depois de modal, com zu ou com o sujeito.
  const raiz = w => w.replace(/(est|et|st|en|e|t|n)$/, "").replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ie|i/g, "e");
  if (d && n && /en$/.test(n) && raiz(d) === raiz(n) && !/^ge/.test(n) && !h.del.some(w => /^\p{Lu}/u.test(w))) {
    if (ant === "zu") return {txt: `Depois de zu, o verbo fica no infinitivo: ${revQ("zu " + n)}.`, topico: "zuinf"};
    const m = y.slice(0, i).reverse().find(w => REV_MODAL.test(w));
    if (m && !REV_PRON.has(prox)) return {txt: `Depois de ${revQ(m)}, o segundo verbo fica no infinitivo: ${revQ(n)}.`, topico: "modal"};
  }
  if (d && n && (i === 0 || /^\p{Ll}/u.test(h.ins[0])) && (raiz(d) === raiz(n) || REV_MODAL.test(d) && REV_MODAL.test(n) || REV_SEIN.test(d) && REV_SEIN.test(n) || REV_HABEN.test(d) && REV_HABEN.test(n)) && revTempo(d) === revTempo(n) && !revArtigo(n) && !revArtigo(ant) && !/^ge/.test(n)) {
    const s = REV_PRON.has(prox) ? prox : [...y.slice(0, i)].reverse().find(w => REV_PRON.has(w));
    const nx = s ? null : B[i - 1] && /^\p{Lu}/u.test(B[i - 1]) ? B[i - 1] : null;
    if (s && !y.slice(y.indexOf(s) + 1, i).some(w => REV_MODAL.test(w))) return {txt: `Com ${revQ(s)}, a forma do verbo é ${revQ(n)}, não ${revQ(d)}.`, topico: "praesens"};
    if (nx) return {txt: `O verbo combina com ${revQ(nx)}: ${revQ(nx + " " + n)}.`, topico: "praesens"};
  }
  if (d === "viele" && n === "viel") return {txt: "viel sem -e vai com o que não se conta (viel Zeit, viel Arbeit). viele é para contar: viele Hobbys.", topico: "plural"};
  // Artigos por último: precisam do gênero do substantivo.
  if (n && revArtigo(n) && nomes) return revCasoTxt(D, i, d, nomes);
  return null;
}
/* A frase dele só com esta correção (o erro costuma ser um pedaço). "" se o pedaço não está na frase. */
function revAplica(frase, errado, certo) {
  const A = revTok(frase), a = A.map(revLow), e = revTok(errado).map(revLow);
  if (!e.length) return "";
  for (let i = 0; i + e.length <= a.length; i++) if (e.every((w, k) => a[i + k] === w)) return [...A.slice(0, i), ...revTok(certo), ...A.slice(i + e.length)].join(" ");
  return "";
}
/* Tempo de um verbo irregular: trocar kann por könnte ou ist por war é outra coisa, não conjugação. */
function revTempo(w) { return /^(könnt|hätt|wär|würd|möcht|müsst|dürft)e/.test(w) ? "konj" : /^(war|hatt|wurd|konnt|musst|durft|wollt|sollt|mocht)(e|en|est|et|st|t)?$/.test(w) && !/^(wollt|sollt)$/.test(w) ? "prat" : "pras"; }
/* Regras que provam o erro: se uma delas explica a troca e a frase começa igual, o original não podia estar certo. */
const REV_PROVA = ["nebensatz", "v2", "trennbar", "perfekt", "modal", "praesens"];
function revProva(said, fixed, nomes) {
  const x = revBare(said).split(" ")[0] === revBare(fixed).split(" ")[0] ? revExplica(said, fixed, nomes) : null;
  return !!x && REV_PROVA.includes(x.topico);
}
/* Vários erros na mesma frase: cada um é conferido sozinho, com os outros já consertados. Devolve [{said, fixed}] na ordem. */
function revSepara(frase, erros) {
  const aplica = pula => erros.reduce((t, e, i) => i === pula || t === null ? t : revAplica(t, e.errado, e.certo), frase);
  const certa = aplica(-1);
  return erros.map((e, i) => { const said = certa && aplica(i), um = revAplica(frase, e.errado, e.certo); return said ? {said, fixed: certa} : um ? {said: frase, fixed: um} : {said: e.errado, fixed: e.certo}; });
}
/* Erros que a IA consertou na versão natural e esqueceu de apontar: a mesma frase, só com a ordem ou uma palavra mudada, e uma
   regra que explica a mudança. frases = as dele ainda sem erro. São candidatos: passam pela conferência como os outros. */
function revEsquecidos(frases, naturais, nomes) {
  const out = [], saco = t => revBare(t).split(" ").sort();
  for (const said of frases) for (const nat of naturais) {
    if (revBare(said) === revBare(nat)) break;
    const a = saco(said), b = saco(nat);
    if (revBare(said).split(" ")[0] !== revBare(nat).split(" ")[0] || a.length !== b.length || a.filter(w => !b.includes(w)).length > 1 || revFiltro(said, nat)) continue;
    // Só regras em que as duas versões não podem estar certas (trocar dem por einem é só outro jeito).
    if (!revProva(said, nat, nomes)) continue;
    // Fica só o pedaço que muda, com uma palavra de cada lado.
    const x = said.split(/\s+/), y = nat.split(/\s+/); let i = 0, j = 0;
    while (i < x.length && revBare(x[i]) === revBare(y[i] || "")) i++;
    while (j < x.length - i && revBare(x[x.length - 1 - j]) === revBare(y[y.length - 1 - j] || "")) j++;
    i = Math.max(0, i - 1); j = Math.max(0, j - 1);
    const corta = w => w.slice(i, w.length - j).join(" ").replace(/[.,!?]+$/, "");
    out.push({trecho: corta(x), certo: corta(y), topico: revExplica(said, nat, nomes).topico});
    break;
  }
  return out;
}
/* Correção de uma fala das cenas de Berlim e do Der Professor ({fix, tip, label, score}). Reprovada, a fala dele fica como
   certa; aprovada, a explicação sai da regra quando existe. */
async function revFala(text, messages, chat, nomes) {
  const m = /^Perguntaram a ele: ([\s\S]*?)\nEle disse: ([\s\S]*)$/.exec(String(messages.at(-1)?.content || ""));
  let f = null;
  try { f = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { return text; }
  if (!m || !f.fix) return text;
  const said = m[2].trim();
  if (revBare(f.fix) === revBare(said)) return text;
  const vale = !revFiltro(said, f.fix) && (revProva(said, f.fix, nomes) || revLe((await chat(revMensagens({antes: m[1], said, fixed: f.fix}), REV_OPTS)).text) === true);
  if (!vale) return JSON.stringify({fix: said, tip: "", label: "", score: 100});
  const x = revExplica(said, f.fix, nomes);
  return JSON.stringify(x ? {...f, tip: x.txt} : f);
}
if (typeof module !== "undefined" && module.exports) module.exports = {revTok, revBare, revDiff, revFiltro, revMensagens, revLe, revExplica, revAplica, revNomes, revProva, revSepara, revEsquecidos, revFala, REV_OPTS, REV_SCHEMA};
