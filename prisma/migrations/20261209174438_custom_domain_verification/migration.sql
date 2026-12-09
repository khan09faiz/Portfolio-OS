-- AlterTable
ALTER TABLE "Portfolio" ADD COLUMN "domainVerificationToken" TEXT;
ALTER TABLE "Portfolio" ADD COLUMN "domainVerifiedAt" DATETIME;
ALTER TABLE "Portfolio" ADD COLUMN "pendingDomain" TEXT;

-- Domains connected before verification existed were never proven. Move them
-- back to pending (with a fresh token) so they stop being served until their
-- owner adds the TXT record; the editor shows the instructions.
UPDATE "Portfolio"
SET "pendingDomain" = "customDomain",
    "domainVerificationToken" = lower(hex(randomblob(16))),
    "customDomain" = NULL
WHERE "customDomain" IS NOT NULL;
