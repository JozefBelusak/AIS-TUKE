# ERD z Prisma (aktuálny doménový model)

Tento ERD je generovaný z `schema.prisma` pomocou `prisma-erd-generator`.  
Je to “source of truth” k databázovej schéme v aktuálnej iterácii.

<p align="center">
  <img src="ERD.svg" alt="ERD – AIS TUKE (Prisma)" width="1000">
</p>

**Pozn.:** SQLite nepodporuje enumy → v modeli používame `String` s dohodnutými hodnotami (role, weekday, slotType).
