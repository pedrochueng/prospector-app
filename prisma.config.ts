import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // Migracoes usam a conexao direta (Supabase: porta 5432); o app usa DATABASE_URL (pooler).
  datasource: { url: process.env.DIRECT_URL ?? env("DATABASE_URL") },
});
