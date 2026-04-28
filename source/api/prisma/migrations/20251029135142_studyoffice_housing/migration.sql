-- CreateTable
CREATE TABLE "HousingApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "degreeStage" TEXT NOT NULL DEFAULT 'BC',
    "weightedScoreBc" REAL,
    "representation" BOOLEAN NOT NULL DEFAULT false,
    "asMembership" BOOLEAN NOT NULL DEFAULT false,
    "studentOrg" BOOLEAN NOT NULL DEFAULT false,
    "studentCouncil" BOOLEAN NOT NULL DEFAULT false,
    "studentPolice" BOOLEAN NOT NULL DEFAULT false,
    "writtenPraise" BOOLEAN NOT NULL DEFAULT false,
    "disciplinaryPunish" BOOLEAN NOT NULL DEFAULT false,
    "orphanStatus" TEXT NOT NULL DEFAULT 'NONE',
    "previousStudyIssue" BOOLEAN NOT NULL DEFAULT false,
    "distanceKm" INTEGER NOT NULL DEFAULT 0,
    "computedScore" INTEGER,
    "decisionReason" TEXT,
    CONSTRAINT "HousingApplication_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "HousingApplication_studentId_idx" ON "HousingApplication"("studentId");

-- CreateIndex
CREATE INDEX "HousingApplication_status_idx" ON "HousingApplication"("status");
