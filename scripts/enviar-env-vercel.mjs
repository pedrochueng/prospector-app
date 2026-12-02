// Envia as variaveis de .env.supabase ao Vercel (production) como sensiveis. DIRECT_URL nunca vai. Nao imprime valores.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const env = Object.fromEntries(readFileSync(".env.supabase", "utf8").split(/\r?\n/)
  .map((l) => l.match(/^([A-Z_][A-Z0-9_]*)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
const nomes = ["DATABASE_URL", "AUTH_SECRET", "APP_PASSWORD_HASH"];

for (const nome of nomes) {
  if (!env[nome]) { console.log(`${nome}: vazio, pulei`); continue; }
  const r = spawnSync("vercel", ["env", "add", nome, "production", "--sensitive", "--force"], { input: env[nome], shell: true, encoding: "utf8" });
  console.log(`${nome}: ${r.status === 0 ? "enviado" : "FALHOU " + (r.stderr || r.stdout).split("\n").filter(Boolean).slice(-1)[0]}`);
}
