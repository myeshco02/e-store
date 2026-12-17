# Maszyna stanów: Subskrypcja

Cykl życia agregatu Subskrypcja z kontekstu Subskrypcje. Niezmienniki, wyjątki i scenariusze Given–When–Then są w [`aggregates-and-invariants.md`](aggregates-and-invariants.md), pojęcia w [słowniku](event-storming.md#słownik-języka-wszechobecnego).

Subskrypcja to umowa na comiesięczne pakiety jednego rodzaju (espresso albo przelew), wysyłane w turze wybranej przy zakładaniu. Rodzaju pakietu i tury nie da się zmienić, liczbę pakietów tak. Trzy dni przed datą wysyłki zamykają się zmiany w turze: od tej chwili do nadania przesyłki subskrypcja jest W realizacji, a decyzja klienta to tylko plan na czas po nadaniu. Plan jest najwyżej jeden; nowy zastępuje poprzedni.

```mermaid
stateDiagram-v2
    state "Aktywna" as Aktywna
    state "W realizacji" as WRealizacji
    state "Wstrzymana" as Wstrzymana
    state "Zakończona" as Zakonczona

    [*] --> Aktywna : Załóż subskrypcję [klient ma podpiętą kartę]
    Aktywna --> Aktywna : Zmień liczbę pakietów [do limitu]
    Aktywna --> WRealizacji : Rozpocznij realizację [cykl bez nadanej przesyłki]
    Aktywna --> Wstrzymana : Wstrzymaj subskrypcję
    Aktywna --> Zakonczona : Zrezygnuj z subskrypcji
    WRealizacji --> WRealizacji : Zaplanuj zmianę liczby pakietów, wstrzymanie albo rezygnację, Cofnij zaplanowaną zmianę
    WRealizacji --> Aktywna : Zakończ realizację [brak planu albo plan liczby pakietów]
    WRealizacji --> Wstrzymana : Zakończ realizację [plan wstrzymania]
    WRealizacji --> Zakonczona : Zakończ realizację [plan rezygnacji]
    WRealizacji --> Wstrzymana : Odnotuj brak płatności [brak planu rezygnacji]
    WRealizacji --> Zakonczona : Odnotuj brak płatności [plan rezygnacji]
    Wstrzymana --> Aktywna : Wznów subskrypcję [działająca karta, gdy przyczyną był brak płatności]
    Wstrzymana --> Zakonczona : Zrezygnuj z subskrypcji
    Wstrzymana --> Zakonczona : Zakończ po terminie wznowienia [cykl terminu wznowienia]
    Zakonczona --> [*]

    note right of Aktywna
        Zakazane: planowanie zmian
        i Cofnij zaplanowaną zmianę
        (zmiana działa od razu).
    end note

    note right of WRealizacji
        Zakazane: Zmień liczbę pakietów,
        Wstrzymaj subskrypcję, Zrezygnuj z subskrypcji
        (pakiety tego cyklu idą w całości; zostaje plan).
    end note

    note left of Wstrzymana
        Zakazane: Zmień liczbę pakietów,
        Wstrzymaj subskrypcję i planowanie.
        Najwyżej 3 cykle bez realizacji.
    end note

    note right of Zakonczona
        Zakazane: każda operacja.
    end note
```

- **Komendy systemu** wydają polityki: „Rozpocznij realizację” i „Zakończ po terminie wznowienia” po zdarzeniu „Zamknięto zmiany w turze”, „Zakończ realizację” po „Nadano przesyłkę”, „Odnotuj brak płatności” po trzeciej odrzuconej płatności.
- **Termin wznowienia:** wstrzymanie trwa najwyżej 3 cykle. Termin to zamknięcie zmian w turze subskrypcji w czwartym cyklu po ostatniej realizacji. Przykład: ostatnia przesyłka w marcu, więc pominięte są kwiecień, maj i czerwiec, a bez wznowienia subskrypcja kończy się przy zamknięciu zmian w lipcu.
- **Brak płatności** dotyczy pakietów bieżącego cyklu: nie wyjeżdżają, a ten cykl liczy się jako pierwszy pominięty. Zaplanowana rezygnacja kończy wtedy subskrypcję, inny plan przepada.
