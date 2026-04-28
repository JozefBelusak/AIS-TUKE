# RBAC Matica oprávnení (AIS TUKE)

Tento dokument špecifikuje roly, zdroje (entity) a povolené operácie. Používa kombináciu **RBAC** (role-based) a **ABAC** (atribútové/kontextové pravidlá, napr. „len na svoje dáta“, „len pre svoje ponuky“).

## Roly

- **Student** – zapisuje si predmety, prihlasuje sa na skúšky, vidí svoje údaje a známky.
- **Teacher** – spravuje ponuky predmetov, rozvrh a skúšky pre svoje predmety, zadáva známky.
- **StudyOffice** – (študijné oddelenie) rieši výnimky, opravuje údaje, uzatvára zápisy/známky.
- **Admin** – správa systému, používateľov, globálnych nastavení a audit logu.
- **System** – interné procesy (cron/worker), napr. uzávierky, notifikácie.

> **Notation:** CRUD = Create, Read, Update, Delete, + špecifické doménové akcie (Enroll, RegisterForExam, Grade, Lock/Unlock…).

---

## 1) Prehľadová matica (HLAVNÉ ENTITY × OPERÁCIE)

| Entity / Operácia                                      | Student | Teacher | StudyOffice | Admin | System | Poznámka / ABAC podmienky |
|---|:---:|:---:|:---:|:---:|:---:|---|
| **User (profil)** – Read own                           | R      | R      | R          | R    | –     | Len vlastné údaje (Student/Teacher). |
| **User (profil iných)**                                | –      | –      | R          | CRUD | –     | StudyOffice číta údaje pre riešenie prípadov; Admin správa účty. |
| **User (role, status)**                                | –      | –      | U          | CRUD | –     | StudyOffice môže meniť status (napr. prerušené štúdium); Admin všetko. |
| **Term (Semester)**                                    | R      | R      | CRUD       | CRUD | C/U  | System vytvára/aktivuje termíny. |
| **Course (Predmet – katalóg)**                         | R      | R      | CRUD       | CRUD | –     | Katalóg vidia všetci; zmeny robí StudyOffice/Admin. |
| **CourseOffering (Ponuka v semestri)**                 | R      | CRUD*  | CRUD       | CRUD | –     | *Teacher len pre svoje predmety/garanciu. |
| **Enrollment (Zápis)**                                 | CRUD*  | R      | CRUD       | CRUD | –     | *Student len na seba, s kontrolou pravidiel/kapacity. |
| **TimetableSlot (Rozvrh)**                             | R      | CRUD*  | CRUD       | CRUD | –     | *Teacher len pre svoje offeringy. |
| **ExamTerm (Skúškový termín)**                         | R      | CRUD*  | CRUD       | CRUD | –     | *Teacher len pre svoje offeringy. |
| **ExamRegistration (Prihláška na skúšku)**             | CRUD*  | R      | CRUD       | CRUD | –     | *Student len na seba (fit kapacita/deadline). |
| **Grade (Známka)**                                     | R*     | CRUD*  | CRUD       | CRUD | –     | *Student číta len svoje; *Teacher len pre svojich študentov v offeringu. |
| **AuditLog**                                           | –      | R(own*)| R          | R    | C     | *Teacher môže čítať záznamy k svojim entity-id; System zapisuje. |
| **Settings (globálne nastavenia, uzávierky)**          | –      | –      | R/U*       | CRUD | U     | *StudyOffice mení akademické deadliny/uzávierky; System aplikuje. |
| **GDPR Export (moje dáta)**                            | Run    | Run    | –          | –    | –     | Student/Teacher môže stiahnuť **len vlastné** dáta. |
| **Notifications (in-app/e-mail)**                      | R      | R      | R          | R    | C     | System generuje; všetci čítajú svoje. |

---

## 2) Detaily & pravidlá (ABAC/kontext)

### 2.1 User
- **Student/Teacher**: `Read` **len vlastný profil**.
- **StudyOffice**: `Read/Update` používateľov kvôli opravám údajov; **bez** zmeny rolí (okrem statusu študenta).
- **Admin**: `CRUD` (vrátane zmeny rolí, blokovania).
- **GDPR Export**: akcia dostupná len pre **prihláseného používateľa** na vlastné dáta; vygeneruje balík JSON/ZIP.

### 2.2 Term (Semester)
- **System**: vytvára ďalší semester, označí `is_active`.
- **StudyOffice/Admin**: `CRUD`.
- **Student/Teacher**: `Read` pre referenciu.

### 2.3 Course a CourseOffering
- **Course**:
  - **Read** všetci.
  - **CRUD** StudyOffice/Admin (správa katalógu).
- **CourseOffering**:
  - **Teacher**: `CRUD` **len pre predmety**, kde je garant alebo priradený vyučujúci.
  - **StudyOffice/Admin**: `CRUD` bez obmedzenia.
  - **Student**: `Read` (vidí kapacity, učiteľov, rozvrh).

### 2.4 Enrollment (Zápis)
- **Student**:
  - `Create/Delete` na **vlastného študenta** počas zápisu a pred deadline (s kontrolou kapacity, prerekvizít a kolízií).
  - `Read` vlastné zápisy.
- **Teacher**: `Read` zápisy pre **svoje offeringy**.
- **StudyOffice/Admin**:
  - `CRUD` zápisy **akokoľvek** (výnimky, opravy).
  - Môžu `Lock/Unlock` zápisy podľa uzávierok (viď Settings).

### 2.5 TimetableSlot (Rozvrh)
- **Teacher**: `CRUD` **len** sloty patriace k jeho offeringu.
- **StudyOffice/Admin**: `CRUD` všetko (napr. rezervácie miestností).
- **Student**: `Read` (vlastný agregovaný rozvrh).

### 2.6 ExamTerm & ExamRegistration
- **ExamTerm**:
  - **Teacher**: `CRUD` pre svoje offeringy (nastavenie kapacity, miestnosti).
  - **StudyOffice/Admin**: `CRUD`.
- **ExamRegistration**:
  - **Student**: `Create/Delete` **len sám sebe**, ak je voľná kapacita a pred deadline; kontrola kolízie s iným exam termom.
  - **StudyOffice/Admin**: `CRUD` (pri výnimkách – napr. ručné pripísanie).
  - **Teacher**: `Read` pre svoj termín (zoznam prihlásených).

### 2.7 Grade (Známka)
- **Teacher**:
  - `Create/Update` známky **len** pre študentov zapísaných v jeho offeringu.
  - Po `LockGrades` (viď Settings) už **bez Update/Delete** (len cez StudyOffice/Admin).
- **StudyOffice/Admin**: `CRUD` (aj odomknutie/opravy pri chybách).
- **Student**: `Read` **len** vlastné známky.

### 2.8 AuditLog
- **System**: `Create` všetky záznamy (automaticky).
- **Admin**: `Read` celé logy, filtrovanie.
- **StudyOffice**: `Read` logy k entitám, ktoré upravovali.
- **Teacher**: `Read` logy k **vlastným offeringom** (napr. zmeny termínov).
- **Student**: **nema prístup** k audit logu (okrem implicitného GDPR exportu vlastných akcií, ktorý extrahuje relevantné záznamy).

### 2.9 Settings (Uzávierky, kapacitné politiky)
- **StudyOffice**: `Read/Update` akademické uzávierky (zápisy, skúšky, uzamykanie známok).
- **Admin**: `CRUD` (vrátane technických nastavení).
- **System**: `Update` pri automatických uzávierkach (podľa harmonogramu).
- **Teacher/Student**: `Read` (pre informáciu).

---

## 3) Špecifické akcie a stráže

| Akcia                          | Kto         | Podmienky / Stráže |
|---|---|---|
| `EnrollToOffering`            | Student     | Je aktívny semester; nie je po deadline; kapacita > 0; splnené prerekvizity; bez kolízie v rozvrhu. |
| `DropEnrollment`              | Student     | Pred deadline; ak offering nie je uzamknutý. |
| `CreateExamTerm`              | Teacher     | Len pre vlastný offering; miestnosť dostupná; termín v skúškovom období. |
| `RegisterForExam`             | Student     | Zapísaný v offeringu; kapacita termínu; pred deadline; bez kolízie s iným termínom v rovnakom čase. |
| `GradeStudent`                | Teacher     | Študent je zapísaný v jeho offeringu; známky nie sú uzamknuté. |
| `LockEnrollments`             | StudyOffice | Pre semester/offering; po locku už študenti neupravujú zápisy. |
| `LockGrades`                  | StudyOffice | Po locku môže meniť len StudyOffice/Admin. |
| `GDPRExportMyData`            | Student/Teacher | Len vlastný účet; limit frekvencie (rate-limit). |

---

## 4) API rozsahy (scopes) – odporúčanie

> Ak použijete token-based prístup (napr. JWT), odporúčame scopes mapovať na **zdroje** a **kritické akcie**.

Príklady:
- `read:catalog`, `manage:offering`, `manage:exam`, `grade:write`, `enrollment:write`, `read:my-data`, `admin:users`, `admin:settings`, `read:audit`.

**Pravidlo:** Token pre rolu obsahuje len scopes, ktoré táto rola potrebuje. Pre Teacher generujte `manage:offering`, `manage:exam`, `grade:write`, `read:audit (scoped)` atď.

---

## 5) Audit & zodpovednosť

- **Povinné logovanie** pre: zápis/odpis, vytvorenie/úprava skúšky, zadanie/úprava známky, zásah StudyOffice/Admin, zmeny nastavení a uzávierok.
- Log položka obsahuje: `user_id`, `role`, `action`, `entity`, `entity_id`, `timestamp`, `diff`.
- **Nemennosť logov**: logy sa **nemenia ani nemažú**; ak sa opravuje chyba, zapisuje sa nový záznam.
- **Prístup k logom** je **len na základe role a kontextu** (viď vyššie).

---

## 6) Bezpečnostné a GDPR minima (súvisiace s RBAC)

- **Least privilege**: predvolene žiadne oprávnenia; priraďujte len potrebné.
- **Data minimization**: v zoznamoch nezobrazovať citlivé údaje (napr. e-maily študentov učiteľom, ak to nie je nutné).
- **Right to access**: GDPR export len vlastných dát; admin nemá „stiahnuť cudzie dáta“ bez dôvodu – používa Audit + Reports.
- **Rate limiting**: na akcie zápisu/registrácie a exportu.
- **Session security**: refresh token rotácia; odvolanie tokenov pri zmene role/statusu.

---

## 7) Konflikty oprávnení – priority

1. **Admin** > **StudyOffice** > **Teacher** > **Student**.
2. Ak je entita **Locked** (uzamknutá): vyššia rola môže odomknúť; nižšia rola má `Read-only`.
3. **ABAC** pravidlá vždy sprísňujú (nikdy nerozširujú) oprávnenia RBAC.

---

## 8) Testovacie scenáre (RBAC sanity)

- Student **nemôže** zapísať offering po deadline.
- Teacher **nemôže** upravovať offering, ktorý mu nepatrí.
- Teacher **nemôže** zadávať známky po `LockGrades`.
- StudyOffice **môže** zmeniť známku po locku (audit záznam).
- Admin **môže** zablokovať účet; zablokovaný používateľ sa neprihlási.
- Student **vidí len svoje** enrollments, exam registrations a grades.
- Teacher **vidí len** študentov vo **svojich** offeringoch.

---

## 9) Implementačné poznámky

- **Policy layer**: implementovať na serveri ako samostatnú vrstvu (napr. `canActivate()` guardy podľa role + ABAC).
- **Ownership check**: pri každých `Update/Delete` operáciách porovnávať `user_id`/`teacher_id`/`offering_id`.
- **Row-level security (DB)**: voliteľné; pre Postgres je možné použiť RLS pre dodatočnú ochranu.
- **Feature flags**: na uzávierky a „lock“ mechanizmy (aby boli prehľadne centrálne riadené).

---
