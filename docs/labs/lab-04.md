# Lab 4: Persystencja, repozytorium i dane startowe

Usługa [`subscriptions`](../../services/subscriptions/) zapisuje agregat `Subscription` w PostgreSQL przez Prismę, z osobnym modelem persystencji ([ADR-002](../adr/ADR-002-prisma-z-osobnym-modelem-persystencji.md)). Repozytorium w pamięci z Lab 3 zostaje jako drugi adapter, wybierany konfiguracją. Przy starcie w trybie development usługa zasila bazę danymi startowymi.

## 1. Zakres

1. **Warstwa infrastruktury i kontekst bazy.** Zależności ORM tylko w infrastrukturze, kontekst bazy z modelem wyłącznie dla korzeni agregatów, rejestracja w DI i konfiguracja przełączająca dostawcę: baza SQL albo dostawca w pamięci.
2. **Mapowanie i migracja.** Mapowanie obiektów wartości i stanów agregatu oraz migracja schematu.
3. **Repozytorium i DI.** Utworzenie, odczyt po `Id`, lista, komenda i usunięcie; odczyty list bez śledzenia zmian; repozytorium zastępuje implementację słownikową z Lab 3; testy domeny i aplikacji dalej działają bez bazy danych.
4. **Dane startowe i HTTP.** Idempotentny seeder w środowisku Development, co najmniej 2 obiekty, w tym 1 brzegowy. Weryfikacja: odczyt danych startowych `200`, utworzenie `201`, komenda `200`, odrzucona operacja `400`/`422`.

## 2. Realizacja

| Wymaganie | Realizacja |
| --- | --- |
| Zależności ORM tylko w infrastrukturze | `@prisma/client`, `@prisma/adapter-pg` i `pg` używane tylko w `src/infrastructure/`; `pnpm lint` odrzuca `@prisma/*` i importy z `infrastructure` w `domain`, `application` i `presentation` ([`.oxlintrc.json`](../../.oxlintrc.json)) |
| Kontekst bazy | [`PrismaService`](../../services/subscriptions/src/infrastructure/prisma/prisma.service.ts) (klient Prismy z adapterem PostgreSQL); model tylko dla korzenia agregatu: [`schema.prisma`](../../services/subscriptions/prisma/schema.prisma), schemat bazy `subscriptions` |
| Rejestracja w DI i przełączanie dostawcy | [`persistence.ts`](../../services/subscriptions/src/infrastructure/persistence.ts): `PERSISTENCE=postgres` (z `DATABASE_URL`) albo `in-memory` (domyślnie); moduł [`SubscriptionsModule.register`](../../services/subscriptions/src/subscriptions.module.ts); ustawienia w [`.env.example`](../../services/subscriptions/.env.example) i [`compose.yaml`](../../compose.yaml) |
| Mapowanie obiektów wartości i stanów | [`subscription.mapper.ts`](../../services/subscriptions/src/infrastructure/prisma/subscription.mapper.ts) przekłada migawkę agregatu na wiersz i z powrotem: `ShippingAddress` na kolumny tabeli, cykle `SubscriptionCycle` na `DATE` (pierwszy dzień miesiąca), stan, przyczyna wstrzymania i zaplanowana zmiana jako typy wyliczeniowe PostgreSQL; identyfikator nadaje aplikacja (`nextId()`) |
| Migracja schematu | [`prisma/migrations/`](../../services/subscriptions/prisma/migrations/); w Dockerze nakłada ją jednorazowa usługa `subscriptions-migrate` przed startem `subscriptions` |
| Kontrakt repozytorium i operacje | [`ports.ts`](../../services/subscriptions/src/application/ports.ts): `SubscriptionRepository` (`nextId`, `findById`, `save`) i port odczytu `SubscriptionQueries` (`listByCustomer`); [`SubscriptionService`](../../services/subscriptions/src/application/subscription.service.ts): `start`, `get`, `changeBoxCount`, `pause`, `cancel`; [kontroler](../../services/subscriptions/src/presentation/subscriptions.controller.ts): `POST /`, `GET /:id`, `GET /?customerId=`, `POST /:id/box-count`, `POST /:id/pause`, `POST /:id/cancel` |
| Repozytorium na bazie danych | [`PrismaSubscriptionRepository` i `PrismaSubscriptionQueries`](../../services/subscriptions/src/infrastructure/prisma/prisma-subscription.repository.ts): zapis całego agregatu jednym `upsert`, lista przez `select` tylko kolumn widoku, bez odtwarzania agregatów |
| Adapter w pamięci | [`InMemorySubscriptionRepository`](../../services/subscriptions/src/infrastructure/in-memory-subscription.repository.ts) implementuje oba porty; oba adaptery przechodzą ten sam [test kontraktowy](../../services/subscriptions/src/infrastructure/subscription-store.contract.ts) |
| Seeder | [`SubscriptionSeeder`](../../services/subscriptions/src/infrastructure/seed/subscription.seeder.ts), rejestrowany tylko przy `NODE_ENV=development`, uruchamiany przy starcie aplikacji (`onApplicationBootstrap`); zapisuje przez port i `Subscription.start`: subskrypcja gotowa do komend (2 pakiety) i brzegowa, z limitem 10 pakietów |
| Scenariusz HTTP | [`requests.http`](../../services/subscriptions/requests.http) |

### Przebieg TDD w historii commitów

Commity Red mają testy przed kodem (moduł jeszcze nie istnieje, brakuje metody albo zachowanie jest błędne).

| Krok | Red | Green |
| --- | --- | --- |
| Mapper migawki agregatu na wiersz bazy | `3c6cb05` | `a122e6d` |
| Lista, rezygnacja, test kontraktowy adapterów (w pamięci i PostgreSQL) | `740f369` | `dcd556c` |
| Przełączanie adaptera i idempotentne dane startowe | `399781c` | `74329b9` |
| Stała kolejność listy (po przeglądzie; w tym samym Red testy kontraktu dla wszystkich stanów agregatu opisują już działające zachowanie, więc czerwony jest tylko test kolejności) | `56a9e82` | `1ef5601` |
| Start usługi przerwany, gdy baza jest niedostępna (po drugim przeglądzie) | `9fce48c` | `783da0b` |

### Kryteria odbioru (DoD)

| Kryterium | Stan | Dowód |
| --- | --- | --- |
| 1. Zależności ORM tylko w infrastrukturze, domena bez pakietów, kontekst i repozytorium niewidoczne na zewnątrz | spełnione (odpowiednikiem) | `domain` nie ma żadnych zależności (reguła lint); `PrismaService` i adaptery żyją w `infrastructure` i są wiązane tylko w module usługi, `presentation` nie może ich importować (reguła lint) |
| 2. Repozytorium EF Core zarejestrowane jako `Scoped`, odczyty list bez śledzenia, zastępuje implementację słownikową | spełnione (odpowiednikiem) | `PrismaSubscriptionRepository` zamiast `InMemorySubscriptionRepository` przy `PERSISTENCE=postgres`; lista osobnym portem odczytu; singleton zamiast `Scoped` (Odstępstwa) |
| 3. Idempotentny seeder przez `CreateAsyncScope()`, min. 2 obiekty, restart nie dubluje | spełnione (odpowiednikiem) | `seed_calledTwice_addsNoDuplicates`, `seed_changedSeedSubscription_keepsTheChange`; restart kontenera zostawia 2 wiersze; zakres nie jest potrzebny, bo seeder i klient Prismy są singletonami, a `onApplicationBootstrap` kończy się przed `listen` |
| 4. Testy domeny i aplikacji bez serwera SQL, `Failed: 0` | spełnione | `pnpm test`: 0 błędów bez bazy danych; testy z bazą tylko w `pnpm test:integration` |

## 3. Odstępstwa od materiałów

- **EF Core → Prisma z osobnym modelem persystencji** ([ADR-002](../adr/ADR-002-prisma-z-osobnym-modelem-persystencji.md)):
  - Fluent API (`HasConversion`, `OwnsOne`, `ValueGeneratedNever`) zastępuje `schema.prisma` i jawny mapper;
  - `dotnet ef migrations add` / `database update` zastępują `prisma migrate dev` / `prisma migrate deploy`.

  Prisma nie śledzi zmian, więc nie ma odpowiednika `.Include()` ani `.AsNoTracking()`. Agregat to jeden wiersz zapisywany w całości, a lista idzie osobnym zapytaniem do widoku.
- **PostgreSQL zamiast SQL Servera.** Obraz SQL Servera nie ma wersji na procesory ARM i działa tam tylko w emulacji, a PostgreSQL jest pierwszym wyborem w ekosystemie Prismy. Każdy kontekst ma własny schemat bazy, tak jak `inventory` w materiale.
- **Dostawca w pamięci to drugi adapter portu.** Prisma nie ma odpowiednika `EF Core InMemory`. Rolę tę pełni repozytorium w pamięci z Lab 3, wybierane `PERSISTENCE=in-memory`. Oba adaptery przechodzą ten sam test kontraktowy (wszystkie stany agregatu, kolejność listy), więc zachowują się tak samo. Wariant w pamięci jest domyślny, żeby usługa ruszała bez Dockera i bez konfiguracji. Wariant z bazą (docelowy) włączają Compose i `.env.example`, a usługa przy starcie loguje, który adapter działa.
- **Konfiguracja w zmiennych środowiskowych zamiast `appsettings.Development.json`.** Sekcjom `Persistence` i `ConnectionStrings` odpowiadają `PERSISTENCE` i `DATABASE_URL`: lokalnie w pliku `.env` (wzór w `.env.example`, sam plik poza Gitem), w Dockerze w `compose.yaml`.
- **Rezygnacja zamiast usuwania.** Polecenie wymaga operacji usunięcia zasobu. Subskrypcja ma jednak cykl życia ze stanem końcowym `ENDED` ([diagram stanów](../architecture/stateDiagram-subscription.md)), a twarde usunięcie ominęłoby maszynę stanów i skasowało historię. Dlatego „usunięciem” jest komenda „Zrezygnuj z subskrypcji” (`POST /:id/cancel`), która przechodzi przez reguły agregatu. Endpointu `DELETE` nie ma.
- **Lista osobnym portem odczytu.** Lista nie wychodzi z repozytorium agregatu (`GetAllAsync`), tylko z portu `SubscriptionQueries`, który zwraca widoki prosto z zapytania. To odpowiednik `.AsNoTracking()`, a lista jest zawężona do jednego klienta.
- **Bez `internal` i `Scoped`.**
  - TypeScript nie ma modyfikatora `internal`. Klasy infrastruktury wiąże tylko moduł usługi, a reguła lint zabrania warstwie `presentation` importować `infrastructure`.
  - Klient Prismy to bezstanowa pula połączeń, więc jest singletonem. Zakres żądania nic tu nie daje, bo nie ma śledzenia zmian, które trzeba by izolować między żądaniami.
- **Migracja poza aplikacją.** `MigrateAsync()` przy starcie aplikacji ścigałoby się przy kilku instancjach usługi. Migracje nakłada jednorazowa usługa `subscriptions-migrate` w Compose, a lokalnie `pnpm --filter @e-store/subscriptions db:migrate`. Seeder tylko zasila bazę.
- **Idempotencja przez stałe identyfikatory, nie przez „tabela pusta”.** Seeder dodaje każdy obiekt startowy, tylko jeśli go brakuje. Warunek `!AnyAsync()` z materiału zablokowałby seed na zawsze po dodaniu pierwszego dowolnego rekordu. Stałe identyfikatory pozwalają też od razu wywołać obiekty startowe w `requests.http`.
- **Seeder bez interfejsu.** Interfejs z jedną implementacją nic by nie dawał (to samo uzasadnienie co przy usłudze aplikacji w Lab 3).
- **Testy integracyjne ponad wymagania.** Adapter Prismy sprawdza test kontraktowy na prawdziwym PostgreSQL w Testcontainers. Odpowiada za to `pnpm test:integration` i osobne zadanie w CI, więc `pnpm test` dalej nie potrzebuje bazy (DoD 4).
- **Etapy.** Tekst polecenia ma 3 etapy, a diagram 4, z mapowaniem i migracją jako osobnym etapem. Realizacja obejmuje wszystkie 4.
- **Zamiast Postmana** jest plik `.http` i żądania `curl` w [Weryfikacji](#4-weryfikacja).

## 4. Weryfikacja

```bash
pnpm build && pnpm test && pnpm lint
pnpm test:integration   # wymaga Dockera
```

Wyniki:

- **`pnpm test`:** `subscriptions` ma 90 testów (53 domeny, 9 aplikacji, 28 infrastruktury), `payments` ma 50; 0 błędów.
- **`pnpm test:integration`:** 13 testów: 12 testów kontraktu na PostgreSQL i 1 test startu przy niedostępnej bazie.
- **Lint:** bez uwag.

API z bazą PostgreSQL:

```bash
docker compose up --build subscriptions
```

Port 3001, Swagger: `/api/docs`. Klient ze stałym identyfikatorem `00000000-0000-4000-8000-0000000000c1`. Scenariusz: [`requests.http`](../../services/subscriptions/requests.http).

| Żądanie | Wynik |
| --- | --- |
| `GET /api/subscriptions?customerId={klient}` tuż po starcie | `200`, 2 subskrypcje startowe |
| `GET /api/subscriptions/00000000-0000-4000-8000-000000000001` | `200`, `status: ACTIVE`, `boxCount: 2` |
| `POST /api/subscriptions` z poprawnym ciałem | `201`, nagłówek `Location` |
| `POST /api/subscriptions/{id}/box-count` z `{"boxCount": 3}` | `200`, `boxCount: 3` |
| `POST /api/subscriptions/{id}/cancel` | `200`, `status: ENDED` |
| `POST /api/subscriptions/{id}/cancel` po rezygnacji | `422`, `operation_not_allowed_in_state` |
| `POST /api/subscriptions/00000000-0000-4000-8000-000000000002/box-count` z `{"boxCount": 11}` | `422`, `box_count_limit_exceeded` |
| `GET /api/subscriptions?customerId=not-a-uuid` | `400`, błąd walidacji |
| restart usługi (`docker compose restart subscriptions`) | w tabeli dalej 2 wiersze startowe |
