# Noxora Radar

Painel privado de prospecção. Next.js 16 + Prisma 7 + Postgres (Supabase em produção), no Vercel.

Os leads chegam pelo raspador local, que o Claude roda a pedido (skill `buscar-leads`). O painel só filtra e acompanha.

## Rodar local

```bash
pnpm install
node scripts/init-env.mjs     # cria .env com segredos e .senha-inicial.txt (ambos fora do git)
docker compose up -d          # Postgres local na porta 5433
pnpm exec prisma migrate dev
pnpm db:seed                  # importa ../prospector/leads/doces-sao-goncalo-rj.csv
pnpm dev
```

Trocar a senha: `pnpm set-password "senha longa"` e colocar a linha `APP_PASSWORD_HASH=...` no `.env` (e no Vercel).

## Buscar leads (raspador local)

Precisa do Docker Desktop aberto e da pasta `prospector` (raspador) ao lado deste projeto.

```bash
pnpm buscar-local "São Gonçalo, RJ" --grid 3                  # todos os leads de doces da cidade, enviados ao Supabase
pnpm buscar-local "Niterói, RJ" --nicho "barbearia" --grid 3  # outro nicho
pnpm buscar-local "Niterói, RJ" --local                       # banco local, para testar
node scripts/com-env.mjs .env.supabase pnpm exec tsx --conditions react-server scripts/contar.mts   # conferir o que há no Supabase
```

A importação não duplica: compara telefone e nome com endereço. O painel lê o banco ao vivo, sem novo deploy.

## Publicar no Vercel

1. Banco: projeto no Supabase. Em `.env.supabase` (fora do git): `DIRECT_URL` = Session pooler (porta 5432) e `DATABASE_URL` = Transaction pooler (porta 6543).
2. Variáveis no Vercel: `DATABASE_URL`, `AUTH_SECRET`, `APP_PASSWORD_HASH`. Não envie `DIRECT_URL`.
3. Migrações em produção: `node scripts/com-env.mjs .env.supabase pnpm exec prisma migrate deploy`.
4. Deploy: `vercel --prod`. O `postinstall` roda `prisma generate`.

## Segurança

- Login único com senha em hash scrypt; a senha em texto nunca é guardada.
- Sessão: cookie assinado com HMAC, `HttpOnly`, `SameSite=Strict`, `Secure` em produção, 7 dias.
- Bloqueio por IP: 5 falhas em 15 minutos.
- O proxy redireciona quem não tem sessão, e toda server action e toda leitura de dados conferem a sessão de novo.
- Entradas validadas com zod; consultas via Prisma (parametrizadas); links de terceiros só `http(s)`.
- Cabeçalhos: CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, noindex.
- Nenhuma chave no código: tudo em `.env` / variáveis do Vercel.
