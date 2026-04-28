-- CreateTable
CREATE TABLE "AttendanceRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "offeringId" TEXT NOT NULL,
    "slotId" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "sessionDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PRESENT',
    "note" TEXT,
    "recordedById" TEXT NOT NULL,
    CONSTRAINT "AttendanceRecord_offeringId_fkey" FOREIGN KEY ("offeringId") REFERENCES "CourseOffering" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AttendanceRecord_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "TimetableSlot" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AttendanceRecord_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student" ("userId") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AttendanceRecord_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "AttendanceRecord_slotId_sessionDate_idx" ON "AttendanceRecord"("slotId", "sessionDate");

-- CreateIndex
CREATE INDEX "AttendanceRecord_offeringId_sessionDate_idx" ON "AttendanceRecord"("offeringId", "sessionDate");

-- CreateIndex
CREATE UNIQUE INDEX "AttendanceRecord_studentId_slotId_sessionDate_key" ON "AttendanceRecord"("studentId", "slotId", "sessionDate");
