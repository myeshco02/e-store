# Raporty z laboratoriów

Projekt realizuje zadania dwóch kursów: „Zaawansowany ASP.NET Core” (ANC, kod w NestJS + TypeScript) i „Architektura Aplikacji” (AA, dokumentacja architektury). Kolumna „Stan” prowadzi do tagu `<kurs>-lab-NN`: repozytorium dokładnie w chwili oddania laba. Raport i kod pod tagiem są ze sobą zgodne; późniejsze zmiany są na `main`.

## Zaawansowany ASP.NET Core

Każdy raport pokazuje, jak wymagania zadania zostały spełnione w NestJS + TypeScript i gdzie to sprawdzić.

| Lab | Temat | Raport | Stan |
| --- | --- | --- | --- |
| 1 | Pierwsza usługa Web API | [lab-01.md](lab-01.md) | [`anc-lab-01`](https://github.com/myeshco02/e-store/tree/anc-lab-01) |
| 2 | Testy jednostkowe i TDD | [lab-02.md](lab-02.md) | [`anc-lab-02`](https://github.com/myeshco02/e-store/tree/anc-lab-02) |
| 3 | Od tablicy Event Storming do pierwszej usługi w TDD | [lab-03.md](lab-03.md) | [`anc-lab-03`](https://github.com/myeshco02/e-store/tree/anc-lab-03) |
| 4 | Persystencja, repozytorium i dane startowe | [lab-04.md](lab-04.md) | [`anc-lab-04`](https://github.com/myeshco02/e-store/tree/anc-lab-04) |

## Architektura Aplikacji

Wynikiem laba AA są dokumenty w `docs/architecture/`, `docs/contracts/` i `docs/adr/` (miejsca według [`docs/AGENTS.md`](../AGENTS.md)), więc osobnego raportu nie ma: wiersz tabeli prowadzi do nich. Odstępstwa od materiałów trafiają pod tabelę (dokumenty w `docs/architecture/` nie odwołują się do labów), a decyzje architektoniczne do ADR. Wiersze dochodzą przy oddaniu laba.

| Lab | Temat | Artefakt | Stan |
| --- | --- | --- | --- |
| 1 | Event Storming: sprzedaż kawy | [event-storming.md](../architecture/event-storming.md) | [`aa-lab-01`](https://github.com/myeshco02/e-store/tree/aa-lab-01) |
| 2 | Agregaty, niezmienniki i maszyna stanów Subskrypcji | [aggregates-and-invariants.md](../architecture/aggregates-and-invariants.md), [stateDiagram-subscription.md](../architecture/stateDiagram-subscription.md) | [`aa-lab-02`](https://github.com/myeshco02/e-store/tree/aa-lab-02) |
| 3 | Poddomeny, mapa kontekstów i Anti-Corruption Layer | [context-map.md](../architecture/context-map.md), [ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md) | [`aa-lab-03`](https://github.com/myeshco02/e-store/tree/aa-lab-03) |
| 4 | Funkcje przystosowania, kontrakt OpenAPI i wersjonowanie | [fitness-functions.md](../architecture/fitness-functions.md), [openapi-payments.yaml](../contracts/openapi-payments.yaml), [ADR-006](../adr/ADR-006-wersjonowanie-api.md) | [`aa-lab-04`](https://github.com/myeshco02/e-store/tree/aa-lab-04) |

Odstępstwa od materiałów:

- **Lab 1, narzędzie:** tablica w Claude (artefakt typu Whiteboard) zamiast MS Teams Whiteboard; materiały dopuszczają dowolną wirtualną tablicę (Miro, Mural, FigJam). Oddajemy eksport PNG i tekstową wersję tablicy z diagramami Mermaid, czytelną także dla agentów przeglądających repozytorium.
- **Lab 1, układ:** jak w przykładzie z materiałów (wiersze według rodzaju karteczek, kolumna to krok), z dwiema zmianami: wiersz „Decyzje” pod hot spotami, bo każdy hot spot ma rozstrzygnięcie, oraz warianty z własną komendą w osobnych kolumnach, żeby nie zgubić ich komend i agregatów.
- **Lab 2, kontrakt wzorca:** metoda wytwórcza Subskrypcji pokazana jako kontrakt w TypeScript zamiast C# ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)); `Money` w groszach zamiast `decimal` ([ADR-004](../adr/ADR-004-kwoty-pieniezne-w-groszach.md)), silnie typowane identyfikatory jako typy brandowane TypeScriptu zamiast osobnych typów opakowujących `Guid`.
- **Lab 2, podział plików:** niezmienniki, scenariusze Given–When–Then i wzorzec są w `aggregates-and-invariants.md`, a `stateDiagram-subscription.md` ma diagram z zakazami i odsyła do nich, żeby każda reguła była w jednym miejscu.
- **Lab 3, Katalog:** mapa obejmuje Katalog spoza tablicy Event Storming (uzasadnienie w [context-map.md](../architecture/context-map.md#konteksty-i-ich-klasyfikacja)).
- **Lab 3, Anti-Corruption Layer:** sygnatura portu w TypeScript zamiast C#; trzy elementy (port, translator, adapter) zamiast czterech klas z przykładu; odrzucenie karty to wynik `REJECTED`, nie wyjątek ([context-map.md](../architecture/context-map.md#anti-corruption-layer-płatności-i-operator-płatności)).
- **Lab 3, mikroarchitektura:** wariant według złożoności kontekstu, a nie ten sam szkielet wszędzie; Sprzedaż, Magazyn (Supporting) i Płatności (Generic) mają bogaty model, bo mają niezmienniki lub cykl życia ([ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md)).
- **Lab 4, kody błędów:** operacja deklaruje tylko kody, które może zwrócić. Komplet 400, 404, 409, 422 i 503 ma `payOrder`; `getPayment` ma 400 i 404, a `getCardMandate` 400, 404 i 503. Odczyt niczego nie zmienia, więc 409 i 422 byłyby w kontrakcie obietnicą bez pokrycia. Każda operacja ma też 500, spoza listy z polecenia, na błąd, którego nie należy ponawiać.
- **Lab 4, znaczenie 409 i 422:** we wzorze z materiałów 409 to klucz użyty z inną treścią, a 422 zamówienie już opłacone. U nas 422 to klucz z inną treścią (ponowienie nigdy się nie uda), a 409 konflikt ze stanem po stronie serwera: żądanie w toku albo istniejąca płatność.
- **Lab 4, `internal sealed` i `public set`:** TypeScript ich nie ma. Zastępują je reguły o imporcie (klasę importuje tylko moduł usługi), o dziedziczeniu i o polach `readonly`. NetArchTest zastępują dependency-cruiser i ts-morph ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)).
- **Lab 4, kontrakt:** kwota to string dziesiętny, nie liczba ([ADR-004](../adr/ADR-004-kwoty-pieniezne-w-groszach.md)), a `errorCode` ma format `snake_case` bez prefiksu usługi, jak kody `DomainException`.
- **Lab 4, katalog strażników:** dodatkowa kolumna „Stan” odróżnia reguły działające od zaplanowanych, a `FF-08` pilnuje wyjątków domenowych. Czas i błędy z `FF-07` mierzymy na żądanie, nie w sposób ciągły, bo system nie ma jeszcze telemetrii, a pomiar na współdzielonej maszynie CI jest niestabilny.

## Budowa raportu (ANC)

Każdy plik `lab-NN.md` ma te same sekcje:

1. **Zakres:** polecenia z zadania, w skrócie.
2. **Realizacja:** każde wymaganie i kryterium odbioru (DoD) z odnośnikiem do pliku lub testu, który je spełnia.
3. **Odstępstwa od materiałów:** co zrealizowano inaczej niż w poleceniu lub przykładach .NET i dlaczego (odpowiednik narzędzia, inna nazwa, inny mechanizm, poprawka błędu w przykładzie, prostsze lub architektonicznie poprawniejsze rozwiązanie).
4. **Weryfikacja:** komendy i żądania HTTP, którymi można sprawdzić wynik.

Ogólne odpowiedniki narzędzi .NET → TypeScript: [ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md).
