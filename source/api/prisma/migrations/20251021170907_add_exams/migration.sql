-- CreateTable
CREATE TABLE "ExamTerm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "offeringId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "room" TEXT,
    "capacity" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ExamTerm_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "CourseOffering" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExamRegistration" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examTermId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ExamRegistration_examTermId_fkey" FOREIGN KEY ("examTermId") REFERENCES "ExamTerm" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ExamRegistration_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("userId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ExamTerm_offeringId_idx" ON "ExamTerm"("offeringId");

-- CreateIndex
CREATE INDEX "ExamRegistration_studentId_idx" ON "ExamRegistration"("studentId");

-- CreateIndex
CREATE INDEX "ExamRegistration_examTermId_idx" ON "ExamRegistration"("examTermId");

-- CreateIndex
CREATE UNIQUE INDEX "ExamRegistration_examTermId_studentId_key" ON "ExamRegistration"("examTermId", "studentId");
