-- AlterTable
ALTER TABLE "User" ADD COLUMN "githubLogin" TEXT;

-- CreateTable
CREATE TABLE "ParseCache" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "result" TEXT NOT NULL,
    "expiresAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
