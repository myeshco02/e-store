# Lab 1: Pierwsza usługa Web API

Usługa `catalog` ([`services/catalog`](../../services/catalog)) w NestJS: CRUD produktów w pamięci, modele `Product` i `Category` z abstrakcyjną klasą bazową `BaseModel`.

## 1. Zakres

1. Utworzenie projektu usługi Web API.
2. Kontroler produktów z operacjami CRUD (`GET`, `POST`, `PUT`, `DELETE`) na kolekcji w pamięci.
3. Model `Product` (pola: `id`, `name`, `ean`, `price` decimal 10,2, `stock` domyślnie 0, `sku`, `category`, `deleted`, `created_at`, `created_by`, `updated_at?`, `updated_by?`).
4. Model `Category` (`id`, `name`, `deleted` i pola audytu).
5. Wydzielenie pól wspólnych (identyfikator i audyt) do abstrakcyjnej klasy `BaseModel`.

## 2. Realizacja

| Wymaganie | Realizacja |
| --- | --- |
| Projekt usługi Web API | [`services/catalog`](../../services/catalog), aplikacja Nest uruchamiana przez `pnpm --filter @e-store/catalog start:dev` lub `docker compose up` |
| Kontroler produktów | [`ProductsController`](../../services/catalog/src/presentation/products.controller.ts), zasób `/api/products` |
| Operacje CRUD | `GET /api/products`, `GET /api/products/:id`, `POST /api/products`, `PUT /api/products/:id`, `DELETE /api/products/:id` |
| Kolekcja w pamięci | [`InMemoryProductRepository`](../../services/catalog/src/infrastructure/in-memory-repositories.ts) (singleton, dane giną przy restarcie) |
| Model `Product` | [`product.ts`](../../services/catalog/src/domain/product.ts) |
| Model `Category` | [`category.ts`](../../services/catalog/src/domain/category.ts) |
| Klasa bazowa `BaseModel` | [`base-model.ts`](../../services/catalog/src/domain/base-model.ts): `id`, `deleted`, `createdAt`, `createdBy`, `updatedAt`, `updatedBy` |
| `stock` domyślnie 0 | `Product.create` przyjmuje `stock` jako opcjonalne i ustawia 0 |
| Pola opcjonalne `updated_at?`, `updated_by?` | typy `Date \| null` i `UserId \| null`, `null` do pierwszej modyfikacji |

### Kryteria odbioru (DoD)

| Kryterium | Stan | Dowód |
| --- | --- | --- |
| Projekt kompiluje się i uruchamia serwer HTTP | spełnione | `pnpm build`; serwer na porcie 3000 |
| `Product` i `Category` dziedziczą z `BaseModel`, poprawne typy (w tym opcjonalne) | spełnione | `class Product extends BaseModel<ProductId>`, `class Category extends BaseModel<CategoryId>`; `updatedAt: Date \| null`, `updatedBy: UserId \| null` |
| Działające endpointy: lista, pojedynczy, dodanie, aktualizacja, usunięcie (Postman / Swagger) | spełnione | Swagger UI pod `/api/docs`; scenariusz z sekcji [Weryfikacja](#4-weryfikacja) |

## 3. Odstępstwa od materiałów

| W materiałach (.NET) | W projekcie | Powód |
| --- | --- | --- |
| Projekt `EShopService` | usługa `catalog` | Nazwa bounded context zamiast nazwy całego systemu; kolejne usługi dochodzą obok ([ADR-003](../adr/ADR-003-monorepo-usluga-na-bounded-context.md)) |
| `ProductController` | `ProductsController`, trasa `/api/products` | Konwencja REST (zasób w liczbie mnogiej) |
| Właściwości PascalCase (`CreatedAt`) | camelCase (`createdAt`), także w JSON | Konwencja TypeScriptu |
| `decimal` z precyzją 10,2 | value object [`Money`](../../services/catalog/src/domain/money.ts) na groszach (liczba całkowita); w API string `"129.99"` | TypeScript nie ma typu `decimal`, a `number` z częścią ułamkową gubi precyzję ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)); zakres 0.00–99999999.99 odpowiada decimal(10,2) |
| `DateTime`, `DateTime?` | `Date`, `Date \| null`; w JSON ISO 8601 | Odpowiednik w TypeScripcie |
| `Guid`, `Guid?` | typ `UserId` (UUID jako string), `UserId \| null` | Brak typu Guid; typ brandowany zapobiega pomyleniu z innym stringiem |
| `int Id` | typy `ProductId`, `CategoryId` (brandowane `number`) | Silnie typowane identyfikatory |
| Autor zmian | stały `SYSTEM_USER_ID` (`00000000-0000-0000-0000-000000000000`) | Usługa nie ma jeszcze uwierzytelniania |
| `category` jako obiekt | żądanie przyjmuje `categoryId`, odpowiedź zwraca pełny obiekt `category`; 3 kategorie startowe, lista pod `GET /api/categories` | Produkt odwołuje się do istniejącej kategorii; tworzenie kategorii nie było w zakresie |
| `DELETE` usuwa produkt | `DELETE` ustawia `deleted = true` (usunięcie logiczne) i zwraca 204; usunięty produkt nie jest zwracany (404) | Zgodnie z opisem pola `deleted` w specyfikacji modelu |
| Publiczne właściwości modelu | stan prywatny, odczyt przez gettery, zmiana przez `update()` i `markDeleted()`, które zapisują `updatedAt` / `updatedBy` | Reguły modelu domenowego projektu ([services/AGENTS.md](../../services/AGENTS.md)) |
| Kolekcja w kontrolerze | warstwy `domain` / `application` / `infrastructure` / `presentation`: kontroler → `ProductCatalogService` → port `ProductRepository` → implementacja w pamięci | Struktura docelowa projektu ([ADR-003](../adr/ADR-003-monorepo-usluga-na-bounded-context.md)); później baza danych zastąpi tylko adapter |

Poza zakresem zadania dodano: walidację żądań (400), mapowanie błędów na 404 i 422 ([`error.filter.ts`](../../services/catalog/src/presentation/error.filter.ts)) oraz dokumentację OpenAPI (Swagger). Testy automatyczne powstają od Lab 2, zgodnie z kolejnością materiału.

## 4. Weryfikacja

Uruchomienie: `docker compose up --build` albo `pnpm install && pnpm --filter @e-store/catalog start:dev`. Następnie Swagger UI: <http://localhost:3000/api/docs>.

| Krok | Żądanie | Oczekiwany wynik |
| --- | --- | --- |
| 1 | `GET /api/categories` | 200, kategorie o id 1–3 |
| 2 | `POST /api/products` z ciałem z przykładu poniżej | 201, produkt z `id: 1`, `stock: 0`, `updatedAt: null`, pełnym obiektem `category` |
| 3 | `GET /api/products`, `GET /api/products/1` | 200, lista z jednym produktem; ten produkt |
| 4 | `PUT /api/products/1` | 200, zmienione pola, ustawione `updatedAt` i `updatedBy` |
| 5 | `DELETE /api/products/1` | 204 |
| 6 | `GET /api/products/1`, `GET /api/products` | 404; pusta lista |
| 7 | `POST /api/products` z `"price": "1.999"` albo bez `name` | 400 z opisem błędu walidacji |
| 8 | `POST /api/products` z `"categoryId": 99` | 404 |

Te same kroki z terminala (bash):

```bash
curl -X POST http://localhost:3000/api/products -H "Content-Type: application/json" -d '{"name":"Wireless mouse","ean":"5901234123457","price":"129.99","sku":"MOUSE-WL-01","categoryId":1}'
curl http://localhost:3000/api/products
curl -X PUT http://localhost:3000/api/products/1 -H "Content-Type: application/json" -d '{"name":"Gaming mouse","ean":"5901234123457","price":"199.00","stock":10,"sku":"MOUSE-GM-01","categoryId":1}'
curl -X DELETE http://localhost:3000/api/products/1
```
