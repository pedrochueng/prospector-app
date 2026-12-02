const digitos = (s: string) => s.replace(/\D/g, "");

export function whatsappDe(telefone: string) {
  const d = digitos(telefone);
  const n = d.startsWith("55") && d.length > 11 ? d.slice(2) : d;
  return n.length === 11 && n[2] === "9" ? `55${n}` : "";
}

/** "R. X, 118 - Pita, Sao Goncalo - RJ, 24417-010" -> "Pita" */
export function bairroDe(endereco: string) {
  return endereco.match(/\s-\s([^,-]+),\s[^,]+\s-\s[A-Z]{2}\b/)?.[1].trim() ?? "";
}

export function score(l: { website: string; whatsapp: string; instagram: string; nota: number | null; avaliacoes: number }) {
  return Math.round(
    (l.website ? 0 : 40) + (l.whatsapp ? 20 : 0) + (l.instagram ? 10 : 0) +
    ((l.nota ?? 0) >= 4.5 ? 10 : 0) + (Math.min(l.avaliacoes, 100) / 100) * 20,
  );
}

/** Muita confeitaria usa Instagram/Facebook/Linktree como "site": separa o que e site de verdade. */
export function classificarLink(uri: string) {
  const r = { website: "", instagram: "", facebook: "" };
  if (!uri) return r;
  let host = "";
  try {
    const u = new URL(uri);
    if (u.protocol !== "http:" && u.protocol !== "https:") return r;
    host = u.hostname.replace(/^www\./, "");
  } catch { return r; }
  // contas oficiais que aparecem em rodape de site (ex.: instagram.com/whatsapp) nao sao do negocio
  const oficial = /^\/(whatsapp|instagram|facebook|meta)\/?$/i.test(new URL(uri).pathname);
  if (host.endsWith("instagram.com")) r.instagram = oficial ? "" : uri;
  else if (host.endsWith("facebook.com") || host === "fb.com") r.facebook = oficial ? "" : uri;
  else if (/(^|\.)(linktr\.ee|beacons\.ai|wa\.me|api\.whatsapp\.com|bio\.site|taplink\.cc|campsite\.bio)$/.test(host)) { /* link de bio, nao e site */ }
  else r.website = uri;
  return r;
}
