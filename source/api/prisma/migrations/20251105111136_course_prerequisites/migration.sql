-- CreateTable
CREATE TABLE "CoursePrerequisite" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "courseId" TEXT NOT NULL,
    "prereqCourseId" TEXT NOT NULL,
    CONSTRAINT "CoursePrerequisite_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "CoursePrerequisite_prereqCourseId_fkey" FOREIGN KEY ("prereqCourseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "CoursePrerequisite_prereqCourseId_idx" ON "CoursePrerequisite"("prereqCourseId");

-- CreateIndex
CREATE UNIQUE INDEX "CoursePrerequisite_courseId_prereqCourseId_key" ON "CoursePrerequisite"("courseId", "prereqCourseId");
