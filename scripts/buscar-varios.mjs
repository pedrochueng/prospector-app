// Busca varios nichos de uma regiao, um de cada vez, e envia tudo ao Supabase.
//   node scripts/buscar-varios.mjs "São Gonçalo, RJ" padaria restaurante "loja de bolos" ...
// Continua mesmo se um nicho falhar. Pausa entre nichos para nao ser bloqueado pelo Google.
import { spawnSync } from "node:child_process";

const [regiao, ...nichos] = process.argv.slice(2);
if (!regiao || !nichos.length) {
  console.error('Uso: node scripts/buscar-varios.mjs "Cidade, UF" nicho1 nicho2 ...');
  process.exit(1);
}
const PAUSA_MS = 120_000;
const dormir = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const resultado = [];

nichos.forEach((nicho, i) => {
  console.log(`\n=== ${i + 1}/${nichos.length}: ${nicho} em ${regiao} ===`);
  const r = spawnSync("node", ["scripts/buscar-local.mjs", regiao, "--nicho", nicho, "--grid", "3"], { stdio: "inherit" });
  resultado.push([nicho, r.status === 0 ? "ok" : `FALHOU (codigo ${r.status})`]);
  if (i < nichos.length - 1) dormir(PAUSA_MS);
});

console.log("\n=== RESUMO ===");
for (const [n, s] of resultado) console.log(`${n}: ${s}`);
process.exit(resultado.some(([, s]) => s !== "ok") ? 1 : 0);
