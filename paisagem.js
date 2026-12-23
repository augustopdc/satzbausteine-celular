"use strict";
/* Paisagem da Hoje e horizonte das outras telas (21/12/2026, Claude). O dia é uma viagem de trem: o céu segue a hora de verdade,
   o chão segue a estação do ano, o trem para na próxima etapa do roteiro e cada etapa feita acende mais janelas na cidade.
   Tudo é SVG desenhado aqui (nada de imagem); as cores vêm do CSS (acabamento.css) por data-hora e data-estacao.
   Só transform e opacidade se movem; a neve para com a tela escondida, fora da vista ou com “reduzir movimento”. */
const paisagem = {flakes: null, raf: 0, lit: -1, x: null};

/* Puro (testado). */
function paisagemHora(hour) { return hour < 5 || hour >= 19 ? "noite" : hour < 9 ? "manha" : hour < 16 ? "dia" : "tarde"; }
/* Puro (testado): estação na Alemanha. */
function paisagemEstacao(month) { return month === 11 || month < 2 ? "inverno" : month < 5 ? "primavera" : month < 8 ? "verao" : "outono"; }
/* Puro (testado): onde o trem para, em % da linha. Sem etapas pendentes, chegou ao fim. */
function paisagemTrem(items) {
  if (!items.length) return 8;
  const i = items.findIndex(x => !x.done && !x.optional), k = i >= 0 ? i : items.findIndex(x => !x.done);
  // Mais de seis etapas: o roteiro vira duas fileiras de quatro, e o trem para na coluna certa.
  const n = items.length > 6 ? 4 : items.length;
  return k < 0 ? 94 : Math.round((k % n + .5) / n * 1000) / 10;
}
/* Sorteio com semente: a cidade é sempre a mesma. */
function paisagemSorte(seed) { let s = seed; return () => (s = s * 16807 % 2147483647) / 2147483647; }

function paisagemSvg(cls, w, hgt, body, fit = "xMaxYMax slice") {
  return `<svg class="ps ${cls}" viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="${fit}" aria-hidden="true">${body}</svg>`;
}
function paisagemAlpes() {
  const p = [[0, 300], [90, 232], [150, 262], [250, 168], [300, 206], [350, 182], [440, 262], [540, 190], [610, 236], [730, 112], [800, 176], [850, 150], [960, 246], [1040, 206], [1130, 150], [1200, 206], [1260, 184], [1370, 96], [1450, 176], [1510, 150], [1600, 214]];
  const line = p.map(q => q.join(" ")).join(" L");
  // Face iluminada: do cume para a direita. Neve: só nos cumes mais altos.
  let faces = "", snow = "";
  p.forEach(([x, y], i) => {
    if (!i || i === p.length - 1 || y > p[i - 1][1] || y > p[i + 1][1]) return;
    const [rx, ry] = p[i + 1], [lx, ly] = p[i - 1];
    faces += `<path d="M${x} ${y} L${rx} ${ry} L${Math.round(x + (rx - x) * .52)} ${Math.round(ry - 6)} L${Math.round(x + (rx - x) * .3)} ${Math.round(y + (ry - y) * .72)} L${Math.round(x + (rx - x) * .12)} ${Math.round(y + (ry - y) * .55)}Z"/>`;
    const k = .42, a = [lx + (x - lx) * (1 - k), ly + (y - ly) * (1 - k)], b = [x + (rx - x) * k, y + (ry - y) * k], w = b[0] - a[0];
    snow += `<path d="M${a.map(Math.round).join(" ")} L${x} ${y} L${b.map(Math.round).join(" ")} L${Math.round(b[0] - w * .2)} ${Math.round(b[1] - 7)} L${Math.round(b[0] - w * .34)} ${Math.round(b[1] + 9)} L${Math.round(x + 2)} ${Math.round((a[1] + b[1]) / 2 - 9)} L${Math.round(a[0] + w * .24)} ${Math.round(a[1] + 8)}Z"/>`;
  });
  return `<path class="p-alp" d="M0 420 L${line} L1600 420Z"/><g class="p-alp-luz">${faces}</g><g class="p-neve-alta">${snow}</g>`;
}
function paisagemColinas() {
  return `<path class="p-col-1" d="M0 300 C160 236 300 262 470 292 S800 236 980 262 S1330 214 1600 268 V460 H0Z"/>
    <path class="p-col-2" d="M0 352 C220 300 420 356 640 334 S1010 296 1210 322 S1480 296 1600 318 V460 H0Z"/>`;
}
function paisagemPinheiro(x, y, s) {
  const t = (dy, w, hh) => `M${x - w * s} ${y - dy * s} L${x} ${y - (dy + hh) * s} L${x + w * s} ${y - dy * s}Z`;
  return `<path class="p-pinho" d="${t(4, 17, 26)} ${t(18, 14, 24)} ${t(32, 10, 22)}"/><path class="p-pinho-neve" d="M${x} ${y - 54 * s} L${x + 7 * s} ${y - 38 * s} L${x + 1 * s} ${y - 42 * s}Z M${x + 1 * s} ${y - 38 * s} L${x + 13 * s} ${y - 20 * s} L${x + 3 * s} ${y - 25 * s}Z M${x + 2 * s} ${y - 22 * s} L${x + 16 * s} ${y - 5 * s} L${x + 4 * s} ${y - 10 * s}Z"/>`;
}
function paisagemPinheiros(seed, n, x0, x1, y, s0, s1) {
  const r = paisagemSorte(seed), out = [];
  for (let i = 0; i < n; i++) out.push([x0 + (x1 - x0) * (i + r() * .7) / n, y + r() * 12, s0 + r() * (s1 - s0)]);
  return out.sort((a, b) => a[1] - b[1]).map(a => paisagemPinheiro(...a.map(v => Math.round(v * 100) / 100))).join("");
}
/* Uma casa: “f” = empena de frente (triângulo alto), “l” = telhado de lado, “d” = empena em degraus. */
function paisagemCasa(x, base, w, hgt, kind, wall, r, timber) {
  const top = base - hgt, roof = kind === "l" ? 34 : w * .72, cx = x + w / 2;
  let s = `<rect class="p-par p-par-${wall}" x="${x}" y="${top}" width="${w}" height="${hgt + 6}"/>`;
  if (kind === "l") s += `<path class="p-tel" d="M${x - 4} ${top + 2} L${x + 8} ${top - roof} H${x + w - 8} L${x + w + 4} ${top + 2}Z"/><path class="p-neve" d="M${x + 1} ${top - 12} L${x + 8} ${top - roof - 3} H${x + w - 8} L${x + w - 1} ${top - 12} q-8 7 -15 1 t-16 2 t-14 -1 q-6 5 -12 0 t-${Math.max(4, w - 66)} 0Z"/>`;
  else if (kind === "d") {
    const st = 5, sw = w / 2 / st, sh = roof / st; let d = `M${x} ${top}`;
    for (let i = 0; i < st; i++) d += ` v${-sh} h${sw}`;
    for (let i = 0; i < st; i++) d += ` h${sw} v${sh}`;
    s += `<path class="p-par p-par-${wall}" d="${d}Z"/>`;
    for (let i = 0; i < st; i++) s += `<path class="p-neve" d="M${x + sw * i - 1} ${top - sh * (i + 1)} h${sw + 1} v-3.5 h${-sw - 1}Z M${x + w - sw * i + 1} ${top - sh * (i + 1)} h${-sw - 1} v-3.5 h${sw + 1}Z"/>`;
  } else s += `<path class="p-par p-par-${wall}" d="M${x} ${top + 1} L${cx} ${top - roof} L${x + w} ${top + 1}Z"/><path class="p-tel-b" d="M${x - 5} ${top + 5} L${cx} ${top - roof - 3} L${x + w + 5} ${top + 5}"/><path class="p-neve-b" d="M${x - 5} ${top + 1} L${cx} ${top - roof - 7} L${x + w + 5} ${top + 1}"/>`;
  if (timber) {
    const m = top + hgt * .46;
    s += `<path class="p-viga" d="M${x + 1} ${top + 2}H${x + w - 1} M${x + 1} ${m}H${x + w - 1} M${x + 2} ${top}V${base} M${x + w - 2} ${top}V${base} M${x + 3} ${m} L${x + w * .26} ${top + 3} M${x + w - 3} ${m} L${x + w * .74} ${top + 3}"/>`;
    if (kind === "f") s += `<path class="p-viga" d="M${cx} ${top - roof + 6}V${top} M${x + w * .22} ${top - roof * .44}H${x + w * .78} M${x + w * .3} ${top} L${cx} ${top - roof * .44} L${x + w * .7} ${top}"/>`;
  }
  const cols = Math.max(2, Math.round(w / 23)), rows = Math.max(1, Math.floor((hgt - 14) / 27)), gx = w / cols;
  const win = (wx, wy, ww, wh) => { const n = Math.floor(r() * 100); return `<rect class="p-jan" data-n="${n}" x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="${ww}" height="${wh}" rx="1"/>`; };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) s += win(x + gx * (i + .5) - 4.5, top + 10 + j * 27, 9, 13);
  if (kind !== "l") s += win(cx - 4, top - roof * .36, 8, 11);
  return s;
}
function paisagemIgreja(x, base) {
  return `<rect class="p-par p-par-6" x="${x + 34}" y="${base - 92}" width="96" height="98"/><path class="p-tel" d="M${x + 30} ${base - 90} L${x + 46} ${base - 142} H${x + 120} L${x + 136} ${base - 90}Z"/><path class="p-neve" d="M${x + 38} ${base - 116} L${x + 46} ${base - 145} H${x + 120} L${x + 128} ${base - 116} q-10 8 -20 0 t-22 2 t-22 -2 t-26 0Z"/>`
    + [50, 74, 98].map(d => `<path class="p-jan" data-n="${d - 40}" d="M${x + d} ${base - 26} v-36 q6 -13 12 0 v36Z"/>`).join("")
    + `<rect class="p-par p-par-6" x="${x}" y="${base - 178}" width="42" height="184"/><path class="p-corn" d="M${x - 3} ${base - 178}h48v6h-48Z M${x - 1} ${base - 112}h44v4h-44Z"/>`
    + `<path class="p-torre" d="M${x - 3} ${base - 178} L${x + 6} ${base - 214} L${x + 21} ${base - 318} L${x + 36} ${base - 214} L${x + 45} ${base - 178}Z"/><path class="p-neve" d="M${x + 21} ${base - 318} L${x + 36} ${base - 214} L${x + 45} ${base - 178} L${x + 33} ${base - 184} L${x + 27} ${base - 226}Z"/>`
    + `<path class="p-corn" d="M${x + 20} ${base - 334}h2v18h-2Z M${x + 16} ${base - 329}h10v2h-10Z"/><circle class="p-relogio" cx="${x + 21}" cy="${base - 146}" r="12"/><path class="p-ponteiro" d="M${x + 21} ${base - 146}v-8 M${x + 21} ${base - 146}l6 3"/>`
    + `<path class="p-jan" data-n="12" d="M${x + 15} ${base - 70} v-20 q6 -11 12 0 v20Z"/>`;
}
function paisagemCidade() {
  const r = paisagemSorte(77), b = 388;
  // Fundo (mais alto e mais apagado) e frente; x, largura, altura, tipo, parede, enxaimel.
  const back = [[820, 58, 104, "f", 3], [936, 74, 96, "l", 5], [1030, 54, 122, "f", 1], [1236, 66, 118, "d", 4], [1322, 60, 100, "f", 2], [1420, 78, 112, "l", 3], [1516, 60, 126, "f", 5]];
  const front = [[770, 62, 58, "f", 2, 1], [842, 80, 62, "l", 4], [930, 60, 78, "d", 1], [996, 66, 64, "f", 5, 1], [1070, 84, 56, "l", 3], [1206, 62, 74, "f", 4], [1274, 64, 66, "f", 2, 1], [1346, 88, 60, "l", 1], [1440, 60, 82, "d", 3], [1506, 68, 66, "f", 4, 1], [1580, 60, 60, "f", 1]];
  return `<g class="p-fundo">${back.map(a => paisagemCasa(a[0], b - 8, a[1], a[2], a[3], a[4], r, a[5])).join("")}</g>`
    + paisagemIgreja(1136, b) + front.map(a => paisagemCasa(a[0], b, a[1], a[2], a[3], a[4], r, a[5])).join("")
    + `<g class="p-fumo"><path d="M1106 296 q-9 -16 1 -30 t-2 -34"/><path d="M886 286 q-8 -14 2 -28 t-3 -30"/></g>`;
}
function paisagemChao() {
  return `<path class="p-chao" d="M0 392 C260 368 480 398 760 382 S1240 374 1600 388 V460 H0Z"/>`
    + paisagemPinheiros(11, 9, 20, 330, 404, .9, 1.75) + paisagemPinheiros(5, 5, 480, 745, 398, .7, 1.25) + paisagemPinheiros(23, 3, 1080, 1180, 408, .6, .85) + paisagemPinheiros(8, 3, 1520, 1600, 410, .9, 1.3);
}
/* O viaduto se repete na largura toda; o trem corre por cima dele. */
function paisagemViaduto() {
  return `<svg class="ps-via" width="100%" height="64" aria-hidden="true"><defs><pattern id="psArco" width="62" height="64" patternUnits="userSpaceOnUse"><path class="p-pedra" d="M0 8H62V64H55V38a24 24 0 0 0-48 0V64H0Z"/><path class="p-pedra-luz" d="M0 8H62V12H0Z"/><path class="p-trilho" d="M0 6H62V8H0Z M4 4H12V6H4Z M25 4H33V6H25Z M46 4H54V6H46Z"/></pattern></defs><rect width="100%" height="64" fill="url(#psArco)"/></svg>`;
}
function paisagemTremSvg() {
  const car = (x, w) => `<rect class="t-corpo" x="${x}" y="6" width="${w}" height="20" rx="3"/><rect class="t-faixa" x="${x}" y="19" width="${w}" height="4"/>` + Array.from({length: Math.floor((w - 8) / 11)}, (_, i) => `<rect class="t-jan" x="${x + 6 + i * 11}" y="10" width="8" height="6" rx="1"/>`).join("") + `<path class="t-roda" d="M${x + 9} 26h12v3h-12Z M${x + w - 21} 26h12v3h-12Z"/>`;
  return `<svg class="ps-trem-svg" viewBox="0 0 218 30" width="218" height="30" aria-hidden="true">${car(0, 68)}${car(71, 68)}<path class="t-corpo" d="M142 9a3 3 0 0 1 3-3h42c14 0 24 9 29 17a2 2 0 0 1-2 3h-69a3 3 0 0 1-3-3Z"/><path class="t-faixa" d="M142 19h70l3 4h-73Z"/>${[0, 1, 2].map(i => `<rect class="t-jan" x="${148 + i * 11}" y="10" width="8" height="6" rx="1"/>`).join("")}<path class="t-jan" d="M190 10h4q8 1 12 6h-16Z"/><path class="t-roda" d="M150 26h12v3h-12Z M188 26h12v3h-12Z"/><circle class="t-farol" cx="213" cy="23" r="2"/></svg>`;
}
function paisagemEstrelas() {
  const r = paisagemSorte(41); let s = "";
  for (let i = 0; i < 90; i++) s += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(Math.pow(r(), 1.5) * 260).toFixed(0)}" r="${(.5 + r() * 1.1).toFixed(1)}" opacity="${(.3 + r() * .7).toFixed(2)}"/>`;
  return s;
}
function paisagemMontar(box) {
  box.innerHTML = `<div class="ps-ceu"></div>` + paisagemSvg("ps-estrelas", 1600, 460, paisagemEstrelas()) + `<div class="ps-astro"></div>`
    + paisagemSvg("ps-alpes", 1600, 460, paisagemAlpes()) + paisagemSvg("ps-colinas", 1600, 460, paisagemColinas())
    + `<div class="ps-bruma"></div>` + paisagemSvg("ps-cidade", 1600, 460, paisagemCidade()) + paisagemSvg("ps-chao", 1600, 460, paisagemChao())
    + `<div class="ps-linha">${paisagemViaduto()}<div class="ps-trem">${paisagemTremSvg()}</div></div><canvas class="ps-neve"></canvas><div class="ps-veu"></div>`;
  box.dataset.on = "1";
  // Profundidade: as camadas acompanham o mouse em ritmos diferentes (até 9 px).
  const hero = box.parentElement, layers = [["ps-alpes", 3], ["ps-colinas", 5], ["ps-cidade", 7], ["ps-chao", 9]].map(([c, k]) => [box.querySelector("." + c), k]);
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    let next = null;
    const move = x => { if (next === null) requestAnimationFrame(() => { const v = next; next = null; for (const [el, k] of layers) el.style.transform = "translate3d(" + (-v * k).toFixed(2) + "px,0,0)"; }); next = x; };
    hero.addEventListener("pointermove", e => { if (reducedMotion()) return; const b = hero.getBoundingClientRect(); move((e.clientX - b.left) / b.width * 2 - 1); });
    hero.addEventListener("pointerleave", () => move(0));
  }
  if (typeof IntersectionObserver === "function") new IntersectionObserver(es => { paisagem.seen = es[es.length - 1].isIntersecting; paisagemNeve(box); }).observe(box);
  document.addEventListener("visibilitychange", () => paisagemNeve(box));
}
/* Neve: 70 flocos num canvas, ~30 quadros por segundo, só com a Hoje à vista. */
function paisagemNeve(box) {
  const c = box.querySelector(".ps-neve"), on = box.dataset.estacao === "inverno" && paisagem.seen && document.visibilityState === "visible" && !reducedMotion();
  if (!on) { cancelAnimationFrame(paisagem.raf); paisagem.raf = 0; if (reducedMotion()) c.getContext("2d").clearRect(0, 0, c.width, c.height); return; }
  if (paisagem.raf) return;
  if (!paisagem.flakes) paisagem.flakes = Array.from({length: 70}, () => ({x: Math.random(), y: Math.random(), z: .35 + Math.random() * .65, p: Math.random() * 6.28}));
  // O tamanho vem de um ResizeObserver: medir a cada quadro obrigaria a página a se recalcular.
  if (!paisagem.size) {
    paisagem.size = {w: c.clientWidth, h: c.clientHeight};
    if (typeof ResizeObserver === "function") new ResizeObserver(es => { const b = es[es.length - 1].contentRect; paisagem.size = {w: Math.round(b.width), h: Math.round(b.height)}; }).observe(c);
  }
  const ctx = c.getContext("2d"); let last = 0;
  const step = t => {
    paisagem.raf = requestAnimationFrame(step);
    if (t - last < 32) return;
    const dt = Math.min(80, t - last) / 1000; last = t;
    const {w, h: hh} = paisagem.size;
    if (!w) return;
    if (c.width !== w || c.height !== hh) { c.width = w; c.height = hh; }
    ctx.clearRect(0, 0, w, hh); ctx.fillStyle = "#fff";
    for (const f of paisagem.flakes) {
      f.y += f.z * 26 * dt / hh; f.x += Math.sin(t / 1400 + f.p) * 7 * dt * f.z / w;
      if (f.y > 1.02) { f.y = -.02; f.x = Math.random(); }
      ctx.globalAlpha = f.z * .8; ctx.beginPath(); ctx.arc(f.x * w, f.y * hh, f.z * 2.1, 0, 6.28); ctx.fill();
    }
  };
  paisagem.raf = requestAnimationFrame(step);
}
/* Chamado pelo renderHoje: hora, estação, posição do trem e janelas acesas. */
function paisagemHoje(items, now = new Date()) {
  const box = $("homeScene");
  if (!box) return;
  if (!box.dataset.on) paisagemMontar(box);
  const hora = paisagemHora(now.getHours()), done = items.filter(x => x.done).length;
  box.dataset.hora = $("hero").dataset.hora = hora;
  box.dataset.estacao = paisagemEstacao(now.getMonth());
  document.documentElement.dataset.hora = hora; document.documentElement.dataset.estacao = box.dataset.estacao;
  paisagemNeve(box);
  const x = paisagemTrem(items), trem = box.querySelector(".ps-trem");
  // Na primeira vez o trem entra pela esquerda; depois anda da etapa anterior para a próxima.
  if (paisagem.x === null && !reducedMotion()) { trem.style.transform = "translate3d(-30cqw,0,0)"; void trem.offsetWidth; }
  paisagem.x = x;
  // A coluna da etapa fica dentro da largura do roteiro (--hin), e não da cena inteira.
  trem.style.transform = "translate3d(calc((100cqw - var(--hin)) / 2 + var(--hin) * " + (x / 100).toFixed(4) + " - 50%),0,0)";
  const lit = items.length ? Math.round(28 + done / items.length * 72) : 28;
  if (lit !== paisagem.lit) { paisagem.lit = lit; box.querySelectorAll(".p-jan").forEach(j => j.classList.toggle("on", Number(j.dataset.n) < lit)); }
}
/* Topo das outras telas, de ponta a ponta: cada lugar do app é um lugar da viagem (montanha, cidade, bosque, vale) e termina numa
   colina da cor da página, onde o conteúdo começa. Uma faixa só, que muda para o cabeçalho da tela aberta; dentro da mesma área
   a paisagem anda um pouco de lado. As medidas (--hz-*) vêm de um ResizeObserver, sem forçar o cálculo da página. */
const HORIZONTES = {
  treinar: () => paisagemPinheiros(31, 11, 760, 1590, 424, .9, 1.7) + paisagemPinheiros(13, 4, 20, 300, 440, .8, 1.3),
  falar: () => paisagemCidade() + `<path class="p-chao" d="M-3200 470 C-1900 424 -700 446 0 404 C260 384 480 404 760 390 S1240 386 1602 396 V484 H-3200Z"/>` + paisagemPinheiros(5, 5, 480, 745, 412, .8, 1.3),
  ler: () => paisagemPinheiros(17, 20, 380, 1600, 366, .8, 1.3) + paisagemPinheiros(29, 12, 700, 1600, 438, 1.9, 3.1),
  eu: () => paisagemPinheiros(41, 5, 1240, 1580, 420, 1, 1.9) + paisagemPinheiros(3, 3, 40, 240, 434, .8, 1.2)
};
/* Uma linha viva por tela, no lugar de um título sozinho. Erro ou nada a dizer = sem linha. */
const HORIZONTE_LINHA = {
  practice: () => { const l = todayLoad(), due = l.dueProd + l.dueListen; return due || l.fresh ? [due ? plural(due, "revisão", "revisões") : "", l.fresh ? plural(l.fresh, "frase nova", "frases novas") : ""].filter(Boolean).join(" e ") + " para hoje" : "Cartões em dia"; },
  grammar: () => { const ids = trilhaIds(), path = gramData().path || {}, n = ids.filter(id => path[id]).length; return n ? n + " de " + ids.length + " tópicos vistos" : ids.length + " tópicos, do básico ao avançado"; },
  artigos: () => { const n = Object.keys((progress.practice.artigos || {}).items || {}).length; return n ? plural(n, "substantivo praticado", "substantivos praticados") : ""; },
  conversa: () => { const t = (progress.practice.conversa || {}).tempo || {}, ms = horizonteSemana(k => t[k]); return ms >= 6e4 ? hojeTempo(Math.round(ms / 6e4)) + " de conversa nos últimos 7 dias" : "Fale alemão no seu ritmo"; },
  scenes: () => "Você faz um papel, o app faz o outro",
  reading: () => { const ms = horizonteSemana(k => hojeReadMs(k)); return ms >= 6e4 ? hojeTempo(Math.round(ms / 6e4)) + " de leitura nos últimos 7 dias" : ""; },
  escrita: () => { const n = escritaTexts().length; return n ? plural(n, "texto escrito", "textos escritos") : "Três frases por dia já contam"; },
  menschen: () => { const l = msLessonData(msCurrent()), p = l.passos || []; return "Lektion " + l.n + ", " + p.filter(x => msPassoDone(l.n, x.id)).length + " de " + p.length + " passos feitos"; },
  minhas: () => { const n = mineCards().length; return n ? plural(n, "frase sua no treino", "frases suas no treino") : ""; },
  plan: () => { const end = intensiveLocal?.prazo?.end, n = end ? daysUntil(end) : 0; return n > 0 ? plural(n, "dia", "dias") + " para a Alemanha" : ""; }
};
function horizonteSemana(get) {
  const d = new Date(); let sum = 0;
  for (let i = 0; i < 7; i++, d.setDate(d.getDate() - 1)) sum += Number(get(dateKey(d))) || 0;
  return sum;
}
const horizonte = {el: null, els: {}, hub: "", ro: null, x: 0};
function horizonteMede() {
  const el = horizonte.el, head = el && el.parentNode, col = document.querySelector(".main-col");
  if (!head || !col || !head.isConnected) return;
  const c = col.getBoundingClientRect(), b = head.getBoundingClientRect();
  if (!b.width) return;
  for (const [k, v] of [["l", b.left - c.left], ["r", c.right - b.right], ["t", b.top - c.top]]) {
    const px = Math.max(0, Math.round(v)) + "px";
    if (el.dataset[k] !== px) { el.dataset[k] = px; el.style.setProperty("--hz-" + k, px); }
  }
}
function horizonteSync(hub, view) {
  const now = new Date(), root = document.documentElement;
  root.dataset.hora = paisagemHora(now.getHours()); root.dataset.estacao = paisagemEstacao(now.getMonth());
  const head = HORIZONTES[hub] && $("view-" + view)?.querySelector(":scope > .page-head"), same = horizonte.hub === hub;
  if (same) root.dataset.mesmaArea = "1"; else delete root.dataset.mesmaArea;
  horizonte.hub = hub;
  if (!head) return;
  // Uma faixa pronta por área: trocar de área só põe a outra no lugar.
  let el = horizonte.els[hub];
  if (!el) {
    el = horizonte.els[hub] = h("div", {class: "hz", "aria-hidden": "true"});
    const g = "hzFundo-" + hub;
    el.innerHTML = '<div class="ps-ceu"></div><svg class="ps-estrelas" viewBox="0 0 1600 460" preserveAspectRatio="xMidYMin slice">' + paisagemEstrelas() + '</svg><div class="ps-astro"></div><svg class="hz-chao" viewBox="0 100 1600 380" preserveAspectRatio="xMaxYMax meet"><g id="' + g + '">' + paisagemAlpes() + paisagemColinas() + '<rect class="p-col-2" x="0" y="455" width="1602" height="30"/></g><use href="#' + g + '" transform="scale(-1 1)"/><use href="#' + g + '" transform="translate(-3200 0)"/>' + HORIZONTES[hub]() + '</svg><div class="ps-veu"></div><svg class="hz-colina" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0 22 C180 2 360 6 560 20 S960 40 1200 14 V41 H0Z"/></svg>';
    el.querySelectorAll(".p-jan").forEach(j => j.classList.toggle("on", Number(j.dataset.n) < 45));
  }
  if (!horizonte.ro && typeof ResizeObserver === "function") { horizonte.ro = new ResizeObserver(horizonteMede); horizonte.ro.observe(document.querySelector(".main-col")); }
  if (horizonte.el && horizonte.el !== el) { if (horizonte.ro && horizonte.el.parentNode) horizonte.ro.unobserve(horizonte.el.parentNode); horizonte.el.remove(); }
  horizonte.el = el;
  head.classList.add("com-faixa");
  if (el.parentNode !== head) {
    if (horizonte.ro && el.parentNode) horizonte.ro.unobserve(el.parentNode);
    head.prepend(el);
    if (horizonte.ro) horizonte.ro.observe(head);
    // Dentro da mesma área, a paisagem desliza até o ponto da tela nova.
    const i = Math.max(0, hubViews(hub).indexOf(view)), x = -(i % 5) * 14, chao = el.querySelector(".hz-chao");
    if (same && x !== horizonte.x && !reducedMotion() && !root.classList.contains("nav-by-key")) chao.animate([{transform: "translate3d(" + horizonte.x + "px,0,0)"}, {transform: "translate3d(" + x + "px,0,0)"}], {duration: 700, easing: "cubic-bezier(.23, 1, .32, 1)"});
    chao.style.transform = "translate3d(" + x + "px,0,0)";
    el.querySelector(".ps-astro").style.translate = x + "px 0"; // a lua fica no mesmo vale entre dois picos
    horizonte.x = x;
  }
  horizonteLinha(view);
}
/* A linha embaixo do título; a tela chama de novo quando o número dela muda sem trocar de tela. */
function horizonteLinha(view) {
  const head = $("view-" + view)?.querySelector(":scope > .page-head.com-faixa");
  if (!head) return;
  let line = head.querySelector(".hz-linha"), text = "";
  try { text = HORIZONTE_LINHA[view] ? HORIZONTE_LINHA[view]() : ""; } catch (e) { text = ""; }
  if (!line && text) { line = h("p", {class: "hz-linha"}); (head.querySelector(".title-row") || head.querySelector("h1")).after(line); }
  if (line) { line.textContent = text; line.hidden = !text; }
}
