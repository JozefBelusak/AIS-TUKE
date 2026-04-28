-- CreateTable
CREATE TABLE "CurriculumEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "programId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "semester" TEXT NOT NULL,
    "obligation" TEXT NOT NULL,
    CONSTRAINT "CurriculumEntry_programId_fkey" FOREIGN KEY ("programId") REFERENCES "StudyProgram" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CurriculumEntry_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CurriculumEntry_programId_year_semester_idx" ON "CurriculumEntry"("programId", "year", "semester");

-- CreateIndex
CREATE UNIQUE INDEX "CurriculumEntry_programId_courseId_year_semester_key" ON "CurriculumEntry"("programId", "courseId", "year", "semester");
