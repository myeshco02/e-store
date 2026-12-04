# ADR-001: NestJS i TypeScript zamiast ASP.NET Core

* **Status:** Accepted
* **Data:** 2026-12-04
* **Autorzy:** Mieszko
* **Kontekst projektu:** e-store-anc, cały system

## 1. Kontekst i problem

System to backend e-commerce budowany według Clean Architecture i DDD, z TDD, CQRS, portami i adapterami, wzorcami odporności i komunikacją asynchroniczną, rozwijany docelowo do kilku usług komunikujących się ze sobą. Materiały kursu, na których opiera się projekt, pokazują te wzorce w C# / ASP.NET Core; trzeba zdecydować, w jakiej technologii je zrealizować.

Siły działające w projekcie:

* Zakres jest szeroki (kilka usług, broker wiadomości, testy na wielu poziomach), a zespół to jedna osoba, więc liczy się produktywność w znanym ekosystemie.
* Autor pracuje na co dzień w NestJS i nie ma doświadczenia produkcyjnego w .NET.
* Wybrany stack musi mieć odpowiedniki mechanizmów używanych w materiałach: kontenera DI, ORM z migracjami, CQRS, testów architektury, polityk odporności.

## 2. Rozważane opcje

1. **Opcja A: C# / ASP.NET Core, jak w materiałach kursu.**
   * Zaleta: przykłady z materiałów działają 1:1, kompilator wymusza granice warstw przez referencje między projektami, `decimal` i `internal` są wbudowane.
   * Wada: równoległa nauka platformy, ORM-a i narzędzi spowalnia budowę systemu.

2. **Opcja B: NestJS + TypeScript.**
   * Zaleta: znany stack, a Nest ma natywnie mechanizmy potrzebne w tej architekturze: kontener DI ze scope'ami, moduły, `@nestjs/cqrs` (komendy, zapytania, zdarzenia), transporty mikroserwisowe.
   * Wada: część mechanizmów .NET trzeba odtworzyć świadomie (lista w Konsekwencjach).

3. **Opcja C: TypeScript bez frameworka DI (Fastify/Express + ręczne składanie zależności).**
   * Zaleta: pełna kontrola, zero „magii” dekoratorów; kompozycja w jednym miejscu (*composition root*).
   * Wada: wszystko, co Nest daje gotowe (DI, CQRS, transporty, moduł testowy), trzeba napisać samemu.

## 3. Decyzja

Wybieram **Opcję B**, ponieważ pozwala skupić się na architekturze przy znanym narzędziu, a model programowania Nesta (DI, moduły, CQRS) jest najbliższy ASP.NET Core spośród frameworków Node.js.

Odpowiedniki narzędzi używanych w materiałach kursu:

| Obszar | .NET (materiały kursu) | Ten projekt |
| --- | --- | --- |
| Testy jednostkowe | xUnit + Moq | Vitest |
| Testy integracyjne API | `WebApplicationFactory` | `@nestjs/testing` + supertest + Testcontainers |
| Testy architektury | NetArchTest | dependency-cruiser + własne reguły (ts-morph) |
| ORM | EF Core | Prisma ([ADR-002](ADR-002-prisma-z-osobnym-modelem-persystencji.md)) |
| CQRS i zdarzenia wewnątrzprocesowe | własne handlery / MediatR | `@nestjs/cqrs` |
| Circuit breaker, retry | Polly | cockatiel |

## 4. Konsekwencje

### Korzyści (+):
* Czas idzie w modelowanie domeny, testy i architekturę zamiast w naukę platformy.
* Gotowe mechanizmy Nesta (DI, `@nestjs/cqrs`, transporty) pokrywają CQRS, zdarzenia wewnątrzprocesowe i komunikację przez brokera bez dodatkowych bibliotek.

### Koszty i ryzyka do zaadresowania (-):
* **Brak typu `decimal`.** Kwoty pieniężne trzymam jako liczby całkowite w najmniejszej jednostce (grosze) wewnątrz value objectu `Money`; nigdy jako `number` z częścią ułamkową.
* **Typowanie strukturalne.** `OrderId` i `ProductId` oparte na `string` są dla TypeScriptu wymienne; silnie typowane identyfikatory wymagają typów brandowanych.
* **Interfejsy nie istnieją w runtime.** Porty (np. repozytoria) jako tokeny DI muszą być klasami abstrakcyjnymi lub `Symbol`-ami.
* **Brak modyfikatora `internal`.** Ukrycie klas `Infrastructure` i `Acl` opiera się na braku eksportu z modułu i musi być pilnowane testem architektury, a nie kompilatorem.
* **Reguły klasowe w testach architektury.** dependency-cruiser sprawdza tylko importy; reguły „brak publicznych setterów w `Domain`” i „wyjątki dziedziczą po `DomainException`” wymagają własnych testów (ts-morph).
* **Dekoratory w Vitest.** esbuild nie emituje metadanych dekoratorów, więc testy korzystające z DI Nesta potrzebują `unplugin-swc`.
