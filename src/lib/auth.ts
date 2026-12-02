import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, tokenValido } from "./session";

/** Todo acesso a dados e toda server action chamam isto: o proxy sozinho nao basta. */
export async function exigirSessao() {
  if (!tokenValido((await cookies()).get(COOKIE)?.value)) redirect("/login");
}
