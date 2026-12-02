// Roda um comando com as variaveis de um arquivo .env especifico (ex.: producao), sem mexer no .env local.
// Uso: node scripts/com-env.mjs .env.supabase pnpm exec prisma migrate deploy
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";

const [arquivo, ...cmd] = process.argv.slice(2);
if (!arquivo || !cmd.length) {
  console.error("Uso: node scripts/com-env.mjs <arquivo-env> <comando...>");
  process.exit(1);
}
const env = { ...process.env };
for (const linha of readFileSync(arquivo, "utf8").split(/\r?\n/)) {
  const m = linha.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/);
  if (m) env[m[1]] = m[2].trim();
}
// Trava de seguranca: sem as duas URLs no arquivo, o dotenv carregaria o banco LOCAL por engano.
for (const k of ["DATABASE_URL", "DIRECT_URL"]) {
  if (!env[k] || /localhost|127\.0\.0\.1/.test(env[k])) {
    console.error(`${arquivo}: ${k} ausente ou aponta para localhost. Abortando para nao tocar no banco errado.`);
    process.exit(1);
  }
}
// shell:true junta os argumentos sem aspas: "Sao Goncalo, RJ" viraria 3 argumentos. Reaspa o que tem espaco.
const aspas = (a) => (/[\s"&|<>^]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a);
spawn(cmd.map(aspas).join(" "), { stdio: "inherit", env, shell: true }).on("exit", (c) => process.exit(c ?? 1));
