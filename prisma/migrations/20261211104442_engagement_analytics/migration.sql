-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PortfolioPageView" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portfolioId" TEXT NOT NULL,
    "visitorHash" TEXT,
    "referrer" TEXT,
    "device" TEXT,
    "country" TEXT,
    "browser" TEXT,
    "os" TEXT,
    "durationMs" INTEGER,
    "scrollDepth" INTEGER,
    "sections" TEXT,
    "engaged" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PortfolioPageView_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PortfolioPageView" ("country", "createdAt", "device", "id", "portfolioId", "referrer", "visitorHash") SELECT "country", "createdAt", "device", "id", "portfolioId", "referrer", "visitorHash" FROM "PortfolioPageView";
DROP TABLE "PortfolioPageView";
ALTER TABLE "new_PortfolioPageView" RENAME TO "PortfolioPageView";
CREATE INDEX "PortfolioPageView_portfolioId_createdAt_idx" ON "PortfolioPageView"("portfolioId", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
