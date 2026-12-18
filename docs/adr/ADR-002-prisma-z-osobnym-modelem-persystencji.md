# ADR-002: Prisma z osobnym modelem persystencji

* **Status:** Accepted
* **Data:** 2026-12-04
* **Autorzy:** Mieszko
* **Kontekst projektu:** e-store, warstwa `Infrastructure` wszystkich usług

## 1. Kontekst i problem

Usługi zapisują agregaty w relacyjnej bazie danych. Materiały kursu używają EF Core, które mapuje klasy domenowe bezpośrednio (Fluent API, *Owned Types*, *Value Converters*) i śledzi zmiany w ramach `DbContext` (*Unit of Work*). Po wyborze TypeScriptu ([ADR-001](ADR-001-nestjs-typescript-zamiast-dotnet.md)) trzeba wybrać ORM, który:

* nie wymusza zależności warstwy `Domain` od biblioteki bazodanowej (reguła zależności Clean Architecture, pilnowana testami architektury),
* obsługuje migracje schematu i dane startowe (*Data Seeding*),
* pozwala zapisać agregat razem z wiadomością w jednej transakcji (wzorzec Outbox).

Prismę znam z pracy; MikroORM i TypeORM znam słabiej lub wcale.

## 2. Rozważane opcje

1. **Opcja A: Prisma z osobnym modelem persystencji.** Schemat Prismy i wygenerowany klient żyją w `Infrastructure`. Repozytorium odtwarza agregat z wierszy bazy przez mapper i przy zapisie przekłada go z powrotem.
   * Zaleta: domena bez ani jednego importu z ORM-a; mapowanie value objectów i stanów agregatu jest jawne i testowalne.
   * Wada: brak śledzenia zmian, więc zapis agregatu z kolekcją i transakcje między repozytoriami trzeba obsłużyć samemu.

2. **Opcja B: MikroORM z mapowaniem domeny przez `EntitySchema`.**
   * Zaleta: najbliżej EF Core (Unit of Work, identity map, *embeddables* jako odpowiednik *Owned Types*), mapowanie bez dekoratorów w domenie.
   * Wada: nowe narzędzie do nauki; domena musi spełniać założenia ORM-a (np. sposób materializacji obiektów).

3. **Opcja C: TypeORM z dekoratorami na encjach domenowych.**
   * Zaleta: najmniej kodu na starcie, jeden model.
   * Wada: `Domain` zależy od ORM-a (dekoratory `@Entity`, `@Column`), co łamie regułę zależności i nie przejdzie testów architektury.

## 3. Decyzja

Wybieram **Opcję A**, ponieważ daje najczystszą granicę między domeną a bazą danych przy narzędziu, które znam, a koszty ręcznego mapowania są ograniczone i dobrze widoczne w kodzie.

## 4. Konsekwencje

### Korzyści (+):
* `Domain` nie zależy od Prismy; testy domeny i aplikacji działają bez bazy danych.
* Mapper jest jedynym miejscem, gdzie spotykają się model domenowy i schemat bazy, więc zmiany w jednym nie przeciekają do drugiego.
* Strona odczytu CQRS może pytać Prismę bezpośrednio i zwracać DTO, bez odtwarzania agregatów (odpowiednik `.AsNoTracking()` jest domyślny).
* Migracje (`prisma migrate`) i dane startowe (`prisma db seed`) są wbudowane.

### Koszty i ryzyka do zaadresowania (-):
* **Zapis agregatu z kolekcją** (np. zamówienie z pozycjami) wymaga ręcznej synchronizacji: w jednej transakcji aktualizuję korzeń oraz usuwam, dodaję lub aktualizuję elementy kolekcji.
* **Optimistic locking** robię ręcznie: kolumna `version` i warunek na nią w `update`. *Aktualizacja 2026-12-18:* jeszcze go nie ma: dwie równoległe komendy na tej samej subskrypcji mogą nadpisać swoje zmiany (ostatni zapis wygrywa).
* **Transakcja obejmująca kilka repozytoriów** (agregat + Outbox) wymaga przekazywania kontekstu transakcji; planuję `@nestjs-cls/transactional` z adapterem Prismy. *Aktualizacja 2026-12-18:* zamiast od pierwszego repozytorium wchodzi razem z Outboxem, bo pierwszy agregat (Subskrypcja) to jeden wiersz zapisywany jednym `upsert`, który sam jest atomowy.
* **Brak dostawcy w pamięci** (odpowiednika EF Core InMemory): szybkie uruchomienie bez Dockera zapewnia repozytorium in-memory jako drugi adapter tego samego portu, wybierany zmienną `PERSISTENCE`. Oba adaptery przechodzą ten sam test kontraktowy; dla Prismy uruchamia go `pnpm test:integration` na prawdziwej bazie danych w Testcontainers.
* Mappery to dodatkowy kod, który wymaga własnych testów jednostkowych (odtworzenie agregatu i zapis tam i z powrotem).
