# Požiadavky AIS pre TUKE (rozšírené)

## 0. Rozsah
**MVP obsahuje:** autentifikáciu (login/logout), RBAC (Študent/Učiteľ/Študijné/Admin), katalóg predmetov, ponuky v semestri, zápis/odpis predmetov, rozvrh, skúškové termíny a registrácie, zadávanie a zobrazenie známok, základný audit a GDPR export vlastných dát.  
**Mimo MVP (out of scope):** finančné moduly/školné, knižnica, ubytovanie, automatická tvorba rozvrhu, notifikácie e-mail/SMS (dobrovoľné).

---

## 1. Pojmy a ich vzťahy

### Základné entity
- **Používateľ (User)** – osoba s prístupom do systému. Atribúty (min.): `email (unikát)`, `passwordHash`, `role`, `firstName`, `lastName`, `status {ACTIVE|SUSPENDED}`.
  - **Študent (Student)** – profil študenta (`program`, `year`).
  - **Učiteľ (Teacher)** – profil učiteľa (`dept`).
  - **Študijné oddelenie (StudyOffice)** – používa rolu `STUDY_OFFICE`.
  - **Admin** – rola `ADMIN`.
- **Predmet (Course)** – `code (unikát)`, `name`, `credits`, `guarantor`.
- **Ponuka predmetu (CourseOffering)** – predmet otvorený v **semestri** s kapacitou a vyučujúcimi; `capacity`, `groupLabel?`.
- **Zápis (Enrollment)** – väzba študenta na ponuku (`unique(offering, student)`).
- **Rozvrhový slot (TimetableSlot)** – `weekday`, `startsAt HH:mm`, `endsAt HH:mm`, `room`, `slotType {LECTURE|LAB|SEMINAR}`.
- **Skúškový termín (ExamTerm)** – `startsAt`, `room`, `capacity`.
- **Registrácia na skúšku (ExamRegistration)** – `unique(examTerm, student)`.
- **Známka (Grade)** – viazaná 1:1 k zápisu; `value {A,B,C,D,E,Fx}`, `status {DRAFT|LOCKED}`.
- **Semester (Term)** – `year`, `season {ZS|LS}`, `isActive`, deadliny: `enrollmentDeadline?`, `examRegDeadline?`, `gradesLockAt?`.
- **Audit log** – `userId?`, `action`, `entity`, `entityId`, `diffJson?`, `createdAt`.

### Vzťahy (zjednodušene)
- Používateľ ↔ Rola (1:N)  
- Predmet ↔ Ponuka predmetu (1:N)  
- Ponuka predmetu ↔ Učiteľ (M:N)  
- Ponuka predmetu ↔ Zápis ↔ Študent (M:N)  
- Ponuka predmetu ↔ Rozvrh (1:N)  
- Ponuka predmetu ↔ Skúškový termín (1:N)  
- Skúškový termín ↔ Registrácia ↔ Študent (M:N)  
- Zápis ↔ Známka (1:1)  

> **Pozn.:** prerekvizity medzi predmetmi sú podporované modelom (CoursePrerequisite), ale **nemusia** byť súčasťou prvej implementácie.

---

## 2. Procesy (s pravidlami)

### 2.1. Zápis predmetov (Študent)
**Pre-conditions:**
- Prihlásený používateľ s rolou **Študent**.
- Existuje **aktívny semester** (`Term.isActive = true`).
- Dátum **≤** `enrollmentDeadline` (inak iba cez Študijné).

**Kroky:**
1. Študent otvorí katalóg → detail ponuky (offering).
2. Systém zobrazí stav: kapacita, rozvrh sloty, prerekvizity (ak sú).
3. Študent klikne **Zapísať** → systém validuje:
   - **Kapacita:** `enrolled < capacity`.
   - **Duplicita:** študent nie je zapísaný v tej istej ponuke.
   - **Prerekvizity:** všetky vyžadované predmety majú známku ≠ `Fx`.
   - **Kolízia rozvrhu:** žiadny časový prekryv s existujúcimi zápismi (rovnaký deň a interval).
4. Ak všetko OK → vytvorí sa `Enrollment`, zapíše sa audit `ENROLL_CREATE`.
5. Pri chybe → zobrazí sa konkrétny dôvod (viď chybové kódy nižšie).

**Post-conditions:**
- Zápis je **trvalý** a zobrazí sa v **Môj zápis** a **Rozvrh**.
- Po `enrollmentDeadline` už študent nezapisuje/odpisuje (len Študijné).

**Odhlásenie (Drop):**
- Do `enrollmentDeadline` môže študent **odhlásiť** zápis, ak offering nie je **uzamknutý** (viď Settings/Term).
- Po termíne iba cez Študijné; audit `ENROLL_DELETE`.

**Chybové kódy (príklady):**
- `E_CAPACITY_FULL`, `E_ALREADY_ENROLLED`, `E_PREREQ_MISSING`, `E_SCHEDULE_CONFLICT`, `E_DEADLINE_PASSED`.

---

### 2.2. Tvorba rozvrhu (Učiteľ/Študijné)
**Pre-conditions:** Učiteľ je priradený k ponuke alebo rola Študijné/Admin.

**Kroky:**
1. V ponuke predmetu vytvorí sloty (deň, čas, miestnosť, typ).
2. Systém kontroluje konflikt miestnosti (voliteľne v MVP) a formát času.
3. Uloženie vytvorí/aktualizuje `TimetableSlot`, audit `SLOT_UPSERT`.

**Post-conditions:** Sloty sa zobrazujú študentom v **Rozvrhu** podľa zápisov.

**Chyby:** `E_TIME_FORMAT`, `E_ROOM_CONFLICT` (ak kontrolujete), `E_FORBIDDEN`.

---

### 2.3. Skúškové termíny a registrácie
**Pre-conditions:** Učiteľ/Študijné vytvoria `ExamTerm`. Registrácia študentov je povolená do `examRegDeadline`.

**Kroky:**
1. Učiteľ vytvorí termín (`startsAt`, `room`, `capacity`).
2. Študent zapísaný v offeringu klikne **Registrovať**:
   - voľná kapacita,
   - bez kolízie s iným jeho termínom v tom istom čase,
   - dátum **≤** `examRegDeadline`.
3. Vytvorí sa `ExamRegistration`, audit `EXAMREG_CREATE`.

**Odhlásenie:** do `examRegDeadline` študent odhlási; po termíne cez Študijné.

**Chyby:** `E_EXAM_CAPACITY_FULL`, `E_EXAM_CONFLICT`, `E_EXAM_DEADLINE_PASSED`.

---

### 2.4. Hodnotenie (Učiteľ)
**Pre-conditions:** Učiteľ je priradený k offeringu. Nie je po `gradesLockAt` (inak len Študijné/Admin).

**Kroky:**
1. Učiteľ otvorí zoznam zapísaných → vyplní `value` pre študenta.
2. Systém uloží `Grade` (ak neexistuje, vytvorí), `status = DRAFT`.
3. Študijné po uzávierke spustí **Lock** → `status = LOCKED`, audit `GRADE_LOCK`.
4. Po locku môže zmeniť/opraviť len Študijné/Admin (audit s diff).

**Chyby:** `E_GRADE_LOCKED`, `E_FORBIDDEN`.

---

## 3. Odporúčaný proces vývoja

- **Metodika:** Agile/Scrum light (iterácie = 1 týždeň).
- **Artefakty v každom sprinte:** user stories + akceptačné kritériá, aktualizovaný model/API, inkrement kódu, testy, changelog.
- **Nástroje:** GitLab Issues/Milestones, CI (lint, test, build), Docker Compose (neskôr), ESLint/Prettier, Husky + lint-staged.
- **Review:** minimálne 1 review; ak sám, aspoň checklist DoD.
- **Demo:** na konci týždňa – “happy path”: login → zápis → rozvrh → skúška → známka.

### Definition of Done (DoD)
- Implementované podľa user story + akceptačných kritérií.
- Prešlo lintom, unit testami a aspoň 1 e2e scenár.
- Audit zapisuje kľúčové akcie.
- Dokumentácia: krátke README sekcie + screenshots, aktualizované OpenAPI (ak menilo API).
- Seed pripravený na rýchle demo.

---

## 4. Zloženie tímu (aj pre solo)
Odporúčané roly: Architekt/Tech lead, FE, BE, QA/Analytik.  
**Solo režim:** drž si 4 „čiapky“ a maj checklist:
- **Architekt:** ERD, RBAC, OpenAPI, ADR.
- **FE:** React UI, validácie, error stavy.
- **BE:** API kontrakt, ORM, transakcie.
- **QA:** testy (unit/e2e), test dáta, bug list.

---

## 5. Odhad ceny (informatívny)
- Tím 5 ľudí × 6 mesiacov ≈ **120–150k €** (MVP, bez prevádzky).
- Údržba/infra: **20–30 % ročne**.  
- Študentský projekt: **0 €**, ale porovnateľné úsilie (čas).

---

## 6. Časový rámec
- **1 semester (12 týždňov)** – MVP.
- **Sprint plán:**
  - Týždeň 1–2: požiadavky, doménový model, UML, OpenAPI skeleton.
  - Týždeň 3–6: login, katalóg, ponuky, zápis (transakčne), rozvrh.
  - Týždeň 7–9: skúšky, registrácie, známky.
  - Týždeň 10–11: e2e testy, bezpečnosť, GDPR export, audit.
  - Týždeň 12: stabilizácia, dokumentácia, demo.

---

## 7. Nefunkčné požiadavky

**Bezpečnosť**
- Heslá hashované (Argon2/bcrypt), minimálne 10 znakov; lock po 5 neúspešných login pokusoch (rate-limit).
- RBAC + ABAC (vlastníctvo dát, učiteľ len svoje offeringy).
- Validácia vstupov na serveri (typy, rozsahy, enumy).
- CSRF/XSS ochrana (pri cookie auth SameSite=Lax; inak Bearer tokeny).
- Audit povinný pre zápis/odpis, skúšky, známky, uzávierky.

**GDPR**
- Export len vlastných dát (zip/json), auditované.
- Minimalizácia dát v zoznamoch (napr. učiteľ nevidí privátne info študentov mimo potreby).
- Retencia logov: min. 6 mesiacov v demo.

**Výkon**
- Bežná požiadavka ≤ 200 ms (lokál), stránkovanie v zoznamoch (default 20).
- Indexy: `unique(offering, student)`, `unique(examTerm, student)`, `course.code`, `offering.termId`.

**Dostupnosť**
- Lokálne demo bez HA; v prípade nasadenia min. 99 % (študentské prostredie).

**Použiteľnosť & A11y**
- Responzívne UI; kontrast; navigácia klávesnicou; jasné stavy (loading/empty/error).

**Logovanie**
- Pino/Winston; korelačné ID (requestId) pre trasovanie; žiadne PII v logoch.

---

## 8. Validačné pravidlá a obmedzenia (výber)

**Používateľ**
- `email` RFC valid; unikátny; `firstName/lastName` 1–50 znakov.
- `status ∈ {ACTIVE, SUSPENDED}` – SUSPENDED sa nemôže prihlásiť.

**Predmet**
- `code`: regex `[A-Z0-9\-]{3,15}`; `credits ∈ {1..12}`.

**Ponuka predmetu**
- `capacity ≥ 1`; `unique(course, term, groupLabel)`.

**Zápis**
- `unique(offering, student)`; zákaz po `enrollmentDeadline` (okrem StudyOffice).

**Rozvrhový slot**
- `startsAt < endsAt`; čas v 5-min krokoch; kolízia = prekryv [start,end).

**Skúška/Registrácia**
- `capacity ≥ 1`; `startsAt` v skúškovom období; registrácia len zapísaným a pred `examRegDeadline`.

**Známka**
- `value ∈ {A,B,C,D,E,Fx}`; po `gradesLockAt` len StudyOffice/Admin.

---

## 9. Vzorové akceptačné kritériá (Gherkin)

**Zápis predmetu – úspech**
```gherkin
Scenario: Student enrolls when capacity is available
  Given active term with enrollmentDeadline in the future
  And course offering "PSI P1" with capacity 100 and 0 enrolled
  And I am logged in as Student
  When I click "Enroll" on "PSI P1"
  Then I see "Enrollment successful"
  And an Enrollment exists for me in "PSI P1"
  And an Audit entry "ENROLL_CREATE" is recorded
