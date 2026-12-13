# AGENTS.md

Zasady pracy dla agentów AI w tym repozytorium. Dla ludzi: [README.md](README.md).

Backend e-commerce w **NestJS + TypeScript**. Materiały kursu „Zaawansowany ASP.NET Core”, na których opiera się projekt, pokazują przykłady w C# / .NET ([ADR-001](docs/adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)): realizuj **zagadnienie** odpowiednikiem w TypeScript, nigdy nie proponuj kodu ani narzędzi .NET.

## Cel i zasada nadrzędna

Celem jest dobrze zaprojektowany i dobrze napisany system: poprawna architektura (Clean Architecture, DDD), zgodność ze standardami i dobrymi praktykami, prosty i czytelny kod. Polecenia i przykłady z materiałów to wymagania do spełnienia co do istoty zagadnienia, a nie przepis do wykonania 1:1.

- Gdy dosłowne wykonanie polecenia lub przykładu prowadziłoby do gorszego rozwiązania (np. mnożenie klas, warstw albo abstrakcji bez uzasadnienia, łamanie reguł z tego pliku, kod niezgodny ze standardem), zrealizuj zagadnienie poprawnie.
- Każde takie odstępstwo jest jawne i uzasadnione: w raporcie z laboratorium (sekcja „Odstępstwa od materiałów”), a gdy dotyczy architektury, także w ADR. Wymagania nie pomija się po cichu.
- Zanim odejdziesz od polecenia albo kryterium odbioru, zapytaj użytkownika.
- Prostota: najmniejsza liczba elementów, która w pełni spełnia wymaganie i reguły architektury.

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

Zadanie jest skończone dopiero, gdy `pnpm build`, `pnpm test` i `pnpm lint` przechodzą. To samo sprawdza CI (`.github/workflows/ci.yml`) przy każdym pushu na `main` i w każdym PR.

Repo musi działać bez mise: Docker Compose albo Node ≥ 24 + pnpm z `packageManager` (Windows, Linux, macOS). Po zmianach konfiguracji sprawdź czystą instalację bez mise i obraz Dockera.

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
- Po zakończeniu zadania z laboratorium napisz raport skillem [`lab-report`](.claude/skills/lab-report/SKILL.md).

## 8. Konwencje

- Kod i nazwy domenowe: po angielsku (zgodnie z Ubiquitous Language). Dokumentacja w `docs/`: po polsku.
- Każda nowa decyzja architektoniczna → nowy plik w `docs/adr/`.
- Dokumentacja według zasady harcerza: zmiana w kodzie lub decyzji od razu aktualizuje dokumenty, których dotyczy, a zauważoną nieaktualność lub sprzeczność poprawiasz przy okazji. Każda informacja ma jedno miejsce, gdzie indziej tylko odnośnik. Piszesz zwięźle, na temat i tylko wtedy, gdy dokument jest potrzebny.
- Linki w Markdownie: standardowa składnia `[tekst](ścieżka)` ze ścieżką relatywną, bez linków `[[wiki]]`, żeby działały na GitHubie i w edytorach Markdown. Diagramy jako bloki `mermaid`.

## 9. Issues i przegląd repozytorium

- Pracę dzielimy na issues: jedno issue na zadanie, kamień milowy (milestone) na lab. Commit lub PR zamykający zadanie odwołuje się do issue (`Closes #N`).
- Agent przeglądający repozytorium (audyt spójności dokumentów albo dokumentacji z kodem): każdą znalezioną niespójność lub drobny problem zgłoś jako issue z szablonu `.github/ISSUE_TEMPLATE/review-finding.yml` (tytuł `[przegląd] …`, pola: Gdzie, Problem, Sprzeczne z, Oczekiwany stan). Bez dostępu do GitHuba wypisz uwagi w tym samym układzie w raporcie. Przykład komendy `gh issue create` jest w [README](README.md#uwagi-z-przeglądu).
- Naprawa zgłoszenia: najpierw test lub reguła, która wykrywa problem (gdy da się go sprawdzić automatycznie), potem poprawka.

## 10. Skille (procedury na żądanie)

- `AGENTS.md` zawiera reguły obowiązujące zawsze; powtarzalne procedury są skillami w `.claude/skills/<nazwa>/SKILL.md` (format Agent Skills, czytany m.in. przez Claude Code i GitHub Copilota). `.github/copilot-instructions.md` tylko odsyła do tego pliku.
- Jeden skill to jedna procedura; treść po polsku, nazwa po angielsku w kebab-case. Reguł z tego pliku skill nie powtarza, tylko do nich odsyła.
- Skill powstaje, gdy procedura jest faktycznie potrzebna, nie na zapas.

| Skill | Kiedy |
| --- | --- |
| [`lab-report`](.claude/skills/lab-report/SKILL.md) | po zakończeniu zadania z laboratorium |
