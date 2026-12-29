// Tu nombre, tus colores y tu equipo (.env), lo que llega por cada túnel, comprueba.mjs y privacidad.mjs.
//   node --test pruebas/*.test.mjs
import { test, describe, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import crypto from 'node:crypto'; import http from 'node:http'; import { execFileSync, spawn } from 'node:child_process';
import { pantalla, navegador, corre, dormir, RAIZ } from './ayuda.mjs';
const abiertas = []; after(async () => { for (const o of abiertas) await o.borra(); }); const id = () => crypto.randomUUID(), CLAVE = 'clave-de-farol-azul';
const abre = async (op) => { const o = await pantalla(op); abiertas.push(o); await o.prende(); return { o, yo: o.publico ? navegador(o) : local(o) }; };
const local = (o) => { const n = navegador(o), pide = n.pide; n.pide = (r, op = {}) => pide(r, { ...op, cabeceras: { Host: `127.0.0.1:${o.puerto}`, ...(op.cabeceras ?? {}) } }); n.get = (r) => n.pide(r); n.post = (r, d) => n.pide(r, { metodo: 'POST', cabeceras: { 'Content-Type': 'application/json' }, cuerpo: JSON.stringify(d) }); return n; };
const chat = (o, args, entra = '') => new Promise((ok) => { const c = spawn('node', ['chat.mjs', ...args], { cwd: RAIZ, env: { ...process.env, ...o.env } }); let s = '', e = ''; c.stdout.on('data', (d) => { s += d; }); c.stderr.on('data', (d) => { e += d; }); c.on('exit', (codigo) => ok({ codigo, s, e })); c.stdin.end(entra); });
const publicada = async (publico, mas) => { const x = await abre({ publico, mas }), t = (await corre(['candado.mjs', 'enlace'], { env: x.o.env })).salida.trim().split('#')[1]; assert.equal((await x.yo.form('/crear-clave', { token: t, clave: CLAVE, otra: CLAVE })).status, 303); return x; };

describe('un equipo en la misma pantalla', () => {
  test('cada mensaje y cada card sale con el nombre de quien lo escribió, y el agente lo ve', async () => {
    const { o, yo } = await abre({ mas: { OFICINA_EQUIPO: 'Marta, Diego ,Rosa,Diego', OFICINA_NOMBRE: 'Taller <Sur>', OFICINA_AGENTE: 'Tita' } });
    assert.deepEqual((await yo.get('/api/ajustes')).json, { nombre: 'Taller Sur', equipo: ['Marta', 'Diego', 'Rosa'] }); assert.equal((await yo.get('/api/agentes')).json.agentes[0].nombre, 'Tita');
    assert.equal((await chat(o, ['conectar', 'ventas', 'Ventas', 'Propuestas'])).codigo, 0);
    assert.equal((await chat(o, ['panel', '--agente', 'ventas'], JSON.stringify({ areas: [{ id: 'a', titulo: 'Área', cards: [{ id: 'c1', titulo: 'Una card', pregunta: '¿Va?' }] }] }))).codigo, 0);
    assert.equal((await yo.post('/api/mensajes', { id: id(), texto: 'Hola', con: 'ventas', quien: 'Diego' })).json.mensaje.firma, 'Diego');
    assert.equal((await yo.post('/api/panel/responder', { con: 'ventas', card: 'c1', decision: 'dale', quien: 'Rosa' })).json.mensaje.firma, 'Rosa');
    assert.equal((await yo.post('/api/mensajes', { id: id(), texto: 'x', con: 'ventas', quien: 'Intrusa' })).status, 400); assert.equal((await yo.post('/api/panel/responder', { con: 'ventas', card: 'c1', decision: 'dale', quien: 7 })).status, 400);
    const r = await chat(o, ['esperar', '--agente', 'ventas']); assert.match(r.s, /2 mensajes del equipo en el chat, para Ventas/); assert.match(r.s, /\] Diego\n {2}Hola/); assert.match(r.s, /\] Rosa\n {2}📋 Área · Una card → Dale/);
    assert.equal((await chat(o, ['responder'], 'Hola a todos')).codigo, 0); assert.equal((await yo.get('/api/mensajes?desde=0')).json.mensajes.at(-1).firma, 'Tita');
  });
  test('sin equipo sigue como siempre: firma el dueño y no se acepta otro nombre', async () => {
    const { yo } = await abre(); assert.deepEqual((await yo.get('/api/ajustes')).json, { nombre: 'AGENT UI', equipo: [] });
    assert.equal((await yo.post('/api/mensajes', { id: id(), texto: 'Hola' })).json.mensaje.firma, 'Dueña de Prueba'); assert.equal((await yo.post('/api/mensajes', { id: id(), texto: 'Hola', quien: 'Marta' })).status, 400);
  });
});

describe('tus colores y tu .env', () => {
  test('un color claro se usa; uno que no se lee queda en el de fábrica y se avisa', async () => {
    const { o, yo } = await abre({ mas: { OFICINA_COLOR: 'FFB35C', OFICINA_COLOR2: '#101030' } }); assert.equal((await yo.get('/marca.css')).texto, ':root { --rosa: #ffb35c; --celeste: #6ec6f2; }\n'); assert.match(o.registro, /OFICINA_COLOR2: «#101030» no sirve/);
    const { color } = await import('../ajustes.mjs'); for (const x of ['', null, 'red', '#fff', '#ff3d8e;}body{', '#000000']) assert.equal(color(x), null, String(x));
  });
  test('el servidor y chat.mjs leen el mismo .env, y ejemplo.env sirve tal cual', () => {
    const tmp = fs.mkdtempSync(path.join(process.env.PRUEBAS_TMP || os.tmpdir(), 'agent-ui-env-')), lee = () => JSON.parse(execFileSync('node', ['-e', `import(${JSON.stringify(`file://${tmp}/ajustes.mjs`)}).then((a) => console.log(JSON.stringify({ ...a, color: 0 })))`], { env: { PATH: process.env.PATH, HOME: '/casa' } }));
    for (const f of ['ajustes.mjs', 'datos-ejemplo']) fs.cpSync(path.join(RAIZ, f), path.join(tmp, f), { recursive: true });
    fs.copyFileSync(path.join(RAIZ, 'ejemplo.env'), path.join(tmp, '.env')); let a = lee(); assert.equal(a.NOMBRE, 'Mi equipo'); assert.equal(a.DATOS, '/casa/mis-datos'); assert.deepEqual(a.EQUIPO, []); assert.equal(a.PUERTO, 3068); assert.deepEqual(a.AVISOS, []);
    fs.writeFileSync(path.join(tmp, '.env'), 'OFICINA_PUBLICO="https://Agentes.Ejemplo.test/"\nOFICINA_EQUIPO="Ana, Luz"\n'); a = lee(); assert.equal(a.PUBLICO, 'agentes.ejemplo.test'); assert.equal(a.TUNEL, 'cloudflare'); assert.deepEqual(a.EQUIPO, ['Ana', 'Luz']); fs.rmSync(tmp, { recursive: true });
  });
  test('el puerto ocupado se dice en simple', async () => { const { o } = await abre(), r = await corre(['servidor.mjs'], { env: o.env }); assert.equal(r.codigo, 1); assert.match(r.error, /ya está ocupado/); });
});

describe('por internet', () => {
  test('el nombre, el equipo y la pantalla piden clave; los colores no dicen nada', async () => {
    const { o, yo } = await publicada('agentes.ejemplo.test', { OFICINA_EQUIPO: 'Marta,Diego' }), x = Object.assign(navegador(o), { ip: '198.51.100.8' });
    for (const r of ['/api/ajustes', '/api/mensajes', '/api/agentes']) assert.equal((await x.get(r)).status, 401, r); assert.equal((await x.get('/yo.js')).status, 303); assert.equal((await x.get('/marca.css')).status, 200);
    const e = (await x.get('/entrar')).texto; assert.ok(!/Marta|Diego|Dueña/.test(e), 'la entrada no muestra nombres'); assert.deepEqual((await yo.get('/api/ajustes')).json.equipo, ['Marta', 'Diego']);
  });
  test('una clave fácil, o con el nombre de alguien del equipo, no se acepta', async () => {
    const { o, yo } = await abre({ publico: 'agentes.ejemplo.test', mas: { OFICINA_EQUIPO: 'Marta,Diego' } }), token = (await corre(['candado.mjs', 'enlace'], { env: o.env })).salida.trim().split('#')[1];
    for (const c of ['once-letras', 'contrasena2027', 'marta-farol-azul', 'qwertyuiop12']) assert.equal((await yo.form('/crear-clave', { token, clave: c, otra: c })).status, 400, c); assert.equal((await yo.form('/crear-clave', { token, clave: CLAVE, otra: CLAVE })).status, 303);
  });
  test('con Tailscale u otro proxy, inventar cf-connecting-ip no salta el tope de intentos', async () => {
    const { o } = await publicada('agentes.red-de-prueba.ts.net'), R = []; for (let i = 0; i < 7; i++) { const x = Object.assign(navegador(o), { ip: `198.51.100.${i + 1}` }); R.push((await x.form('/entrar', { clave: `mala-${i}` }, { 'x-forwarded-for': `10.0.0.${i}, 100.64.0.9` })).status); } assert.deepEqual(R.slice(-2), [429, 429]);
  });
  test('comprueba.mjs: todo bien contra una pantalla con clave, y MAL si algo se ve', async () => {
    const { o } = await publicada('agentes.ejemplo.test'); let abierto = false;
    const tunel = http.createServer((q, s) => { if (abierto && q.url === '/api/agentes') { s.writeHead(200); return s.end('{}'); } const p = http.request({ host: '127.0.0.1', port: o.puerto, path: q.url, method: q.method, headers: { ...q.headers, host: o.publico, 'cf-connecting-ip': '198.51.100.77' } }, (r) => { s.writeHead(r.statusCode, r.headers); r.pipe(s); }); q.pipe(p); }); await new Promise((ok) => tunel.listen(0, '127.0.0.1', ok));
    const va = (...a) => corre(['comprueba.mjs', `http://127.0.0.1:${tunel.address().port}`, ...a], { env: { OFICINA_PRUEBA_ORIGEN: `https://${o.publico}` } }); let r = await va('--freno'); assert.equal(r.codigo, 0, r.salida); assert.match(r.salida, /Todo bien/);
    abierto = true; r = await va(); assert.equal(r.codigo, 1); assert.match(r.salida, /MAL .*\n?/); tunel.close();
  });
});

test('privacidad.mjs encuentra lo privado en los archivos, en la historia y en el autor', async () => {
  const tmp = fs.mkdtempSync(path.join(process.env.PRUEBAS_TMP || os.tmpdir(), 'agent-ui-priv-')), g = (...a) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@users.noreply.github.com', ...a], { cwd: tmp }), va = (...a) => { try { return { c: 0, t: execFileSync('node', [path.join(RAIZ, 'privacidad.mjs'), ...a], { cwd: tmp }).toString() }; } catch (e) { return { c: e.status, t: String(e.stdout) }; } };
  g('init', '-q'); fs.writeFileSync(path.join(tmp, 'a.txt'), 'hola'); g('add', '.'); g('commit', '-qm', 'uno'); assert.equal(va().c, 0);
  fs.writeFileSync(path.join(tmp, 'a.txt'), `/Use${''}rs/persona/x y ana@${''}correo.cl y Zapallár`); g('commit', '-qam', 'dos'); fs.writeFileSync(path.join(tmp, 'a.txt'), 'limpio'); g('commit', '-qam', 'tres'); fs.writeFileSync(path.join(tmp, 'p'), 'zapallar\n');
  let r = va(); assert.equal(r.c, 1); assert.match(r.t, /a\.txt · ruta/); assert.match(r.t, /a\.txt · correo/); assert.match(va('--palabras', 'p').t, /palabra privada: zapallar/); assert.equal(va('--publicado', 'HEAD').c, 0);
  g('-c', 'user.email=ana@equipo', 'commit', '-q', '--allow-empty', '-m', 'cuatro'); assert.match(va().t, /autor · correo de una persona/); fs.rmSync(tmp, { recursive: true, force: true });
});
