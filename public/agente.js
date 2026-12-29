// agent-ui · la pestaña Agente de Mi oficina, sola: la fila de agentes y el chat (chat.js), el panel de cards (panel.js) y las metas (metas.js).
// Esas tres piezas son las mismas de Mi oficina. Todo texto que viene del servidor entra con textContent: nunca como HTML.
import { creaChats } from './chat.js'; import { creaPanel } from './panel.js'; import { creaFranja } from './metas.js'; import * as yo from './yo.js';
const Q = new URLSearchParams(location.search), $ = (s) => document.querySelector(s), GRABAR = Q.get('grabar') === '1';
const h = (tag, p, ...hijos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(p ?? {})) { if (v == null || v === false) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'estilo') Object.assign(e.style, v); else e.setAttribute(k, v === true ? '' : v); } e.append(...hijos.flat(3).filter((x) => x != null && x !== false && x !== '')); return e; };
// ---------- íconos pixel propios
const DIBUJO = {
  flecha: ['............', '.....#......', '.....##.....', '.....###....', '#########...', '##########..', '###########.', '##########..', '#########...', '.....###....', '.....##.....', '.....#......'],
  baja: ['............', '............', '....####....', '....####....', '....####....', '.##########.', '..########..', '...######...', '....####....', '.....##.....'],
  visto: ['............', '............', '..........##', '.........###', '........###.', '.......###..', '##....###...', '###..###....', '.######.....', '..####......', '...##.......', '............'],
  cruz: ['##........##', '###......###', '.###....###.', '..###..###..', '...######...', '....####....', '....####....', '...######...', '..###..###..', '.###....###.', '###......###', '##........##'],
};
function ico(n) { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), r = document.createElementNS(NS, 'path'); let d = ''; DIBUJO[n].forEach((f, y) => { for (const m of f.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`; }); s.setAttribute('viewBox', '0 0 12 12'); s.setAttribute('class', 'ico'); s.setAttribute('shape-rendering', 'crispEdges'); s.setAttribute('aria-hidden', 'true'); r.setAttribute('d', d); s.append(r); return s; }
const cara = (q, c = 'cara') => h('img', { class: c, src: `/arte/retrato-${q}.png`, alt: '', loading: 'lazy' });
const caja = (e) => h('span', { class: 'caja', 'aria-hidden': 'true' }, e === 'si' ? ico('visto') : null);
let reloj; function avisa(texto, accion) { const a = $('#aviso'); clearTimeout(reloj); a.replaceChildren(h('span', null, texto), accion ?? ''); reloj = setTimeout(() => a.replaceChildren(), accion ? 7000 : 3500); }

// ---------- el detalle de las metas, en un módulo
let abierto = false;
function pintaModulo(nuevo) {
  const x = $('#modulo'); x.hidden = !abierto; document.body.classList.toggle('con-modulo', abierto); if (!abierto) return x.replaceChildren();
  x.replaceChildren(h('div', { class: 'mod mod-metas', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Tus metas' }, h('header', { class: 'mod-cab' }, h('h2', null, 'Tus ', h('span', { class: 'px' }, 'metas')), h('button', { class: 'cierra', type: 'button', 'aria-label': 'Cerrar', onclick: () => modulo(false) }, ico('cruz'))), h('div', { class: 'mod-cuerpo' }, franja.detalle())));
  if (nuevo) x.querySelector('.cierra').focus({ preventScroll: true });
}
const modulo = (si) => { abierto = si; pintaModulo(true); };
$('#modulo').addEventListener('click', (e) => { if (e.target.id === 'modulo') modulo(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && abierto) modulo(false); });

// la manija entre el panel y el chat (solo en computador): se arrastra para ensanchar o achicar el panel, de 220 px al 60 % del ancho.
// El ancho se guarda en este aparato; doble clic, ancho por defecto. Con el teclado: flechas ←/→ de a 24 px, Inicio vuelve al de por defecto.
const ANCHO = 'mi-oficina-panel-ancho', ANCHO_MIN = 220, ANCHO_MAX = 0.6;
function ponAncho(m, w) {
  if (w == null) { m.style.removeProperty('--cm-ancho'); m.style.removeProperty('--cm-ancho-turno'); return; }
  m.style.setProperty('--cm-ancho', `${w}px`); m.style.setProperty('--cm-ancho-turno', `${Math.max(w, 300)}px`);
}
function creaManija() {
  const tope = (m, w) => Math.round(Math.min(Math.max(w, ANCHO_MIN), Math.max(ANCHO_MIN, m.clientWidth * ANCHO_MAX)));
  const guarda = (w) => { try { if (w == null) localStorage.removeItem(ANCHO); else localStorage.setItem(ANCHO, String(w)); } catch {} };
  const actual = (m) => panel.nodo.getBoundingClientRect().width || ANCHO_MIN;
  const fija = (m, w) => { const x = w == null ? null : tope(m, w); ponAncho(m, x); guarda(x); manija.setAttribute('aria-valuenow', String(Math.round(x ?? actual(m)))); };
  let arrastra = null;
  const manija = h('div', { class: 'cm-manija', role: 'separator', 'aria-orientation': 'vertical', 'aria-label': 'Ancho del panel: arrastra, o usa las flechas; doble clic vuelve al ancho de siempre', tabindex: '0', title: 'Arrastra para cambiar el ancho del panel · doble clic: ancho de siempre',
    onpointerdown: (e) => { if (e.button !== 0) return; e.preventDefault(); const m = manija.parentNode; arrastra = { x0: e.clientX, w0: actual(m) }; manija.setPointerCapture(e.pointerId); m.classList.add('arrastrando'); },
    onpointermove: (e) => { if (!arrastra) return; const m = manija.parentNode; ponAncho(m, tope(m, arrastra.w0 + e.clientX - arrastra.x0)); },
    onpointerup: (e) => { if (!arrastra) return; const m = manija.parentNode; fija(m, arrastra.w0 + e.clientX - arrastra.x0); arrastra = null; m.classList.remove('arrastrando'); },
    onpointercancel: () => { arrastra = null; manija.parentNode?.classList.remove('arrastrando'); },
    ondblclick: () => fija(manija.parentNode, null),
    onkeydown: (e) => { const m = manija.parentNode, d = { ArrowLeft: -24, ArrowRight: 24 }[e.key]; if (d) { e.preventDefault(); fija(m, actual(m) + d); } else if (e.key === 'Home') { e.preventDefault(); fija(m, null); } } });
  return manija;
}
function creaMando() {
  const m = h('div', { class: 'mando' }, panel.nodo, creaManija(), h('div', { class: 'cm-charla' }, chat.nodo));
  let w = null; try { w = Number(localStorage.getItem(ANCHO)) || null; } catch {} if (w) ponAncho(m, Math.max(ANCHO_MIN, w));   // el 60 % lo pone el CSS (min(…, 60%)), así una ventana más angosta no lo deja enorme
  return m;
}

// ---------- armar y refrescar
const A = await fetch('/api/ajustes', { cache: 'no-store' }).then((r) => (r.status === 401 ? location.replace('/entrar') : r.json())).catch(() => null) ?? {};
const nombre = A.nombre || 'AGENT UI', corte = nombre.lastIndexOf(' '); $('#barra .marca').replaceChildren(corte < 0 ? nombre : nombre.slice(0, corte + 1), corte < 0 ? '' : h('b', null, nombre.slice(corte + 1)));
yo.monta(GRABAR ? [] : A.equipo ?? [], $('#quien-soy'));
$('#btn-grabar').setAttribute('aria-pressed', String(GRABAR));
$('#btn-grabar').addEventListener('click', () => { const u = new URL(location.href); if (GRABAR) u.searchParams.delete('grabar'); else u.searchParams.set('grabar', '1'); location.href = u; });
const franja = creaFranja({ h, ejemplo: GRABAR, alTocar: () => modulo(true) }); $('#barra .marca').after(franja.nodo);
let panel = null;
const chat = creaChats({ h, ico, avisa, ejemplo: GRABAR, alCard: (c) => panel.abreCard(c), alElegir: (id) => panel?.alElegir(id), alCambiar: (n) => { document.title = `${n ? `(${n}) ` : ''}${nombre}`; } });
panel = creaPanel({ h, chat, avisa, cara, caja, ejemplo: GRABAR, cajon: '(max-width: 759px)' });
$('#pantalla').replaceChildren(creaMando()); panel.pinta(); chat.muestra(true); franja.muestra(true); franja.trae();
const refresca = () => { if (document.hidden) return; franja.trae(); panel.trae(chat.actual()); };
setInterval(refresca, 30000); document.addEventListener('visibilitychange', refresca);
