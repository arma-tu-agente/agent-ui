// Lo que nunca sale en pantalla: correos, teléfonos, RUT y enlaces. Lo usan chat.mjs, metas.mjs y paneles.mjs.
const TEL = (m) => { const d = m.replace(/\D/g, ''); if (d.length < 8 || /^\s*(19|20)\d\d-\d\d-\d\d/.test(m) || /^(19|20)\d\d\D+(19|20)\d\d$/.test(m.trim())) return m; return '•••'; };
export function filtra(s) {
  return String(s ?? '').replace(/[\w.+*-]+@[\w*-]+(?:\.[\w*-]+)+/g, '•••').replace(/\b\d{1,2}\.\d{3}\.\d{3}-[\dkK]\b/g, '•••').replace(/https?:\/\/\S+/g, '').replace(/\+\d[\d\s()-]{7,}\d/g, TEL).replace(/(?<![\d:.])\d[\d\s-]{6,}\d(?![\d:])/g, TEL);
}
