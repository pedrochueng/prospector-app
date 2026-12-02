"use server";

import { z } from "zod";
import { exigirSessao } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { STATUS_IDS, nomeEtapa } from "@/lib/leads";

const id = z.string().min(1).max(40);

export async function atualizarStatus(leadId: string, status: string) {
  await exigirSessao();
  const dados = z.object({ id, status: z.enum(STATUS_IDS) }).parse({ id: leadId, status });
  await prisma.lead.update({
    where: { id: dados.id },
    data: { status: dados.status, ...(dados.status === "ENVIADO" ? { ultimoContato: new Date() } : {}) },
  });
  await prisma.evento.create({ data: { leadId: dados.id, tipo: "status", texto: `Etapa: ${nomeEtapa(dados.status)}` } });
}

export async function salvarNotas(leadId: string, notas: string) {
  await exigirSessao();
  const d = z.object({ id, notas: z.string().max(5000) }).parse({ id: leadId, notas });
  await prisma.lead.update({ where: { id: d.id }, data: { notas: d.notas } });
}

export async function definirRetorno(leadId: string, dia: string | null) {
  await exigirSessao();
  const d = z.object({ id, dia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable() }).parse({ id: leadId, dia });
  await prisma.lead.update({ where: { id: d.id }, data: { proximoRetorno: d.dia ? new Date(`${d.dia}T12:00:00`) : null } });
  await prisma.evento.create({ data: { leadId: d.id, tipo: "retorno", texto: d.dia ? `Retorno marcado para ${d.dia.split("-").reverse().join("/")}` : "Retorno removido" } });
}

export async function registrarContato(leadId: string, texto: string) {
  await exigirSessao();
  const d = z.object({ id, texto: z.string().min(1).max(500) }).parse({ id: leadId, texto });
  await prisma.$transaction([
    prisma.lead.update({ where: { id: d.id }, data: { ultimoContato: new Date() } }),
    prisma.evento.create({ data: { leadId: d.id, tipo: "contato", texto: d.texto } }),
  ]);
}

export async function eventosDoLead(leadId: string) {
  await exigirSessao();
  const d = z.object({ id }).parse({ id: leadId });
  const ev = await prisma.evento.findMany({ where: { leadId: d.id }, orderBy: { em: "desc" }, take: 50 });
  return ev.map((e) => ({ id: e.id, tipo: e.tipo, texto: e.texto, em: e.em.toISOString() }));
}
