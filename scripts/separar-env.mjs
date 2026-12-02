// Move DIRECT_URL (e a chave do Google, se houver) do .env local para .env.supabase, limpando colchetes e espacos.
// Nao imprime nenhum valor.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const linhas = readFileSync(".env", "utf8").split(/\r?\n/);
const mover = new Set(["DIRECT_URL", "GOOGLE_PLACES_API_KEY"]);
const ficam = [], vao = {};
for (const l of linhas) {
  const m = l.match(/^([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
  if (m && mover.has(m[1])) { if (m[2].trim()) vao[m[1]] = m[2].trim(); } else ficam.push(l);
}
if (vao.DIRECT_URL) vao.DIRECT_URL = vao.DIRECT_URL.replace(/:\[(.*)\]@/, ":$1@"); // [senha] -> senha

const atual = existsSync(".env.supabase") ? readFileSync(".env.supabase", "utf8") : "";
const manter = atual.split(/\r?\n/).filter((l) => l && !Object.keys(vao).some((k) => l.startsWith(k + "=")));
writeFileSync(".env.supabase", [...manter, ...Object.entries(vao).map(([k, v]) => `${k}=${v}`), ""].join("\n"));
writeFileSync(".env", ficam.filter((l, i, a) => l || a[i - 1]).join("\n").trimEnd() + "\n");
console.log("movido para .env.supabase:", Object.keys(vao).join(", ") || "(nada)");
