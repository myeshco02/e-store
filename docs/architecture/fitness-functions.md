# Funkcje przystosowania

Automatyczni strażnicy architektury (*fitness functions*): każda reguła to warunek, który test może sprawdzić bez oceny człowieka. [`AGENTS.md`](../../AGENTS.md) i [`services/AGENTS.md`](../../services/AGENTS.md) zapobiegają błędom, a strażnicy je wykrywają. Granice pochodzą z [mapy kontekstów](context-map.md), a nazwy agregatów i reguł z [`aggregates-and-invariants.md`](aggregates-and-invariants.md).

Kolumna „Stan” mówi, co działa dziś:

- **działa**: naruszenie przerywa `pnpm lint`, `pnpm build` albo test;
- **częściowo**: część warunku działa, reszta jest opisana;
- **do wdrożenia**: warunek jest ustalony, testu jeszcze nie ma.

`<usługa>` oznacza katalog w `services/`: `subscriptions`, `payments`, `inventory`, `catalog`.

## Strażnicy statyczni: kod i schemat bazy

| ID | Nazwa strażnika | Zakres (warstwa / katalog) | Reguła weryfikowalna (predykat techniczny) | Jaki błąd AI / programisty zatrzymuje? | Narzędzie weryfikacji | Stan |
| --- | --- | --- | --- | --- | --- | --- |
| `FF-01` | Czystość technologiczna warstwy `domain` | `services/<usługa>/src/domain/**` bez `*.spec.ts` | Plik importuje wyłącznie pliki z `domain` tej samej usługi. Zero importów z `application`, `infrastructure` i `presentation`, zero paczek npm (NestJS, Prisma, `pg`, `express`, klienci HTTP i brokera) i modułów `node:*`; zero użyć globalnego `fetch`. | `@Injectable()` na agregacie `Subscription`, typ Prismy w `Subscription.restore`, wywołanie HTTP z metody domenowej. | dependency-cruiser (z importami `import type`), oxlint `no-restricted-globals` dla `fetch` | częściowo: oxlint `no-restricted-imports` odrzuca warstwy i wymienione frameworki, ale nie każdą paczkę |
| `FF-02` | Enkapsulacja niezmienników | Klasy w `services/<usługa>/src/domain/**` | Klasa nie ma publicznego akcesora `set` ani publicznego pola lub parametru konstruktora bez `readonly`. Kolekcja wychodzi jako `ReadonlyArray`. Dziś chroni `Subscription` (`#status`, `#boxCount`, `#plannedChange`: INV-01–04), `BoxCount`, `SubscriptionCycle`, `ShippingAddress` i `Money`; od powstania `StockItem` także INV-05 i INV-06. | `subscription.status = 'PAUSED'` w serwisie zamiast `subscription.pause(…)`, czyli ominięcie maszyny stanów (INV-02). | test Vitest na ts-morph | do wdrożenia |
| `FF-03` | Izolacja warstwy `application` i ukrycie handlerów | `services/<usługa>/src/application/**` | (a) Plik nie importuje z `infrastructure` ani `presentation`. (b) Klasę `*CommandHandler` i `*QueryHandler` importuje tylko moduł usługi (`*.module.ts`) i jej własny test. (c) Żadna klasa nie dziedziczy po handlerze. | `SubscriptionService` wołający `PrismaSubscriptionRepository` zamiast portu `SubscriptionRepository`; kontroler tworzący handler z pominięciem szyny komend. | (a), (b) dependency-cruiser; (c) test na ts-morph | częściowo: (a) pilnuje oxlint; (b) i (c) od pierwszego handlera |
| `FF-04` | Szczelność Anti-Corruption Layer | `services/payments/src/infrastructure/acl/**` oraz `application` i `domain` w `payments` | (a) Pliki z `acl` (`PaymentProviderAdapter`, `PaymentProviderChargeTranslator`, typy żądań i odpowiedzi operatora) importuje tylko moduł usługi i inne pliki z `acl`. (b) Sygnatury portu `PaymentProviderPort` używają tylko typów z `domain` i `application`. (c) Nazwy pól operatora (`mandate_ref`, `charge_id`, `error_code`) nie występują w `application` ani `domain`. | Kod odrzucenia `card_declined` operatora zapisany w agregacie Płatność zamiast `RejectionReason`; kształt odpowiedzi operatora skopiowany do portu bez importu. | (a) dependency-cruiser; (b), (c) test na ts-morph | do wdrożenia: razem z pierwszym plikiem w `acl` |
| `FF-05` | Izolacja między mikroserwisami w kodzie i bazie | `services/<usługa>/**`, `services/<usługa>/prisma/schema.prisma`, baza PostgreSQL | (a) Plik usługi nie importuje pliku innej usługi, a jej `package.json` nie ma zależności `@e-store/*`. (b) `schema.prisma` wymienia w `schemas` tylko schemat własnej usługi (`subscriptions` dla Subskrypcji). (c) Po migracjach liczba kluczy obcych łączących dwa schematy w `pg_constraint` wynosi 0. (d) Każda usługa łączy się własną rolą PostgreSQL z prawami tylko do swojego schematu, więc `JOIN` do cudzej tabeli kończy się błędem uprawnień. | Import `Subscription` w usłudze `payments`; tabela płatności z `FOREIGN KEY` do `subscriptions.subscriptions`; raport łączący tabele dwóch usług jednym zapytaniem. | (a) `rootDir` w `tsconfig.build.json`, dependency-cruiser; (b) test czytający `schema.prisma`; (c), (d) `pnpm test:integration` | częściowo: importy blokuje `rootDir` (`pnpm build`); (d) wchodzi z drugą usługą, która ma bazę, dziś wspólna jest rola `estore` |
| `FF-08` | Jednolite wyjątki domenowe | Klasy `*Exception` w `services/<usługa>/src/domain/**` | Klasa dziedziczy po `DomainException` ze swojej usługi i przekazuje `code` w `snake_case`. Kody w usłudze się nie powtarzają. | `class BoxCountLimitExceededException extends Error`: filtr błędów nie rozpozna wyjątku i API zwróci 500 zamiast 422. | test na ts-morph | do wdrożenia |

`FF-08` ma numer po strażnikach dynamicznych, bo doszedł później; numerów nie zmieniamy.

## Strażnicy dynamiczni: działająca usługa

| ID | Granica i typ | Warunek i próg (SLO) | Jak mierzymy | Kiedy działa i co robi przy naruszeniu | Stan |
| --- | --- | --- | --- | --- | --- |
| `FF-06` | Kontrakt HTTP usługi `payments`, funkcja kontraktowa | 100% odpowiedzi zgodnych z [`openapi-payments.yaml`](../contracts/openapi-payments.yaml): kod HTTP jest zadeklarowany dla operacji, `Content-Type` się zgadza, a surowy JSON przechodzi schemat. Każda operacja (`payOrder`, `getPayment`, `getCardMandate`) ma test każdego zadeklarowanego kodu. | Testy HTTP (supertest) na usłudze z PostgreSQL w Testcontainers; schemat prosto z YAML sprawdza ajv w trybie JSON Schema 2020-12 z formatami (`uuid`, `date-time`). | Każdy PR (`pnpm test:integration`); naruszenie blokuje scalenie. | częściowo: składnię kontraktu i przykłady sprawdza Redocly (`pnpm lint`); odpowiedzi od pierwszego endpointu |
| `FF-07` | Ten sam kontrakt, funkcja wydajnościowo-niezawodnościowa | Czas odpowiedzi `p95 < 400 ms` dla każdej operacji; odpowiedzi `5xx < 1%`; **0** duplikatów: to samo żądanie `payOrder` z tym samym `Idempotency-Key`, wysłane po kolei i równolegle, daje jedną płatność i jedno obciążenie karty. | Czas i błędy: k6, 20 żądań na sekundę przez 2 minuty, usługa w Docker Compose, symulowany operator odpowiada w 100 ms. Duplikaty: test integracyjny liczący płatności w bazie i wywołania operatora. | Duplikaty: każdy PR, naruszenie blokuje scalenie. Pomiar k6: na żądanie przed wydaniem, bo wynik na współdzielonej maszynie CI jest niestabilny; przekroczenie progu wstrzymuje wydanie. | do wdrożenia: z implementacją kontraktu |

## Rozmieszczenie strażników

Subskrypcje wołają Płatności, żeby sprawdzić kartę przed wznowieniem (INV-04). Adapter HTTP w Subskrypcjach i wnętrze Płatności są planowane. `FF-08` pilnuje obu warstw `domain`.

```mermaid
flowchart TB
    subgraph Sub ["Subskrypcje (services/subscriptions)"]
        direction TB
        SPres["<b>presentation</b><br/>SubscriptionsController"]
        SApp["<b>application</b><br/>SubscriptionService, porty SubscriptionRepository i SubscriptionQueries<br/><i>FF-03: nie zna infrastructure ani presentation</i>"]
        SDom["<b>domain</b><br/>Subscription, BoxCount, SubscriptionCycle<br/><i>FF-01: importuje tylko domain</i><br/><i>FF-02: brak publicznych setterów (INV-01–04)</i><br/><i>FF-08: wyjątki z DomainException</i>"]
        subgraph SInf ["infrastructure"]
            SRepo["PrismaSubscriptionRepository<br/>schemat bazy: subscriptions"]
            SHttp["Adapter HTTP Płatności<br/>(planowany)"]
        end
        SPres --> SApp
        SApp --> SDom
        SRepo --> SApp
        SHttp --> SApp
    end

    subgraph Pay ["Płatności (services/payments)"]
        direction TB
        Contract["<b>Kontrakt openapi-payments.yaml</b><br/>payOrder, getPayment, getCardMandate<br/><i>FF-06: 100% odpowiedzi zgodnych</i><br/><i>FF-07: p95 &lt; 400 ms, 5xx &lt; 1%, 0 duplikatów</i>"]
        PApp["<b>application</b><br/>port PaymentProviderPort<br/><i>FF-03</i>"]
        PDom["<b>domain</b><br/>Płatność, Podpięta karta<br/><i>FF-01, FF-02, FF-08</i>"]
        Acl["<b>infrastructure/acl</b><br/>PaymentProviderAdapter, PaymentProviderChargeTranslator<br/><i>FF-04: typy operatora nie wychodzą z acl</i>"]
        PDb["Schemat bazy: payments"]
        Contract --> PApp
        PApp --> PDom
        Acl --> PApp
        PDb ~~~ PDom
    end

    Op["Operator płatności"]

    SHttp -->|"dozwolone: HTTP według kontraktu (FF-06, FF-07)"| Contract
    SDom -.->|"zabronione: import kodu innej usługi (FF-05)"| PApp
    SRepo -.->|"zabronione: klucz obcy i JOIN między schematami (FF-05)"| PDb
    Acl -->|"HTTPS, model operatora"| Op

    style SDom fill:#e6ffe6,stroke:#2d862d,color:#000
    style PDom fill:#e6ffe6,stroke:#2d862d,color:#000
    style SApp fill:#cce6ff,stroke:#0066cc,color:#000
    style PApp fill:#cce6ff,stroke:#0066cc,color:#000
    style SInf fill:#fff0b3,stroke:#cc9900,color:#000
    style Acl fill:#fff0b3,stroke:#cc9900,color:#000
    style Contract fill:#ccf2cc,stroke:#1f601f,color:#000
```

## Zasady dla testów strażniczych

Test powstaje z wiersza tabeli: predykat to asercja, a zakres to zbiór sprawdzanych plików.

1. Nazwa testu zaczyna się od identyfikatora, np. `FF-02_domainClasses_haveNoPublicSetters`. Komunikat błędu podaje plik, klasę i złamaną regułę.
2. Strażnik sprawdza najpierw, że jego zbiór nie jest pusty. Reguła, która nie pasuje do żadnego pliku, zawsze przechodzi i niczego nie chroni.
3. Nowego strażnika sprawdzasz podłożonym naruszeniem: musi je wykryć, zanim trafi do `main`.
4. Czerwony strażnik oznacza poprawkę kodu. Zmiana predykatu to decyzja architektoniczna: najpierw ten plik (i ADR, jeśli zmienia decyzję), potem test.
5. Wdrożenie strażnika aktualizuje kolumnę „Stan”. Reguła zastąpiona mocniejszą znika ze starego miejsca (np. z oxlint).
