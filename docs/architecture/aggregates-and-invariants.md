# Agregaty i niezmienniki

Obiekty wartości, identyfikatory, niezmienniki i scenariusze Given–When–Then dla Subskrypcji i Stanu kawy. Maszyna stanów Subskrypcji jest w [`stateDiagram-subscription.md`](stateDiagram-subscription.md), pojęcia w [słowniku](event-storming.md#słownik-języka-wszechobecnego).

## Obiekty wartości

Każdy jest niemutowalny: pola tylko do odczytu, fabryka odrzuca złe dane, a operacja zwraca nową instancję.

| Obiekt wartości | Pojęcie | Atrybuty | Odrzucane przy tworzeniu | Operacja zwracająca nową instancję |
| --- | --- | --- | --- | --- |
| `Money` | Kwota | `minorUnits: number` (grosze) | liczba niecałkowita lub ujemna, kwota powyżej 99 999 999,99 zł | `multiply(factor: number): Money`: cena pakietu razy liczba pakietów w zamówieniu z subskrypcji |
| `BoxCount` | Liczba pakietów | `value: number` | 0, liczba ujemna lub niecałkowita | `add(other: BoxCount): BoxCount`: suma pakietów w turze wysyłek |
| `BagCount` | Liczba paczek kawy | `value: number` | liczba ujemna lub niecałkowita | `subtract(other: BagCount): BagCount`: dostępne paczki partii, czyli mamy minus zarezerwowane; ujemny wynik jest odrzucany |
| `SubscriptionCycle` | Cykl miesięczny | `year: number`, `month: number` | miesiąc spoza 1–12, rok niecałkowity | `plus(months: number): SubscriptionCycle`: cykl terminu wznowienia |

- `Money` już jest w kodzie ([ADR-004](../adr/ADR-004-kwoty-pieniezne-w-groszach.md)); dochodzi `multiply`, który odrzuca czynnik niecałkowity lub ujemny.
- Proste typy bez operacji: `ShippingAddress` (odbiorca, ulica, kod pocztowy `NN-NNN`, miasto; odrzuca puste pole i zły kod), `BoxType` (`ESPRESSO`, `FILTER`), `PauseReason` (`CUSTOMER`, `PAYMENT_FAILURE`), `ShippingRoundNumber` (1–4), `BoxCountLimit` (co najmniej 1).

## Silnie typowane identyfikatory

Typy brandowane jak w [`ids.ts`](../../services/catalog/src/domain/ids.ts); nowe identyfikatory na `string` (UUID). Kompilator nie pozwoli podać `CustomerId` tam, gdzie oczekiwany jest `SubscriptionId`.

- Subskrypcje: `SubscriptionId`, `ShippingRoundId`
- Katalog: `CoffeeId` (Kawa; w obecnym kodzie katalogu `ProductId`)
- Sprzedaż: `CartId`, `OrderId`
- Płatności: `CardMandateId`, `PaymentId`
- Magazyn: `StockItemId`, `BatchId` (tylko wewnątrz Stanu kawy)
- Wysyłka: `ShipmentId`
- Dokumenty sprzedaży: `SalesDocumentId`
- Klient: `CustomerId`; konto klienta jest poza zakresem tablicy, a konteksty trzymają ten identyfikator tylko jako odwołanie

## Niezmienniki biznesowe

Naruszenie to wyjątek dziedziczący po `DomainException`, z kodem w `snake_case` jak istniejący `invalid_money_amount`.

| ID | Agregat | Reguła biznesowa | Wyjątek | Kod |
| --- | --- | --- | --- | --- |
| INV-01 | Subskrypcja | Liczba pakietów od 1 do limitu ustawionego przez firmę (domyślnie 10), sprawdzana przy zakładaniu i zmianie. Limit dotyczy jednej subskrypcji; chroni przed pomyłką, większe zamówienia to B2B. | `BoxCountLimitExceededException` | `box_count_limit_exceeded` |
| INV-02 | Subskrypcja | Operacja musi być dozwolona w bieżącym stanie (zakazy w [maszynie stanów](stateDiagram-subscription.md)). W realizacji decyzja klienta jest możliwa tylko jako plan. | `OperationNotAllowedInStateException` | `operation_not_allowed_in_state` |
| INV-03 | Subskrypcja | Najwyżej jedna realizacja w cyklu miesięcznym: realizacji nie rozpoczyna się w cyklu, w którym przesyłkę już nadano. | `CycleAlreadyShippedException` | `cycle_already_shipped` |
| INV-04 | Subskrypcja | Wznowienie po wstrzymaniu z braku płatności wymaga działającej karty klienta. | `WorkingCardRequiredException` | `working_card_required` |
| INV-05 | Stan kawy | Do pakietu nie rezerwujemy partii starszej niż maksymalny wiek ustawiony przez firmę (domyślnie 21 dni). 14 dni to cel świeżości, nie granica. | `BatchTooOldException` | `batch_too_old` |
| INV-06 | Stan kawy | Rezerwacja nie przekracza dostępnych paczek kawy w partii. | `InsufficientStockException` | `insufficient_stock` |

- **Partia** to encja wewnątrz agregatu Stan kawy (jeden agregat na kawę w danym opakowaniu), więc INV-05 i INV-06 pilnuje jedna transakcja. Wyczerpana partia wypada z agregatu.
- **Kształt modelu** pilnuje reguł bez wyjątku: rodzaj pakietu i turę przyjmuje tylko `Subscription.start`, plan jest najwyżej jeden (nowy zastępuje stary), a Podpięta karta to jeden agregat na klienta.
- **INV-04 a karta:** Subskrypcja nie widzi karty z Płatności. Warstwa aplikacji pyta przez port i przekazuje wynik do `resume`; sprawdza go agregat, bo tylko on zna przyczynę wstrzymania. Kartę przy zakładaniu sprawdza warstwa aplikacji.
- **Walidacja, nie niezmiennik:** numer tury spoza 1–4, nieznany rodzaj pakietu, pusty adres.

## Scenariusze Given–When–Then

Cztery scenariusze brzegowe Subskrypcji, każdy jako przyszły test jednostkowy agregatu. When to zawsze komenda.

| ID | Rodzaj | Given | When | Then |
| --- | --- | --- | --- | --- |
| GWT-01 | pozytywny | Subskrypcja z 2. tury jest W realizacji z pakietami marcowymi; klient zaplanował wstrzymanie. | Zakończ realizację (po „Nadano przesyłkę”). | Stan Wstrzymana, przyczyna: klient. Ostatnia realizacja: marzec; termin wznowienia: zamknięcie zmian przed 2. turą lipca. Zdarzenie „Wstrzymano subskrypcję”. |
| GWT-02 | pozytywny | Subskrypcja jest Wstrzymana z powodu braku płatności, przed terminem wznowienia. Płatności potwierdzają działającą kartę. | Wznów subskrypcję. | Stan Aktywna, bez przyczyny wstrzymania i terminu wznowienia. Zdarzenie „Wznowiono subskrypcję”. |
| GWT-03 | negatywny | Godzinę temu zamknięto zmiany w turze subskrypcji, więc jest W realizacji. | Wstrzymaj subskrypcję. | `OperationNotAllowedInStateException` (INV-02). Stan bez zmian, brak zdarzenia. Dozwolone jest „Zaplanuj wstrzymanie”. |
| GWT-04 | negatywny | Subskrypcja jest Aktywna z 2 pakietami; limit firmy to 10. | Zmień liczbę pakietów na 11. | `BoxCountLimitExceededException` (INV-01). Liczba pakietów nadal 2, brak zdarzenia. |

## Wzorzec projektowy: metoda wytwórcza (Factory Method)

Konstruktor Subskrypcji jest prywatny, więc powstaje ona tylko na dwa sposoby, a nazwa każdego mówi, po co.

```typescript
export class Subscription {
  private constructor(/* stan agregatu */) {}

  // Załóż subskrypcję: sprawdza INV-01, ustawia stan Aktywna,
  // zapisuje zdarzenie „Założono subskrypcję”.
  static start(input: {
    id: SubscriptionId;
    customerId: CustomerId;
    boxType: BoxType;
    boxCount: BoxCount;
    boxCountLimit: BoxCountLimit;
    shippingRound: ShippingRoundNumber;
    address: ShippingAddress;
  }): Subscription;

  // Odtworzenie przez repozytorium: bez sprawdzania reguł i bez zdarzeń.
  static restore(snapshot: SubscriptionSnapshot): Subscription;
}
```

- Nie powstanie subskrypcja bez rodzaju pakietu, tury czy adresu. Założenie i odtworzenie z bazy to różne operacje: tylko `start` sprawdza reguły i zapisuje zdarzenie.
- Stan to enum z tabelą przejść w agregacie, a nie wzorzec State: cztery stany nie uzasadniają klasy na każdy stan.
