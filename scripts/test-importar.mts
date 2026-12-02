// Testa importarLinhas contra o banco local. Rodar: pnpm exec tsx --conditions react-server scripts/test-importar.mts
import "dotenv/config";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";

const { prisma } = await import("../src/lib/db");
const { importarLinhas } = await import("../src/lib/importar");

const REGIAO = "Teste, ZZ";
const limpar = async () => {
  await prisma.lead.deleteMany({ where: { nome: { startsWith: "TESTE IMP" } } });
  await prisma.busca.deleteMany({ where: { regiao: REGIAO } });
};

try {
  await limpar();

  const real = "C:/Users/flafl/Documents/prospector/leads/doces-sao-goncalo-rj.csv";
  if (existsSync(real)) {
    const linhas = parse(readFileSync(real, "utf8"), { columns: true, bom: true, skip_empty_lines: true }) as Record<string, string>[];
    const antes = await prisma.lead.count();
    const r = await importarLinhas(linhas, "São Gonçalo, RJ");
    assert.equal(r.novos, 0, "reimportar o CSV real nao pode criar leads");
    assert.equal(await prisma.lead.count(), antes);
    console.log("CSV real:", r);
  }

  const r = await importarLinhas([
    { title: "TESTE IMP A", phone: "(21) 99999-1111", website: "https://www.instagram.com/testea/", category: "Doceria", address: "R. Um, 10 - Centro, Niterói - RJ, 24000-000", review_rating: "4.8", review_count: "120" },
    { title: "TESTE IMP B", phone: "(21) 3333-2222", website: "https://doceria-teste.com.br", address: "R. Dois, 20 - Icaraí, Niterói - RJ" },
    { title: "TESTE IMP A copia", phone: "(21) 99999-1111" },
    { title: "", phone: "(21) 98888-0000" },
    { title: "TESTE IMP C", phone: "(21) 97777-0000", website: "javascript:alert(1)" },
  ], REGIAO);
  assert.deepEqual(r, { novos: 3, existentes: 1, ignorados: 1 });

  const a = await prisma.lead.findFirstOrThrow({ where: { nome: "TESTE IMP A" } });
  assert.equal(a.whatsapp, "5521999991111");
  assert.equal(a.website, "", "instagram no campo site nao conta como site");
  assert.equal(a.instagram, "https://www.instagram.com/testea/");
  assert.equal(a.bairro, "Centro");
  assert.equal(a.score, 40 + 20 + 10 + 10 + 20);
  const b = await prisma.lead.findFirstOrThrow({ where: { nome: "TESTE IMP B" } });
  assert.equal(b.website, "https://doceria-teste.com.br");
  assert.equal(b.whatsapp, "", "fixo");
  const c = await prisma.lead.findFirstOrThrow({ where: { nome: "TESTE IMP C" } });
  assert.equal(c.website, "", "esquema javascript: e descartado");

  const r2 = await importarLinhas([{ title: "TESTE IMP A", phone: "(21) 99999-1111" }], REGIAO);
  assert.equal(r2.novos, 0, "segunda importacao nao duplica");
  console.log("ok", r);
} finally {
  await limpar();
  await prisma.$disconnect();
}
