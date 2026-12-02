// Mostra como os leads do banco se distribuem nos tipos de negocio. Producao:
//   node scripts/com-env.mjs .env.supabase pnpm exec tsx --conditions react-server scripts/conferir-grupos.mts
import "dotenv/config";
import { gruposDe } from "../src/lib/leads";

const { prisma } = await import("../src/lib/db");
try {
  const leads = await prisma.lead.findMany({ select: { nome: true, categoria: true } });
  const cont = new Map<string, number>();
  const outros = new Map<string, number>();
  for (const l of leads) {
    const g = gruposDe(l);
    for (const id of g) cont.set(id, (cont.get(id) ?? 0) + 1);
    if (g[0] === "outros") outros.set(l.categoria || "(sem categoria)", (outros.get(l.categoria || "(sem categoria)") ?? 0) + 1);
  }
  console.log(`Total: ${leads.length}`);
  for (const [id, n] of [...cont].sort((a, b) => b[1] - a[1])) console.log(`${id.padEnd(12)} ${n}`);
  console.log("\nCategorias que caem em 'outros' (mais comuns):");
  for (const [c, n] of [...outros].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`  ${String(n).padStart(3)}  ${c}`);
} finally {
  await prisma.$disconnect();
}
