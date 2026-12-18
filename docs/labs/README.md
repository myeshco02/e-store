# Raporty z laboratoriów

Projekt realizuje zadania dwóch kursów: „Zaawansowany ASP.NET Core” (ANC, kod w NestJS + TypeScript) i „Architektura Aplikacji” (AA, dokumentacja architektury). Kolumna „Stan” prowadzi do tagu `<kurs>-lab-NN`: repozytorium dokładnie w chwili oddania laba. Raport i kod pod tagiem są ze sobą zgodne; późniejsze zmiany są na `main`.

## Zaawansowany ASP.NET Core

Każdy raport pokazuje, jak wymagania zadania zostały spełnione w NestJS + TypeScript i gdzie to sprawdzić.

| Lab | Temat | Raport | Stan |
| --- | --- | --- | --- |
| 1 | Pierwsza usługa Web API | [lab-01.md](lab-01.md) | [`anc-lab-01`](https://github.com/myeshco02/e-store/tree/anc-lab-01) |
| 2 | Testy jednostkowe i TDD | [lab-02.md](lab-02.md) | [`anc-lab-02`](https://github.com/myeshco02/e-store/tree/anc-lab-02) |

## Architektura Aplikacji

Wynikiem laba AA jest artefakt w `docs/architecture/` (miejsca według [`docs/AGENTS.md`](../AGENTS.md)), więc osobnego raportu nie ma: wiersz tabeli prowadzi do artefaktu. Odstępstwa od materiałów trafiają pod tabelę (dokumenty w `docs/architecture/` nie odwołują się do labów), a decyzje architektoniczne do ADR. Wiersze dochodzą przy oddaniu laba.

| Lab | Temat | Artefakt | Stan |
| --- | --- | --- | --- |
| 1 | Event Storming: sprzedaż kawy | [event-storming.md](../architecture/event-storming.md) | [`aa-lab-01`](https://github.com/myeshco02/e-store/tree/aa-lab-01) |
| 2 | Agregaty, niezmienniki i maszyna stanów Subskrypcji | [aggregates-and-invariants.md](../architecture/aggregates-and-invariants.md), [stateDiagram-subscription.md](../architecture/stateDiagram-subscription.md) | [`aa-lab-02`](https://github.com/myeshco02/e-store/tree/aa-lab-02) |
| 3 | Poddomeny, mapa kontekstów i Anti-Corruption Layer | [context-map.md](../architecture/context-map.md), [ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md) | – |

Odstępstwa od materiałów:

- **Lab 1, narzędzie:** tablica w Claude (artefakt typu Whiteboard) zamiast MS Teams Whiteboard; materiały dopuszczają dowolną wirtualną tablicę (Miro, Mural, FigJam). Oddajemy eksport PNG i tekstową wersję tablicy z diagramami Mermaid, czytelną także dla agentów przeglądających repozytorium.
- **Lab 1, układ:** jak w przykładzie z materiałów (wiersze według rodzaju karteczek, kolumna to krok), z dwiema zmianami: wiersz „Decyzje” pod hot spotami, bo każdy hot spot ma rozstrzygnięcie, oraz warianty z własną komendą w osobnych kolumnach, żeby nie zgubić ich komend i agregatów.
- **Lab 2, kontrakt wzorca:** metoda wytwórcza Subskrypcji pokazana jako kontrakt w TypeScript zamiast C# ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)); `Money` w groszach zamiast `decimal` ([ADR-004](../adr/ADR-004-kwoty-pieniezne-w-groszach.md)), silnie typowane identyfikatory jako typy brandowane TypeScriptu zamiast osobnych typów opakowujących `Guid`.
- **Lab 2, podział plików:** niezmienniki, scenariusze Given–When–Then i wzorzec są w `aggregates-and-invariants.md`, a `stateDiagram-subscription.md` ma diagram z zakazami i odsyła do nich, żeby każda reguła była w jednym miejscu.
- **Lab 3, Katalog:** mapa obejmuje Katalog, choć nie było go na tablicy Event Storming (zarządzanie ofertą leżało poza zakresem sesji), bo Sprzedaż i Subskrypcje czytają ofertę, a usługa `catalog` istnieje w kodzie.
- **Lab 3, Anti-Corruption Layer:** sygnatura portu w TypeScript zamiast C#; trzy elementy (port, translator, adapter implementujący port) zamiast czterech klas z przykładu; odrzucenie karty wraca jako wynik `REJECTED`, a nie wyjątek, bo to spodziewany wynik biznesowy (wyjątkiem jest tylko awaria operatora).
- **Lab 3, mikroarchitektura:** zamiast tego samego szkieletu w każdym kontekście wariant według typu poddomeny, zapisany w [ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md); Sprzedaż (Supporting) ma bogaty model, bo ma prawdziwe niezmienniki.

## Budowa raportu (ANC)

Każdy plik `lab-NN.md` ma te same sekcje:

1. **Zakres:** polecenia z zadania, w skrócie.
2. **Realizacja:** każde wymaganie i kryterium odbioru (DoD) z odnośnikiem do pliku lub testu, który je spełnia.
3. **Odstępstwa od materiałów:** co zrealizowano inaczej niż w poleceniu lub przykładach .NET i dlaczego (odpowiednik narzędzia, inna nazwa, inny mechanizm, poprawka błędu w przykładzie, prostsze lub architektonicznie poprawniejsze rozwiązanie).
4. **Weryfikacja:** komendy i żądania HTTP, którymi można sprawdzić wynik.

Ogólne odpowiedniki narzędzi .NET → TypeScript: [ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md).
