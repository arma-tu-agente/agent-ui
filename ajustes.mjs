// Lo que cambia de una instalación a otra. Todo sale de variables de entorno (los mismos nombres que en Mi oficina), con valores por defecto dentro del repo.
//   OFICINA_DUENO      tu nombre («Tu nombre» si no lo pones)
//   OFICINA_DATOS      la carpeta de datos: chat, paneles, metas, colores (por defecto ./datos-ejemplo/oficina). La misma de Mi oficina, si quieres ver lo mismo en las dos
//   OFICINA_PUERTO     el puerto local (3068)
//   OFICINA_PUBLICO    el dominio por el que llega desde internet, si la expones con un túnel (vacío: solo este computador)
//   OFICINA_DOMINIO_UI el dominio donde viven las pantallas propias de tus agentes (vacío: no se aceptan)
//   OFICINA_CANDADO    dónde se guarda la huella de la clave y las sesiones (por defecto <OFICINA_DATOS>/candado)
//   OFICINA_CANAL_YT   la dirección de tu canal de YouTube, para «node chat.mjs meta --actualizar-youtube» (opcional)
import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { preparaEjemplo } from './datos-ejemplo/ejemplo.mjs';
export const AQUI = path.dirname(fileURLToPath(import.meta.url));
const ruta = (v, defecto) => path.resolve(AQUI, v || defecto);
export const DUENO = (process.env.OFICINA_DUENO || 'Tu nombre').trim().slice(0, 40);
export const DATOS = ruta(process.env.OFICINA_DATOS, path.join(AQUI, 'datos-ejemplo', 'oficina'));
export const PUERTO = Number(process.env.OFICINA_PUERTO ?? process.env.PORT ?? 3068);
export const PUBLICO = (process.env.OFICINA_PUBLICO || '').trim().toLowerCase();
export const DOMINIO_UI = (process.env.OFICINA_DOMINIO_UI || '').trim().toLowerCase();
export const CANDADO = ruta(process.env.OFICINA_CANDADO, path.join(DATOS, 'candado'));
export const CANAL_YT = (process.env.OFICINA_CANAL_YT || '').trim();
// sin carpeta propia, arma los datos de ejemplo (solo lo que falta, nunca pisa)
if (!process.env.OFICINA_DATOS) preparaEjemplo({ oficina: DATOS });
