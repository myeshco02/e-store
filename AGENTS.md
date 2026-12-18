# AGENTS.md

Zasady pracy dla agentów AI w tym repozytorium. Dla ludzi: [README.md](README.md).

Backend e-commerce w **NestJS + TypeScript**. Materiały kursu „Zaawansowany ASP.NET Core”, na których opiera się projekt, pokazują przykłady w C# / .NET ([ADR-001](docs/adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)): realizuj **zagadnienie** odpowiednikiem w TypeScript, nigdy nie proponuj kodu ani narzędzi .NET.

Ten plik jest indeksem: reguły ogólne i najważniejsze zakazy. Szczegóły leżą bliżej miejsca, którego dotyczą (sekcja 1).

## Cel i zasada nadrzędna

Celem jest dobrze zaprojektowany i dobrze napisany system: poprawna architektura (Clean Architecture, DDD), zgodność ze standardami i dobrymi praktykami, prosty i czytelny kod. Polecenia i przykłady z materiałów to wymagania do spełnienia co do istoty zagadnienia, a nie przepis do wykonania 1:1.

- Gdy dosłowne wykonanie polecenia lub przykładu prowadziłoby do gorszego rozwiązania (np. mnożenie klas, warstw albo abstrakcji bez uzasadnienia, łamanie reguł projektu, kod niezgodny ze standardem), zrealizuj zagadnienie poprawnie.
- Każde takie odstępstwo jest jawne i uzasadnione: w raporcie z laboratorium (sekcja „Odstępstwa od materiałów”), a gdy dotyczy architektury, także w ADR. Wymagania nie pomija się po cichu.
- Zanim odejdziesz od polecenia albo kryterium odbioru, zapytaj użytkownika.
- Prostota: najmniejsza liczba elementów, która w pełni spełnia wymaganie i reguły architektury.

## 1. Mapa reguł i dokumentacji

| Gdzie | Co | Reguły |
| --- | --- | --- |
| `services/<context>/` | usługi (bounded contexts) | [`services/AGENTS.md`](services/AGENTS.md): warstwy, model domenowy, persystencja, testy |
| `docs/` | dokumentacja systemu | [`docs/AGENTS.md`](docs/AGENTS.md): zakres, spójność, rodzaje dokumentów |
| `.claude/skills/` | procedury na żądanie (skille) | sekcja 6 |
| `.github/` | CI, szablony issues, instrukcje dla Copilota | sekcja 5 |

Źródła prawdy dla kodu (sprawdź przed zmianą; nie wymyślaj nazw, które są tu zdefiniowane, a gdy pliku brak, zapytaj):

- `docs/adr/` – decyzje architektoniczne.
- `docs/architecture/event-storming.md` – procesy (zdarzenia, komendy, polityki), granice kontekstów i słownik języka wszechobecnego (Ubiquitous Language) z propozycjami nazw w kodzie.
- `docs/architecture/aggregates-and-invariants.md` – value objects, silnie typowane ID, niezmienniki, scenariusze Given–When–Then, wzorce w domenie (nazwy według słownika z `event-storming.md`).
- `docs/architecture/stateDiagram-*.md` – maszyny stanów agregatów i operacje zakazane w danych stanach.
- `docs/architecture/context-map.md` – bounded contexts, relacje i specyfikacja ACL.
- `docs/architecture/fitness-functions.md` – strażnicy architektury `FF-*`: predykaty, z których powstają testy architektury i kontraktu.
- `docs/contracts/openapi-*.yaml` – kontrakty HTTP usług; zmiany według [ADR-006](docs/adr/ADR-006-wersjonowanie-api.md).

## 2. Komendy budowania i weryfikacji

Środowisko: Node i pnpm z `.mise.toml` (`mise install`). Komendy z korzenia repozytorium:

- `pnpm build` – kompilacja wszystkich usług
- `pnpm test` – testy jednostkowe wszystkich usług (bez bazy danych)
- `pnpm test:integration` – testy z bazą danych w Testcontainers (wymaga Dockera; osobne zadanie w CI)
- `pnpm lint` – oxlint oraz lint kontraktów OpenAPI (Redocly)
- linki w dokumentacji: zadanie `docs-links` w CI, komenda lokalna w [`docs/AGENTS.md`](docs/AGENTS.md)

W jednej usłudze: `pnpm --filter @e-store/<context> <skrypt>`.

Zadanie jest skończone dopiero, gdy `pnpm build`, `pnpm test` i `pnpm lint` przechodzą. To samo sprawdza CI (`.github/workflows/ci.yml`) przy każdym pushu na `main` i w każdym PR.

Repo musi działać bez mise: Docker Compose albo Node ≥ 24 + pnpm z `packageManager` (Windows, Linux, macOS). Po zmianach konfiguracji sprawdź czystą instalację bez mise i obraz Dockera.

## 3. Protokół pracy (Plan → Red → Green)

1. **Plan i kontrakt:** najpierw porty (`application/ports`) i wyjątki domenowe (`domain/exceptions`), a dla API między usługami kontrakt w `docs/contracts/`.
2. **Red:** testy jednostkowe na podstawie scenariuszy Given–When–Then lub tabeli mapowania ACL.
3. **Green:** minimalny kod produkcyjny, który spełnia testy.
4. **Weryfikacja:** wszystkie testy, w tym strażnicy z [`fitness-functions.md`](docs/architecture/fitness-functions.md), przechodzą. Czerwony strażnik oznacza poprawkę kodu, nie zmianę reguły.

Nie generuj całych modułów w jednym kroku.

## 4. Najważniejsze zakazy

Szczegóły i uzasadnienia: [`services/AGENTS.md`](services/AGENTS.md).

- `domain` nie importuje NestJS, Prismy ani innych bibliotek infrastrukturalnych; bounded contexts nie importują się nawzajem.
- Zero publicznych setterów w domenie; stan zmieniają tylko metody domenowe.
- Kwoty tylko przez `Money` w groszach, nigdy `number` z częścią ułamkową.
- Typy z klienta Prismy nie wychodzą poza `infrastructure`.
- Domena nie zna kodów HTTP; naruszenie niezmiennika to wyjątek dziedziczący po `DomainException`.

## 5. Dokumentacja, issues i przegląd

- **Zasada harcerza:** zmiana w kodzie lub decyzji od razu aktualizuje dokumenty i reguły, których dotyczy; zauważoną nieaktualność, sprzeczność, brak albo zbyt duży plik poprawiasz przy okazji. Każda informacja ma jedno miejsce, gdzie indziej tylko odnośnik. Piszesz zwięźle, na temat i tylko wtedy, gdy dokument jest potrzebny.
- Linki w Markdownie: standardowa składnia `[tekst](ścieżka)` ze ścieżką relatywną, bez linków `[[wiki]]`, żeby działały na GitHubie i w edytorach Markdown.
- Przeglądasz projekt względem zadań kursu? Zacznij od [`docs/labs/README.md`](docs/labs/README.md).
- Pracę dzielimy na issues: jedno issue na zadanie, kamień milowy (milestone) na lab.
- **Lab:** własny worktree `.claude/worktrees/<kurs>-lab-NN` na gałęzi `lab/<kurs>-NN` (np. `lab/anc-03`), tworzony z `main` (`git worktree add .claude/worktrees/anc-lab-03 -b lab/anc-03 main`, potem `pnpm install`); równoległe prace to osobne worktrees → PR z szablonu (odnośnik do raportu lub artefaktu, `Closes #N`) → scalenie do `main` po zielonym CI commitem scalającym, nie squashem (historia, np. Red → Green, zostaje w `main`) → tag z adnotacją `<kurs>-lab-NN` (np. `anc-lab-03`) na tym commicie. Tag to niezmienny stan oddanego laba; link do niego trafia do tabeli w [`docs/labs/README.md`](docs/labs/README.md). Po tagu usuń worktree i gałąź (`git worktree remove …`, `git branch -d …`). Drobne zmiany poza labami (konfiguracja, reguły) mogą iść prosto na `main`.
- Agent przeglądający repozytorium (audyt spójności dokumentów albo dokumentacji z kodem): każdą znalezioną niespójność lub drobny problem zgłoś jako issue z szablonu `.github/ISSUE_TEMPLATE/review-finding.yml` (tytuł `[przegląd] …`, pola: Gdzie, Problem, Sprzeczne z, Oczekiwany stan). Bez dostępu do GitHuba wypisz uwagi w tym samym układzie w raporcie. Przykład komendy `gh issue create` jest w [README](README.md#uwagi-z-przeglądu).
- Naprawa zgłoszenia: najpierw test lub reguła, która wykrywa problem (gdy da się go sprawdzić automatycznie), potem poprawka.

## 6. Struktura reguł dla agentów

- **Drzewo:** ten plik to indeks (do ok. 100 linii). Reguły dla katalogu leżą w jego `AGENTS.md` (do ok. 200 linii) i obowiązują razem z regułami wyżej w drzewie; bliższy plik doprecyzowuje dalszy. Plik, który przekracza limit, dzielisz według katalogów.
- Obok każdego `AGENTS.md` leży `CLAUDE.md` z jedną linią `@AGENTS.md` (Claude Code nie czyta `AGENTS.md` bezpośrednio). `.github/copilot-instructions.md` tylko odsyła do tego pliku.
- **Nowa reguła** ma cztery elementy: co jest wymagane, co jest zakazane, gdzie leży kod, jak agent to sprawdza (komenda lub test). Temat, który musi być widoczny w tym pliku, dostaje tu 1–2 linie i odnośnik do szczegółów.
- **Skille:** powtarzalne procedury w `.claude/skills/<nazwa>/SKILL.md` (format Agent Skills, czytany m.in. przez Claude Code i GitHub Copilota). Jeden skill to jedna procedura; treść po polsku, nazwa po angielsku w kebab-case; reguł nie powtarza, tylko do nich odsyła. Powstaje, gdy procedura jest faktycznie potrzebna.

| Skill | Kiedy |
| --- | --- |
| [`lab-report`](.claude/skills/lab-report/SKILL.md) | po zakończeniu zadania z laboratorium |
