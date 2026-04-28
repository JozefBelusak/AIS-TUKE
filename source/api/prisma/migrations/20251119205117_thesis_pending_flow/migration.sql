-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ThesisApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ThesisApplication_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "ThesisTopic" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ThesisApplication_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("userId") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ThesisApplication" ("createdAt", "id", "note", "status", "studentId", "topicId", "updatedAt") SELECT "createdAt", "id", "note", "status", "studentId", "topicId", "updatedAt" FROM "ThesisApplication";
DROP TABLE "ThesisApplication";
ALTER TABLE "new_ThesisApplication" RENAME TO "ThesisApplication";
CREATE INDEX "ThesisApplication_studentId_idx" ON "ThesisApplication"("studentId");
CREATE UNIQUE INDEX "ThesisApplication_topicId_studentId_key" ON "ThesisApplication"("topicId", "studentId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
