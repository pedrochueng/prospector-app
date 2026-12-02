// Mostra quantos leads existem por nicho e regiao no banco apontado por DATABASE_URL.
// Producao: node scripts/com-env.mjs .env.supabase pnpm exec tsx --conditions react-server scripts/contar.mts
import "dotenv/config";

const { prisma } = await import("../src/lib/db");
try {
  const buscas = await prisma.busca.findMany({ include: { _count: { select: { leads: true } } }, orderBy: [{ nicho: "asc" }, { regiao: "asc" }] });
  for (const b of buscas) console.log(`${b.nicho} | ${b.regiao} | ${b._count.leads} leads`);
  console.log(`Total: ${await prisma.lead.count()} leads`);
} finally {
  await prisma.$disconnect();
}
