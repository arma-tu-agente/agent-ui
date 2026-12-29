// «Descartar» y las cards que no son para el turno (paneles.mjs, servidor.mjs).
//   node --test pruebas/*.test.mjs
import { test, after } from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { pantalla, navegador, RAIZ } from './ayuda.mjs';
const abiertas = []; after(async () => { for (const o of abiertas) await o.borra(); });
test('descartar le llega al agente con su motivo, y no vuelve aunque la mande igual; «turno: false» se ve y no se decide', async () => {
  const o = await pantalla(); abiertas.push(o); await o.prende(); const nav = navegador(o), H = { Host: `127.0.0.1:${o.puerto}` }, get = async (r) => (await nav.pide(r, { cabeceras: H })).json, post = (r, d) => nav.pide(r, { metodo: 'POST', cabeceras: { ...H, 'Content-Type': 'application/json' }, cuerpo: JSON.stringify(d) });
  const chat = (args, entra = '') => new Promise((ok) => { const c = spawn('node', ['chat.mjs', ...args], { cwd: RAIZ, env: { ...process.env, ...o.env } }); let s = ''; c.stdout.on('data', (d) => { s += d; }); c.stderr.on('data', (d) => { s += d; }); c.on('exit', (codigo) => ok({ codigo, s })); c.stdin.end(entra); });
  const card = (id, mas) => ({ id, titulo: `Card ${id}`, pregunta: '¿Va?', ...mas }), publica = (areas) => chat(['panel', '--agente', 'ventas'], JSON.stringify({ areas })), cards = async () => (await get('/api/panel?con=ventas')).areas.flatMap((a) => a.cards); await chat(['conectar', 'ventas', 'Ventas']);
  const A = [{ id: 'v', titulo: 'Ventas', cards: [card('uno'), card('dos')] }, { id: 'h', titulo: 'Por hacer', turno: false, cards: [card('tres'), card('cuatro', { turno: true })] }]; assert.equal((await publica(A)).codigo, 0); assert.deepEqual((await cards()).map((c) => c.turno !== false), [true, true, false, true]);
  assert.equal((await post('/api/panel/responder', { con: 'ventas', card: 'uno', decision: 'descartar', comentario: 'no es el momento' })).status, 200); assert.equal((await get('/api/mensajes?desde=0&con=ventas')).mensajes.at(-1).texto, '📋 Ventas · Card uno → Descartar: Card uno (comentario: no es el momento)');
  await publica(A); assert.equal((await cards())[0].estado, 'respondida', 'igual: no reaparece'); A[0].cards[0].detalle = 'Ahora sí.'; await publica(A); assert.equal((await cards())[0].estado, 'pendiente', 'cambió: es otra pregunta');
  assert.match((await publica([{ id: 'v', titulo: 'V', cards: [card('uno', { turno: 'no' })] }])).s, /«turno» es true o false/); assert.equal((await post('/api/panel/responder', { con: 'ventas', card: 'dos', decision: 'botar' })).status, 400);
});
