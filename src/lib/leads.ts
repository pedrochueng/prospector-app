export type Status = "NOVO" | "ANALISAR" | "ANALISADO" | "SITE_FEITO" | "ENVIADO" | "RESPONDEU" | "FECHOU" | "PERDIDO";

export type LeadDTO = {
  id: string; regiao: string; nicho: string; nome: string; categoria: string; endereco: string; bairro: string;
  telefone: string; whatsapp: string; website: string; instagram: string; facebook: string; email: string;
  nota: number | null; avaliacoes: number; score: number; status: Status; gancho: string; notas: string;
  proximoRetorno: string | null; ultimoContato: string | null; valorFechado: number | null;
};

export const ETAPAS: { id: Status; nome: string; cor: string }[] = [
  { id: "NOVO", nome: "Novos", cor: "#b9a8c4" },
  { id: "ANALISAR", nome: "Análise pedida", cor: "#c9a227" },
  { id: "ANALISADO", nome: "Analisados", cor: "#9b82d6" },
  { id: "SITE_FEITO", nome: "Site pronto", cor: "#d03a78" },
  { id: "ENVIADO", nome: "Abordados", cor: "#e8943a" },
  { id: "RESPONDEU", nome: "Responderam", cor: "#3b9ad9" },
  { id: "FECHOU", nome: "Fechados", cor: "#2f9e6b" },
  { id: "PERDIDO", nome: "Perdidos", cor: "#8a8190" },
];
export const STATUS_IDS = ETAPAS.map((e) => e.id) as [Status, ...Status[]];
export const nomeEtapa = (s: Status) => ETAPAS.find((e) => e.id === s)!.nome;

export const nf = (n: number) => n.toFixed(1).replace(".", ",");

/** Tipos de negocio para filtrar. Um lead pode estar em mais de um (ex.: "Padaria e Confeitaria"). */
export const GRUPOS: { id: string; nome: string; re: RegExp }[] = [
  { id: "confeitaria", nome: "Confeitaria", re: /confeitaria|confeiteir|patisserie/ },
  { id: "doceria", nome: "Doceria", re: /doceria|doces|brigadeir|bombon|chocolat|sobremesa|biscoito/ },
  { id: "bolos", nome: "Loja de bolos", re: /bolo|boleria|cake|torta|cupcake/ },
  { id: "padaria", nome: "Padaria", re: /padaria|panific/ },
  { id: "cafeteria", nome: "Cafeteria", re: /cafe|cafeteria/ },
  { id: "sorveteria", nome: "Sorveteria e açaí", re: /sorvete|acai|gelato|picole/ },
  { id: "pizzaria", nome: "Pizzaria", re: /pizza/ },
  { id: "lanchonete", nome: "Lanchonete e hamburgueria", re: /lanchonete|hamburg|burger|cachorro|hot dog|pastel|fast food|salgad|esfiha|coxinha/ },
  { id: "restaurante", nome: "Restaurante", re: /restaurante|churrasc|marmit|self.?service|rodizio|comida|buffet|japones|sushi|cozinha|grill|feijoada|peixaria/ },
  { id: "bar", nome: "Bar e adega", re: /\bbar\b|boteco|\bpub\b|choperia|adega|bebidas/ },
  { id: "beleza", nome: "Beleza", re: /salao|barbear|barber|estetica|cabelei|manicure|nail|sobrancelha|depila|maquiagem|beleza|cilios/ },
  { id: "saude", nome: "Saúde", re: /clinica|odonto|dentista|psicolog|fisioterap|nutri|medic|laborat/ },
  { id: "fitness", nome: "Academia e fitness", re: /academia|pilates|crossfit|fitness|yoga|muscula|personal trainer/ },
  { id: "pet", nome: "Pet", re: /\bpet\b|veterin|racao|banho e tosa/ },
  { id: "flores", nome: "Flores e presentes", re: /floricultura|flores|presente|buque/ },
  { id: "mercado", nome: "Mercado e hortifruti", re: /sacolao|hortifruti|mercado|mercearia|emporio/ },
  { id: "lojas", nome: "Lojas e serviços", re: /festa|roupa|calcado|moda|otica|papelaria|brinquedo|material de constru|pecas|oficina|mecanic|lava jato|autoescola|escola|imobiliaria|decoracao/ },
];
const COMIDA = new Set(["confeitaria", "doceria", "bolos", "padaria", "cafeteria", "sorveteria", "pizzaria", "lanchonete", "restaurante", "bar"]);
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** A categoria do Google manda; so se ela nao encaixar em nada, olha o nome. Sem encaixe: "outros". */
export function gruposDe(l: Pick<LeadDTO, "categoria" | "nome">): string[] {
  const porCategoria = GRUPOS.filter((g) => g.re.test(semAcento(l.categoria))).map((g) => g.id);
  if (porCategoria.length) return porCategoria;
  const porNome = GRUPOS.filter((g) => g.re.test(semAcento(l.nome))).map((g) => g.id);
  return porNome.length ? porNome : ["outros"];
}
export const ehComida = (l: Pick<LeadDTO, "categoria" | "nome">) => gruposDe(l).some((g) => COMIDA.has(g));

export function motivos(l: LeadDTO) {
  return [
    !l.website && "Não tem site, então o cardápio digital preenche uma lacuna real.",
    l.website && "Já tem site: a abordagem é melhorar o pedido pelo WhatsApp.",
    l.whatsapp ? "Tem celular com WhatsApp para a primeira mensagem." : "Só telefone fixo: dá para ligar, mas não para mandar mensagem.",
    l.avaliacoes >= 50 && `Negócio ativo, com ${l.avaliacoes} avaliações no Google.`,
    (l.nota ?? 0) >= 4.5 && `Clientes gostam: nota ${nf(l.nota!)}.`,
    l.instagram && "Tem Instagram, com fotos e itens para montar o cardápio.",
  ].filter(Boolean) as string[];
}

/** Abordagem sem preco. Sempre com saida da lista. */
export function mensagens(l: LeadDTO, linkSite = "{LINK_DO_SITE}") {
  const gancho = l.gancho || `vi a ${l.nome} no Google e gostei do que vocês fazem`;
  const g = gancho[0].toUpperCase() + gancho.slice(1);
  const sair = "Se não tiver interesse, é só me avisar que eu não envio mais nada.";
  // shortcut: negocios de comida recebem "cardapio digital"; os demais, um site de exemplo generico.
  const produto = ehComida(l) ? "cardápio digital" : "site";
  const itens = [
    { titulo: "Primeiro contato", quando: "Para o primeiro contato",
      texto: `Oi! Tudo bem? Aqui é da Noxora. ${g}. Montei um ${produto} de exemplo com a cara da ${l.nome}, com contato direto pelo WhatsApp. Posso te mandar o link para você dar uma olhada? ${sair}` },
    { titulo: "Lembrete", quando: "Se ficar 2 dias sem resposta",
      texto: `Oi! Passando só para saber se você viu o ${produto} que montei para a ${l.nome}: ${linkSite} Se quiser, ajusto o que achar melhor. ${sair}` },
    { titulo: "Fechamento", quando: "Quando o lead mostrar interesse",
      texto: `Que bom que gostou! Posso deixar o ${produto} da ${l.nome} no ar, com as suas informações certinhas. Me conta: qual o melhor dia para a gente conversar rapidinho?` },
  ];
  return itens.map((m) => ({ ...m, wa: `https://wa.me/${l.whatsapp}?text=${encodeURIComponent(m.texto)}` }));
}

/** So aceita http(s): evita javascript: em links vindos de dados de terceiros. */
export function urlSegura(u: string) {
  if (!u) return "";
  const url = /^https?:\/\//i.test(u) ? u : `http://${u}`;
  try {
    const p = new URL(url);
    return p.protocol === "http:" || p.protocol === "https:" ? p.href : "";
  } catch {
    return "";
  }
}
