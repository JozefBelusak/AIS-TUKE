-- CreateTable
CREATE TABLE "ThesisTopic" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "goals" TEXT,
    "department" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "capacity" INTEGER NOT NULL,
    "supervisorId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "approvedAt" DATETIME,
    "decisionNote" TEXT,
    CONSTRAINT "ThesisTopic_supervisorId_fkey" FOREIGN KEY ("supervisorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ThesisApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'APPLIED',
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ThesisApplication_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "ThesisTopic" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ThesisApplication_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("userId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "StudentProfile" (
    "studentId" TEXT NOT NULL PRIMARY KEY,
    "chipCard" TEXT,
    "studentNumber" TEXT,
    "studyNumber" TEXT,
    "birthDate" DATETIME,
    "birthPlace" TEXT,
    "personalId" TEXT,
    "idCard" TEXT,
    "passport" TEXT,
    "citizenship" TEXT,
    "maritalStatus" TEXT,
    "medicalFitness" TEXT,
    "permanentAddress" TEXT,
    "mailingAddress" TEXT,
    "phone" TEXT,
    "emailPersonal" TEXT,
    "bankAccount" TEXT,
    "consentData" BOOLEAN NOT NULL DEFAULT true,
    "consentOffers" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    CONSTRAINT "StudentProfile_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("userId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ThesisTopic_status_idx" ON "ThesisTopic"("status");

-- CreateIndex
CREATE INDEX "ThesisTopic_supervisorId_idx" ON "ThesisTopic"("supervisorId");

-- CreateIndex
CREATE INDEX "ThesisApplication_studentId_idx" ON "ThesisApplication"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "ThesisApplication_topicId_studentId_key" ON "ThesisApplication"("topicId", "studentId");
