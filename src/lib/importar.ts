import "server-only";
import { prisma } from "./db";
import { bairroDe, classificarLink, score, whatsappDe } from "./leadUtils";

export type LinhaCsv = Record<string, string | undefined>;
export type ResultadoImportacao = { novos: number; existentes: number; ignorados: number };

const digitos = (s: string) => s.replace(/\D/g, "");
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const corta = (s: string | undefined, n: number) => (s ?? "").trim().slice(0, n);

/**
 * Importa linhas do CSV do raspador local (prospectar.py): title, phone, website, instagram, facebook,
 * emails, category, address, review_rating, review_count. Nao duplica: compara telefone e nome+endereco.
 */
export async function importarLinhas(linhas: LinhaCsv[], regiao: string, nicho = "doces"): Promise<ResultadoImportacao> {
  const busca = await prisma.busca.upsert({
    where: { nicho_regiao: { nicho, regiao } },
    create: { nicho, regiao },
    update: {},
  });

  const existentes = await prisma.lead.findMany({ select: { nome: true, telefone: true, endereco: true } });
  const porTel = new Set(existentes.map((l) => digitos(l.telefone)).filter((d) => d.length >= 10));
  const porNome = new Set(existentes.map((l) => `${semAcento(l.nome)}|${semAcento(l.endereco).slice(0, 20)}`));

  let novos = 0, jaTinha = 0, ignorados = 0;
  for (const r of linhas) {
    const nome = corta(r.title, 160);
    if (!nome) { ignorados++; continue; }
    const telefone = corta(r.phone, 40);
    const endereco = corta(r.address, 300);
    const chaveNome = `${semAcento(nome)}|${semAcento(endereco).slice(0, 20)}`;
    const dig = digitos(telefone);
    if ((dig.length >= 10 && porTel.has(dig)) || porNome.has(chaveNome)) { jaTinha++; continue; }

    // site, instagram e facebook podem vir misturados: "site" so vale se for site de verdade (http/https).
    const links = [r.website, r.instagram, r.facebook].map((v) => classificarLink(corta(v, 300)));
    const website = links.map((l) => l.website).find(Boolean) ?? "";
    const instagram = links.map((l) => l.instagram).find(Boolean) ?? "";
    const facebook = links.map((l) => l.facebook).find(Boolean) ?? "";
    const whatsapp = whatsappDe(telefone);
    const nota = parseFloat(r.review_rating ?? "") || null;
    const avaliacoes = parseInt(r.review_count ?? "") || 0;

    await prisma.lead.create({
      data: {
        buscaId: busca.id, nome, categoria: corta(r.category, 80) || nicho, endereco, bairro: bairroDe(endereco),
        telefone, whatsapp, website, instagram, facebook, email: corta(r.emails, 200), nota, avaliacoes,
        score: score({ website, whatsapp, instagram, nota, avaliacoes }),
      },
    });
    if (dig.length >= 10) porTel.add(dig);
    porNome.add(chaveNome);
    novos++;
  }
  return { novos, existentes: jaTinha, ignorados };
}
