// La clave para entrar por internet (candado.mjs). Cada prueba intenta algo que no debería poder hacerse, y no lo logra.
//   node --test pruebas/*.test.mjs
import { test, describe, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { pantalla, navegador, corre, dormir, aMedias, RAIZ } from './ayuda.mjs';

const abiertas = []; after(async () => { for (const o of abiertas) await o.borra(); });
const DOMINIO = 'pantalla.ejemplo.test', CLAVE = 'clave-de-una-persona', desde = (o, ip, mas = {}) => Object.assign(navegador(o), { ip }, mas), cuenta = (R) => { const q = {}; for (const r of R) q[r.status] = (q[r.status] ?? 0) + 1; return q; };
const enlace = async (o) => (await corre(['candado.mjs', 'enlace'], { env: o.env })).salida.trim().split('#')[1];
// una pantalla publicada, con la clave ya creada desde la casa de su dueña (192.0.2.20)
async function publicada(mas = {}) { const o = await pantalla({ publico: DOMINIO, mas }); abiertas.push(o); const token = await enlace(o); await o.prende(); const yo = desde(o, '192.0.2.20'); assert.equal((await yo.form('/crear-clave', { token, clave: CLAVE, otra: CLAVE })).status, 303); return { o, yo, token }; }

describe('por internet, todo pide la clave', () => {
  test('sin clave creada no muestra nada; el enlace sirve una vez; con la clave se entra', async () => {
    const o = await pantalla({ publico: DOMINIO }); abiertas.push(o); await o.prende(); const yo = navegador(o);
    for (const r of ['/api/mensajes', '/api/agentes', '/api/panel', '/api/metas']) assert.equal((await yo.get(r)).status, 401, r);
    assert.equal((await yo.get('/')).status, 303); assert.equal((await yo.post('/api/mensajes', { id: crypto.randomUUID(), texto: 'hola' })).status, 401);
    assert.equal((await yo.form('/crear-clave', { token: 'x'.repeat(43), clave: CLAVE, otra: CLAVE })).status, 400, 'un enlace inventado no sirve');
    const token = await enlace(o); assert.equal((await yo.form('/crear-clave', { token, clave: 'corta', otra: 'corta' })).status, 400);
    const c = await yo.form('/crear-clave', { token, clave: CLAVE, otra: CLAVE }); assert.equal(c.status, 303);
    assert.match(yo.puesta, /^__Host-oficina=[A-Za-z0-9_-]{43}; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000$/); assert.equal((await yo.get('/api/agentes')).status, 200);
    const otro = desde(o, '198.51.100.9'); assert.equal((await otro.form('/crear-clave', { token, clave: 'otra-clave-distinta', otra: 'otra-clave-distinta' })).status, 400, 'el enlace no sirve dos veces');
    assert.equal((await otro.form('/entrar', { clave: 'otra-clave-distinta' })).status, 401); assert.equal((await otro.form('/entrar', { clave: CLAVE })).status, 303);
    const G = fs.readdirSync(path.join(o.datos, 'candado')).map((f) => fs.readFileSync(path.join(o.datos, 'candado', f), 'utf8')).join('\n'); assert.ok(!G.includes(CLAVE) && !G.includes(yo.galleta.split('=')[1]) && !G.includes(token), 'en el disco quedan solo huellas');
    for (const f of fs.readdirSync(path.join(o.datos, 'candado'))) assert.equal(fs.statSync(path.join(o.datos, 'candado', f)).mode & 0o777, 0o600, f);
  });
  test('un enlace usado por dos a la vez deja una sola clave', async () => {
    const o = await pantalla({ publico: DOMINIO }); abiertas.push(o); const token = await enlace(o); await o.prende();
    const R = await Promise.all(['clave-de-la-primera', 'clave-de-la-segunda'].map((c, i) => desde(o, `192.0.2.${30 + i}`).form('/crear-clave', { token, clave: c, otra: c }))); assert.deepEqual(R.map((r) => r.status).sort(), [303, 400]);
  });
  test('el pedido de otro sitio, sin origen o con otro tipo no entra', async () => {
    const { o, yo } = await publicada(), id = crypto.randomUUID();
    assert.equal((await yo.post('/api/mensajes', { id, texto: 'x' }, { Origin: 'https://pagina-ajena.example' })).status, 403); assert.equal((await yo.pide('/api/mensajes', { metodo: 'POST', cabeceras: { 'Content-Type': 'application/json' }, cuerpo: JSON.stringify({ id, texto: 'x' }) })).status, 403);
    assert.equal((await yo.form('/entrar', { clave: CLAVE }, { Origin: 'https://pagina-ajena.example' })).status, 403); assert.equal((await yo.post('/api/mensajes', 'x'.repeat(20000))).status, 413);
    assert.equal((await desde(o, '198.51.100.3', { galleta: yo.galleta }).pide('//')).status, 400, '«//» responde 400, no un error'); assert.equal((await yo.get('/api/agentes')).status, 200);
    for (const r of ['/../candado.mjs', '/..%2Fservidor.mjs', '/%2e%2e%2fajustes.mjs', '/.git/config', '/candado/clave.json']) assert.ok([400, 404].includes((await yo.get(r)).status), r);
  });
});

describe('adivinar la clave no resulta, y tampoco dejar afuera a su dueña', () => {
  test('5 intentos por dirección; una red IPv6 (/64) cuenta como una sola', async () => {
    const { red } = await import('../candado.mjs'); assert.equal(red('2001:db8:aa:1:1111:2222:3333:4444'), red('2001:db8:aa:1::9')); assert.notEqual(red('2001:db8:aa:1::1'), red('2001:db8:aa:2::1')); assert.equal(red('::ffff:203.0.113.9'), '203.0.113.9'); assert.equal(red(''), 'sin');
    const { o } = await publicada(), R = []; for (let i = 0; i < 7; i++) R.push(await desde(o, '198.51.100.50').form('/entrar', { clave: `mala-mala-${i}` })); assert.deepEqual(R.map((r) => r.status), [401, 401, 401, 401, 401, 429, 429]); assert.equal(R[6].cabeceras['retry-after'], '900');
    assert.equal((await desde(o, '198.51.100.50').form('/entrar', { clave: CLAVE })).status, 429, 'frenada, ni la buena pasa desde ahí');
    const V = await Promise.all(Array.from({ length: 20 }, (_, i) => desde(o, `2001:db8:aa:1:${(i + 1).toString(16)}:${i}:a:b`).form('/entrar', { clave: `mala-${i}` }))), q = cuenta(V); assert.ok((q[401] ?? 0) <= 5, `desde un /64 se probaron ${q[401]}`);
    assert.equal((await desde(o, '2001:db8:bb:7::1').form('/entrar', { clave: CLAVE })).status, 303, 'desde otra red, la dueña entra');
  });
  test('40 claves a la vez desde una dirección: se prueban 5, y la buena metida en el montón no entra', async () => {
    const { o } = await publicada(), R = await Promise.all(Array.from({ length: 40 }, (_, i) => desde(o, '198.51.100.78').form('/entrar', { clave: i === 30 ? CLAVE : `mala-mala-${i}` }))), q = cuenta(R);
    assert.ok((q[401] ?? 0) <= 5, `fallaron por clave ${q[401]}`); assert.equal(R[30].status, 429);
  });
  test('36 claves malas desde muchas direcciones no dejan afuera a la dueña: entra, más lento; y desde su aparato, sin fila', async () => {
    const { o, yo } = await publicada({ OFICINA_PRUEBA_LENTO_MS: '300' });
    assert.match(yo.puestaAparato, /^__Host-oficina-aparato=[A-Za-z0-9_-]{43}; Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=31536000$/);
    assert.equal((await desde(o, '198.51.100.200', { aparato: yo.aparato }).get('/api/agentes')).status, 401, 'la galleta de aparato no abre nada por sí sola');
    assert.ok(!fs.readFileSync(path.join(o.datos, 'candado', 'aparatos.json'), 'utf8').includes(yo.aparato.split('=')[1]), 'en el disco queda su huella, no la galleta');
    for (let i = 0; i < 36; i += 6) await Promise.all(Array.from({ length: 6 }, (_, j) => desde(o, `198.51.104.${i + j + 1}`).form('/entrar', { clave: `no-es-la-clave-${i + j}` })));
    const t = Date.now(), casa = desde(o, '192.0.2.21'); assert.equal((await casa.form('/entrar', { clave: CLAVE })).status, 303, 'entra con su clave'); assert.ok(Date.now() - t >= 250, 'pero más lento'); assert.equal((await casa.get('/api/mensajes')).status, 200);
    const t2 = Date.now(); assert.equal((await desde(o, '192.0.2.22', { aparato: yo.aparato }).form('/entrar', { clave: CLAVE })).status, 303); assert.ok(Date.now() - t2 < 250, 'con su aparato de siempre no hace la fila');
    const R = []; for (let i = 0; i < 7; i++) R.push(await desde(o, `192.0.2.${90 + i}`, { aparato: yo.aparato }).form('/entrar', { clave: `mala-${i}` })); assert.deepEqual(R.map((r) => r.status), [401, 401, 401, 401, 401, 429, 429], 'y el aparato tiene su propio tope: tampoco sirve para adivinar');
  });
});

describe('un pedido a medias no espera su momento', () => {
  test('cerrar la sesión corta el pedido que venía en camino', async () => {
    const { o, yo } = await publicada();
    const p = aMedias(o, '/api/mensajes', { id: crypto.randomUUID(), texto: 'TRAS-SALIR' }, { Cookie: yo.galleta, Origin: `https://${DOMINIO}` }); await dormir(200);
    const otra = desde(o, '192.0.2.40'); assert.equal((await otra.form('/entrar', { clave: CLAVE })).status, 303); assert.equal((await yo.form('/salir', {})).status, 303);
    assert.equal((await p.sigue()).status, 401); assert.ok(!fs.existsSync(path.join(o.datos, 'mensajes.jsonl')) || !fs.readFileSync(path.join(o.datos, 'mensajes.jsonl'), 'utf8').includes('TRAS-SALIR'));
  });
  test('un cuerpo que no termina de llegar se corta (15 segundos; acá, 0,7)', async () => {
    const { o, yo } = await publicada({ OFICINA_PRUEBA_CUERPO_MS: '700' }), p = aMedias(o, '/api/mensajes', { id: crypto.randomUUID(), texto: 'LENTO' }, { Cookie: yo.galleta, Origin: `https://${DOMINIO}` });
    const t = Date.now(), r = await Promise.race([p.fin, dormir(5000).then(() => ({ status: -1 }))]); assert.ok([408, 0].includes(r.status), `se cortó: ${r.status}`); assert.ok(Date.now() - t < 4000);
    assert.match(fs.readFileSync(path.join(RAIZ, 'servidor.mjs'), 'utf8'), /PLAZO_CUERPO\s*=.*15000/, 'sin la variable de prueba el plazo es de 15 segundos');
  });
});

describe('en este computador sigue igual', () => {
  test('sin dominio no pide clave, y no acepta pedidos de otras páginas', async () => {
    const o = await pantalla(); abiertas.push(o); await o.prende(); const yo = navegador(o);
    assert.equal((await yo.pide('/', { cabeceras: { Host: `127.0.0.1:${o.puerto}` } })).status, 200); assert.equal((await yo.pide('/api/agentes', { cabeceras: { Host: `127.0.0.1:${o.puerto}` } })).status, 200);
    assert.equal((await yo.pide('/api/agentes', { cabeceras: { Host: 'pagina-ajena.example' } })).status, 403); assert.equal((await yo.pide('/api/agentes', { cabeceras: { Host: `127.0.0.1:${o.puerto}`, 'x-forwarded-for': '203.0.113.5' } })).status, 403);
  });
});
