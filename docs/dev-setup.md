# Dev Setup

Stručný prehľad odporúčaných nástrojov a nastavení pre vývoj AIS (React + NestJS + Postgres).

---

## 1. IDE

### Visual Studio Code (zadarmo)
Rozšírenia:
- **ESLint** – lintovanie kódu.
- **Prettier** – formátovanie.
- **Error Lens** – zvýrazní chyby priamo v kóde.
- **GitLens** – história git commitov.
- **Tailwind CSS IntelliSense** (ak budeš používať Tailwind).
- **React Developer Tools** (debug).
- **Thunder Client** alebo **REST Client** – testovanie API.
- **Prisma** – podpora pre schému a migrácie.
- **Docker** – správa kontajnerov.

Nastavenia (v `.vscode/settings.json`):
```json
{
  "editor.formatOnSave": true,
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "files.eol": "\n",
  "typescript.validate.enable": true
}
