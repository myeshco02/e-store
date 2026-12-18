# ADR-006: Wersja API w ścieżce i zmiany kontraktu zgodne wstecz

* **Status:** Accepted
* **Data:** 2026-12-18
* **Autorzy:** Mieszko
* **Kontekst projektu:** e-store, kontrakty HTTP między usługami (`docs/contracts/openapi-*.yaml`)

## 1. Kontekst i problem

Usługi wołają się przez HTTP według kontraktów OpenAPI, np. Sprzedaż i Subskrypcje wołają Płatności ([kontrakt](../contracts/openapi-payments.yaml)). Kod wszystkich usług jest w jednym repozytorium ([ADR-003](ADR-003-monorepo-usluga-na-bounded-context.md)), ale każda wdraża się osobno. W czasie wdrożenia nowa wersja dawcy rozmawia więc ze starą wersją konsumenta.

Siły:

* **Niezależne wdrożenia.** Jeśli zmiana w Płatnościach wymusza jednoczesne wdrożenie Sprzedaży, mamy rozproszony monolit.
* **Ciche błędy.** Typy TypeScriptu nie istnieją w runtime: pole usunięte z odpowiedzi to u konsumenta `undefined`, a nie błąd kompilacji.
* **Mały zespół.** Konsumenci są znani i leżą w tym samym repozytorium.

## 2. Rozważane opcje

1. **Opcja A: wersja główna w ścieżce (`/api/v1/...`).**
   * Zalety: widoczna w logach, routingu i narzędziach; dwie wersje mogą działać obok siebie.
   * Wady: ten sam zasób ma dwa adresy w czasie migracji.

2. **Opcja B: wersja w nagłówku (np. `Accept`).**
   * Zalety: stałe adresy zasobów.
   * Wady: wersji nie widać w adresie, łatwo ją pominąć, trudniej testować ręcznie.

3. **Opcja C: bez wersji, zmiana dawcy i konsumentów w jednym commicie.**
   * Zalety: najmniej pracy; monorepo to umożliwia.
   * Wady: wymaga równoczesnego wdrożenia wszystkich usług; w trakcie wdrożenia żądania padają.

## 3. Decyzja

Wybieram **Opcję A**, ponieważ jawna wersja pozwala wdrażać usługi osobno, a jej koszt płacimy tylko przy zmianie łamiącej.

* **`/api/v1` zmienia się tylko zgodnie wstecz.** Rośnie wtedy `info.version` (np. 1.1.0).
* **Zmiana łamiąca to `/api/v2` obok `/api/v1`.** Dawca wystawia obie wersje, konsumenci przechodzą po kolei, a `v1` znika, gdy w repozytorium i w ruchu nie ma już jej konsumentów (*Expand → Migrate → Contract*).

| Zmiana | W żądaniu | W odpowiedzi |
| --- | --- | --- |
| Nowe pole opcjonalne | zgodna (najpierw wdraża dawca) | zgodna |
| Nowe pole lub nagłówek wymagany | łamie | zgodna |
| Usunięcie albo zmiana nazwy lub typu pola | łamie | łamie |
| Pole wymagane staje się opcjonalne lub może być `null` | zgodna | łamie |
| Nowa wartość `enum` | zgodna | zgodna tylko dzięki regule konsumenta poniżej |
| Ostrzejsza walidacja | łamie | zgodna |
| Luźniejsza walidacja (np. dłuższy tekst) | zgodna | łamie, jeśli wartość wraca w odpowiedzi |
| Nowy endpoint | zgodna | zgodna |
| Nowy kod HTTP błędu albo nowy `errorCode` | nie dotyczy | zgodna tylko dzięki regule konsumenta poniżej |
| Zmiana znaczenia, jednostki albo istniejącego kodu HTTP lub `errorCode` | łamie | łamie |

**Reguła konsumenta (*Tolerant Reader*).** Konsument ma własny typ odpowiedzi w `infrastructure`, czyta tylko potrzebne pola, ignoruje nieznane i obsługuje nieznaną wartość `enum` oraz nieznany kod błędu (4xx jako błąd żądania, 5xx jako awarię dawcy). Nie importuje typów dawcy.

## 4. Konsekwencje

### Korzyści (+):
* Dawca może dodać pole lub endpoint bez uzgadniania wdrożenia z konsumentami.
* Tabela pozwala ocenić każdą zmianę kontraktu w przeglądzie PR.

### Koszty i ryzyka do zaadresowania (-):
* Przy zmianie łamiącej dawca przez pewien czas utrzymuje i testuje dwie wersje.
* Zgodność kontraktu z poprzednią wersją ocenia na razie człowiek w przeglądzie. Gdy kontraktów przybędzie, porównanie można zautomatyzować (np. oasdiff).
* Endpointy usług `catalog` i `subscriptions` powstały przed tą decyzją i nie mają wersji. Dostaną `/api/v1` razem ze swoim kontraktem OpenAPI.
