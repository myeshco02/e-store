# ADR-003: Monorepo pnpm, jedna aplikacja Nest na bounded context

* **Status:** Accepted
* **Data:** 2026-12-04
* **Autorzy:** Mieszko
* **Kontekst projektu:** e-store, struktura repozytorium

## 1. Kontekst i problem

System składa się z kilku bounded contexts (np. katalog produktów, zamówienia, płatności), które docelowo działają jako osobne usługi komunikujące się przez HTTP i brokera wiadomości. Wewnątrz każdej usługi obowiązuje Clean Architecture z warstwami `domain`, `application`, `infrastructure` i `presentation` oraz regułą zależności skierowaną do środka.

W materiałach kursu (.NET) każda warstwa każdej usługi to osobny projekt `.csproj`, więc kompilator odrzuca niedozwolone referencje. TypeScript nie ma takiego mechanizmu na poziomie folderów; trzeba zdecydować, jak podzielić repozytorium, żeby:

* dołożenie kolejnej usługi było tanie,
* usługi nie importowały się nawzajem,
* reguła zależności między warstwami była egzekwowana automatycznie.

## 2. Rozważane opcje

1. **Opcja A: monorepo pnpm, jedna aplikacja Nest na bounded context, warstwy jako foldery.** `services/<context>/src/{domain,application,infrastructure,presentation}`; granice warstw pilnują testy architektury (dependency-cruiser + własne reguły).
   * Zaleta: jedna paczka na usługę, prosty build i uruchamianie; usługi są od początku osobnymi procesami.
   * Wada: reguła zależności jest egzekwowana testami, nie kompilatorem.

2. **Opcja B: osobna paczka pnpm na każdą warstwę każdej usługi** (odpowiednik projektów `.csproj`).
   * Zaleta: `domain` bez zależności w `package.json` nie może zaimportować Prismy ani Nesta; granice wymusza instalator i kompilator.
   * Wada: cztery paczki na usługę, osobne `tsconfig`, kolejność budowania i eksporty; narzut rośnie z każdą usługą.

3. **Opcja C: jedna aplikacja Nest (monolit modularny) z modułem na bounded context.**
   * Zaleta: najprostszy start, jeden proces, jedna baza.
   * Wada: wydzielanie mikroserwisów i komunikację między nimi trzeba dobudować później, przenosząc kod.

## 3. Decyzja

Wybieram **Opcję A**, ponieważ daje osobne usługi od pierwszego dnia przy najmniejszym narzucie na każdą kolejną, a reguła zależności i tak musi być pokryta testami architektury.

Układ repozytorium:

```
services/<context>/        aplikacja Nest jednego bounded context
  src/domain/              model domenowy, bez zależności zewnętrznych
  src/application/         przypadki użycia i porty
  src/infrastructure/      adaptery (Prisma, ACL, klienci zewnętrzni)
  src/presentation/        kontrolery HTTP, kontrakty żądań
  test/                    testy e2e usługi
docs/                      ADR, architektura, kontrakty
```

Narzędzia wspólne (TypeScript, Vitest, oxlint, Prettier) są zależnościami korzenia workspace'u; zależności Nesta i bibliotek infrastruktury należą do konkretnej usługi.

## 4. Konsekwencje

### Korzyści (+):
* Nowa usługa to skopiowanie szkieletu `services/<context>` i wpis portu w konfiguracji.
* Każda usługa ma własne zależności w `package.json`, więc granice między usługami są widoczne na poziomie paczek.
* Build, testy i lint wszystkich usług uruchamia jedna komenda z korzenia (`pnpm -r`).

### Koszty i ryzyka do zaadresowania (-):
* Dopóki nie ma testów architektury, nic nie blokuje importu z `infrastructure` w `domain`; testy architektury trzeba dodać, zanim powstanie warstwa `infrastructure`.
* Kod współdzielony między usługami (np. bazowy `DomainException`) wymaga decyzji: kopia w każdej usłudze albo osobna paczka `packages/`; rozstrzygnięte w [ADR-005](ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md) (kopia w każdej usłudze).
