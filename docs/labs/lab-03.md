# Lab 3: Od tablicy Event Storming do pierwszej usługi w TDD

Usługa [`subscriptions`](../../services/subscriptions/) dla kontekstu rdzeniowego Subskrypcje: agregat `Subscription` z maszyną stanów i niezmiennikami z [`aggregates-and-invariants.md`](../architecture/aggregates-and-invariants.md), serwis aplikacji i kontroler HTTP, wszystko w cyklu Red → Green. Obok szkielety usług `payments` i `inventory`.

## 1. Zakres

1. **Usługi z tablicy.** Co najmniej 3 bounded contexts jako usługi z warstwami `Domain`, `Application` i `Presentation`, z jednokierunkowymi zależnościami. Domena bez frameworków, usługi bez wzajemnych odwołań.
2. **Testy domeny przed kodem.**
   - `DomainException` z polem `Code` i co najmniej 3 wyjątki z typowanymi polami;
   - co najmniej 2 obiekty domenowe;
   - ścieżki pozytywne, co najmniej 3 niezmienniki i co najmniej 1 test parametryzowany;
   - pełna enkapsulacja.
3. **Pierwsza usługa aplikacji.**
   - Repozytorium, DTO odczytu, usługa z co najmniej 2 komendami i 1 odczytem, z testami.
   - Uruchomione API: ścieżka 201/200 i odrzucenie reguły biznesowej 400/422.

## 2. Realizacja

| Wymaganie | Realizacja |
| --- | --- |
| Usługi z bounded contexts | [`subscriptions`](../../services/subscriptions/) (Subskrypcje, główna), [`payments`](../../services/payments/) (Płatności), [`inventory`](../../services/inventory/) (Magazyn); konteksty z [mapy kontekstów](../architecture/context-map.md). Każda to osobna aplikacja Nest z własnym portem (3001–3003) i obrazem Dockera ([`compose.yaml`](../../compose.yaml)). |
| Warstwy i kierunek zależności | foldery `domain` ← `application` ← `infrastructure` / `presentation` w `src/` ([ADR-003](../adr/ADR-003-monorepo-usluga-na-bounded-context.md)) |
| Izolacja domeny i usług | warstwy: reguła `no-restricted-imports` w [`.oxlintrc.json`](../../.oxlintrc.json) (`pnpm lint` odrzuca w `domain` frameworki i importy z `application`, `infrastructure`, `presentation`, a w `application` importy z `infrastructure` i `presentation`); usługi: `rootDir` w `tsconfig.build.json`, więc import z innej usługi łamie `pnpm build` |
| Usługa główna i testy | Subskrypcje; testy w `*.spec.ts` obok kodu |
| Usunięte pliki szablonowe | brak plików przykładowych |
| `DomainException` i wyjątki | [`domain-exception.ts`](../../services/subscriptions/src/domain/exceptions/domain-exception.ts) (`code`) i [`subscription-exceptions.ts`](../../services/subscriptions/src/domain/exceptions/subscription-exceptions.ts): 4 wyjątki niezmienników (INV-01–04, np. `BoxCountLimitExceededException` z `requested` i `limit`) i 4 wyjątki walidacji obiektów wartości |
| Obiekty domenowe | agregat [`Subscription`](../../services/subscriptions/src/domain/subscription.ts) (cała [maszyna stanów](../architecture/stateDiagram-subscription.md)), obiekty wartości [`BoxCount`](../../services/subscriptions/src/domain/box-count.ts), [`SubscriptionCycle`](../../services/subscriptions/src/domain/subscription-cycle.ts), [`ShippingAddress` i `ShippingRoundNumber`](../../services/subscriptions/src/domain/shipping.ts) |
| Testy domeny: ścieżki pozytywne, niezmienniki, test parametryzowany | [`subscription.spec.ts`](../../services/subscriptions/src/domain/subscription.spec.ts) pokrywa scenariusze GWT-01–04 i niezmienniki INV-01–04; `it.each` (odpowiednik `[Theory]`) w testach obiektów wartości i zakazanych operacji w stanach z diagramu stanów |
| Enkapsulacja | stan w polach `#`, tylko gettery, zmiana stanu wyłącznie metodami domenowymi; odtworzenie z bazy przez `Subscription.restore` |
| Kontrakty `Application` | port [`SubscriptionRepository`](../../services/subscriptions/src/application/ports.ts), model odczytu `SubscriptionView` („Moja subskrypcja”), [`SubscriptionService`](../../services/subscriptions/src/application/subscription.service.ts): komendy `start`, `changeBoxCount`, `pause` i odczyt `get` |
| Testy klas aplikacji | [`subscription.service.spec.ts`](../../services/subscriptions/src/application/subscription.service.spec.ts): 7 testów na fałszywym repozytorium, które trzyma migawki (zmiana bez `save()` jest niewidoczna) |
| Repozytorium i kontroler | [`InMemorySubscriptionRepository`](../../services/subscriptions/src/infrastructure/in-memory-subscription.repository.ts), [`SubscriptionsController`](../../services/subscriptions/src/presentation/subscriptions.controller.ts), mapowanie błędów w [`error.filter.ts`](../../services/subscriptions/src/presentation/error.filter.ts) |

### Przebieg TDD w historii commitów

W commitach Red testy nie przechodzą, bo implementacji jeszcze nie ma; commity po przeglądzie dopisują testy przejść i zakazów z diagramu stanów.

| Krok | Red (testy przed kodem) | Green |
| --- | --- | --- |
| Obiekty wartości `BoxCount`, `SubscriptionCycle` | `5b1ce18` | `a975b03` |
| Agregat `Subscription` z `ShippingAddress` i `ShippingRoundNumber` (INV-01–04, GWT-01–04) | `4bfd01f` | `75b523e` |
| Serwis aplikacji | `203e9e6` | `388dcb6` |

### Kryteria odbioru (DoD)

| Kryterium | Stan | Dowód |
| --- | --- | --- |
| 1. Min. 3 usługi z tablicy, nazwy ze słownika | spełnione | `subscriptions`, `payments`, `inventory`; nazwy z [słownika](../architecture/event-storming.md#słownik-języka-wszechobecnego) (`Subscription`, `BoxCount`, `SubscriptionCycle`, `ShippingRoundNumber`, `startRealization` dla „Rozpocznij realizację”) |
| 2. Izolacja warstw i usług | spełnione (odpowiednikiem) | reguły oxlint dla `domain` i `application` oraz `rootDir` w buildzie zamiast referencji projektów `.csproj` |
| 3. Enkapsulacja i `DomainException` z min. 3 wyjątkami, bez kodów HTTP w domenie | spełnione | 8 wyjątków; kody HTTP tylko w `presentation/error.filter.ts` |
| 4. Min. 6 testów domeny, w tym sprawdzanie wyjątku i test parametryzowany | spełnione | 53 testy domeny, w tym `toThrow` z `code` i polami wyjątku oraz `it.each` |
| 5. Min. 4 testy usługi aplikacji ze współpracą z repozytorium | spełnione | 7 testów na fałszywym repozytorium |
| 6. Testy bez błędów; API 200/201 i reguły biznesowe jako 4xx | spełnione | `pnpm test`: 0 błędów; żądania w sekcji [Weryfikacja](#4-weryfikacja) |

## 3. Odstępstwa od materiałów

- **.NET → NestJS/TypeScript** ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)), tak jak w poprzednich labach:
  - projekty `Domain`, `Application` i `Presentation` to foldery jednej aplikacji Nest na kontekst ([ADR-003](../adr/ADR-003-monorepo-usluga-na-bounded-context.md));
  - Vitest i fałszywe repozytorium zastępują xUnit i Moq;
  - `it.each` zastępuje `[Theory]`, a pola `#` z getterami zastępują `private set` i `IReadOnlyCollection`;
  - zamiast Postmana są żądania `curl` w [Weryfikacji](#4-weryfikacja).
- **Bez interfejsu usługi aplikacyjnej.** Polecenie każe zdefiniować interfejs usługi, który miałby jedną implementację. W Nest wymagałby osobnego tokenu i rejestracji, nie dając żadnej wymienności. Kontraktem jest klasa `SubscriptionService`, wstrzykiwana tak jak w `catalog`. Interfejsami (klasami abstrakcyjnymi) zostają porty z prawdziwymi alternatywami: repozytorium i zegar.
- **Brak zasobu to nie wyjątek domenowy.** Materiał rzuca `CartNotFoundException : DomainException`. U nas brak subskrypcji zgłasza `ResourceNotFoundError` z warstwy aplikacji (404), a każdy `DomainException` to naruszenie reguły (422). Błędne dane wejściowe odrzuca walidacja DTO (400).
- **Limity reguł po stronie serwera.** Limit liczby pakietów przychodzi z konfiguracji usługi (`BoxCountLimit.DEFAULT`), a nie z żądania, w przeciwieństwie do progu rabatu w przykładzie z materiałów.
- **Szkielety bez pustych warstw.** `payments` i `inventory` mają na razie tylko moduł Nest i konfigurację (`payments` także walidację kart z ANC 2 w `application`); foldery `domain`, `application` i `presentation` powstają z pierwszym kodem, bo puste foldery nie trafiają do Gita.
- **Poza zakresem:** usługa `catalog` z ANC Lab 1 nie należy do kontekstów z tablicy; jej nazwy (`Product` zamiast `Coffee`, pole `stock` należące do Magazynu) zostaną dopasowane do słownika osobno.

## 4. Weryfikacja

```bash
pnpm build && pnpm test && pnpm lint
```

Wynik: `subscriptions` 60 testów (53 domeny, 7 aplikacji), `payments` 50, 0 błędów; lint bez uwag.

API (`pnpm --filter @e-store/subscriptions start` albo `docker compose up subscriptions`, port 3001, Swagger: `/api/docs`):

| Żądanie | Wynik |
| --- | --- |
| `POST /api/subscriptions` z poprawnym ciałem (`customerId`, `boxType`, `boxCount: 2`, `shippingRound: 2`, `address`) | `201`, nagłówek `Location`, `status: ACTIVE` |
| `POST /api/subscriptions/{id}/box-count` z `{"boxCount": 3}` | `200`, `boxCount: 3` |
| `POST /api/subscriptions/{id}/box-count` z `{"boxCount": 11}` | `422`, `box_count_limit_exceeded` |
| `POST /api/subscriptions/{id}/pause` | `200`, `status: PAUSED`, `resumeDeadline` |
| `POST /api/subscriptions/{id}/box-count` po wstrzymaniu | `422`, `operation_not_allowed_in_state` |
| `GET /api/subscriptions/{nieznany UUID}` | `404`, `not_found` |
| `POST /api/subscriptions` z `boxType: "LATTE"`, `boxCount: 0`, `shippingRound: 5` | `400`, lista błędów walidacji |

Przykładowe żądanie:

```bash
curl -i -X POST http://localhost:3001/api/subscriptions -H 'content-type: application/json' \
  -d '{"customerId":"3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90","boxType":"ESPRESSO","boxCount":2,"shippingRound":2,"address":{"recipient":"Anna Nowak","street":"Kawowa 1","postalCode":"00-001","city":"Warszawa"}}'
```
