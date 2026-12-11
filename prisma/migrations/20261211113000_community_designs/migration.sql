-- CreateTable
CREATE TABLE "CommunityDesign" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "tags" TEXT NOT NULL DEFAULT '',
    "design" TEXT NOT NULL,
    "themeId" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "status" TEXT NOT NULL DEFAULT 'published',
    "moderatedAt" DATETIME,
    "moderationNote" TEXT NOT NULL DEFAULT '',
    "reportCount" INTEGER NOT NULL DEFAULT 0,
    "getCount" INTEGER NOT NULL DEFAULT 0,
    "ratingSum" INTEGER NOT NULL DEFAULT 0,
    "ratingCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CommunityDesign_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DesignAcquisition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "pricePaidCents" INTEGER NOT NULL DEFAULT 0,
    "paymentRef" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DesignAcquisition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DesignAcquisition_designId_fkey" FOREIGN KEY ("designId") REFERENCES "CommunityDesign" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DesignReview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "DesignReview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DesignReview_designId_fkey" FOREIGN KEY ("designId") REFERENCES "CommunityDesign" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DesignReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "designId" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DesignReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "DesignReport_designId_fkey" FOREIGN KEY ("designId") REFERENCES "CommunityDesign" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "CommunityDesign_slug_key" ON "CommunityDesign"("slug");

-- CreateIndex
CREATE INDEX "CommunityDesign_status_createdAt_idx" ON "CommunityDesign"("status", "createdAt");

-- CreateIndex
CREATE INDEX "CommunityDesign_authorId_idx" ON "CommunityDesign"("authorId");

-- CreateIndex
CREATE INDEX "CommunityDesign_themeId_idx" ON "CommunityDesign"("themeId");

-- CreateIndex
CREATE UNIQUE INDEX "DesignAcquisition_userId_designId_key" ON "DesignAcquisition"("userId", "designId");

-- CreateIndex
CREATE UNIQUE INDEX "DesignReview_userId_designId_key" ON "DesignReview"("userId", "designId");

-- CreateIndex
CREATE UNIQUE INDEX "DesignReport_userId_designId_key" ON "DesignReport"("userId", "designId");

