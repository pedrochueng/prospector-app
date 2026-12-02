// Uso: pnpm set-password "nova senha longa"   -> imprime a linha APP_PASSWORD_HASH para colocar no .env / no Vercel.
import { randomBytes, scryptSync } from "node:crypto";

const senha = process.argv[2];
if (!senha || senha.length < 12) {
  console.error("Passe uma senha com 12 caracteres ou mais.");
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
console.log(`APP_PASSWORD_HASH=scrypt:${salt}:${scryptSync(senha, salt, 64).toString("hex")}`);
