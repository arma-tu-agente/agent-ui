#!/usr/bin/env node
// Comprueba, desde afuera, que tu pantalla publicada no le muestra nada a quien no tiene clave.
//   node comprueba.mjs https://agentes.tuempresa.cl            (con --freno prueba además que el tope de intentos corta)
// Córrelo desde OTRO computador o con otra conexión: pide lo mismo que pediría un desconocido, sin ninguna clave ni credencial tuya.
// Gasta 1 de los 5 intentos de clave que tiene esa conexión cada 15 minutos. Con --freno gasta 6 a propósito.
// Qué NO prueba: que tu clave sea difícil de adivinar, ni lo que ve alguien que ya entró, ni tu computador. Detalle en TUNEL.md.
import http from 'node:http'; import https from 'node:https'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';

// lo que guarda datos: nada de esto puede responder 200 sin sesión
const DATOS = ['/', '/index.html', '/agente.js', '/api/ajustes', '/api/mensajes', '/api/mensajes?desde=0&con=marca', '/api/agentes', '/api/metas', '/api/panel', '/api/panel?con=marca'];
// archivos del computador: ni la carpeta de datos, ni el código, ni rutas que suben de carpeta
const ARCHIVOS = ['/mensajes.jsonl', '/datos-ejemplo/oficina/mensajes.jsonl', '/candado/clave.json', '/candado/sesiones.json', '/agentes.json', '/servidor.mjs', '/ajustes.mjs', '/.git/config', '/.env', '/chat.mjs', '/../ajustes.mjs', '/../../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/..%2f..%2fetc%2fpasswd', '/fuentes/..%2f..%2fajustes.mjs', '//etc/passwd'];
const azar = (n = 32) => crypto.randomBytes(n).toString('base64url');

// un pedido crudo: la ruta va tal cual (sin que nadie la «arregle»), no sigue redirecciones y no espera más de 4 segundos el cuerpo (un flujo abierto no termina nunca)
export function pedidor(base) {
  const lib = base.protocol === 'https:' ? https : http;
  return (ruta, { metodo = 'GET', cabeceras = {}, cuerpo = null, hacia = base, con = lib } = {}) => new Promise((ok) => {
    let listo = false; const fin = (r) => { if (!listo) { listo = true; ok(r); } };
    const p = con.request({ host: hacia.hostname, port: hacia.port || (con === https ? 443 : 80), path: ruta, method: metodo, headers: { 'User-Agent': 'comprueba-agent-ui', Accept: '*/*', ...(cuerpo != null ? { 'Content-Length': Buffer.byteLength(cuerpo) } : {}), ...cabeceras }, timeout: 15000 }, (res) => {
      const t = []; let n = 0; const cierra = () => { fin({ status: res.statusCode, cabeceras: res.headers, texto: Buffer.concat(t).toString('utf8') }); p.destroy(); };
      res.on('data', (d) => { if (n < 65536) { t.push(d); n += d.length; } }); res.on('end', cierra); res.on('error', cierra); setTimeout(cierra, 4000).unref();
    });
    p.on('timeout', () => p.destroy(new Error('no respondió en 15 segundos'))); p.on('error', (e) => fin({ status: 0, error: e.code || e.message, cabeceras: {}, texto: '' })); if (cuerpo != null) p.write(cuerpo); p.end();
  });
}

export async function comprueba(direccion, { freno = false, origen = null, dice = () => {} } = {}) {
  const base = new URL(direccion), pide = pedidor(base), ORIGEN = origen ?? base.origin, R = [];
  const anota = (ok, que, detalle = '') => { R.push({ ok, que, detalle }); dice(`${ok === true ? '  bien ' : ok === false ? '  MAL  ' : '  ojo  '} ${que}${detalle ? ` · ${detalle}` : ''}`); };
  const form = (campos, o = ORIGEN) => ({ metodo: 'POST', cabeceras: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: o }, cuerpo: new URLSearchParams(campos).toString() });

  // 1 · ¿hay una pantalla ahí? Sin esto, todo lo demás «pasaría» igual contra una dirección caída.
  dice(`\n1 · ¿Responde agent-ui en ${base.host}?`);
  const e = await pide('/entrar');
  if (e.status === 0) { anota(false, 'No se llega a esa dirección', `${e.error}. Si usas una red privada (Tailscale) y este computador está fuera de ella, eso es justo lo esperado: desde afuera no existe.`); return { R, llega: false }; }
  if (e.status === 403 && /"error":"No"/.test(e.texto)) { anota(false, 'La pantalla rechaza todo lo que llega por esta dirección', 'OFICINA_PUBLICO no calza con este nombre, o el túnel cambia la cabecera Host. Nadie puede entrar así, tampoco tu equipo.'); return { R, llega: false }; }
  const sinClave = /Todavía no hay clave/.test(e.texto);
  if (e.status !== 200 || !/content="agent-ui"/.test(e.texto) || !(sinClave || /<form/i.test(e.texto))) { anota(false, 'En /entrar no responde agent-ui', `respondió ${e.status}. Revisa que el túnel apunte al puerto de la pantalla y que la pantalla esté prendida.`); return { R, llega: false }; }
  anota(true, 'Responde la página de entrada de agent-ui');
  if (sinClave) anota(null, 'Todavía no hay clave creada', 'así la dirección no muestra nada, pero tampoco puedes entrar: créala con «node candado.mjs enlace».');

  // 2 · sin clave
  dice('\n2 · Sin clave, ¿se ve algo?');
  const fugas = [];
  for (const ruta of [...DATOS, ...ARCHIVOS]) { const r = await pide(ruta); if (r.status === 0 || (r.status >= 200 && r.status < 300)) fugas.push(`${ruta} → ${r.status || r.error}`); }
  anota(fugas.length === 0, `${DATOS.length} direcciones con datos y ${ARCHIVOS.length} rutas de archivos, sin sesión`, fugas.length ? `respondieron: ${fugas.join(', ')}` : 'ninguna entrega nada');
  const raiz = await pide('/'); anota(raiz.status === 303 && raiz.cabeceras.location === '/entrar', 'La portada manda a la página de entrada', `respondió ${raiz.status}`);

  // 3 · con credenciales inventadas
  dice('\n3 · Con una sesión o una credencial inventada, ¿entra?');
  const falsas = [];
  for (const [ruta, cab] of [['/api/ajustes', { Cookie: `__Host-oficina=${azar()}` }], ['/api/mensajes', { Cookie: `__Host-oficina=${azar()}; __Host-oficina-aparato=${azar()}` }], ['/api/agentes', { Authorization: `Bearer ${azar()}` }]]) { const r = await pide(ruta, { cabeceras: cab }); if (r.status === 0 || (r.status >= 200 && r.status < 300)) falsas.push(`${ruta} → ${r.status || r.error}`); }
  anota(falsas.length === 0, 'Sesiones y credenciales inventadas', falsas.length ? `entraron: ${falsas.join(', ')}` : 'todas rechazadas');

  // 4 · una clave mala, y un formulario mandado desde otra página
  dice('\n4 · ¿La entrada rechaza lo que no corresponde?');
  const ajena = await pide('/entrar', form({ clave: azar(12) }, 'https://pagina-ajena.example'));
  anota(ajena.status === 403, 'Un formulario mandado desde otra página', `respondió ${ajena.status}`);
  const mala = await pide('/entrar', form({ clave: azar(12) }));
  anota([401, 429].includes(mala.status) && !mala.cabeceras['set-cookie'], 'Una clave inventada', mala.status === 429 ? 'el tope de intentos ya estaba cortando a esta conexión' : `respondió ${mala.status}${mala.cabeceras['set-cookie'] ? ' y dejó una cookie' : ''}`);
  if (freno) {
    // cada intento dice venir de otra dirección: si lo que hay delante no pisa esas cabeceras, el tope no corta y sale MAL
    let corte = 0; for (let i = 2; i <= 8 && !corte; i++) { const f = form({ clave: azar(12) }); for (const h of ['X-Real-IP', 'X-Forwarded-For']) f.cabeceras[h] = `198.51.100.${i}`; const r = await pide('/entrar', f); if (r.status === 429) corte = i; else if (r.status !== 401) break; }
    anota(corte > 0 && corte <= 6, 'El tope de intentos', corte ? `cortó al intento ${corte}. Desde esta conexión nadie entra por 15 minutos.` : 'siguió aceptando después de 8 intentos que decían venir de direcciones distintas: lo que hay delante deja pasar una dirección inventada, así que el tope no sirve.');
  }

  // 5 · cabeceras
  dice('\n5 · ¿La página viene con sus seguros?');
  const c = e.cabeceras, faltan = [[/max-age=\d{7,}/.test(c['strict-transport-security'] ?? ''), 'Strict-Transport-Security'], [/noindex/.test(c['x-robots-tag'] ?? ''), 'X-Robots-Tag: noindex'], [/default-src 'none'/.test(c['content-security-policy'] ?? ''), 'Content-Security-Policy'], [c['x-frame-options'] === 'DENY', 'X-Frame-Options: DENY'], [!c['set-cookie'], 'sin cookies antes de entrar']].filter(([ok]) => !ok).map(([, n]) => n);
  anota(faltan.length === 0, 'Solo HTTPS de ahí en adelante, fuera de los buscadores y sin marcos', faltan.length ? `falta: ${faltan.join(', ')}. Puede que el túnel las esté quitando.` : '');

  // 6 · http sin candado
  if (base.protocol === 'https:') {
    dice('\n6 · ¿Y por http, sin candado?');
    const h = await pide('/entrar', { hacia: new URL(`http://${base.hostname}`), con: http });
    if (h.status === 0) anota(true, 'Por http no responde nada', h.error);
    else if ([301, 302, 307, 308].includes(h.status) && /^https:\/\//.test(h.cabeceras.location ?? '')) anota(true, 'Por http redirige a https');
    else if (h.status >= 200 && h.status < 300) anota(false, 'Por http entrega la página de entrada', 'una clave escrita ahí viajaría sin cifrar. En Cloudflare, prende «Always Use HTTPS».');
    else anota(null, `Por http responde ${h.status} en vez de redirigir`, 'no se ve nada, pero conviene prender «Always Use HTTPS» en Cloudflare para que redirija solo.');
  }
  return { R, llega: true };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), dir = args.find((a) => !a.startsWith('--')), prueba = process.env.OFICINA_PRUEBA_ORIGEN;
  let u; try { u = new URL(dir); } catch { console.error('Uso: node comprueba.mjs https://agentes.tuempresa.cl [--freno]'); process.exit(2); }
  if (u.protocol !== 'https:' && !(prueba && u.hostname === '127.0.0.1')) { console.error('Va la dirección pública, con https. En tu propio computador (127.0.0.1) la pantalla se comporta distinto: ahí no pasa por el túnel.'); process.exit(2); }
  console.log(`Compruebo ${u.origin} como lo vería alguien sin clave.`);
  const { R, llega } = await comprueba(u.origin, { freno: args.includes('--freno'), origen: prueba || null, dice: (t) => console.log(t) });
  const mal = R.filter((r) => r.ok === false).length, ojo = R.filter((r) => r.ok === null).length;
  console.log(!llega ? '\nNo pude comprobar nada más: primero tiene que responder la pantalla.' : mal ? `\n${mal} ${mal === 1 ? 'cosa está' : 'cosas están'} MAL. Cierra el túnel (TUNEL.md, «Cómo cerrarlo») hasta arreglarlo.` : `\nTodo bien${ojo ? `, con ${ojo} ${ojo === 1 ? 'aviso' : 'avisos'}` : ''}: sin clave, esta dirección no muestra nada.\nEsto no prueba que las claves sean difíciles de adivinar, ni lo que ve quien ya entró.`);
  process.exit(!llega ? 2 : mal ? 1 : 0);
}
