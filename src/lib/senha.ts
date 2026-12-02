import { scryptSync, timingSafeEqual } from "node:crypto";

/** Compara a senha com APP_PASSWORD_HASH ("scrypt:salt:hash"). A senha em texto nunca fica guardada. */
export function senhaConfere(senha: string) {
  const [tipo, salt, hash] = (process.env.APP_PASSWORD_HASH ?? "").split(":");
  if (tipo !== "scrypt" || !salt || !hash) return false;
  const calculado = scryptSync(senha, salt, 64);
  const esperado = Buffer.from(hash, "hex");
  return calculado.length === esperado.length && timingSafeEqual(calculado, esperado);
}
