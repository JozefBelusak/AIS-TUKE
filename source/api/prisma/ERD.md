```mermaid
erDiagram

  "User" {
    String id "🗝️"
    String email 
    String passwordHash 
    String role 
    String firstName 
    String lastName 
    String status 
    Boolean twoFAEnabled 
    Boolean mustChangePassword 
    Boolean passwordResetRequested 
    DateTime lastLoginAt "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "AuditLog" {
    String id "🗝️"
    DateTime timestamp 
    String role 
    String action 
    String entity 
    String entityId 
    String diff "❓"
    }
  

  "Student" {
    String program 
    Int year 
    }
  

  "Teacher" {
    String dept 
    }
  

  "Faculty" {
    String id "🗝️"
    String code 
    String name 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "Department" {
    String id "🗝️"
    String code 
    String name 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "DepartmentAdmin" {

    }
  

  "StudyProgram" {
    String id "🗝️"
    String code 
    String name 
    String degree 
    Int lengthYears 
    Int ectsTotal 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "CurriculumEntry" {
    String id "🗝️"
    Int year 
    String semester 
    String obligation 
    }
  

  "Term" {
    String id "🗝️"
    Int year 
    String season 
    Boolean isActive 
    }
  

  "Course" {
    String id "🗝️"
    String code 
    String name 
    Int credits 
    String guarantor 
    }
  

  "CourseOffering" {
    Int targetYear "❓"
    String targetGroup "❓"
    String id "🗝️"
    Int capacity 
    String groupLabel 
    }
  

  "OfferingTeacher" {
    String id "🗝️"
    }
  

  "Enrollment" {
    String id "🗝️"
    DateTime createdAt 
    }
  

  "TimetableSlot" {
    String id "🗝️"
    String weekday 
    String startsAt 
    String endsAt 
    String room 
    String slotType 
    }
  

  "AttendanceRecord" {
    String id "🗝️"
    DateTime sessionDate 
    String status 
    String note "❓"
    }
  

  "ThesisTopic" {
    String id "🗝️"
    String title 
    String description "❓"
    String goals "❓"
    String department "❓"
    String status 
    Int capacity 
    DateTime createdAt 
    DateTime updatedAt 
    DateTime approvedAt "❓"
    String decisionNote "❓"
    }
  

  "ThesisApplication" {
    String id "🗝️"
    String status 
    String note "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "StudentProfile" {
    String photoUrl "❓"
    String chipCard "❓"
    String studentNumber "❓"
    String studyNumber "❓"
    DateTime birthDate "❓"
    String birthPlace "❓"
    String personalId "❓"
    String idCard "❓"
    String passport "❓"
    String citizenship "❓"
    String maritalStatus "❓"
    String medicalFitness "❓"
    String permanentAddress "❓"
    String mailingAddress "❓"
    String mailingCity "❓"
    String phone "❓"
    String phoneHome "❓"
    String phoneMobile "❓"
    String phoneOther "❓"
    String emailPersonal "❓"
    String bankAccount "❓"
    Boolean consentData 
    Boolean consentOffers 
    String notes "❓"
    String language "❓"
    }
  

  "StudentBankAccount" {
    String id "🗝️"
    String owner 
    String bank 
    String account 
    DateTime validFrom 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "SubjectSelection" {
    String id "🗝️"
    DateTime createdAt 
    }
  

  "Announcement" {
    String id "🗝️"
    String title 
    String message 
    String severity 
    Boolean active 
    DateTime createdAt 
    }
  

  "Survey" {
    String id "🗝️"
    String title 
    String description "❓"
    DateTime closesAt "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "SurveyQuestion" {
    String id "🗝️"
    String prompt 
    String type 
    Boolean required 
    Int order 
    String config "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "SurveyAnswer" {
    String id "🗝️"
    String value 
    DateTime createdAt 
    }
  

  "SurveySubmission" {
    String id "🗝️"
    String comment "❓"
    DateTime createdAt 
    }
  

  "Room" {
    String id "🗝️"
    String code 
    String name 
    String dept 
    Int capacity 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "ExamTerm" {
    String id "🗝️"
    DateTime date 
    String room "❓"
    Int capacity 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "ExamRegistration" {
    String id "🗝️"
    DateTime createdAt 
    }
  

  "Grade" {
    String id "🗝️"
    Int ph 
    Int zh 
    Int total 
    String grade 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "CoursePrerequisite" {
    String id "🗝️"
    }
  

  "HousingApplication" {
    String id "🗝️"
    DateTime createdAt 
    String status 
    String degreeStage 
    Float weightedScoreBc "❓"
    Boolean representation 
    Boolean asMembership 
    Boolean studentOrg 
    Boolean studentCouncil 
    Boolean studentPolice 
    Boolean writtenPraise 
    Boolean disciplinaryPunish 
    String orphanStatus 
    Boolean previousStudyIssue 
    Int distanceKm 
    Int computedScore "❓"
    String decisionReason "❓"
    }
  

  "RegistrationWindow" {
    String id "🗝️"
    String type 
    DateTime startsAt "❓"
    DateTime endsAt "❓"
    Boolean isOpen 
    DateTime createdAt 
    DateTime updatedAt 
    }
  

  "StudyEnrollment" {
    String id "🗝️"
    DateTime createdAt 
    String status 
    Int creditsTotal 
    String note "❓"
    }
  

  "FeeDecision" {
    String id "🗝️"
    DateTime decisionDate 
    String feeType 
    DateTime dueDate 
    Float amount 
    String accountNumber 
    String iban 
    String vs 
    String ss 
    Float paidAmount 
    Int installments 
    }
  

  "Dorm" {
    String id "🗝️"
    String name 
    String address 
    Int capacity "❓"
    DateTime createdAt 
    DateTime updatedAt 
    }
  
    "User" o{--}o "Student" : ""
    "User" o{--}o "Teacher" : ""
    "User" o{--}o "DepartmentAdmin" : ""
    "User" o{--}o "Enrollment" : ""
    "User" o{--}o "ExamRegistration" : ""
    "User" o{--}o "Grade" : ""
    "User" o{--}o "AuditLog" : ""
    "User" o{--}o "HousingApplication" : ""
    "User" o{--}o "StudyEnrollment" : ""
    "User" o{--}o "FeeDecision" : ""
    "User" o{--}o "AttendanceRecord" : ""
    "User" o{--}o "ThesisTopic" : ""
    "User" o{--}o "SurveyAnswer" : ""
    "User" o{--}o "SurveySubmission" : ""
    "User" o{--}o "Survey" : ""
    "User" o{--}o "Announcement" : ""
    "AuditLog" o|--|| "User" : "user"
    "Student" o|--|| "User" : "user"
    "Student" o{--}o "Enrollment" : ""
    "Student" o{--}o "AttendanceRecord" : ""
    "Student" o{--}o "ThesisApplication" : ""
    "Student" o{--}o "StudentProfile" : ""
    "Student" o{--}o "StudentBankAccount" : ""
    "Student" o|--|o "StudyProgram" : "studyProgram"
    "Student" o{--}o "SubjectSelection" : ""
    "Teacher" o|--|| "User" : "user"
    "Teacher" o{--}o "OfferingTeacher" : ""
    "Teacher" o|--|o "Department" : "department"
    "Faculty" o{--}o "Department" : ""
    "Faculty" o{--}o "StudyProgram" : ""
    "Department" o|--|| "Faculty" : "faculty"
    "Department" o{--}o "StudyProgram" : ""
    "Department" o{--}o "DepartmentAdmin" : ""
    "Department" o{--}o "Survey" : ""
    "DepartmentAdmin" o|--|| "User" : "user"
    "DepartmentAdmin" o|--|| "Department" : "department"
    "StudyProgram" o|--|| "Faculty" : "faculty"
    "StudyProgram" o|--|| "Department" : "department"
    "StudyProgram" o{--}o "CurriculumEntry" : ""
    "CurriculumEntry" o|--|| "StudyProgram" : "program"
    "CurriculumEntry" o|--|| "Course" : "course"
    "Term" o{--}o "CourseOffering" : ""
    "Term" o{--}o "RegistrationWindow" : ""
    "Term" o{--}o "StudyEnrollment" : ""
    "Term" o{--}o "FeeDecision" : ""
    "Term" o{--}o "SubjectSelection" : ""
    "Course" o{--}o "CourseOffering" : ""
    "Course" o{--}o "CoursePrerequisite" : ""
    "Course" o{--}o "CoursePrerequisite" : ""
    "Course" o{--}o "SubjectSelection" : ""
    "CourseOffering" o|--|| "Course" : "course"
    "CourseOffering" o|--|| "Term" : "term"
    "CourseOffering" o{--}o "OfferingTeacher" : ""
    "CourseOffering" o{--}o "TimetableSlot" : ""
    "CourseOffering" o{--}o "Enrollment" : ""
    "CourseOffering" o{--}o "AttendanceRecord" : ""
    "CourseOffering" o{--}o "ExamTerm" : ""
    "CourseOffering" o{--}o "Grade" : ""
    "OfferingTeacher" o|--|| "CourseOffering" : "offering"
    "OfferingTeacher" o|--|| "Teacher" : "teacher"
    "Enrollment" o|--|| "CourseOffering" : "offering"
    "Enrollment" o|--|| "Student" : "student"
    "Enrollment" o|--|o "User" : "User"
    "TimetableSlot" o|--|| "CourseOffering" : "offering"
    "TimetableSlot" o{--}o "AttendanceRecord" : ""
    "AttendanceRecord" o|--|| "CourseOffering" : "offering"
    "AttendanceRecord" o|--|| "TimetableSlot" : "slot"
    "AttendanceRecord" o|--|| "Student" : "student"
    "AttendanceRecord" o|--|| "User" : "recordedBy"
    "ThesisTopic" o|--|| "User" : "supervisor"
    "ThesisTopic" o{--}o "ThesisApplication" : ""
    "ThesisApplication" o|--|| "ThesisTopic" : "topic"
    "ThesisApplication" o|--|| "Student" : "student"
    "StudentProfile" o|--|| "Student" : "student"
    "StudentBankAccount" o|--|| "Student" : "student"
    "SubjectSelection" o|--|| "Student" : "student"
    "SubjectSelection" o|--|| "Term" : "term"
    "SubjectSelection" o|--|| "Course" : "course"
    "Announcement" o|--|| "User" : "createdBy"
    "Survey" o|--|| "User" : "creator"
    "Survey" o|--|o "Department" : "department"
    "Survey" o{--}o "SurveyQuestion" : ""
    "Survey" o{--}o "SurveyAnswer" : ""
    "Survey" o{--}o "SurveySubmission" : ""
    "SurveyQuestion" o|--|| "Survey" : "survey"
    "SurveyQuestion" o{--}o "SurveyAnswer" : ""
    "SurveyAnswer" o|--|| "Survey" : "survey"
    "SurveyAnswer" o|--|| "SurveyQuestion" : "question"
    "SurveyAnswer" o|--|| "User" : "student"
    "SurveySubmission" o|--|| "Survey" : "survey"
    "SurveySubmission" o|--|| "User" : "student"
    "ExamTerm" o|--|| "CourseOffering" : "offering"
    "ExamTerm" o{--}o "ExamRegistration" : ""
    "ExamRegistration" o|--|| "ExamTerm" : "term"
    "ExamRegistration" o|--|| "User" : "student"
    "Grade" o|--|| "CourseOffering" : "offering"
    "Grade" o|--|| "User" : "student"
    "CoursePrerequisite" o|--|| "Course" : "course"
    "CoursePrerequisite" o|--|| "Course" : "prereq"
    "HousingApplication" o|--|| "User" : "student"
    "HousingApplication" o|--|o "Dorm" : "dorm"
    "RegistrationWindow" o|--|o "Term" : "term"
    "StudyEnrollment" o|--|| "User" : "student"
    "StudyEnrollment" o|--|o "Term" : "term"
    "FeeDecision" o|--|| "User" : "student"
    "FeeDecision" o|--|| "Term" : "term"
```
