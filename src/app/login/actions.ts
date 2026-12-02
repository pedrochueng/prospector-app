"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { COOKIE, DURACAO, criarToken } from "@/lib/session";
import { senhaConfere } from "@/lib/senha";

const MAX_FALHAS = 5;
const JANELA_MS = 15 * 60 * 1000;

export async function entrar(_: { erro?: string } | undefined, form: FormData) {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "local";

  const falhas = await prisma.tentativaLogin.count({ where: { ip, em: { gte: new Date(Date.now() - JANELA_MS) } } });
  if (falhas >= MAX_FALHAS) return { erro: "Muitas tentativas. Aguarde 15 minutos e tente de novo." };

  const senha = z.string().min(1).max(200).safeParse(form.get("senha"));
  if (!senha.success || !senhaConfere(senha.data)) {
    await prisma.tentativaLogin.create({ data: { ip } });
    await new Promise((r) => setTimeout(r, 600)); // freia tentativa em massa
    return { erro: "Senha incorreta." };
  }

  await prisma.tentativaLogin.deleteMany({ where: { OR: [{ ip }, { em: { lt: new Date(Date.now() - 24 * 3600 * 1000) } }] } });
  (await cookies()).set(COOKIE, criarToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: DURACAO,
  });
  redirect("/");
}

export async function sair() {
  (await cookies()).delete(COOKIE);
  redirect("/login");
}
