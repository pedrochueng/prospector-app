// Gera .env com segredos aleatorios na primeira vez. A senha inicial vai para .senha-inicial.txt (ignorado pelo git).
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.log(".env ja existe, nada a fazer.");
  process.exit(0);
}
const dbPass = randomBytes(18).toString("hex");
const senha = randomBytes(9).toString("base64url");
const salt = randomBytes(16).toString("hex");
const hash = scryptSync(senha, salt, 64).toString("hex");

writeFileSync(".env", [
  "POSTGRES_USER=prospector",
  `POSTGRES_PASSWORD=${dbPass}`,
  "POSTGRES_DB=prospector",
  `DATABASE_URL=postgresql://prospector:${dbPass}@localhost:5433/prospector`,
  `AUTH_SECRET=${randomBytes(32).toString("hex")}`,
  `APP_PASSWORD_HASH=scrypt:${salt}:${hash}`,
  "",
].join("\n"));
writeFileSync(".senha-inicial.txt", senha + "\n");
console.log(".env criado. A senha inicial esta em .senha-inicial.txt (troque com: pnpm set-password <nova senha>).");
