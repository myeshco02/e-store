# Raporty z laboratoriów

Projekt realizuje zadania kursu „Zaawansowany ASP.NET Core” w NestJS + TypeScript. Każdy raport pokazuje, jak wymagania zadania zostały spełnione w tej technologii i gdzie to sprawdzić.

| Lab | Temat | Raport | Stan |
| --- | --- | --- | --- |
| 1 | Pierwsza usługa Web API | [lab-01.md](lab-01.md) | [`anc-lab-01`](https://github.com/myeshco02/e-store/tree/anc-lab-01) |
| 2 | Testy jednostkowe i TDD | [lab-02.md](lab-02.md) | [`anc-lab-02`](https://github.com/myeshco02/e-store/tree/anc-lab-02) |

Kolumna „Stan” prowadzi do tagu: repozytorium dokładnie w chwili oddania laba. Raport i kod pod tagiem są ze sobą zgodne; późniejsze zmiany są na `main`.

## Budowa raportu

Każdy plik `lab-NN.md` ma te same sekcje:

1. **Zakres:** polecenia z zadania, w skrócie.
2. **Realizacja:** każde wymaganie i kryterium odbioru (DoD) z odnośnikiem do pliku lub testu, który je spełnia.
3. **Odstępstwa od materiałów:** co zrealizowano inaczej niż w poleceniu lub przykładach .NET i dlaczego (odpowiednik narzędzia, inna nazwa, inny mechanizm, poprawka błędu w przykładzie, prostsze lub architektonicznie poprawniejsze rozwiązanie).
4. **Weryfikacja:** komendy i żądania HTTP, którymi można sprawdzić wynik.

Ogólne odpowiedniki narzędzi .NET → TypeScript: [ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md).
