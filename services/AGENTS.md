# services/AGENTS.md – reguły kodu usług

Uzupełnia [główny `AGENTS.md`](../AGENTS.md) (cel, komendy, protokół pracy). Obowiązuje przy każdej zmianie w `services/`. Usługa z własną specyfiką dostaje własny `services/<context>/AGENTS.md`.

Przed zmianą kodu sprawdź specyfikację z mapy dokumentacji w głównym `AGENTS.md`. Nie wymyślaj nazw klas domenowych, wyjątków ani value objectów, jeśli są tam zdefiniowane; jeśli pliku jeszcze nie ma, zapytaj zamiast zgadywać.

## 1. Reguła zależności (Clean Architecture)

Każdy bounded context to osobna aplikacja Nest w `services/<context>/` ([ADR-003](../docs/adr/ADR-003-monorepo-usluga-na-bounded-context.md)). Warstwy to foldery w `src/`: `domain` ← `application` ← `infrastructure` / `presentation`. Wariant wnętrza usługi (Rich Domain Model albo Transaction Script) wynika z [mapy kontekstów](../docs/architecture/context-map.md#konteksty-i-ich-klasyfikacja) i [ADR-005](../docs/adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md); w Transaction Script logika jest w serwisach `application`, a `domain` ma proste encje, obiekty wartości i wyjątki, bez niezmienników w encjach.

- `domain` nie importuje niczego spoza siebie: zero NestJS, Prismy i innych bibliotek infrastrukturalnych. Importy warstw i wymienionych frameworków odrzuca reguła `no-restricted-imports` w [`.oxlintrc.json`](../.oxlintrc.json) (`pnpm lint`), a importy z innej usługi ścieżką względną `rootDir` w `tsconfig.build.json` (`pnpm build`). Innych paczek i modułów `node:*` lint jeszcze nie wykrywa, zakaz obowiązuje mimo to.
- `application` zależy tylko od `domain`; definiuje porty (repozytoria, porty wyjściowe) jako klasy abstrakcyjne lub tokeny `Symbol`.
- Predykaty wszystkich strażników i to, które już działają, są w [`fitness-functions.md`](../docs/architecture/fitness-functions.md) (`FF-01`–`FF-05`, `FF-08`).
- `infrastructure` implementuje porty (Prisma, ACL); jej klasy nie są eksportowane poza moduł usługi.
- Bounded contexts nie importują się nawzajem; kod wspólny (`Money`, `DomainException`, typy brandowane) każda usługa ma we własnej kopii ([ADR-005](../docs/adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md)).

## 2. Model domenowy

- Stan encji, agregatów i value objectów jest prywatny (`#field` lub `private readonly`); brak publicznych setterów, zmiana stanu tylko przez metody domenowe.
- Kolekcje agregatu wystawiane jako `ReadonlyArray<T>`.
- Kwoty pieniężne tylko przez value object `Money` na liczbach całkowitych w groszach ([ADR-004](../docs/adr/ADR-004-kwoty-pieniezne-w-groszach.md)); nigdy `number` z częścią ułamkową. W API kwota to string dziesiętny (`"129.99"`).
- Identyfikatory jako typy brandowane (`OrderId`, `ProductId`), nie gołe `string`.
- Naruszenie niezmiennika → wyjątek dziedziczący po `DomainException` z kodem w `snake_case`. Domena nie zna kodów HTTP.

## 3. Persystencja

Prisma z osobnym modelem persystencji ([ADR-002](../docs/adr/ADR-002-prisma-z-osobnym-modelem-persystencji.md)): typy z klienta Prismy nie wychodzą poza `infrastructure`; repozytorium mapuje wiersze na agregaty i z powrotem. Wzorzec: usługa `subscriptions`.

- Schemat i migracje w `services/<context>/prisma/`, jeden schemat PostgreSQL na kontekst. Zmiana schematu = nowa migracja z `pnpm exec prisma migrate dev --name <opis>` w katalogu usługi, commitowana razem z kodem; klient Prismy (`src/infrastructure/prisma/generated/`) generują skrypty usługi (`prisma generate` przed buildem, testami i startem) i nie trafia do Gita.
- Mapper (`infrastructure/prisma/*.mapper.ts`) przekłada migawkę agregatu (`toSnapshot()` / `restore()`) na wiersz i z powrotem; domena nie zmienia się pod bazę. Identyfikatory nadaje aplikacja (`nextId()`), nie baza.
- Porty: repozytorium (zapis, cały agregat) i osobny port odczytu, który zwraca widoki prosto z zapytania, bez odtwarzania agregatów.
- Każdy port persystencji ma adapter Prismy i adapter w pamięci; wybiera je zmienna `PERSISTENCE` (`in-memory` domyślnie albo `postgres` z `DATABASE_URL`) w module usługi. Oba przechodzą wspólny test kontraktowy (`*.contract.ts`).
- `presentation` używa portów z `application`, nigdy adapterów; pilnuje tego `no-restricted-imports` w [`.oxlintrc.json`](../.oxlintrc.json) (`pnpm lint`).
- Dane startowe: provider w `infrastructure/seed/`, rejestrowany tylko przy `NODE_ENV=development`; zapisuje przez port i metody domenowe i dodaje tylko brakujące rekordy (stałe identyfikatory).

## 4. Kontrakty HTTP między usługami

- Źródłem prawdy jest `docs/contracts/openapi-<context>.yaml`, a nie kod: kontroler i DTO odwzorowują jego ścieżki, nazwy pól, ograniczenia, kody HTTP i `errorCode`. Zmiana API zaczyna się od kontraktu, zgodnie z [ADR-006](../docs/adr/ADR-006-wersjonowanie-api.md).
- Usługa wywołująca ma w `infrastructure` własny adapter i własny typ odpowiedzi; nie importuje typów z usługi dawcy. Ignoruje nieznane pola i obsługuje nieznaną wartość `enum`.
- `Idempotency-Key` dla `POST` powstaje raz, przed pierwszą próbą, i jest taki sam przy każdym ponowieniu; zakaz losowania go wewnątrz pętli ponowień.
- Sprawdzenie: `pnpm lint` (składnia kontraktu i przykłady), `FF-06` (odpowiedzi usługi, gdy powstanie jej API).

## 5. Testy

- Vitest; testy w plikach `*.spec.ts` obok testowanego kodu, wyłączone z builda (`tsconfig.build.json`).
- Struktura Arrange–Act–Assert; nazwy `metoda_scenariusz_oczekiwanyRezultat` (np. `validateCard_numberWithDashes_returnsTrue`).
- Testy domeny na prawdziwych obiektach, bez mocków; zakaz testów tautologicznych (sprawdzających skonfigurowany mock).
- Testy z bazą danych: `*.integration.spec.ts`, PostgreSQL w Testcontainers, uruchamiane przez `pnpm test:integration` (wymaga Dockera; osobne zadanie w CI). `pnpm test` nigdy nie potrzebuje bazy.

## 6. Konwencje kodu

Kod i nazwy domenowe po angielsku, zgodnie z Ubiquitous Language.
