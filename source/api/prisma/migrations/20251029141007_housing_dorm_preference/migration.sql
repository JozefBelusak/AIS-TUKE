-- CreateTable
CREATE TABLE "Dorm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "capacity" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_HousingApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "preferredDormId" TEXT,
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
    CONSTRAINT "HousingApplication_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "HousingApplication_preferredDormId_fkey" FOREIGN KEY ("preferredDormId") REFERENCES "Dorm" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_HousingApplication" ("asMembership", "computedScore", "createdAt", "decisionReason", "degreeStage", "disciplinaryPunish", "distanceKm", "id", "orphanStatus", "previousStudyIssue", "representation", "status", "studentCouncil", "studentId", "studentOrg", "studentPolice", "weightedScoreBc", "writtenPraise") SELECT "asMembership", "computedScore", "createdAt", "decisionReason", "degreeStage", "disciplinaryPunish", "distanceKm", "id", "orphanStatus", "previousStudyIssue", "representation", "status", "studentCouncil", "studentId", "studentOrg", "studentPolice", "weightedScoreBc", "writtenPraise" FROM "HousingApplication";
DROP TABLE "HousingApplication";
ALTER TABLE "new_HousingApplication" RENAME TO "HousingApplication";
CREATE INDEX "HousingApplication_studentId_idx" ON "HousingApplication"("studentId");
CREATE INDEX "HousingApplication_status_idx" ON "HousingApplication"("status");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Dorm_name_key" ON "Dorm"("name");
