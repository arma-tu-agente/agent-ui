// agent-ui · servidor local. Node puro, solo en 127.0.0.1. Muestra el chat, el panel y las metas de tus agentes, y anota lo que contestas en la carpeta de datos.
//   node servidor.mjs          → http://127.0.0.1:3068   (otro puerto: OFICINA_PUERTO=3080 node servidor.mjs)
// Si la expones a internet con un túnel, pon tu dominio en OFICINA_PUBLICO: desde ahí todo pide la clave (candado.mjs). En este computador no pide clave.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import crypto from 'node:crypto';
import { agentes, delDueno, esCon, esId, limpio, nuevos, sello, pinta as pintaAgente, CON, COLORES, MAX } from './mensajes.mjs';
import { sesion, entra, crea, cierra, frenado, ipDe, aparatoDe, pEntrar, pCrear } from './candado.mjs';
import { leeMetas, ejemplo as metasEjemplo } from './metas.mjs';
import { publicado, respuestas, conEstado, busca, anota, huella, ejemplo as panelEjemplo, DECISION, MASINFO } from './paneles.mjs';
import { PUERTO, PUBLICO, DATOS, DUENO, NOMBRE, EQUIPO, COLOR, COLOR2, AVISOS } from './ajustes.mjs';
const HOST = '127.0.0.1', PUB = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'), DECISIONES = path.join(DATOS, 'decisiones.jsonl');
const TIPO = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const SEGURO = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self' blob:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
const manda = (res, codigo, cuerpo, tipo = 'application/json; charset=utf-8', extra = {}) => { res.writeHead(codigo, { 'Content-Type': tipo, 'Cache-Control': 'no-store', ...SEGURO, ...extra }); res.end(typeof cuerpo === 'string' || Buffer.isBuffer(cuerpo) ? cuerpo : JSON.stringify(cuerpo)); };
// Un pedido (JSON o formulario) tiene 15 segundos para terminar de llegar; si no, se responde 408 y se corta. Así nadie deja un pedido a medias esperando su momento.
// OFICINA_PRUEBA_CUERPO_MS: solo para las pruebas.
const PLAZO_CUERPO = Number(process.env.OFICINA_PRUEBA_CUERPO_MS) || 15000;
const cuerpo = (req, tope = 4096) => new Promise((ok, mal) => {
  let n = 0; const p = [], reloj = setTimeout(() => { p.length = 0; mal(Object.assign(new Error('tardó demasiado'), { codigo: 408 })); setTimeout(() => req.destroy(), 250).unref(); }, PLAZO_CUERPO);
  req.on('data', (d) => { n += d.length; if (n > tope) { p.length = 0; clearTimeout(reloj); mal(Object.assign(new Error('muy largo'), { codigo: 413 })); } else p.push(d); });
  req.on('end', () => { clearTimeout(reloj); ok(Buffer.concat(p).toString('utf8')); }); req.on('error', (e) => { clearTimeout(reloj); mal(e); });
});
// por internet, la sesión se mira de nuevo después de recibir el pedido: si se cerró en el camino, no se ejecuta
const vigente = (req) => !req.publico || Boolean(sesion(req));
const origenOk = (req) => { const o = req.headers.origin; return req.publico ? o === `https://${PUBLICO}` : !o || MIOS.has(o.replace(/^http:\/\//, '')); };
// los mismos controles para todo lo que escribe: tipo, origen, tamaño y campos. Devuelve null si ya respondió que no.
async function recibe(req, res, campos, tope) {
  if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) return manda(res, 415, { error: 'Solo JSON' }), null;
  if (!origenOk(req)) return manda(res, 403, { error: 'Origen no permitido' }), null;
  let d; try { d = JSON.parse(await cuerpo(req, tope)); } catch (e) { return manda(res, e.codigo ?? 400, { error: e.codigo === 408 ? 'El pedido tardó demasiado en llegar' : 'No se pudo leer' }, undefined, e.codigo === 408 ? { Connection: 'close' } : {}), null; }
  if (!vigente(req)) return manda(res, 401, { error: 'Falta la clave' }), null;
  if (!d || typeof d !== 'object' || Array.isArray(d) || Object.keys(d).some((k) => !campos.includes(k))) return manda(res, 400, { error: 'Campos no válidos' }), null;
  return d;
}
// quién escribe: uno de los nombres de OFICINA_EQUIPO. Dice quién es, no lo prueba: la clave es la misma para todos. Sin equipo, o si una página vieja no lo manda, firma el dueño
const quienOk = (q) => q == null || EQUIPO.includes(q), firmaDe = (q) => q ?? DUENO;
// el chat: GET trae lo que hay después de la línea «desde»; POST guarda uno tuyo. 2.000 caracteres caben de sobra en 16 KB.
async function mensajes(req, res, u) {
  const conOk = (c) => esCon(c) && agentes().some((a) => a.id === c);   // solo conversaciones de agentes anotados
  if (req.method === 'GET') { const d = u.searchParams.get('desde') ?? '0', c = u.searchParams.get('con') ?? CON; return /^\d{1,9}$/.test(d) && conOk(c) ? manda(res, 200, { ahora: sello(), ...nuevos(Number(d), c) }) : manda(res, 400, { error: 'Datos no válidos' }); }
  if (req.method !== 'POST') return manda(res, 405, { error: 'Solo GET o POST' });
  const d = await recibe(req, res, ['id', 'texto', 'con', 'quien'], 16384); if (!d) return; const con = d.con ?? CON;
  const texto = typeof d.texto === 'string' ? limpio(d.texto) : ''; if (!esId(d.id) || !texto || d.texto.length > MAX || !conOk(con) || !quienOk(d.quien)) return manda(res, 400, { error: 'Datos no válidos' });
  const r = delDueno(d.id, texto, con, null, firmaDe(d.quien)); return r.choque ? manda(res, 409, { error: 'Ese mensaje ya existe con otro texto' }) : manda(res, 200, { ok: true, repetido: Boolean(r.repetido), mensaje: r.mensaje });
}
// el panel de cada agente (paneles.mjs): GET lo trae con el estado de cada card; responder una card la anota y la deja como mensaje tuyo en el chat de ese agente
//   «masinfo» (Más info) también va al chat y se anota, pero la card sigue pendiente
const conOk = (c) => esCon(c) && agentes().some((a) => a.id === c);
const panelDe = (con) => { const p = publicado(con); return p && conEstado(p, respuestas(con)); };
async function panel(req, res, u) {
  if (req.method !== 'GET') return manda(res, 405, { error: 'Solo GET' }); const con = u.searchParams.get('con') ?? CON; if (!conOk(con)) return manda(res, 400, { error: 'Datos no válidos' });
  if (u.searchParams.get('grabar') === '1') return manda(res, 200, { con, ...panelEjemplo() });   // modo Grabar: nunca lo real
  const p = panelDe(con); return manda(res, 200, p ? { con, ...p } : { con, areas: null });
}
async function responderCard(req, res) {
  const d = await recibe(req, res, ['con', 'card', 'decision', 'comentario', 'elige', 'quien']); if (!d) return;
  const { con, card, decision, comentario = '', elige = null } = d;
  if (!conOk(con) || typeof card !== 'string' || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(card) || !['dale', 'cambiar', 'despues', 'masinfo', 'descartar'].includes(decision) || typeof comentario !== 'string' || comentario.length > 600 || !quienOk(d.quien)) return manda(res, 400, { error: 'Datos no válidos' });
  const dicho = limpio(comentario); if (decision === 'cambiar' && !dicho) return manda(res, 400, { error: 'Falta decir qué cambiamos' });
  const p = panelDe(con), x = p && busca(p, card); if (!x) return manda(res, 400, { error: 'Esa card no está en el panel' });
  let elegidas = '';
  if (elige != null) {
    const o = x.card.opciones ?? []; if (decision !== 'dale' || !Array.isArray(elige) || !elige.length || elige.length > o.length || elige.some((i) => !Number.isInteger(i) || i < 0 || i >= o.length) || new Set(elige).size !== elige.length || (x.card.modo !== 'varias' && elige.length > 1)) return manda(res, 400, { error: 'Opciones no válidas' });
    elegidas = [...elige].sort((a, b) => a - b).map((i) => `${i + 1}. ${o[i]}`).join(' · ');
  }
  const etiqueta = `${x.area.titulo} · ${x.card.titulo.replace(/\s+/g, ' ')}`.slice(0, 400), dice = elegidas ? `Elige: ${elegidas}` : decision === 'cambiar' ? `Cambiar: ${dicho}` : decision === 'masinfo' ? MASINFO : `${decision === 'descartar' ? `Descartar: ${x.card.titulo.replace(/\s+/g, ' ')}` : DECISION[decision]}${decision !== 'cambiar' && dicho ? ` (comentario: ${dicho.replace(/\s+/g, ' ')})` : ''}`;
  const texto = `📋 ${etiqueta} → ${dice}`.slice(0, MAX * 2), r = delDueno(crypto.randomUUID(), texto, con, { id: card, area: x.area.id, etiqueta }, firmaDe(d.quien)); if (!r.mensaje) return manda(res, 500, { error: 'No se pudo anotar' });
  const cuando = sello(), coment = elegidas ? `Elige: ${elegidas}` : dicho;
  anota({ cuando, con, card, area: x.area.id, huella: huella(x.card), decision, comentario: coment, mensaje: r.mensaje.id });
  if (con === CON && decision !== 'masinfo') {   // el de la marca además en decisiones.jsonl (menos «Más info», que no decide nada): es el mismo archivo donde Mi oficina deja las decisiones
    fs.mkdirSync(DATOS, { recursive: true }); fs.appendFileSync(DECISIONES, `${JSON.stringify({ cuando, id: card, que: `${x.card.origen ?? x.area.titulo}: ${x.card.titulo}`, decision, comentario: coment.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim() })}\n`, { mode: 0o600 });
  }
  return manda(res, 200, { ok: true, mensaje: r.mensaje });
}
// el color de la ficha de un agente: uno de los 8 de la paleta, o null para sacarlo
async function colorAgente(req, res) {
  const d = await recibe(req, res, ['con', 'color']); if (!d) return;
  if (!conOk(d.con) || !(d.color === null || COLORES.includes(d.color))) return manda(res, 400, { error: 'Datos no válidos' });
  pintaAgente(d.con, d.color); return manda(res, 200, { ok: true, con: d.con, color: d.color });
}
const FORM = { 'Content-Security-Policy': SEGURO['Content-Security-Policy'].replace("form-action 'none'", "form-action 'self'"), 'X-Robots-Tag': 'noindex, nofollow' };
const LIBRES = new Set(['/marca.css', '/candado.css', '/candado.js', '/fuentes/Nunito.ttf', '/fuentes/Silkscreen-Regular.ttf']);
// Lo que llega de internet. Devuelve true si ya respondió; false si hay sesión y puede seguir.
async function puerta(req, res, ruta) {
  const ip = ipDe(req), ap = aparatoDe(req), html = 'text/html; charset=utf-8', irse = (a, galleta) => { manda(res, 303, '', html, { Location: a, ...(galleta ? { 'Set-Cookie': galleta } : {}), ...FORM }); return true; };
  if (LIBRES.has(ruta) && req.method === 'GET') return false;
  const s = sesion(req);
  if (req.method === 'POST' && ['/entrar', '/crear-clave', '/salir'].includes(ruta)) {
    if (req.headers.origin !== `https://${PUBLICO}` || !/^application\/x-www-form-urlencoded\b/.test(req.headers['content-type'] ?? '')) return manda(res, 403, 'No', 'text/plain; charset=utf-8'), true;
    if (ruta === '/salir') return irse('/entrar', s ? cierra(s) : null);
    const pag = ruta === '/entrar' ? pEntrar : pCrear, muchos = (corto) => (manda(res, 429, pag(corto ? 'Hay muchos intentos a la vez. Prueba de nuevo en unos segundos.' : 'Muchos intentos. Espera 15 minutos.'), html, { ...FORM, 'Retry-After': corto ? '5' : '900' }), true); if (frenado(ip, ap)) return muchos(false);
    const q = new URLSearchParams(await cuerpo(req));
    if (ruta === '/entrar') { const g = await entra(q.get('clave'), ip, ap); return g.frenado ? muchos(g.corto) : g.galleta ? irse('/', g.galleta) : (manda(res, 401, pEntrar('Esa clave no es. Prueba de nuevo.'), html, FORM), true); }
    const c = await crea(q.get('token'), q.get('clave'), q.get('otra'), ip); return c.frenado ? muchos(c.corto) : c.galleta ? irse('/', c.galleta) : (manda(res, 400, pCrear(c.error), html, FORM), true);
  }
  if (req.method === 'GET' && ruta === '/entrar') return s ? irse('/') : (manda(res, 200, pEntrar(), html, FORM), true);
  if (req.method === 'GET' && ruta === '/crear-clave') return manda(res, 200, pCrear(), html, FORM), true;
  if (s) return false;
  if (ruta.startsWith('/api/')) return manda(res, 401, { error: 'Falta la clave' }), true;
  return irse('/entrar');
}
const MIOS = new Set([`${HOST}:${PUERTO}`, `localhost:${PUERTO}`]);
http.createServer(async (req, res) => {
  try {
    const deRed = Boolean(req.headers['cf-connecting-ip'] || req.headers['cf-ray'] || req.headers['x-forwarded-for']); req.publico = Boolean(PUBLICO) && req.headers.host === PUBLICO;
    if (req.publico !== deRed || (!req.publico && !MIOS.has(req.headers.host ?? ''))) return manda(res, 403, { error: 'No' });   // corta páginas ajenas que apunten a este puerto
    let u; try { u = new URL(req.url, `http://${HOST}`); } catch { return manda(res, 400, { error: 'No' }); }   // «//» y parecidas no son una dirección
    const ruta = decodeURIComponent(u.pathname);
    if (req.publico) { res.setHeader('Strict-Transport-Security', 'max-age=31536000'); res.setHeader('X-Robots-Tag', 'noindex, nofollow'); if (await puerta(req, res, ruta)) return; }
    if (ruta === '/marca.css') return manda(res, 200, `:root { --rosa: ${COLOR}; --celeste: ${COLOR2}; }\n`, TIPO['.css']);   // tus colores (OFICINA_COLOR y OFICINA_COLOR2)
    if (ruta === '/api/ajustes') return req.method === 'GET' ? manda(res, 200, { nombre: NOMBRE, equipo: EQUIPO }) : manda(res, 405, { error: 'Solo GET' });
    if (ruta === '/api/mensajes') return await mensajes(req, res, u);
    if (ruta === '/api/panel') return await panel(req, res, u);   // el panel del agente elegido; la puerta ya pidió la clave
    if (ruta === '/api/panel/responder') return req.method === 'POST' ? await responderCard(req, res) : manda(res, 405, { error: 'Solo POST' });
    if (ruta === '/api/metas') return req.method === 'GET' ? manda(res, 200, u.searchParams.get('grabar') === '1' ? metasEjemplo() : (leeMetas() ?? { sprint: null, metas: null })) : manda(res, 405, { error: 'Solo GET' });   // las metas de arriba ({ sprint, metas }); solo lee (las escribe el agente con chat.mjs meta); la puerta ya pidió la clave
    if (ruta === '/api/agentes/color') return req.method === 'POST' ? await colorAgente(req, res) : manda(res, 405, { error: 'Solo POST' });   // el color de su ficha (colores.json)
    if (ruta === '/api/agentes') return req.method === 'GET' ? manda(res, 200, { agentes: agentes() }) : manda(res, 405, { error: 'Solo GET' });   // con quién se puede hablar y quién está escuchando
    if (req.method !== 'GET' && req.method !== 'HEAD') return manda(res, 405, { error: 'No' });
    const f = path.normalize(path.join(PUB, ruta === '/' ? 'index.html' : ruta)), t = TIPO[path.extname(f)]; if (!f.startsWith(PUB + path.sep) || !t || !fs.existsSync(f)) return manda(res, 404, 'No está', 'text/plain; charset=utf-8');
    return manda(res, 200, fs.readFileSync(f), t, { 'Cache-Control': /\.(png|ttf|jpg)$/.test(f) ? 'private, max-age=3600' : 'private, no-cache' });
  } catch (e) { if (e instanceof URIError || e.codigo) return res.headersSent || manda(res, e.codigo ?? 400, { error: 'No' }); console.error(new Date().toISOString(), e); if (!res.headersSent) manda(res, 500, { error: 'Algo falló al leer' }); }
}).on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está ocupado. Puede que la pantalla ya esté prendida; si no, elige otro: OFICINA_PUERTO=3080 node servidor.mjs` : e.message); process.exit(1); })
  .listen(PUERTO, HOST, () => { for (const a of AVISOS) console.log(a); console.log(`${NOMBRE}: ábrela en http://${HOST}:${PUERTO}${PUBLICO ? ` o en https://${PUBLICO}` : ''}\nDatos: ${DATOS} · PID ${process.pid}`); });
// Solo para las pruebas (OFICINA_PRUEBA_ATADA): se apaga cuando termina quien la prendió (se le cierra la entrada), así no quedan pantallas de prueba corriendo solas.
if (process.env.OFICINA_PRUEBA_ATADA) { const chao = () => process.exit(0); process.stdin.on('end', chao); process.stdin.on('close', chao); process.stdin.on('error', chao); process.stdin.resume(); }
