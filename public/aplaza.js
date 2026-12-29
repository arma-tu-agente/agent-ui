// «Descartar» no sale al tiro: espera 5 segundos con «Deshacer» a la vista.
// Si cierra o cambia de app antes, sale en ese momento.
export const ESPERA = 5000; const M = new Map(), oyen = new Set(), cambio = () => { for (const f of oyen) f(); };
export const alCambiar = (f) => { oyen.add(f); }, enPausa = (k) => M.has(k);
function sale(k) { const x = M.get(k); if (!x) return; clearTimeout(x.t); M.delete(k); const p = x.manda(); cambio(); return p; }
export function aplaza(k, manda) { sale(k); M.set(k, { manda, t: setTimeout(() => sale(k), ESPERA) }); cambio(); }
export function deshaz(k) { const x = M.get(k); if (!x) return false; clearTimeout(x.t); M.delete(k); cambio(); return true; }
export const sacaTodo = () => { for (const k of [...M.keys()]) sale(k); };
document.addEventListener('visibilitychange', () => { if (document.hidden) sacaTodo(); }); addEventListener('pagehide', sacaTodo);
