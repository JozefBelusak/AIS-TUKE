-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CourseOffering" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "courseId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "groupLabel" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "CourseOffering_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CourseOffering_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CourseOffering" ("capacity", "courseId", "groupLabel", "id", "termId") SELECT "capacity", "courseId", coalesce("groupLabel", '') AS "groupLabel", "id", "termId" FROM "CourseOffering";
DROP TABLE "CourseOffering";
ALTER TABLE "new_CourseOffering" RENAME TO "CourseOffering";
CREATE INDEX "CourseOffering_termId_idx" ON "CourseOffering"("termId");
CREATE UNIQUE INDEX "CourseOffering_courseId_termId_groupLabel_key" ON "CourseOffering"("courseId", "termId", "groupLabel");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
