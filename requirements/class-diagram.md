# UML Class Diagram – AIS TUKE (vzťahy jadra)

Tento diagram zobrazuje základné entity a ich kardinálne vzťahy v akademickom informačnom systéme (AIS).  
Model pokrýva používateľov a roly, predmety a ich ponuky v semestri, zápisy študentov, rozvrhové sloty, skúškové termíny, registrácie na skúšky a väzbu známky na zápis.

<!-- Obrázok: preferujeme SVG kvôli ostrosti v rôznych mierkach -->
<p align="center">
  <img src="./class-diagram.svg" alt="UML Class Diagram – AIS TUKE (vzťahy jadra)" title="UML Class Diagram – AIS TUKE (vzťahy jadra)" width="900">
</p>

## Popis modelu (formálne)

**Roly a používatelia**
- **Rola → Používateľ (1:N):** Jedna rola (napr. Student, Teacher, StudyOffice, Admin) môže byť priradená viacerým používateľom. Každý používateľ má práve jednu rolu v MVP.

**Predmety a ponuky v semestri**
- **Predmet → Ponuka predmetu (1:N):** Jeden predmet môže mať viac ponúk (CourseOffering) v rámci rôznych semestrov alebo skupín.
- **Ponuka predmetu ↔ Učiteľ (M:N):** Jednu ponuku môže vyučovať viac učiteľov a jeden učiteľ môže učiť viac ponúk (realizované cez medzi-entitu).

**Zápisy, rozvrh, skúšky**
- **Ponuka predmetu → Rozvrhový slot (1:N):** Každá ponuka má viac časových jednotiek (prednáška/cvičenie).
- **Ponuka predmetu ↔ Zápis ↔ Študent (M:N):** Väzba zápisu reprezentuje, že študent je zapísaný do konkrétnej ponuky v semestri.
- **Zápis ↔ Známka (1:1):** Každý zápis má maximálne jednu výslednú známku (ak neohodnotený, vzťah je prázdny).
- **Ponuka predmetu → Skúškový termín (1:N):** Učiteľ vytvára termíny skúšok k ponuke predmetu.
- **Skúškový termín ↔ Registrácia ↔ Študent (M:N):** Registrácia spája študenta s konkrétnym termínom.

**Poznámka k prerekvizitám**
- Prerekvizity medzi predmetmi sú podporované modelom (self-relation *Predmet → Predmet* cez medzi-entitu), ale nemusia byť súčasťou prvej implementácie.

## Technické poznámky k diagramu
- Súbor je vo formáte **SVG** (ostrá vektorová grafika).  
- Ak zmeníš názov alebo umiestnenie súboru, uprav **cestu v `src`** atribúte (`./class-diagram.svg`).  
- V Markdowne GitLabu je možné použiť aj klasický zápis `![alt](./class-diagram.svg)`, no HTML `<img>` umožňuje nastaviť šírku (`width="900"`).

## Návrh umiestnenia v repozitári
