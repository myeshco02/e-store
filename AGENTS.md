# AGENTS.md

Zasady pracy dla agentów AI w tym repozytorium. Dla ludzi: [README.md](README.md).

Backend e-commerce w **NestJS + TypeScript**. Materiały kursu „Zaawansowany ASP.NET Core”, na których opiera się projekt, pokazują przykłady w C# / .NET ([ADR-001](docs/adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)): realizuj **zagadnienie** odpowiednikiem w TypeScript, nigdy nie proponuj kodu ani narzędzi .NET.

## 1. Mapa dokumentacji (źródło prawdy)

Przed zmianą kodu sprawdź specyfikację w `docs/`:

- `docs/adr/` – decyzje architektoniczne (format Nygarda, numeracja `ADR-NNN-…`). Nie łam przyjętej decyzji bez nowego ADR.
- `docs/architecture/aggregates-and-invariants.md` – słownik Ubiquitous Language, value objects, silnie typowane ID, niezmienniki i scenariusze Given–When–Then.
- `docs/architecture/stateDiagram-*.md` – maszyny stanów agregatów i operacje zakazane w danych stanach.
- `docs/architecture/context-map.md` – bounded contexts, relacje między nimi i specyfikacja ACL.
- `docs/contracts/openapi-*.yaml` – kontrakty HTTP usług.

Nie wymyślaj nazw klas domenowych, wyjątków ani value objectów, jeśli są zdefiniowane w tych plikach. Jeśli pliku jeszcze nie ma, zapytaj zamiast zgadywać.

## 2. Komendy budowania i weryfikacji

Środowisko: Node i pnpm z `.mise.toml` (`mise install`). Komendy z korzenia repozytorium:

- `pnpm build` – kompilacja wszystkich usług
- `pnpm test` – testy jednostkowe wszystkich usług
- `pnpm lint` – oxlint

W jednej usłudze: `pnpm --filter @e-store/<context> <skrypt>`.

Zadanie jest skończone dopiero, gdy `pnpm build`, `pnpm test` i `pnpm lint` przechodzą.

## 3. Protokół pracy (Plan → Red → Green)

1. **Plan i kontrakt:** najpierw porty (`application/ports`) i wyjątki domenowe (`domain/exceptions`).
2. **Red:** testy jednostkowe na podstawie scenariuszy Given–When–Then lub tabeli mapowania ACL.
3. **Green:** minimalny kod produkcyjny, który spełnia testy.
4. **Weryfikacja:** wszystkie testy, w tym testy architektury, przechodzą.

Nie generuj całych modułów w jednym kroku.

## 4. Reguła zależności (Clean Architecture)

Każdy bounded context to osobna aplikacja Nest w `services/<context>/` ([ADR-003](docs/adr/ADR-003-monorepo-usluga-na-bounded-context.md)). Warstwy to foldery w `src/`: `domain` ← `application` ← `infrastructure` / `presentation`.

- `domain` nie importuje niczego spoza siebie: zero NestJS, Prismy i innych bibliotek infrastrukturalnych.
- `application` zależy tylko od `domain`; definiuje porty (repozytoria, porty wyjściowe) jako klasy abstrakcyjne lub tokeny `Symbol`.
- `infrastructure` implementuje porty (Prisma, ACL); jej klasy nie są eksportowane poza moduł usługi.
- Bounded contexts nie importują się nawzajem.

## 5. Reguły modelu domenowego

- Stan encji, agregatów i value objectów jest prywatny (`#field` lub `private readonly`); brak publicznych setterów, zmiana stanu tylko przez metody domenowe.
- Kolekcje agregatu wystawiane jako `ReadonlyArray<T>`.
- Kwoty pieniężne tylko przez value object `Money` na liczbach całkowitych w groszach ([ADR-004](docs/adr/ADR-004-kwoty-pieniezne-w-groszach.md)); nigdy `number` z częścią ułamkową. W API kwota to string dziesiętny (`"129.99"`).
- Identyfikatory jako typy brandowane (`OrderId`, `ProductId`), nie gołe `string`.
- Naruszenie niezmiennika → wyjątek dziedziczący po `DomainException` z kodem w `snake_case`. Domena nie zna kodów HTTP.

## 6. Persystencja

Prisma z osobnym modelem persystencji ([ADR-002](docs/adr/ADR-002-prisma-z-osobnym-modelem-persystencji.md)): typy z klienta Prismy nie wychodzą poza `infrastructure`; repozytorium mapuje wiersze na agregaty i z powrotem.

## 7. Raporty z laboratoriów

- Przeglądasz projekt względem zadań kursu? Zacznij od `docs/labs/README.md`: każdy raport mapuje wymagania i DoD zadania na pliki w repozytorium.
- Po zakończeniu zadania z laboratorium zrób przegląd kodu względem treści zadania (polecenia i DoD) i zapisz wynik w `docs/labs/lab-NN.md` według struktury z `docs/labs/README.md`; zaktualizuj tabelę w tym pliku. Wymaganie niespełnione albo zrealizowane inaczej opisz wprost, nie pomijaj go.

## 8. Konwencje

- Kod i nazwy domenowe: po angielsku (zgodnie z Ubiquitous Language). Dokumentacja w `docs/`: po polsku.
- Każda nowa decyzja architektoniczna → nowy plik w `docs/adr/`.
