// Los datos de ejemplo («Pastelería Ficticia», un negocio inventado). Se copian a datos-ejemplo/oficina la primera vez, con las fechas corridas a hoy.
// Solo se copia lo que falta: lo que escribas nunca se pisa. La carpeta de salida está en .gitignore.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const dia = (zona, mas = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(Date.now() + mas * 864e5));
const cambia = (t, zona) => t.replace(/\{\{HOY(?:\+(\d+))?\}\}/g, (_, n) => dia(zona, Number(n ?? 0)));
function copia(de, a, zona) {
  fs.mkdirSync(a, { recursive: true, mode: 0o700 });
  for (const e of fs.readdirSync(de, { withFileTypes: true })) {
    const o = path.join(de, e.name), d = path.join(a, e.name);
    if (e.isDirectory()) copia(o, d, zona); else if (!fs.existsSync(d)) fs.writeFileSync(d, cambia(fs.readFileSync(o, 'utf8'), zona), { mode: 0o600 });
  }
}
export function preparaEjemplo({ oficina, zona = 'America/Santiago' }) {
  try { copia(path.join(path.dirname(fileURLToPath(import.meta.url)), 'plantilla-oficina'), oficina, zona); } catch (e) { console.error('datos de ejemplo sin armar:', e.message); }
}
