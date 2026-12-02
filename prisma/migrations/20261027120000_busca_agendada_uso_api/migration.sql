
-- AlterTable
ALTER TABLE "Busca" ADD COLUMN     "agendada" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "cobertura" TEXT NOT NULL DEFAULT 'rapida',
ADD COLUMN     "ultimaExecucao" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "UsoApi" (
    "mes" TEXT NOT NULL,
    "chamadas" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "UsoApi_pkey" PRIMARY KEY ("mes")
);

-- CreateIndex
CREATE UNIQUE INDEX "Busca_nicho_regiao_key" ON "Busca"("nicho", "regiao");

