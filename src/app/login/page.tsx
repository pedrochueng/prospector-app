"use client";

import { useActionState } from "react";
import { MARCA } from "@/lib/marca";
import { entrar } from "./actions";

export default function Login() {
  const [estado, acao, pendente] = useActionState(entrar, undefined);
  return (
    <main className="login">
      <form action={acao} className="login-card">
        <div className="marca"><i aria-hidden /><h1>{MARCA.nome}</h1></div>
        <p className="cont" style={{ margin: "0 0 8px" }}>{MARCA.descricao}</p>
        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete="current-password" required autoFocus maxLength={200} />
        {estado?.erro && <p role="alert" className="erro">{estado.erro}</p>}
        <button className="btn p" disabled={pendente}>{pendente ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}
