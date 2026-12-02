// Gera AUTH_SECRET, CRON_SECRET e a senha de login NOVOS para producao e grava em .env.supabase.
// A senha em texto vai para .senha-producao.txt (ignorado pelo git). Nao imprime segredos.
import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const arq = ".env.supabase";
const linhas = readFileSync(arq, "utf8").split(/\r?\n/).filter(Boolean);
if (linhas.some((l) => l.startsWith("AUTH_SECRET="))) {
  console.log("Segredos de producao ja existem em .env.supabase; nada a fazer.");
  process.exit(0);
}
const senha = randomBytes(12).toString("base64url");
const salt = randomBytes(16).toString("hex");
const novas = [
  `AUTH_SECRET=${randomBytes(32).toString("hex")}`,
  `APP_PASSWORD_HASH=scrypt:${salt}:${scryptSync(senha, salt, 64).toString("hex")}`,
  `CRON_SECRET=${randomBytes(24).toString("hex")}`,
  "MAX_CHAMADAS_MES=300",
];
const semDuplicatas = linhas.filter((l) => !/^(MAX_CHAMADAS_MES|GOOGLE_PLACES_API_KEY)=/.test(l));
const chave = linhas.find((l) => l.startsWith("GOOGLE_PLACES_API_KEY=")) ?? "GOOGLE_PLACES_API_KEY=";
writeFileSync(arq, [...semDuplicatas, ...novas, chave, ""].join("\n"));
writeFileSync(".senha-producao.txt", senha + "\n");
console.log("Segredos de producao criados. Senha de login em .senha-producao.txt");
