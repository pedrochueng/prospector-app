// Importa o CSV do raspador local para o banco apontado por DATABASE_URL.
// Uso: pnpm exec tsx --conditions react-server scripts/importar-csv.mts <arquivo.csv> "<regiao>"
import "dotenv/config";
import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

const [arquivo, regiao, nicho = "doces"] = process.argv.slice(2);
if (!arquivo || !regiao) {
  console.error('Uso: importar-csv.mts <arquivo.csv> "<regiao>" ["<nicho>"]');
  process.exit(1);
}

const { prisma } = await import("../src/lib/db");
const { importarLinhas } = await import("../src/lib/importar");

try {
  const linhas = parse(readFileSync(arquivo, "utf8"), { columns: true, bom: true, skip_empty_lines: true, relax_column_count: true }) as Record<string, string>[];
  if (!linhas.length || !("title" in linhas[0])) throw new Error("CSV sem a coluna title");
  const r = await importarLinhas(linhas, regiao, nicho);
  console.log(`Importacao: ${r.novos} leads novos, ${r.existentes} ja existiam, ${r.ignorados} ignorados (${linhas.length} linhas).`);
} finally {
  await prisma.$disconnect();
}
