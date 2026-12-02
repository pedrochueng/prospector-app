import { exigirSessao } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { LeadDTO } from "@/lib/leads";
import { MARCA } from "@/lib/marca";
import { sair } from "./login/actions";
import { Painel } from "./Painel";

export const dynamic = "force-dynamic";

export default async function Home() {
  await exigirSessao();
  const leads = await prisma.lead.findMany({ orderBy: [{ score: "desc" }, { nome: "asc" }], include: { busca: true } });
  const dados: LeadDTO[] = leads.map((l) => ({
    id: l.id, regiao: l.busca?.regiao ?? "", nicho: l.busca?.nicho ?? "", nome: l.nome, categoria: l.categoria, endereco: l.endereco, bairro: l.bairro,
    telefone: l.telefone, whatsapp: l.whatsapp, website: l.website, instagram: l.instagram,
    facebook: l.facebook, email: l.email, nota: l.nota, avaliacoes: l.avaliacoes, score: l.score,
    status: l.status, gancho: l.gancho, notas: l.notas, valorFechado: l.valorFechado,
    proximoRetorno: l.proximoRetorno?.toISOString() ?? null,
    ultimoContato: l.ultimoContato?.toISOString() ?? null,
  }));
  return (
    <>
      <header className="topo">
        <div className="wrap">
          <div className="marca"><i aria-hidden /><h1>{MARCA.nome}</h1></div>
          <form action={sair}><button className="btn s">Sair</button></form>
        </div>
      </header>
      <Painel key={`${leads.length}-${Math.max(0, ...leads.map((l) => l.atualizadoEm.getTime()))}`} inicial={dados} />
    </>
  );
}
