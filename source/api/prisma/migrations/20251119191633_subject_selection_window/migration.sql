-- CreateTable
CREATE TABLE "SubjectSelection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "termId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SubjectSelection_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubjectSelection_termId_fkey" FOREIGN KEY ("termId") REFERENCES "Term" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "SubjectSelection_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "SubjectSelection_termId_idx" ON "SubjectSelection"("termId");

-- CreateIndex
CREATE UNIQUE INDEX "SubjectSelection_studentId_termId_courseId_key" ON "SubjectSelection"("studentId", "termId", "courseId");
