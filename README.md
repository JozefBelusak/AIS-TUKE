# Artefakty – AIS TUKE

Tento repozitár vznikol v rámci predmetu **Pokročilé softvérové inžinierstvo** na TUKE ako AI–riadene vytváraný prototyp Akademického informačného systému. Nižšie nájdete súhrn aktuálne implementovaných častí, testovacie účty a návod na spustenie verzie pre testerov.

> **Poznámka k histórii projektu:** počas refaktoringu bol odstránený starý adresár `source/api/api-admin`. Aktuálne platným backendom je len `source/api` s NestJS + Prisma.

---

## 1. Stav implementácie (Q4/2025)

### Autentifikácia & bezpečnosť
- Prihlásenie e‑mail + heslo (seedované heslo `dev-only`). Heslo možno resetovať:
  - používateľ cez „Zabudol som heslo“ -> Admin je upozornený, v users tabuľke sa zvýrazní riadok a Admin vie vygenerovať nové dočasné heslo.
  - Admin/Dept admin pri vytváraní užívateľa dostane preview vygenerovaného AIS e‑mailu (`meno.priezvisko@ais.tuke.sk`).
- Blokovanie účtu (status `BLOCKED`), audit log pre každú zmenu rolí a 2FA reset (place-holder).
- Session immediately invalidated po zmene roly/statusu.

### Študent
- Dashboard s widgetmi (najbližšia skúška/výuka, kredity, oznámenia studijného oddelenia, ankety, housing status).
- **Zápis predmetov → Zápis do rozvrhu → Online zápis na štúdium** (tri kroky). Každý krok je riadený oknom otvoreným Študijným oddelením.
- Rozvrh, moje zápisy, skúškové termíny, People directory (vyhľadávanie všetkých používateľov okrem adminov).
- Housing žiadosť so scoringom a výberom internátu (1 aktívna žiadosť). História rozhodnutí.
- Profil: kontaktné údaje, adresa, jazyk, GDPR súhlasy, **upload profilovej fotky** (PNG/JPG), validácie telefónov/emailu, prehľad bankových účtov (CRUD + označenie primárneho).
- Tlačivá / zápisný list vždy berie všetky zapísané predmety (ZS+LS nezávisle od zvoleného semestra v topbare).
- Ankety – študent vidí otázky rôznych typov (škála, áno/nie, výber, multi, text), pozná povinné otázky (červená *), môže poslať komentár a vidí svoju odoslanú odpoveď.
- Thesis témata – prihlášky, statusy, notifikácie. Učiteľ musí prihlášku potvrdiť alebo zamietnuť (znovu prihlásenie na rovnakú tému už nebude možné).

### Učiteľ
- Ponuky a rozvrh vedených predmetov, zoznam zapísaných študentov, správa známok, exporty.
- Dochádzka na cvičeniach – týždňový prehľad (prepínanie týždňov), CSV export. Pri výbere prednášky dostane upozornenie, že dochádzku nemožno viesť.
- Správa skúškových termínov, kapacít, registrácií.

### Admin
- Plnohodnotná správa používateľov vrátane Dept adminov (výber katedry), auto-generovaný AIS e‑mail + dočasné heslo, blokovanie, reset 2FA / hesla, audit log každého zásahu.
- Audit log s filtrom a detailom diffu, CSV export.
- Správa ponúk predmetov: filter podľa termu, ročníka, kapacity, auto-generované skupiny (A1..An) pre sloty, validácia miestností (len dostupné priestory danej katedry).
- Nastavenie termínov, miestností, globálnych oznámení, workflow výnimiek, monitoring jobs (health check placeholder).

### Študijné oddelenie
- Riadenie registračných okien (predmety, rozvrh, online zápis). Stav okna sa synchronizuje každých 5 sekúnd a zobrazuje sa v topbare (`Práve prebieha: ...`). Ak je okno zatvorené, študent nemôže konať.
- Správa housing žiadostí: filtrovanie, detail bodovania, rozhodnutia (logujú sa v audite).
- Publikovanie globálnych oznámení (dashboard widget).

### Ubytovacie oddelenie
- Bodovací systém so všetkými položkami (reprezentácia, AS, študentské rady, sirota, disciplinárne tresty, vzdialenosť, atď.).
- Kontrola doručených žiadostí, rozhodnutia, export.

### Katedrový admin
- Domovská stránka s prehľadom programov/katedry.
- Správa učiteľov a študentov svojej katedry, vytváranie len na základe mena/priezviska (email generuje server). Možnosť pridať študenta do vybraného programu.
- Modul **Ankety**: form builder s otázkami (rating, áno/nie, single/multi choice, text), plánovanie ukončenia, prehľad odpovedí, CSV export *bez diakritiky* (stĺpce = otázky, riadky = respondenti).

### Ďalšie spoločné moduly
- People directory – fulltext podľa mena/e-mailu pre všetky ne-admin roly.
- Vyhľadávanie miestností, ponúk, e-mailová konvencia `meno.priezvisko@ais.tuke.sk` všade.
- Všetky dôležité akcie zapisujú audit (`user_id, role, entity, diff, timestamp`). 

---

## 2. Testovacie účty (seed)

| Úloha | Prihlasovací e‑mail | Heslo | Poznámka |
| --- | --- | --- | --- |
| Admin systému | `admin@ais.tuke.sk` | `dev-only` | Správa používateľov, ponúk, audit, oznámení |
| Študijné oddelenie | `studyo@ais.tuke.sk` | `dev-only` | Okná, oznámenia, rozhodnutia o zápisnom |
| Ubytovacie oddelenie | `housing@ais.tuke.sk` | `dev-only` | Housing scoring |
| Učiteľ 1 | `teacher1@ais.tuke.sk` | `dev-only` | Dochádzka, známky, skúšky |
| Učiteľ 2 | `teacher2@ais.tuke.sk` | `dev-only` | Alternatívny scenár |
| Študent 1 | `student@ais.tuke.sk` | `dev-only` | Primárny testovací účet |
| Študent 2–4 | `student2@ais.tuke.sk`, ... | `dev-only` | Viac používateľov pre zápisy |

> Dept admin nie je pred-pripravený – vytvorte ho ako Admin (Používatelia → rola `DEPT_ADMIN:<katedra>`). Dočasné heslo sa zobrazí po vytvorení.

---

## 3. Ako spustiť

### Lokálny beh (Node.js + pnpm)
1. **Backend**
   ```bash
   cd artifacts/source/api
   pnpm install           # prípadne npm install
   pnpm prisma migrate dev
   pnpm seed
   pnpm start:dev
   ```
2. **Frontend**
   ```bash
   cd artifacts/source/frontend
   pnpm install
   pnpm dev
   ```
   API URL sa číta z `src/lib/api.ts` (`http://localhost:3000`). Ak meníte port, aktualizujte `VITE_API_URL` v `.env`.

---

## 4. Testovacie scenáre

| ID | Scenár | Kroky | Očakávaný výsledok |
| --- | --- | --- | --- |
| **AUTH‑01** | Prihlásenie & blokovanie | (a) Prihlásiť sa ako `student@ais.tuke.sk`. (b) Admin zmení status na BLOCKED. (c) Skúsiť sa znovu prihlásiť. | Pri prvom pokuse úspech, po blokovaní login zlyhá a v audite je záznam. |
| **AUTH‑02** | Zabudnuté heslo | (a) Na login stránke zvoliť „Zabudol som heslo“. (b) Skontrolovať banner v Admin sekcii a zvýraznený riadok. (c) Admin vygeneruje nové dočasné heslo a používateľ sa ním prihlási. | Žiadosť sa zobrazí Adminovi, nové heslo funguje, audit obsahuje RESET_PASSWORD. |
| **STU‑01** | Zápis predmetov → rozvrh → štúdium | (a) Ako študent si zapísať predmety ZS podľa kurikula. (b) Po otvorení okna „Zápis do rozvrhu“ priradiť ponuky. (c) Po otvorení okna „Zápis na štúdium“ podať žiadosť a exportovať zápisný list. | Každý krok je dostupný iba pri otvorenom okne, zápisný list obsahuje predmety ZS+LS. |
| **STU‑02** | Housing žiadosť | (a) Vybrať internát, vyplniť body, odoslať. (b) Overiť „Moje žiadosti“. (c) Prihlásiť sa ako housing@… a spracovať rozhodnutie. | Žiadosť má vypočítané body, Housing oddelenie vidí detail, po rozhodnutí je stav aktualizovaný. |
| **STU‑03** | Profil & bankové účty | (a) Upraviť telefóny, jazyk, súhlasy, pridať bankový účet. (b) Nahrať fotku (PNG/JPG < 500 kB). | Validácie upozornia na zlé formáty, fotka sa zobrazí, bankový účet sa uloží. |
| **TEA‑01** | Dochádzka | (a) Ako teacher1 vyber predmet s cvičením. (b) Prepínať týždne, označiť prítomnosti, uložiť. (c) Vygenerovať CSV. | Týždne možno prepínať tam aj späť, „prednáška“ zobrazí upozornenie, CSV obsahuje statusy. |
| **ADM‑01** | Správa používateľov | (a) Admin vytvorí nového učiteľa len s menom/priezviskom. (b) Priradí rolu DEPT_ADMIN a katedru. (c) Vygeneruje reset hesla. | E‑mail sa vygeneruje automaticky, dočasné heslo sa zobrazí, audit získal USER_CREATE. |
| **ADM‑02** | Ponuky a miestnosti | (a) Vytvoriť ponuku, vybrať učiteľov z rôznych katedier. (b) Skontrolovať dostupné miestnosti. | Dropdown ponúkne iba priestory pat­riace katedrám zvolených učiteľov, formulár vyžaduje miestnosť pre každý slot. |
| **SOS‑01** | Okno registrácie | (a) Študijné oddelenie otvorí „Zápis do rozvrhu“ na ZS. (b) Študent vidí v topbare banner a povolené akcie; pri prepnutej LS ostáva banner len ak je LS okno otvorené. | Banner a tlačidlá reagujú do 5 s podľa stavu okna, ak zlyhá dotaz, UI fail-safe zakáže akcie. |
| **SOS‑02** | Oznámenia + rozhodnutia | (a) Publikovať nové oznámenie (severities INFO/WARN/ALERT). (b) Overiť, že sa zobrazuje na dashboarde. (c) Rozhodnutia o zápisnom – import CSV. | Oznámenia sa zobrazujú podľa severity, rozhodnutia majú správne údaje VS/SS. |
| **HO‑01** | Housing scoring | (a) Housing user otvorí žiadosť, prepne STAV na REJECT/APPROVE s dôvodom. | Skóre ostáva nemenné (audit), študent dostane aktualizovaný stav. |
| **DA‑01** | Katedrový admin – študenti | (a) Pridať študenta cez Dept admin UI, vybrať program len z vlastnej katedry. | E‑mail sa generuje `meno.priezvisko@ais.tuke.sk`, dočasné heslo sa zobrazuje v toast/info. |
| **DA‑02** | Ankety (builder + export) | (a) Vytvoriť anketu s viacerými typmi otázok. (b) Prihlásiť sa ako študent a odpovedať. (c) Dept admin stiahne CSV. | Študent vidí povinné otázky označené hviezdičkou, CSV obsahuje stĺpce = otázky, texty bez diakritiky. |
| **GEN‑01** | People search | Prihlásiť sa ako študent, skúsiť hľadať podľa mena/e-mailu (napr. `teacher`). | Zobrazia sa všetci okrem Adminov, s rolou a doplnkovými údajmi. |

### Známé obmedzenia
- Notification e‑maily sa reálne neodosielajú (len UI notifikácia).
- Niektoré obrazovky používajú statické alebo mockované grafy (napr. monitoring jobs).
- SQLite databáza je spoločná s hostom → reset cez `pnpm prisma migrate reset`/`npx prisma db seed` podľa potreby.

---

## 5. Štruktúra repozitára

```
artifacts/
├─ README.md                 ← tento dokument
├─ requirements/             ← požiadavky (requirements.md, glossary, user-stories)
├─ architecture/             ← RBAC, ERD, OpenAPI, diagramy
├─ docs/                     ← dev-setup, runbook, security, testing strategy
└─ source/
   ├─ api/                   ← NestJS + Prisma backend (SQLite)
   └─ frontend/              ← React + Vite + pnpm
```



---


