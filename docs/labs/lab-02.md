# Lab 2: Testy jednostkowe i TDD

Walidacja numeru karty płatniczej i rozpoznawanie wydawcy, zbudowane w cyklu TDD: [`CreditCardService`](../../services/payments/src/application/credit-card.service.ts) w usłudze `payments` i jego testy [`credit-card.service.spec.ts`](../../services/payments/src/application/credit-card.service.spec.ts).

Materiały kursu podają gotowy kod C# (`ValidateCard`, `GetCardType`). Zgodnie z poleceniem kod został najpierw przeniesiony do TypeScriptu linia po linii, a dopiero testy wskazały, co w nim poprawić. Cały przebieg widać w historii commitów (sekcja [Przebieg TDD](#przebieg-tdd-w-historii-commitów)).

## 1. Zakres

User story: klient podaje numer karty, system sprawdza jego poprawność i rozpoznaje wydawcę. Kryteria akceptacyjne:

- numer ma od 13 do 19 cyfr (ISO/IEC 7812),
- dozwolone są separatory: spacje i myślniki,
- suma kontrolna jest sprawdzana algorytmem Luhna,
- wydawca (m.in. Visa, MasterCard, American Express) jest rozpoznawany po prefiksie IIN/BIN i długości.

Polecenia:

1. Wydzielić bibliotekę `Application` i osobny projekt testowy.
2. W TDD napisać testy `ValidateCard` (poprawne numery, zła suma kontrolna, niedozwolona długość, litery, pusty ciąg, separatory).
3. Co najmniej jeden test parametryzowany.
4. Zaimplementować `ValidateCard`.
5. Napisać testy `GetCardType`.
6. Zaimplementować `GetCardType`.

## 2. Realizacja

| Wymaganie | Realizacja |
| --- | --- |
| Biblioteka `Application` | [`services/payments/src/application/`](../../services/payments/src/application/), klasa `CreditCardService` |
| Projekt testowy | testy w plikach `*.spec.ts` obok kodu, wyłączone z builda (`tsconfig.build.json`); Vitest jest zależnością deweloperską (szczegóły w [Odstępstwach](#3-odstępstwa-od-materiałów)) |
| Testy `validateCard` przed kodem | commit `2e370d0` (23 testy, wszystkie czerwone) |
| Test parametryzowany | `it.each` (odpowiednik `[Theory]` + `[InlineData]`): numery testowe z materiałów, granice długości 12/13/19/20, puste wejście, same separatory |
| Implementacja `validateCard` | commity `a4d6f39` (port 1:1) i `920da39` (poprawka) |
| Testy `getCardType` | commit `33a37f1` (26 testów, wszystkie czerwone) |
| Implementacja `getCardType` | commity `1d026d5` (port 1:1), `8b0ce55` i `741e5fa` (poprawki) |

### Kryteria odbioru (DoD)

| Kryterium | Stan | Dowód |
| --- | --- | --- |
| Wyodrębniona biblioteka `Application` i projekt testowy | spełnione (odpowiednikiem) | osobny pakiet `@e-store/payments`; testy poza buildem produkcyjnym |
| Wszystkie testy przechodzą | spełnione | `pnpm test`: 50 testów, 0 błędów |
| Nazwy `Metoda_Scenariusz_OczekiwanyRezultat` | spełnione | np. `validateCard_numberWithDashes_returnsTrue`, `getCardType_discoverPrefixes_…_returns_Discover` |
| Struktura AAA | spełnione | każdy test: przygotowanie danych, jedno wywołanie, asercja, oddzielone pustą linią |
| Testy zwykłe i parametryzowane | spełnione | `it` (odpowiednik `[Fact]`) i `it.each` (odpowiednik `[Theory]`) |
| Pokrycie kryteriów (separatory, granice 13..19) | spełnione | testy `numberWithSpaces`, `numberWithDashes`, `luhnValidNumberWith12/13/19/20Digits` |

### Porównanie: kod z materiałów a testy

#### `ValidateCard`: 6 z 23 testów nie przeszło po porcie 1:1

| Test | Kod z materiałów | Oczekiwane | Przyczyna |
| --- | --- | --- | --- |
| `luhnValidNumberWith12Digits` (`500000000009`) | `true` | `false` | brak sprawdzenia długości 13–19 |
| `luhnValidNumberWith20Digits` (`40000000000000000002`) | `true` | `false` | jw. |
| `onlySeparators` (`"-"`, `"- -"`, `"----"`) | `true` | `false` | po usunięciu separatorów zostaje pusty ciąg: `All(char.IsDigit)` na pustym ciągu daje `true`, a suma Luhna z zera cyfr wynosi 0, więc numer „przechodzi” |
| `nonAsciiDigits` (cyfry pełnej szerokości) | `true` | `false` | `char.IsDigit` akceptuje każdą cyfrę Unicode, ale `cardNumber[i] - '0'` daje dla niej liczbę rzędu 65 000, więc suma kontrolna liczy się z przypadkowych wartości |

**Poprawka** (`920da39`): jedno sprawdzenie po usunięciu separatorów, `/^[0-9]{13,19}$/`, zastępuje `IsNullOrWhiteSpace` i `IsDigit`. Zamyka wszystkie trzy luki naraz. Sama pętla Luhna była poprawna i została bez zmian.

#### `GetCardType`: 4 z 49 testów nie przeszło po porcie 1:1

| Test | Kod z materiałów | Oczekiwane | Przyczyna |
| --- | --- | --- | --- |
| MasterCard `2221000000000009` | `Unknown` | `MasterCard` | w gałęzi serii 2 każda alternatywa po wiodącej „2” ma 3 albo 4 cyfry, a potem `\d{10}`; wyrażenie pasuje do 14 lub 15 cyfr, nigdy do wymaganych 16, więc żadna karta z zakresu 2221–2720 nie jest rozpoznawana |
| MasterCard `2223003122003222` | `Unknown` | `MasterCard` | jw. |
| MasterCard `2720000000000005` | `Unknown` | `MasterCard` | jw. |
| Discover `6221300000000004` | `Maestro` | `Discover` | `622(1[2-9][6-9]…)` dopuszcza tylko końcówki 6–9, więc wypadają m.in. 622130–622135 z zakresu 622126–622925; numer trafia dalej do reguły Maestro (`6\d…`) |

**Poprawka** (`8b0ce55`):

- MasterCard: każda alternatywa ma własną liczbę cyfr, `2(22[1-9]\d{12}|2[3-9]\d{13}|[3-6]\d{14}|7[01]\d{13}|720\d{12})`.
- Discover: `622(1(2[6-9]|[3-9]\d)|…)` obejmuje cały zakres 622126–622199.

#### Luka znaleziona po zazielenieniu testów

| Test | Kod z materiałów | Oczekiwane | Przyczyna |
| --- | --- | --- | --- |
| `asciiPrefixFollowedByNonAsciiDigits` (`"4"` + cyfry pełnej szerokości) | `Visa` | `Unknown` | w .NET `\d` dopasowuje każdą cyfrę Unicode (w porcie zapisane jako `\p{Nd}`); wiodąca ASCII „4” wystarcza, żeby reszta przeszła |

Ten przypadek nie był w pierwszym zestawie testów: numer złożony wyłącznie z cyfr pełnej szerokości przechodził, bo wymóg ASCII „4” na początku go odrzucał. Test dopisano osobno (`3aee9d2`, czerwony), a poprawka (`741e5fa`) zastąpiła `\p{Nd}` przez `[0-9]`, zgodnie z `validateCard`.

#### Testy, które kod z materiałów przechodził od razu

Numery testowe z tabeli w materiałach, separatory, zła suma kontrolna, litery, pusty ciąg, granice 13 i 19 cyfr, Visa 13/19 cyfr, American Express, JCB, Diners Club, Maestro, Discover poza wadliwym podzakresem, granica 2721 (poza zakresem MasterCard) i nierozpoznane numery. Te testy zabezpieczają poprawki przed regresją.

### Przebieg TDD w historii commitów

| Commit | Krok | Wynik testów |
| --- | --- | --- |
| `2e370d0` | Red: testy `validateCard`, zaślepka rzucająca wyjątek | 0 / 23 |
| `a4d6f39` | port 1:1 `ValidateCard` z materiałów | 17 / 23 |
| `920da39` | Green: poprawka `validateCard` | 23 / 23 |
| `33a37f1` | Red: testy `getCardType` | 23 / 49 |
| `1d026d5` | port 1:1 `GetCardType` z materiałów | 45 / 49 |
| `8b0ce55` | Green: poprawka MasterCard i Discover | 49 / 49 |
| `3aee9d2` | Red: test mieszanych cyfr | 49 / 50 |
| `741e5fa` | Green: tylko cyfry ASCII | 50 / 50 |
| `d359ccb` | Refactor: wspólne usuwanie separatorów, tabela wystawców, typ `CardType` | 50 / 50 |

Każdy commit opisuje w treści, które testy padają i dlaczego: `git log --format='%h %s%n%n%b' -- services/payments`.

## 3. Odstępstwa od materiałów

| W materiałach (.NET) | W projekcie | Powód |
| --- | --- | --- |
| Projekty `EShop.Application` i `EShop.Application.Tests` | pakiet `@e-store/payments`, testy `*.spec.ts` obok kodu | W TypeScripcie osobny projekt testowy nie jest potrzebny do celu, któremu służy w .NET (biblioteki testowe poza paczką produkcyjną): `tsconfig.build.json` wyklucza `*.spec.ts`, a Vitest jest zależnością deweloperską. Pakiet nosi nazwę bounded contextu płatności, do którego należy walidacja karty ([ADR-003](../adr/ADR-003-monorepo-usluga-na-bounded-context.md)). Warstwa HTTP tej usługi powstanie później. |
| xUnit `[Fact]`, `[Theory]` + `[InlineData]` | Vitest `it`, `it.each` | Odpowiednik ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)) |
| `dotnet test` | `pnpm test` | jw. |
| Nazwy `ValidateCard_…_ReturnsTrue` (PascalCase) | `validateCard_…_returnsTrue` | Metody w TypeScripcie są w camelCase; struktura trójczłonowa bez zmian |
| Komentarze `// Arrange`, `// Act`, `// Assert` | sekcje oddzielone pustą linią | Każdy test ma po jednej linii na sekcję, więc komentarze nic by nie dodały |
| `GetCardType` zwraca `string` | zwraca typ `CardType` (unia nazw wydawców) | Kompilator pilnuje, że wynik to jedna ze znanych nazw |
| Obsługa `null` (`IsNullOrWhiteSpace`) | brak | Parametr ma typ `string`; `null` odrzuca kompilator w trybie `strict` |

## 4. Weryfikacja

```bash
pnpm install
pnpm --filter @e-store/payments test    # 50 testów
```

Odtworzenie wyniku kodu z materiałów (port 1:1) na jego commicie:

```bash
git switch --detach a4d6f39 && pnpm --filter @e-store/payments test   # ValidateCard: 6 czerwonych
git switch --detach 1d026d5 && pnpm --filter @e-store/payments test   # GetCardType: 4 czerwone
git switch -
```
