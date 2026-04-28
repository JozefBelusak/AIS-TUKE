-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ExamRegistration" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examTermId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExamRegistration_examTermId_fkey" FOREIGN KEY ("examTermId") REFERENCES "ExamTerm" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExamRegistration_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ExamRegistration" ("createdAt", "examTermId", "id", "studentId") SELECT "createdAt", "examTermId", "id", "studentId" FROM "ExamRegistration";
DROP TABLE "ExamRegistration";
ALTER TABLE "new_ExamRegistration" RENAME TO "ExamRegistration";
CREATE INDEX "ExamRegistration_studentId_idx" ON "ExamRegistration"("studentId");
CREATE UNIQUE INDEX "ExamRegistration_examTermId_studentId_key" ON "ExamRegistration"("examTermId", "studentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
