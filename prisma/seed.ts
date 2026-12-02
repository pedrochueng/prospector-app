// Importa o CSV do painel antigo: pnpm db:seed [caminho.csv]
import "dotenv/config";
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Status } from "../src/generated/prisma/client";
import { bairroDe } from "../src/lib/leadUtils";

const arquivo = process.argv[2] ?? "../prospector/leads/doces-sao-goncalo-rj.csv";
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const STATUS: Record<string, Status> = {
  novo: "NOVO", analisar: "ANALISAR", analisado: "ANALISADO", "site feito": "SITE_FEITO",
  enviado: "ENVIADO", respondeu: "RESPONDEU", fechou: "FECHOU",
};

async function main() {
  const rows: Record<string, string>[] = parse(readFileSync(arquivo, "utf8"), { columns: true, bom: true, skip_empty_lines: true });
  const regiao = "São Gonçalo, RJ";
  const busca = (await prisma.busca.findFirst({ where: { nicho: "doces", regiao } })) ??
    (await prisma.busca.create({ data: { nicho: "doces", regiao } }));
  let novos = 0;
  for (const r of rows) {
    const existe = await prisma.lead.findFirst({ where: { nome: r.title, endereco: r.address } });
    if (existe) continue;
    await prisma.lead.create({
      data: {
        buscaId: busca.id, nome: r.title, categoria: r.category, endereco: r.address,
        bairro: bairroDe(r.address),
        telefone: r.phone, whatsapp: r.whatsapp, website: r.website, instagram: r.instagram,
        facebook: r.facebook, email: r.emails, nota: parseFloat(r.review_rating) || null,
        avaliacoes: parseInt(r.review_count) || 0, score: parseInt(r.score) || 0,
        status: STATUS[r.status] ?? "NOVO",
      },
    });
    novos++;
  }
  console.log(`${novos} leads novos importados (${rows.length} no arquivo).`);
}

main().finally(() => prisma.$disconnect());
