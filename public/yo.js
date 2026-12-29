// Quién escribe, cuando la pantalla la usa un equipo (OFICINA_EQUIPO). Se elige una vez en cada aparato y se recuerda ahí. Dice quién es, no lo prueba: la clave es la misma para todos.
const K = 'agent-ui-soy', oyen = new Set(); let E = [], soy = null, caja = null;
export const equipo = () => E, quien = () => soy, falta = () => E.length > 0 && !soy, alCambiar = (f) => { oyen.add(f); };
export const pide = (avisa) => { avisa?.('Primero elige quién eres, arriba'); caja?.querySelector('select').focus(); };
export function monta(lista, nodo) {
  E = lista; caja = nodo; nodo.hidden = !E.length; if (!E.length) return; let g = null; try { g = localStorage.getItem(K); } catch {} soy = E.includes(g) ? g : null;
  const s = nodo.querySelector('select'), op = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; }, ve = () => { s.value = soy ?? ''; nodo.classList.toggle('falta', !soy); };
  s.replaceChildren(op('', '¿Quién eres?'), ...E.map((n) => op(n, n))); s.options[0].disabled = true; ve();
  s.addEventListener('change', () => { soy = E.includes(s.value) ? s.value : null; try { localStorage.setItem(K, soy ?? ''); } catch {} ve(); for (const f of oyen) f(); });
}
