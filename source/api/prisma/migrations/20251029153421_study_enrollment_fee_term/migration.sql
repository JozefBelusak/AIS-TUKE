-- CreateTable
CREATE TABLE "FeeDecision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "decisionDate" DATETIME NOT NULL,
    "feeType" TEXT NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "amount" REAL NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "iban" TEXT NOT NULL,
    "vs" TEXT NOT NULL,
    "ss" TEXT NOT NULL,
    "paidAmount" REAL NOT NULL DEFAULT 0,
    "installments" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "FeeDecision_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "FeeDecision_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StudyEnrollment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "termId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "creditsTotal" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    CONSTRAINT "StudyEnrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudyEnrollment_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_StudyEnrollment" ("createdAt", "creditsTotal", "id", "note", "status", "studentId") SELECT "createdAt", "creditsTotal", "id", "note", "status", "studentId" FROM "StudyEnrollment";
DROP TABLE "StudyEnrollment";
ALTER TABLE "new_StudyEnrollment" RENAME TO "StudyEnrollment";
CREATE INDEX "StudyEnrollment_studentId_idx" ON "StudyEnrollment"("studentId");
CREATE UNIQUE INDEX "StudyEnrollment_studentId_termId_key" ON "StudyEnrollment"("studentId", "termId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "FeeDecision_studentId_termId_idx" ON "FeeDecision"("studentId", "termId");
