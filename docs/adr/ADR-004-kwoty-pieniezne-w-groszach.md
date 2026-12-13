# ADR-004: Kwoty pieniężne jako liczby całkowite w groszach

* **Status:** Accepted
* **Data:** 2026-12-04
* **Autorzy:** Mieszko
* **Kontekst projektu:** e-store, value object `Money` we wszystkich usługach

## 1. Kontekst i problem

System operuje kwotami w cenach produktów, sumach zamówień, płatnościach i fakturach (z VAT). Materiały kursu używają typu `decimal` z C#, który liczy dziesiętnie bez błędów zaokrągleń. TypeScript go nie ma: `number` to liczba zmiennoprzecinkowa binarna, w której `0.1 + 0.2 !== 0.3`. Trzeba wybrać reprezentację kwot wewnątrz value objectu `Money`.

Siły:

* **Dokładność.** Sumy zamówień i faktur muszą się zgadzać co do grosza.
* **Rodzaj operacji.** Dziś: dodawanie, odejmowanie, porównywanie i mnożenie przez liczbę sztuk. Później: procenty (VAT 23/8/5/0%, rabaty procentowe), czyli mnożenie przez ułamek i zaokrąglanie.
* **Czysta domena.** Warstwa `domain` nie ma zależności zewnętrznych, a testy architektury mają to pilnować ([services/AGENTS.md](../../services/AGENTS.md)).
* **Persystencja.** Prisma zwraca kolumny `Decimal` jako obiekty `Prisma.Decimal`, czyli decimal.js ([ADR-002](ADR-002-prisma-z-osobnym-modelem-persystencji.md)).
* **Jedna waluta (PLN)** z dwoma miejscami po przecinku.

## 2. Rozważane opcje

1. **Opcja A: liczba całkowita w groszach (`number`).** `Money` trzyma `minorUnits`, np. 129,99 zł = `12999`.
   * Zalety: dokładne dodawanie, odejmowanie, porównanie i mnożenie przez liczbę całkowitą; zero zależności; prymityw łatwy do serializacji. Zakres bezpiecznych liczb całkowitych (2^53 groszy, ok. 90 bilionów zł) wielokrotnie przekracza potrzeby.
   * Wady: procenty i dzielenie dają ułamki groszy, więc zaokrąglanie trzeba zaprogramować samemu i jawnie (stawka jako liczba całkowita w punktach bazowych, np. 23% = 2300, potem `minorUnits * 2300 / 10000` i zaokrąglenie). Podział kwoty na części (np. 100 zł na 3 raty) wymaga algorytmu rozdziału reszty. Waluty z inną liczbą miejsc po przecinku wymagałyby zmiany modelu.

2. **Opcja B: decimal.js wewnątrz `Money`.**
   * Zalety: arytmetyka dziesiętna o dowolnej precyzji i wbudowane tryby zaokrągleń (np. `ROUND_HALF_UP`), więc procenty, przeliczenia walut i ceny z więcej niż 2 miejscami po przecinku są proste. Ten sam typ co `Prisma.Decimal`, bez konwersji w mapperze.
   * Wady: zewnętrzna paczka w `domain` (wyjątek od reguły czystej domeny i od testu architektury); obiekty zamiast prymitywów (porównanie przez `.equals()`, serializacja do stringa); łatwo przypadkiem pomieszać z `number`.

3. **Opcja C: `bigint` w groszach.**
   * Zalety: jak A, bez górnego limitu zakresu.
   * Wady: `bigint` nie jest serializowany przez `JSON.stringify`, nie miesza się z `number`; zakres `number` i tak wystarcza z ogromnym zapasem.

### Kiedy który wariant

| Sytuacja | Lepszy wybór |
| --- | --- |
| Ceny, sumy, mnożenie przez ilość sztuk; jedna waluta z 2 miejscami | A: grosze |
| Pojedyncze procenty (VAT, rabat) z jedną, jawnie określoną regułą zaokrąglenia | A, z operacją procentową w `Money` |
| Długie łańcuchy obliczeń na ułamkach (odsetki, przeliczenia walut, proporcje), gdzie zaokrągla się raz na końcu | B: decimal.js |
| Ceny jednostkowe z więcej niż 2 miejscami (paliwo, ceny za gram) | B albo A z inną skalą (np. tysięczne grosza) |
| Wiele walut o różnej liczbie miejsc po przecinku | B albo A ze skalą zależną od waluty |

Niezależnie od wariantu o poprawności decyduje **reguła zaokrąglania**: kiedy zaokrąglamy (na pozycji czy na sumie dokumentu) i jakim trybem. Biblioteka jej nie ustali; musi to zrobić model domeny.

## 3. Decyzja

Wybieram **Opcję A**, ponieważ obecne i przewidywane operacje (ceny, sumy, VAT i rabaty jako pojedyncze procenty) da się wykonać dokładnie na liczbach całkowitych, a domena zostaje bez zależności zewnętrznych.

Zasady:

* Kwoty istnieją w kodzie wyłącznie jako `Money`; surowe `minorUnits` nie wychodzą poza mapowanie (API, baza danych).
* Operacje procentowe, gdy będą potrzebne, trafiają do `Money` jako metody ze stawką w punktach bazowych i jawnym trybem zaokrąglenia; reguła zaokrąglenia jest opisana przy agregacie, który jej używa (np. faktura).
* W API kwota to string dziesiętny (`"129.99"`), nie liczba JSON, żeby klient nie wprowadził błędów zmiennoprzecinkowych.
* Kolumny bazy mogą pozostać `DECIMAL(10,2)`; mapper Prismy przelicza `Prisma.Decimal` ↔ grosze.

## 4. Konsekwencje

### Korzyści (+):
* Dodawanie, porównywanie i sumowanie pozycji są dokładne bez żadnej biblioteki.
* `domain` pozostaje bez zależności zewnętrznych, więc reguła testu architektury nie ma wyjątków.
* `Money` hermetyzuje reprezentację: zmiana na decimal.js w przyszłości dotyczy jednej klasy i mapperów, nie reszty kodu.

### Koszty i ryzyka do zaadresowania (-):
* Każda nowa operacja na ułamkach (procenty, podział kwoty) wymaga własnej implementacji z testami przypadków brzegowych zaokrągleń.
* Ryzyko pomyłki jednostek (złote vs grosze) na granicach systemu; ograniczają je nazwy (`minorUnits`, `fromDecimalString`) i to, że poza mapowaniem kwoty są tylko obiektami `Money`.
* Jeśli pojawią się wielowalutowość, przeliczenia kursowe albo ceny z więcej niż 2 miejscami po przecinku, decyzję trzeba zrewidować nowym ADR (zastąpienie tego).
