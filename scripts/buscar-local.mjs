// Busca leads com o raspador local e envia ao painel (Supabase).
//   pnpm buscar-local "São Gonçalo, RJ" --grid 3                    -> todos os leads de doces da cidade
//   pnpm buscar-local "Niterói, RJ" --nicho "barbearia" --grid 3    -> outro nicho
//   pnpm buscar-local "Niterói, RJ" --local                         -> importa no banco local, para testar
// Requer o Docker Desktop aberto (o motor do raspador sobe com `docker compose up -d` em google-maps-scraper-kit).
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const valorDe = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : "");
const grid = valorDe("--grid");
const nicho = valorDe("--nicho") || "doces"; // "doces" busca doceria + confeitaria + boleria
const local = args.includes("--local");
const regiao = args.find((a, i) => !a.startsWith("--") && !["--grid", "--nicho"].includes(args[i - 1]));
if (!regiao) {
  console.error('Uso: pnpm buscar-local "Cidade, UF" [--nicho "texto"] [--grid 3] [--local]');
  process.exit(1);
}

const DIR = process.env.PROSPECTOR_DIR ?? "C:/Users/flafl/Documents/prospector";
const slug = (s) => s.normalize("NFKD").replace(/[^\x00-\x7F]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const csv = path.join(DIR, "leads", `${slug(nicho)}-${slug(regiao)}.csv`);

console.log(`1/2 Buscando "${nicho}" em ${regiao} (pode levar varios minutos)...`);
const busca = spawnSync("python", ["-X", "utf8", "prospectar.py", nicho, regiao, ...(grid ? ["--grid", grid] : [])], { cwd: DIR, stdio: "inherit" });
if (busca.status !== 0 || !existsSync(csv)) {
  console.error("A busca falhou. O Docker Desktop esta aberto? Se sim, rode: docker compose up -d (pasta google-maps-scraper-kit).");
  process.exit(1);
}

console.log(`2/2 Enviando para ${local ? "o banco local" : "o Supabase (painel online)"}...`);
const importar = ["pnpm", "exec", "tsx", "--conditions", "react-server", "scripts/importar-csv.mts", `"${csv}"`, `"${regiao}"`, `"${nicho}"`];
const cmd = local ? importar : ["node", "scripts/com-env.mjs", ".env.supabase", ...importar];
const r = spawnSync(cmd[0], cmd.slice(1), { stdio: "inherit", shell: true });
process.exit(r.status ?? 1);
