-- AlterTable
ALTER TABLE "Portfolio" ADD COLUMN "publishedContent" TEXT;
ALTER TABLE "Portfolio" ADD COLUMN "publishedDesign" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PortfolioVersion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "portfolioId" TEXT NOT NULL,
    "contentSnapshot" TEXT NOT NULL,
    "designSnapshot" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'autosave',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PortfolioVersion_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PortfolioVersion" ("contentSnapshot", "createdAt", "designSnapshot", "id", "portfolioId") SELECT "contentSnapshot", "createdAt", "designSnapshot", "id", "portfolioId" FROM "PortfolioVersion";
DROP TABLE "PortfolioVersion";
ALTER TABLE "new_PortfolioVersion" RENAME TO "PortfolioVersion";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- Before this migration, published portfolios showed their working copy to
-- visitors. Snapshot it now so every live site looks exactly the same after
-- deploying; from here on, edits stay private until published.
UPDATE "Portfolio"
SET "publishedContent" = "content", "publishedDesign" = "designSettings"
WHERE "status" = 'published';

