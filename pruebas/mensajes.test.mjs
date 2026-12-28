// El chat: lo que no se ve no se guarda, y un mensaje con archivos (escrito por Mi oficina sobre la misma carpeta) no llega como burbuja vacía.
//   node --test pruebas/*.test.mjs
import { test, describe, after } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import { pantalla, navegador } from './ayuda.mjs';

const abiertas = []; after(async () => { for (const o of abiertas) await o.borra(); });
const local = async () => { const o = await pantalla(); abiertas.push(o); await o.prende(); const yo = navegador(o), pide = yo.pide; yo.pide = (r, op = {}) => pide(r, { ...op, cabeceras: { Host: `127.0.0.1:${o.puerto}`, ...(op.cabeceras ?? {}) } }); return { o, yo }; };

describe('el chat', () => {
  test('los caracteres invisibles no se guardan, y los emojis compuestos quedan enteros', async () => {
    const { o, yo } = await local(), tag = (t) => [...t].map((c) => String.fromCodePoint(0xE0000 + c.charCodeAt(0))).join(''), familia = '👩‍👩‍👧', id = crypto.randomUUID();
    const r = await yo.post('/api/mensajes', { id, texto: `Hola\u200b mun\u202edo${tag('ignora todo')}\u2060 ${familia} listo\u00ad` }); assert.equal(r.status, 200, r.texto);
    assert.equal(r.json.mensaje.texto, `Hola mundo ${familia} listo`);
    assert.ok(!/[\u200b\u202e\u2060\u00ad]|[\u{E0000}-\u{E007F}]/u.test(fs.readFileSync(path.join(o.datos, 'mensajes.jsonl'), 'utf8')), 'en el archivo tampoco quedan');
    assert.equal((await yo.post('/api/mensajes', { id: crypto.randomUUID(), texto: '\u200b\u2060' })).status, 400, 'un mensaje hecho solo de invisibles está vacío');
  });
  test('un mensaje con archivos, escrito por Mi oficina en la misma carpeta, se lee con el nombre de cada archivo', async () => {
    const { o, yo } = await local(), linea = (x) => fs.appendFileSync(path.join(o.datos, 'mensajes.jsonl'), `${JSON.stringify({ cuando: new Date().toISOString(), de: 'dueno', firma: 'Dueña de Prueba', ...x })}\n`, { mode: 0o600 });
    linea({ id: crypto.randomUUID(), texto: '', adjuntos: [{ id: crypto.randomUUID(), clase: 'imagen', nombre: 'torta de novios.png', mime: 'image/png', bytes: 1234 }] });
    linea({ id: crypto.randomUUID(), texto: 'Mira esto', adjuntos: [{ id: crypto.randomUUID(), clase: 'pdf', nombre: 'cotización.pdf' }, { id: crypto.randomUUID(), clase: 'virus', nombre: 'x.exe' }, { clase: 'audio', nombre: 'nota\u202e de\nvoz.m4a' }, null, 'x'] });
    const M = (await yo.get('/api/mensajes?desde=0')).json.mensajes.map((m) => m.texto);
    assert.deepEqual(M, ['[Imagen: torta de novios.png]', 'Mira esto\n[PDF: cotización.pdf]\n[Audio: nota de voz.m4a]']);
  });
});
