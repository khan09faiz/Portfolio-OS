-- AlterTable
ALTER TABLE "Portfolio" ADD COLUMN "customDomain" TEXT;

-- CreateTable
CREATE TABLE "PortfolioPageView" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portfolioId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PortfolioPageView_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Portfolio_customDomain_key" ON "Portfolio"("customDomain");

-- CreateIndex
CREATE INDEX "PortfolioPageView_portfolioId_createdAt_idx" ON "PortfolioPageView"("portfolioId", "createdAt");
