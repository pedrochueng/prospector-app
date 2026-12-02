import { createHmac, timingSafeEqual } from "node:crypto";

export const COOKIE = "sessao";
export const DURACAO = 60 * 60 * 24 * 7; // 7 dias

function segredo() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("AUTH_SECRET ausente ou com menos de 32 caracteres");
  return s;
}

const assinar = (p: string) => createHmac("sha256", segredo()).update(p).digest("base64url");

export function criarToken() {
  const exp = String(Math.floor(Date.now() / 1000) + DURACAO);
  return `${exp}.${assinar(exp)}`;
}

export function tokenValido(token?: string) {
  if (!token) return false;
  const [exp, assinatura] = token.split(".");
  if (!exp || !assinatura) return false;
  const esperado = Buffer.from(assinar(exp));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return false;
  return Number(exp) > Date.now() / 1000;
}
