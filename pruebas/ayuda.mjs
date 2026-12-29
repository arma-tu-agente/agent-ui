// Lo que usan las pruebas: una pantalla de verdad en un puerto libre, con sus datos en una carpeta temporal, y navegadores de mentira.
//   node --test pruebas/*.test.mjs          (PRUEBAS_TMP: dónde dejar las carpetas temporales; si no, la del sistema)
import { spawn, execFile } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net'; import http from 'node:http'; import { fileURLToPath } from 'node:url';
export const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
const puertoLibre = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
export const corre = (args, { env = {} } = {}) => new Promise((ok) => { const h = execFile('node', args, { cwd: RAIZ, env: { ...process.env, NODE_NO_WARNINGS: '1', ...env }, timeout: 60000 }, (e, salida, error) => ok({ codigo: e ? e.code ?? 1 : 0, salida, error })); h.stdin.end(); });
// las pantallas prendidas por este proceso: si termina sin apagarlas (una prueba que falla a medias), se apagan igual
const vivas = new Set(); process.on('exit', () => { for (const h of vivas) try { h.kill(); } catch {} });
// una pantalla corriendo. publico: el dominio (para probar lo que llega «de internet»: se le habla con http.request y la cabecera Host)
export async function pantalla({ publico = '', mas = {} } = {}) {
  const tmp = fs.mkdtempSync(path.join(process.env.PRUEBAS_TMP || os.tmpdir(), 'agent-ui-prueba-')), puerto = await puertoLibre(), datos = path.join(tmp, 'datos'); fs.mkdirSync(datos, { recursive: true });
  const env = { OFICINA_DATOS: datos, OFICINA_PUERTO: String(puerto), OFICINA_PUBLICO: publico, OFICINA_DUENO: 'Dueña de Prueba', OFICINA_PRUEBA_SIN_ENV: '1', ...mas };
  const o = { tmp, datos, puerto, env, base: `http://127.0.0.1:${puerto}`, publico, registro: '', hijo: null };
  o.prende = async () => {
    // la entrada queda abierta hacia esta prueba: si la prueba muere, se cierra y la pantalla se apaga sola (OFICINA_PRUEBA_ATADA, en servidor.mjs)
    o.hijo = spawn('node', ['servidor.mjs'], { cwd: RAIZ, env: { ...process.env, NODE_NO_WARNINGS: '1', ...env, OFICINA_PRUEBA_ATADA: '1' }, stdio: ['pipe', 'pipe', 'pipe'] }); o.hijo.stdin.on('error', () => {}); vivas.add(o.hijo); o.hijo.once('exit', () => vivas.delete(o.hijo));
    o.hijo.stdout.on('data', (d) => { o.registro += d; }); o.hijo.stderr.on('data', (d) => { o.registro += d; });
    for (let i = 0; i < 100 && !o.registro.includes('PID'); i++) await dormir(50); if (!o.registro.includes('PID')) throw new Error(`la pantalla no partió: ${o.registro}`);
  };
  o.apaga = async () => { if (o.hijo) { o.hijo.kill(); await new Promise((ok) => o.hijo.once('exit', ok)); o.hijo = null; } };
  o.borra = async () => { await o.apaga(); fs.rmSync(tmp, { recursive: true, force: true }); };
  return o;
}
// un navegador de mentira: guarda sus galletas (la de sesión y la de aparato) y manda el origen, como uno de verdad
export function navegador(o) {
  const origen = o.publico ? `https://${o.publico}` : o.base, n = { galleta: '', puesta: '', aparato: '', puestaAparato: '' };
  // a la pantalla «pública» se le habla como lo haría el túnel: Host con el dominio y la dirección de quien llama
  const pide = (ruta, { metodo = 'GET', cabeceras = {}, cuerpo = null } = {}) => new Promise((ok, mal) => {
    const r = http.request({ host: '127.0.0.1', port: o.puerto, path: ruta, method: metodo, headers: { ...(o.publico ? { Host: o.publico, 'cf-connecting-ip': n.ip ?? '203.0.113.7', 'x-forwarded-proto': 'https' } : {}), ...(n.galleta || n.aparato ? { Cookie: [n.galleta, n.aparato].filter(Boolean).join('; ') } : {}), ...(cuerpo != null ? { 'Content-Length': Buffer.byteLength(cuerpo) } : {}), ...cabeceras } }, (res) => {
      const p = []; res.on('data', (d) => p.push(d)); res.on('end', () => { const texto = Buffer.concat(p).toString('utf8'); let json = null; try { json = JSON.parse(texto); } catch {} const SC = res.headers['set-cookie'] ?? [], sc = SC.find((c) => !/aparato/.test(c.split('=')[0])), ap = SC.find((c) => /aparato/.test(c.split('=')[0])); if (sc) { n.puesta = sc; n.galleta = sc.split(';')[0].endsWith('=') ? '' : sc.split(';')[0]; } if (ap) { n.puestaAparato = ap; n.aparato = ap.split(';')[0]; } ok({ status: res.statusCode, cabeceras: res.headers, texto, json }); });
    }); r.on('error', mal); if (cuerpo != null) r.write(cuerpo); r.end();
  });
  n.pide = pide; n.get = (ruta, cabeceras) => pide(ruta, { cabeceras });
  n.post = (ruta, d, cabeceras = {}) => pide(ruta, { metodo: 'POST', cabeceras: { 'Content-Type': 'application/json', Origin: origen, ...cabeceras }, cuerpo: typeof d === 'string' ? d : JSON.stringify(d) });
  n.form = (ruta, campos, cabeceras = {}) => pide(ruta, { metodo: 'POST', cabeceras: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: origen, ...cabeceras }, cuerpo: new URLSearchParams(campos).toString() });
  return n;
}
// un pedido que se queda a medias: manda las cabeceras y un pedazo del cuerpo, y lo termina cuando se llame a sigue(). Para probar que la sesión se revisa al final.
export function aMedias(o, ruta, d, cabeceras = {}) {
  const b = JSON.stringify(d); let r;
  const fin = new Promise((ok) => { r = http.request({ host: '127.0.0.1', port: o.puerto, path: ruta, method: 'POST', headers: { ...(o.publico ? { Host: o.publico, 'cf-connecting-ip': '203.0.113.9', 'x-forwarded-proto': 'https' } : {}), 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(b), ...cabeceras } }, (res) => { let t = ''; res.on('data', (x) => { t += x; }); res.on('end', () => ok({ status: res.statusCode, texto: t })); }); r.on('error', () => ok({ status: 0, texto: '' })); r.write(b.slice(0, 6)); });
  return { fin, sigue: () => { try { r.end(b.slice(6)); } catch {} return fin; } };
}
