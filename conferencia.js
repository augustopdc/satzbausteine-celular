/* Conferência da IA na página (23/12/2026, Claude): nenhum erro apontado pela IA chega à tela sem passar por aqui.
   Ordem: regra (revFiltro) → corretor local (a correção não pode ter erro de gramática) → segunda análise da IA → explicação
   por regra (revExplica). Reprovado em qualquer uma: o erro some. Vale para a Conversa, o 4/3/2, a FSP e a Escrita; Berlim e
   Der Professor fazem o mesmo em satz-blitz.cjs. A prova que mede tudo isto fica em _dev/prova-ia. */
const CONF_JUNTOS = 2; // o modelo atende dois pedidos por vez
let confNomesMemo = null;
function confNomes(word) { return (confNomesMemo || (confNomesMemo = revNomes(typeof ARTIGOS === "undefined" ? [] : ARTIGOS)))(word); }
/* A segunda análise. true/false; sem resposta, false: na dúvida o erro não aparece. */
async function confSegunda(said, fixed, antes, escrita) {
  if (typeof convAvailable !== "function" || !convAvailable()) return false;
  try { return revLe((await window.satzDesktop.convChat(revMensagens({antes, said, fixed, escrita}), REV_OPTS)).text) === true; }
  catch (e) { reportError("conferencia", e.message); return false; }
}
/* A correção introduziu um erro que o corretor local reconhece? Sem corretor, não opina. */
async function confAlemaoRuim(said, fixed) {
  if (typeof ltAvailable !== "function" || !ltAvailable()) return false;
  try {
    const [a, b] = await Promise.all([said, fixed].map(t => window.satzDesktop.ltCheck(t, {grammarOnly: true})));
    const antes = new Set((a.matches || []).map(m => m.rule));
    return (b.matches || []).some(m => m.cat === "GRAMMAR" && !antes.has(m.rule));
  } catch (e) { return false; }
}
/* Confere UM erro {errado, certo, explicacao}. said e fixed = a frase dele e a corrigida, só com este erro de diferença.
   Devolve o erro pronto para mostrar ou null. */
async function confErro(e, {said = e && e.errado, fixed = e && e.certo, antes = "", escrita = false} = {}) {
  if (!e || !e.certo || e.tipo === "microfone") return e && e.tipo === "microfone" ? e : null;
  // Na escrita, só maiúscula também é erro; não há o que analisar duas vezes.
  if (escrita && revBare(said) === revBare(fixed)) return e.errado !== e.certo ? {...e, conf: 1} : null;
  if (revFiltro(said, fixed)) return null;
  if (await confAlemaoRuim(said, fixed)) return null;
  if (!revProva(said, fixed, confNomes) && !(await confSegunda(said, fixed, antes, escrita))) return null;
  return confExplica(e, said, fixed);
}
/* Troca a explicação da IA pela da regra, quando existe. */
function confExplica(e, said, fixed) {
  const x = revExplica(said, fixed, confNomes), out = {...e, conf: 1};
  if (!x) return out;
  out.explicacao = x.txt;
  if (x.topico && GRAMMAR_BY_ID.has(x.topico)) { out.topico = x.topico; out.regra = GRAMMAR_BY_ID.get(x.topico).title; }
  return out;
}
/* Vários de uma vez, no máximo dois juntos, na mesma ordem. ctx(e) → {frase, certa, antes, escrita}. */
async function confErros(list, ctx = () => ({})) {
  const ctxs = list.map(e => ctx(e) || {}), out = new Array(list.length).fill(null); let k = 0;
  // Erros da mesma frase são separados, cada um com os outros já consertados.
  for (const frase of new Set(ctxs.map(c => c.frase).filter(Boolean))) {
    const meus = list.map((e, i) => i).filter(i => ctxs[i].frase === frase && list[i] && list[i].certo && list[i].tipo !== "microfone");
    const par = meus.length === 1 && ctxs[meus[0]].certa ? [{said: frase, fixed: ctxs[meus[0]].certa}] : revSepara(frase, meus.map(i => list[i]));
    meus.forEach((i, n) => { ctxs[i] = {...ctxs[i], ...par[n]}; });
  }
  await Promise.all(Array.from({length: CONF_JUNTOS}, async () => { while (k < list.length) { const i = k++; out[i] = await confErro(list[i], ctxs[i]); } }));
  return out.filter(Boolean);
}
/* Uma fala da Conversa: confere os erros achados e refaz a frase corrigida só com os aprovados. */
async function confCheck(said, antes, check) {
  if (!check || check.state !== "erro") return check;
  const um = check.errors.length === 1, errors = await confErros(check.errors, () => ({frase: said, certa: um ? check.fixed : "", antes}));
  if (errors.length === check.errors.length) return {...check, errors};
  if (!errors.length) return {...check, state: check.style.length ? "estilo" : "ok", errors, fixed: ""};
  let fixed = said;
  for (const e of errors) fixed = revAplica(fixed, e.errado, e.certo) || fixed;
  return {...check, errors, fixed: convBare(fixed) === convBare(said) ? "" : fixed};
}

// ---------- Fim da conversa ----------
/* Espera (ou faz) a conferência das falas. onFalta(n) avisa quantas faltam. */
async function confFalas(turns, onFalta = () => {}) {
  const mine = turns.filter(t => t.who === "me" && t.de !== CONV_HUH && t.de !== CONV_HUH_SIE && !(typeof profSkipCheck === "function" && profSkipCheck(t)));
  let falta = mine.length, k = 0;
  const fim = Date.now() + 120000;
  onFalta(falta);
  await Promise.all(Array.from({length: CONF_JUNTOS}, async () => { while (k < mine.length) {
    const t = mine[k++];
    if (t.checkP) await Promise.race([t.checkP, wait(Math.max(0, fim - Date.now()))]);
    if (Date.now() < fim && (!t.check || t.check.state === "fail")) { try { await convCheckRun(t, turns); } catch (e) { reportError("conferencia", e.message); } }
    onFalta(--falta);
  } }));
  return mine;
}
/* Os erros da conversa: só os conferidos, um por regra, o que mais se repetiu primeiro. Puro. */
function confErrosDaConversa(mine, max = 5) {
  const por = new Map();
  mine.forEach((t, i) => { for (const e of t.check && t.check.errors || []) if (e.conf && focoReal(e)) {
    const k = focoKey(e), g = por.get(k) || {n: 0, i, e: {...e, frase: t.de}};
    g.n++; por.set(k, g);
  } });
  return [...por.values()].sort((a, b) => b.n - a.n || a.i - b.i).slice(0, max).map(g => {
    const f = g.e.topico && typeof fichaOf === "function" ? fichaOf(g.e.topico) : null, t = f && (f.treino || [])[0];
    return {...g.e, tipo: g.e.topico ? "alemao" : g.e.tipo || "vocabulario", ...(t ? {exemplo: t[1], exemplo_pt: t[0]} : {})};
  });
}
const CONF_FIM_SCHEMA = {type: "object", properties: {elogio: {type: "string"}, proximo: {type: "object", properties: {de: {type: "string"}, pt: {type: "string"}}, required: ["de", "pt"]}}, required: ["elogio", "proximo"]};
function confFimMensagens(topic, level, certas, errors) {
  return [{role: "system", content: `Luiz, a Brazilian learner of German (level ${level}), has just finished a spoken conversation about "${topic}". Write two things for him.
"elogio": ONE sentence in Brazilian Portuguese, speaking to him as "você", about something concrete he did well in one of the correct sentences below (a structure, a connector, a useful word). Quote his German words in single quotes. No exaggeration, no generic compliment.
"proximo": one correct, natural German sentence at his level for the next conversation about this topic${errors.length ? ", using the corrected form of his mistake" : ", a little richer than what he said"}, with its Brazilian Portuguese translation in "pt".
Answer as JSON.`},
    {role: "user", content: "His correct sentences:\n" + (certas.slice(-14).map(s => "- " + s).join("\n") || "- (none)") + (errors.length ? "\nHis main mistake: " + errors[0].errado + " → " + errors[0].certo : "")}];
}
async function confFim(mine, errors) {
  const certas = mine.filter(t => t.check && (t.check.state === "ok" || t.check.state === "estilo")).map(t => t.de).filter(s => s.split(/\s+/).length >= 3);
  const r = await window.satzDesktop.convChat(confFimMensagens(conv.topic.pt, convLevel(), certas, errors), {kind: "summary", temperature: .2, maxTokens: 400, schema: CONF_FIM_SCHEMA});
  const j = parseLooseJson(r.text);
  if (!j) return null;
  if (!certas.length) j.elogio = "";
  if (j.proximo && j.proximo.de && await confAlemaoRuim("", j.proximo.de)) j.proximo = null;
  return j;
}

// ---------- Erros guardados antes da conferência ----------
/* Um erro guardado ainda vale? Os reprovados ficam no histórico (conf 0), mas não voltam como treino. */
function confVale(e) { return !!e && e.conf !== 0 && (e.conf === 1 || e.tipo === "microfone" || !revFiltro(e.errado, e.certo)); }
/* Confere aos poucos os erros dos últimos 30 dias que ainda não passaram por aqui (depois de cada conversa, com o modelo já ligado). */
async function confAntigos(max = 14) {
  const desde = Date.now() - 30 * 864e5, list = [];
  for (const s of convData().sessions.slice().reverse()) if (s.at >= desde) for (const e of s.errors || []) if (e.conf === undefined && e.tipo !== "microfone" && e.certo) list.push(e);
  let mudou = 0;
  for (const e of list.slice(0, max)) {
    if (conv.live || conv.busy) break;
    const r = await confErro(e);
    e.conf = r ? 1 : 0; mudou++;
    if (r) { e.explicacao = r.explicacao; if (r.topico) { e.topico = r.topico; e.regra = r.regra; } }
  }
  const f = convData().foco;
  if (f && !f.done && convData().sessions.some(s => (s.errors || []).some(e => e.conf === 0 && e.errado === f.errado && e.certo === f.certo))) { f.done = true; f.updatedAt = Date.now(); }
  if (mudou) saveProgress();
}

// ---------- O que a IA sabe do aluno ----------
/* Uma memória só para todas as conversas: erros conferidos que se repetem (Conversa, Escrita), o que ele já domina e as palavras do momento. */
function confAluno(now = Date.now()) {
  const conta = new Map(), usa = e => { const t = e.topico || e.topics && e.topics[0]; if (!t || !GRAMMAR_BY_ID.has(t)) return; const g = conta.get(t) || {n: 0, at: 0, e}; g.n++; if (e.at >= g.at) { g.at = e.at; g.e = e; } conta.set(t, g); };
  for (const e of typeof gramMyErrors === "function" ? gramMyErrors({history: true, since: now - 21 * 864e5}) : []) usa(e);
  // Berlim e Der Professor: só o que a regra reconhece (as correções antigas não passaram pela conferência).
  for (const e of typeof intensiveLocal !== "undefined" && intensiveLocal && intensiveLocal.falas || []) if (!revFiltro(e.errado, e.certo)) {
    const x = revExplica(e.errado, e.certo, confNomes);
    if (x) usa({...e, topico: x.topico, at: 0});
  }
  const fracos = [...conta].map(([id, g]) => ({id, n: g.n, titulo: GRAMMAR_BY_ID.get(id).title, errado: g.e.errado, certo: g.e.certo})).sort((a, b) => b.n - a.n).slice(0, 3);
  const firmes = [...GRAMMAR_BY_ID.values()].filter(t => !conta.has(t.id)).map(t => [t, gramStat(t.id)]).filter(([, s]) => s && s.n >= 8 && s.pct >= .85).slice(0, 5).map(([t]) => t.title);
  return {fracos, firmes};
}
function confAlunoLinhas(al = confAluno()) {
  if (!al.fracos.length && !al.firmes.length) return [];
  return ["What you know about Luiz's German from his other lessons (use it silently, never recite it):",
    ...al.fracos.map(f => `- Still goes wrong${f.n > 1 ? " often" : ""}: ${f.titulo} (he said "${f.errado}", right is "${f.certo}"). Create a natural moment for him to use it, and notice whether he gets it right now.`),
    ...(al.firmes.length ? ["- Already solid: " + al.firmes.join("; ") + ". No need to simplify these."] : [])];
}
