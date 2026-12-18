# e-store

[![CI](https://github.com/myeshco02/e-store/actions/workflows/ci.yml/badge.svg)](https://github.com/myeshco02/e-store/actions/workflows/ci.yml)

Backend sklepu internetowego palarni kawy, z subskrypcją świeżo palonych kaw jako wyróżnikiem ([wizja produktu](docs/vision.md)). Zbudowany zgodnie z Clean Architecture, DDD i TDD, rozwijany docelowo do mikroserwisów komunikujących się ze sobą.

## Dla prowadzącego

Projekt realizuje zadania dwóch kursów: „Architektura Aplikacji” (dokumentacja w `docs/`) i „Zaawansowany ASP.NET Core”, ten drugi w **NestJS + TypeScript** (zamiast C# / .NET) z **Prismą** jako ORM. Odpowiedniki narzędzi z materiałów kursu (xUnit → Vitest, EF Core → Prisma, NetArchTest → dependency-cruiser itd.) są w tabeli w [ADR-001](docs/adr/ADR-001-nestjs-typescript-zamiast-dotnet.md).

- **Raporty z laboratoriów:** [`docs/labs/`](docs/labs/). Każdy raport mapuje wymagania i kryteria odbioru (DoD) zadania na konkretne pliki w repozytorium oraz podaje komendy do weryfikacji.
- **Agenci AI przeglądający kod:** zacznijcie od [`docs/labs/README.md`](docs/labs/README.md), a zasady architektury są w [`AGENTS.md`](AGENTS.md).
- **Uwagi z przeglądu:** znaleziona niespójność lub drobny błąd? Zgłoście go jako issue (sekcja [Uwagi z przeglądu](#uwagi-z-przeglądu)).

## Uruchomienie

Działa na Windows, Linux i macOS. Wybierz jeden wariant.

### Wariant A: Docker (bez instalowania Node)

Wymagany Docker z Docker Compose.

```bash
docker compose up --build
```

Usługi wystawiają porty z tabeli [Usługi](#usługi). Compose uruchamia też PostgreSQL (port 5432) i przed startem `subscriptions` nakłada migracje; `subscriptions` startuje z danymi startowymi (scenariusz żądań: [`requests.http`](services/subscriptions/requests.http)). Testy w tym wariancie nie są uruchamiane; do testów potrzebny jest wariant B.

### Wariant B: lokalnie (Node + pnpm)

Wymagany **Node.js 24 lub nowszy** i **pnpm**. Jeśli pnpm nie jest zainstalowany:

```bash
npm install -g pnpm
```

Dokładna wersja pnpm jest przypięta w `package.json` (`packageManager`); pnpm sam przełączy się na nią przy pierwszym uruchomieniu. Następnie:

```bash
pnpm install
pnpm build
pnpm test
pnpm --filter @e-store/catalog start:dev
```

Bez dodatkowej konfiguracji `subscriptions` trzyma dane w pamięci. Z bazą PostgreSQL i danymi startowymi:

```bash
docker compose up -d db
cp services/subscriptions/.env.example services/subscriptions/.env
pnpm --filter @e-store/subscriptions db:migrate
pnpm --filter @e-store/subscriptions start:dev
```

Autor używa [mise](https://mise.jdx.dev/) (`.mise.toml`), ale nie jest on wymagany.

### Komendy

| Komenda | Działanie |
| --- | --- |
| `pnpm build` | kompilacja wszystkich usług |
| `pnpm test` | testy jednostkowe (bez bazy danych) |
| `pnpm test:integration` | testy z PostgreSQL w Testcontainers (wymaga Dockera) |
| `pnpm lint` | lint kodu (oxlint) i kontraktów OpenAPI (Redocly) |
| `pnpm --filter @e-store/<usługa> <skrypt>` | skrypt w jednej usłudze |

## Usługi

| Usługa | Katalog | Port domyślny | API (Swagger) |
| --- | --- | --- | --- |
| Catalog | `services/catalog` | 3000 | <http://localhost:3000/api/docs> |
| Subscriptions | `services/subscriptions` | 3001 | <http://localhost:3001/api/docs> |
| Payments | `services/payments` | 3002 | <http://localhost:3002/api/docs> (szkielet) |
| Inventory | `services/inventory` | 3003 | <http://localhost:3003/api/docs> (szkielet) |

Struktura repozytorium: [ADR-003](docs/adr/ADR-003-monorepo-usluga-na-bounded-context.md).

## Dokumentacja

| Ścieżka | Zawartość |
| --- | --- |
| [`docs/vision.md`](docs/vision.md) | wizja produktu: co sprzedajemy, komu, wyróżnik, zakres |
| [`docs/labs/`](docs/labs/) | raporty z laboratoriów: wymagania, realizacja, weryfikacja |
| [`docs/adr/`](docs/adr/) | decyzje architektoniczne (ADR) |
| `docs/architecture/` | model domeny, maszyny stanów, mapa kontekstów, strażnicy architektury, polityki odporności |
| `docs/contracts/` | kontrakty OpenAPI usług |
| [`AGENTS.md`](AGENTS.md) | zasady pracy dla agentów AI (indeks; szczegóły w `services/AGENTS.md` i `docs/AGENTS.md`) |
| [`.claude/skills/`](.claude/skills/) | procedury dla agentów AI ładowane na żądanie (skille); `.github/copilot-instructions.md` odsyła do `AGENTS.md` |

## Uwagi z przeglądu

Prośba do osób i agentów AI przeglądających repozytorium: jeśli znajdziecie niespójność między dokumentami (`docs/architecture/`, `docs/adr/`, `docs/contracts/`), rozbieżność dokumentacji z kodem albo inny drobny problem, zgłoście go jako issue z szablonu **Uwaga z przeglądu**. Każde zgłoszenie trafia do kolejki poprawek.

Agent z dostępem do GitHub CLI może założyć zgłoszenie tak:

```bash
gh issue create --repo myeshco02/e-store --title "[przegląd] <krótki opis>" --body "Gdzie: <plik i sekcja>
Problem: <co jest niespójne>
Sprzeczne z: <dokument, kontrakt lub kod>
Oczekiwany stan: <jak powinno być>"
```

Bez dostępu do GitHuba wystarczy lista uwag w tym samym układzie (Gdzie, Problem, Sprzeczne z, Oczekiwany stan) w raporcie z przeglądu.
