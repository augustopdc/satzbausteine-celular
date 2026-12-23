"use strict";
/* Menschen: “Assumir um papel”. msRoleTurns junta as falas seguidas da mesma pessoa em turnos. É usada pela tela e por
   _dev/scripts/menschen-papeis.cjs, que acha os cortes nas pausas do áudio (Menschen/satz/papeis.json, fora do Git). */
function msRoleTurns(d) {
  const notes = (d.notes && d.notes.s) || [], byDe = new Map(), seen = new Map(), turns = [];
  for (const x of notes) byDe.set(x.de, [...(byDe.get(x.de) || []), x]);
  for (const s of d.sents || []) {
    const raw = s.raw || s.t, list = byDe.get(raw) || [], k = seen.get(raw) || 0;
    seen.set(raw, k + 1);
    const n = list[Math.min(k, list.length - 1)] || {}, q = String(s.q || n.q || "").replace(/\s*\([^)]*deduzid[^)]*\)/i, "").trim();
    if (s.cue || s.skip || n.cue || n.skip || !q || /^t[ií]tulo$/i.test(q)) continue;
    const last = turns[turns.length - 1], line = {t: s.raw ? s.t : n.t || s.t, pt: s.pt || n.pt || ""};
    if (last && last.name === q) { last.lines.push(line); last.e = s.e; }
    else turns.push({name: q, lines: [line], s: s.s, e: s.e});
  }
  return turns;
}
