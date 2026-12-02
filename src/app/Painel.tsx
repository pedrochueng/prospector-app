"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { atualizarStatus, definirRetorno, eventosDoLead, registrarContato, salvarNotas } from "./actions";
import { ETAPAS, GRUPOS, type LeadDTO, type Status, gruposDe, mensagens, motivos, nf, nomeEtapa, urlSegura } from "@/lib/leads";

type Evento = { id: string; tipo: string; texto: string; em: string };
type Aba = "res" | "msg" | "his";

const tom = (n: string) => "t" + ([...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 4);
const inicial = (n: string) => (n.match(/[A-Za-zÀ-ú0-9]/) ?? ["?"])[0].toUpperCase();
const cor = (s: Status) => ETAPAS.find((e) => e.id === s)!.cor;
const dia = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
const hoje = () => new Date().toISOString().slice(0, 10);
const br = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const vencido = (l: LeadDTO) => !!l.proximoRetorno && dia(l.proximoRetorno) <= hoje() && !["FECHOU", "PERDIDO"].includes(l.status);

function Anel({ n, t = 46 }: { n: number; t?: number }) {
  return (
    <div className="anel" style={{ ["--p" as string]: n, width: t, height: t }} title={`Oportunidade ${n} de 100`}>
      <b style={{ width: t - 10, height: t - 10 }}>{n}</b>
    </div>
  );
}

function Tags({ l }: { l: LeadDTO }) {
  return (
    <div className="tags">
      {l.website ? <span className="tg nt">tem site</span> : <span className="tg ok">sem site</span>}
      {l.whatsapp && <span className="tg zap">WhatsApp</span>}
      {l.instagram && <span className="tg nt">Instagram</span>}
      {vencido(l) && <span className="tg rt">retornar</span>}
    </div>
  );
}

const PAGINA = 100;
const nomeNicho = (n: string) => (n === "doces" ? "Doces" : n.charAt(0).toUpperCase() + n.slice(1));

export function Painel({ inicial: dadosIniciais }: { inicial: LeadDTO[] }) {
  const [leads, setLeads] = useState(dadosIniciais);
  const [regiaoSel, setRegiaoSel] = useState("");
  const [nichoSel, setNichoSel] = useState("");
  const [grupoSel, setGrupoSel] = useState("");
  // tipos de negocio com a contagem de leads de cada um (um lead pode contar em mais de um)
  const grupos = useMemo(() => {
    const n = new Map<string, number>();
    for (const l of leads) for (const g of gruposDe(l)) n.set(g, (n.get(g) ?? 0) + 1);
    return [...n.entries()]
      .map(([id, qtd]) => ({ id, nome: id === "outros" ? "Outros" : GRUPOS.find((g) => g.id === id)!.nome, qtd }))
      .sort((a, b) => (a.id === "outros" ? 1 : b.id === "outros" ? -1 : b.qtd - a.qtd));
  }, [leads]);
  const regioes = useMemo(() => [...new Set(leads.map((l) => l.regiao).filter(Boolean))].sort(), [leads]);
  const nichos = useMemo(() => [...new Set(leads.map((l) => l.nicho).filter(Boolean))].sort(), [leads]);
  const [etapa, setEtapa] = useState<Status | "">("");
  const [busca, setBusca] = useState("");
  const [filtros, setFiltros] = useState<Set<string>>(new Set());
  const [ordem, setOrdem] = useState("score");
  const [vista, setVista] = useState<"tab" | "qua">("tab");
  const [abertoId, setAbertoId] = useState<string | null>(null);
  const [sobre, setSobre] = useState<Status | null>(null);
  const [, iniciar] = useTransition();

  const aberto = leads.find((l) => l.id === abertoId) ?? null;
  const mudar = (id: string, patch: Partial<LeadDTO>) => setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const mover = (l: LeadDTO, status: Status) => {
    mudar(l.id, { status, ...(status === "ENVIADO" ? { ultimoContato: new Date().toISOString() } : {}) });
    iniciar(async () => { await atualizarStatus(l.id, status); });
  };

  const visiveis = useMemo(() => {
    const q = busca.toLowerCase();
    const cmp: Record<string, (a: LeadDTO, b: LeadDTO) => number> = {
      score: (a, b) => b.score - a.score, nota: (a, b) => (b.nota ?? 0) - (a.nota ?? 0),
      aval: (a, b) => b.avaliacoes - a.avaliacoes, nome: (a, b) => a.nome.localeCompare(b.nome),
    };
    return leads
      .filter((l) => l.nome.toLowerCase().includes(q) && (!etapa || l.status === etapa) && (!regiaoSel || l.regiao === regiaoSel) && (!nichoSel || l.nicho === nichoSel) && (!grupoSel || gruposDe(l).includes(grupoSel))
        && (!filtros.has("semsite") || !l.website) && (!filtros.has("zap") || l.whatsapp) && (!filtros.has("insta") || l.instagram) && (!filtros.has("retorno") || vencido(l)))
      .sort(cmp[ordem]);
  }, [leads, busca, etapa, filtros, ordem, regiaoSel, nichoSel, grupoSel]);

  // mostra 100 por vez: com milhares de leads, desenhar todos de uma vez trava a pagina
  const sig = [busca, etapa, regiaoSel, nichoSel, grupoSel, ordem, [...filtros].sort().join(",")].join("|");
  const [mostrar, setMostrar] = useState({ sig, n: PAGINA });
  const limite = mostrar.sig === sig ? mostrar.n : PAGINA;
  const pagina = useMemo(() => visiveis.slice(0, limite), [visiveis, limite]);
  const faltam = visiveis.length - pagina.length;

  const total = leads.length;
  const semSite = leads.filter((l) => !l.website).length;
  const comZap = leads.filter((l) => l.whatsapp).length;
  const aRetornar = leads.filter(vencido).length;
  const fechados = leads.filter((l) => l.status === "FECHOU").length;

  const alternar = (f: string) => setFiltros((s) => { const n = new Set(s); if (n.has(f)) n.delete(f); else n.add(f); return n; });

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && setAbertoId(null);
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, []);

  return (
    <main className="wrap">
      <section className="funil" aria-label="Funil de prospecção">
        <div className="resumo">
          <div><b>{total}</b><span>leads</span></div>
          <div className="dest"><b>{semSite}</b><span>sem site, a melhor chance</span></div>
          <div><b>{comZap}</b><span>com WhatsApp</span></div>
          <div><b>{aRetornar}</b><span>para retornar hoje</span></div>
          <div><b>{fechados}</b><span>fechados</span></div>
        </div>
        <div className="etapas">
          {ETAPAS.map((e) => (
            <button key={e.id} className={`etapa ${etapa === e.id ? "on" : ""}`} style={{ ["--cor" as string]: e.cor }}
              onClick={() => setEtapa(etapa === e.id ? "" : e.id)}>
              <b>{leads.filter((l) => l.status === e.id).length}</b><span>{e.nome}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grupos" role="group" aria-label="Tipo de negócio">
        <button className={`chip ${grupoSel === "" ? "on" : ""}`} onClick={() => setGrupoSel("")}>Todos <span>{total}</span></button>
        {grupos.map((g) => (
          <button key={g.id} className={`chip ${grupoSel === g.id ? "on" : ""}`} onClick={() => setGrupoSel(grupoSel === g.id ? "" : g.id)}>
            {g.nome} <span>{g.qtd}</span>
          </button>
        ))}
      </div>

      <div className="barra">
        {regioes.length > 1 && (
          <select aria-label="Região" value={regiaoSel} onChange={(e) => setRegiaoSel(e.target.value)}>
            <option value="">Todas as regiões</option>{regioes.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        )}
        {nichos.length > 1 && (
          <select aria-label="Nicho" value={nichoSel} onChange={(e) => setNichoSel(e.target.value)}>
            <option value="">Todos os nichos</option>{nichos.map((n) => <option key={n} value={n}>{nomeNicho(n)}</option>)}
          </select>
        )}
        <input type="search" placeholder="Buscar pelo nome" aria-label="Buscar pelo nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <button className={`chip ${filtros.has("semsite") ? "on" : ""}`} onClick={() => alternar("semsite")}>Sem site</button>
        <button className={`chip ${filtros.has("zap") ? "on" : ""}`} onClick={() => alternar("zap")}>Tem WhatsApp <span>{leads.filter((l) => l.whatsapp).length}</span></button>
        <button className={`chip ${filtros.has("insta") ? "on" : ""}`} onClick={() => alternar("insta")}>Tem Instagram <span>{leads.filter((l) => l.instagram).length}</span></button>
        <button className={`chip ${filtros.has("zap") && filtros.has("insta") ? "on" : ""}`} onClick={() => setFiltros((s) => (s.has("zap") && s.has("insta") ? new Set([...s].filter((f) => f !== "zap" && f !== "insta")) : new Set([...s, "zap", "insta"])))}>
          Os dois <span>{leads.filter((l) => l.whatsapp && l.instagram).length}</span>
        </button>
        <button className={`chip alerta ${filtros.has("retorno") ? "on" : ""}`} onClick={() => alternar("retorno")}>Retornar hoje ({aRetornar})</button>
        <select aria-label="Ordenar" value={ordem} onChange={(e) => setOrdem(e.target.value)}>
          <option value="score">Maior oportunidade</option><option value="nota">Melhor nota</option>
          <option value="aval">Mais avaliações</option><option value="nome">Nome (A a Z)</option>
        </select>
        <span className="cont">{visiveis.length} de {total}</span>
        <div className="vistas" role="group" aria-label="Visualização">
          <button className={vista === "tab" ? "on" : ""} onClick={() => setVista("tab")}>Tabela</button>
          <button className={vista === "qua" ? "on" : ""} onClick={() => setVista("qua")}>Quadro</button>
        </div>
      </div>

      {!visiveis.length ? (
        <div className="lista"><div className="vazio"><b>{total ? "Nenhum lead com esses filtros" : "Nenhum lead ainda"}</b>{total ? "Tire um filtro ou escolha outra etapa do funil." : "Peça ao Claude para buscar leads de uma região."}</div></div>
      ) : vista === "tab" ? (
        <div className="lista">
          {pagina.map((l) => (
            <div key={l.id} className="row" tabIndex={0} role="button" onClick={() => setAbertoId(l.id)}
              onKeyDown={(e) => e.key === "Enter" && setAbertoId(l.id)}>
              <div className="id"><div className={`av ${tom(l.nome)}`}>{inicial(l.nome)}</div>
                <div style={{ minWidth: 0 }}><div className="nm">{l.nome}</div><div className="sb">{l.categoria || "Negócio local"}{l.bairro ? ` · ${l.bairro}` : ""}</div></div></div>
              <div><Anel n={l.score} /></div>
              <div className="c-tags"><Tags l={l} /></div>
              <div className="c-nota">{l.nota ? <><b>{nf(l.nota)}★</b> <span className="sb">({l.avaliacoes})</span></> : <span className="sb">sem nota</span>}</div>
              <div className="c-st"><span className="st" style={{ ["--cor" as string]: cor(l.status) }}><i />{nomeEtapa(l.status)}</span></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="quadro">
          {ETAPAS.map((e) => {
            const col = pagina.filter((l) => l.status === e.id);
            const colTotal = visiveis.filter((l) => l.status === e.id).length;
            return (
              <div key={e.id} className={`col ${sobre === e.id ? "sobre" : ""}`}
                onDragOver={(ev) => { ev.preventDefault(); setSobre(e.id); }} onDragLeave={() => setSobre(null)}
                onDrop={(ev) => { ev.preventDefault(); setSobre(null); const l = leads.find((x) => x.id === ev.dataTransfer.getData("text/plain")); if (l && l.status !== e.id) mover(l, e.id); }}>
                <h3>{e.nome}<span>{colTotal}</span></h3>
                {col.map((l) => (
                  <div key={l.id} className="cd" draggable onDragStart={(ev) => ev.dataTransfer.setData("text/plain", l.id)} onClick={() => setAbertoId(l.id)}>
                    <div className="id"><div className={`av ${tom(l.nome)}`}>{inicial(l.nome)}</div>
                      <div style={{ minWidth: 0, flex: 1 }}><div className="nm">{l.nome}</div><div className="sb">{l.nota ? `${nf(l.nota)}★ · ` : ""}{l.score} de oportunidade</div></div></div>
                    <Tags l={l} />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      <div id="veu" className={aberto ? "a" : ""} onClick={() => setAbertoId(null)} />
      <aside id="gav" className={aberto ? "a" : ""} aria-hidden={!aberto} aria-label="Detalhes do lead">
        {aberto && <Gaveta key={aberto.id} l={aberto} fechar={() => setAbertoId(null)} mover={mover} mudar={mudar} />}
      </aside>
      {faltam > 0 && (
        <div className="mais">
          <button className="btn" onClick={() => setMostrar({ sig, n: limite + PAGINA })}>Mostrar mais {Math.min(PAGINA, faltam)}</button>
          <span className="cont">mostrando {pagina.length} de {visiveis.length}</span>
        </div>
      )}
      <p className="rodape">Dados de terceiros usados só para prospecção. Envie mensagens individualmente e respeite pedidos para sair da lista.</p>
    </main>
  );
}

function Gaveta({ l, fechar, mover, mudar }: { l: LeadDTO; fechar: () => void; mover: (l: LeadDTO, s: Status) => void; mudar: (id: string, p: Partial<LeadDTO>) => void }) {
  const [aba, setAba] = useState<Aba>("res");
  const [eventos, setEventos] = useState<Evento[] | null>(null);
  const [notas, setNotas] = useState(l.notas);
  const [copiado, setCopiado] = useState<number | null>(null);
  const [, iniciar] = useTransition();

  useEffect(() => {
    if (aba === "his") eventosDoLead(l.id).then(setEventos);
  }, [aba, l.id, l.status, l.proximoRetorno]);

  const msgs = mensagens(l);
  const site = urlSegura(l.website);
  const ig = l.instagram ? (l.instagram.startsWith("http") ? urlSegura(l.instagram) : `https://instagram.com/${l.instagram.replace(/^@/, "")}`) : "";

  return (
    <>
      <div className="g-top">
        <div className="g-id"><Anel n={l.score} t={58} />
          <div style={{ minWidth: 0 }}><h2>{l.nome}</h2><div className="sb">{l.categoria || "Negócio local"}{l.bairro ? ` · ${l.bairro}` : ""}</div></div>
          <button className="fechar" aria-label="Fechar" onClick={fechar}>×</button></div>
        <div className="abas" role="tablist">
          {([["res", "Resumo"], ["msg", "Mensagens"], ["his", "Histórico"]] as const).map(([k, n]) => (
            <button key={k} role="tab" aria-selected={aba === k} className={aba === k ? "on" : ""} onClick={() => setAba(k)}>{n}</button>
          ))}
        </div>
      </div>
      <div className="g-corpo">
        {aba === "res" && (
          <>
            {vencido(l) && <div className="aviso">Retorno marcado para {dia(l.proximoRetorno).split("-").reverse().join("/")}. Hora de chamar este lead.</div>}
            <div className="motivo"><b className="serif">Por que vale abordar</b><ul>{motivos(l).map((m) => <li key={m}>{m}</li>)}</ul></div>
            <dl>
              <dt>WhatsApp</dt><dd>{l.whatsapp ? <a href={`https://wa.me/${l.whatsapp}`} target="_blank" rel="noopener noreferrer">{l.telefone}</a> : `${l.telefone || "—"} (fixo)`}</dd>
              <dt>Instagram</dt><dd>{ig ? <a href={ig} target="_blank" rel="noopener noreferrer">{l.instagram}</a> : "não encontrado"}</dd>
              <dt>Site</dt><dd>{site ? <a href={site} target="_blank" rel="noopener noreferrer">{l.website}</a> : "não tem"}</dd>
              <dt>E-mail</dt><dd>{l.email || "não encontrado"}</dd>
              <dt>Endereço</dt><dd>{l.endereco}</dd>
              <dt>Nota</dt><dd>{l.nota ? `${nf(l.nota)}★ em ${l.avaliacoes} avaliações` : "sem avaliações"}</dd>
              <dt>Etapa</dt><dd><select className="campo" value={l.status} onChange={(e) => mover(l, e.target.value as Status)}>
                {ETAPAS.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select></dd>
              <dt>Retorno</dt><dd><input className="campo" type="date" value={dia(l.proximoRetorno)}
                onChange={(e) => { const v = e.target.value || null; mudar(l.id, { proximoRetorno: v ? `${v}T12:00:00.000Z` : null }); iniciar(async () => { await definirRetorno(l.id, v); }); }} /></dd>
              <dt>Último contato</dt><dd>{l.ultimoContato ? br(l.ultimoContato) : "nunca"}</dd>
            </dl>
            <label htmlFor="notas" className="cont">Anotações</label>
            <textarea id="notas" className="campo" maxLength={5000} value={notas} placeholder="O que o lead respondeu, o que combinaram…"
              onChange={(e) => setNotas(e.target.value)}
              onBlur={() => { if (notas !== l.notas) { mudar(l.id, { notas }); iniciar(async () => { await salvarNotas(l.id, notas); }); } }} />
          </>
        )}
        {aba === "msg" && (
          !l.whatsapp ? <div className="aviso">Este lead só tem telefone fixo, então não dá para abordar pelo WhatsApp.</div> :
          msgs.map((m, k) => (
            <div key={m.titulo} className="msg">
              <h3>{m.titulo}</h3><p className="quando">{m.quando}</p><p className="t">{m.texto}</p>
              <div className="ac">
                <button className="btn s" onClick={() => { navigator.clipboard.writeText(m.texto); setCopiado(k); setTimeout(() => setCopiado(null), 1500); }}>{copiado === k ? "Copiado" : "Copiar"}</button>
                <a href={m.wa} target="_blank" rel="noopener noreferrer"><button className="btn p s" type="button"
                  onClick={() => { iniciar(async () => { await registrarContato(l.id, `Abriu o WhatsApp: ${m.titulo}`); }); mudar(l.id, { ultimoContato: new Date().toISOString() }); }}>Abrir no WhatsApp</button></a>
              </div>
            </div>
          ))
        )}
        {aba === "his" && (
          eventos === null ? <p className="cont">Carregando…</p> : !eventos.length ? <p className="cont">Nada registrado ainda. Mudanças de etapa e contatos aparecem aqui.</p> :
          eventos.map((e) => <div key={e.id} className="linha"><div>{e.texto}</div><small>{br(e.em)}</small></div>)
        )}
      </div>
    </>
  );
}
