// Lo que cambia de una instalación a otra. Sale de variables de entorno (los mismos nombres que en Mi oficina) o del archivo .env de esta carpeta, que se copia de ejemplo.env.
// Lo que viene escrito en la Terminal manda sobre el .env. El servidor, chat.mjs y candado.mjs leen lo mismo: así tu agente y la pantalla usan siempre la misma carpeta de datos.
//   OFICINA_NOMBRE     el nombre de la pantalla, hasta 24 letras («AGENT UI» si no lo pones)
//   OFICINA_DUENO      tu nombre, o el del equipo («Tu nombre» si no lo pones)
//   OFICINA_EQUIPO     las personas que la usan, separadas por coma (hasta 12). Cada una elige quién es y sus mensajes salen con su nombre. La clave es una sola para todas
//   OFICINA_AGENTE     el nombre del agente principal, el que viene de fábrica («Tu agente»)
//   OFICINA_COLOR      el color principal, como "#ff3d8e" · OFICINA_COLOR2: el segundo, como "#6ec6f2". Tienen que leerse sobre el fondo oscuro; si no, queda el de fábrica
//   OFICINA_DATOS      la carpeta de datos: chat, paneles, metas, colores (por defecto ./datos-ejemplo/oficina). La misma de Mi oficina, si quieres ver lo mismo en las dos
//   OFICINA_PUERTO     el puerto local (3068)
//   OFICINA_PUBLICO    el nombre por el que llega desde internet, si la expones con un túnel (vacío: solo este computador)
//   OFICINA_TUNEL      qué hay delante cuando sale a internet: «cloudflare» (por defecto) u «otro» (Tailscale, Caddy, nginx). Un nombre .ts.net ya cuenta como «otro». De eso depende qué cabecera dice de dónde viene cada pedido, para el tope de intentos
//   OFICINA_DOMINIO_UI el dominio donde viven las pantallas propias de tus agentes (vacío: no se aceptan)
//   OFICINA_CANDADO    dónde se guarda la huella de la clave y las sesiones (por defecto <OFICINA_DATOS>/candado)
//   OFICINA_CANAL_YT   la dirección de tu canal de YouTube, para «node chat.mjs meta --actualizar-youtube» (opcional)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { preparaEjemplo } from './datos-ejemplo/ejemplo.mjs';
export const AQUI = path.dirname(fileURLToPath(import.meta.url));
// OFICINA_PRUEBA_SIN_ENV: solo para las pruebas, que no deben leer tu .env
if (!process.env.OFICINA_PRUEBA_SIN_ENV && fs.existsSync(path.join(AQUI, '.env'))) process.loadEnvFile(path.join(AQUI, '.env'));
const v = (n) => (process.env[n] || '').trim(), corto = (t, n) => [...t.replace(/[\p{C}<>]/gu, '')].slice(0, n).join('').trim();
const ruta = (x, defecto) => path.resolve(AQUI, (x || defecto).replace(/^(?:~|\$HOME)(?=\/|$)/, os.homedir()));
export const DUENO = corto(v('OFICINA_DUENO'), 40) || 'Tu nombre', NOMBRE = corto(v('OFICINA_NOMBRE'), 24) || 'AGENT UI', AGENTE = corto(v('OFICINA_AGENTE'), 24) || 'Tu agente';
export const EQUIPO = [...new Set(v('OFICINA_EQUIPO').split(',').map((x) => corto(x, 24)).filter(Boolean))].slice(0, 12);
export const DATOS = ruta(v('OFICINA_DATOS'), path.join(AQUI, 'datos-ejemplo', 'oficina'));
export const PUERTO = Number(process.env.OFICINA_PUERTO || process.env.PORT || 3068);
export const PUBLICO = v('OFICINA_PUBLICO').toLowerCase().replace(/^https:\/\//, '').replace(/\/+$/, '');
export const TUNEL = !['', 'cloudflare'].includes(v('OFICINA_TUNEL').toLowerCase()) || PUBLICO.endsWith('.ts.net') ? 'otro' : 'cloudflare';   // un valor que no se conoce cuenta como «otro»: así no se le cree a una cabecera que cualquiera puede inventar
export const DOMINIO_UI = v('OFICINA_DOMINIO_UI').toLowerCase();
export const CANDADO = ruta(v('OFICINA_CANDADO'), path.join(DATOS, 'candado'));
export const CANAL_YT = v('OFICINA_CANAL_YT');
// Un color sirve si es #rrggbb y contrasta 4,5 a 1 o más con el fondo: hay texto oscuro encima y también se usa como letra.
const luz = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0);
const FONDO = luz('#0b1630');
export function color(t) { const h = `#${String(t ?? '').trim().replace(/^#/, '').toLowerCase()}`; return /^#[0-9a-f]{6}$/.test(h) && (luz(h) + 0.05) / (FONDO + 0.05) >= 4.5 ? h : null; }
export const COLOR = color(v('OFICINA_COLOR')) ?? '#ff3d8e', COLOR2 = color(v('OFICINA_COLOR2')) ?? '#6ec6f2';
export const AVISOS = ['OFICINA_COLOR', 'OFICINA_COLOR2'].filter((n) => v(n) && !color(v(n))).map((n) => `${n}: «${v(n)}» no sirve. Va como "#ff3d8e", entre comillas, y tiene que ser claro para leerse sobre el fondo oscuro. Queda el de fábrica.`);
// sin carpeta propia, arma los datos de ejemplo (solo lo que falta, nunca pisa)
if (!v('OFICINA_DATOS')) preparaEjemplo({ oficina: DATOS });
