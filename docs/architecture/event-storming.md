# Event Storming: sprzedaż kawy

Wynik sesji Event Storming dla kluczowej domeny palarni: sprzedaży kawy, która jest już w sklepie. Do sprzedaży prowadzą dwie drogi, zakup w sklepie i subskrypcja; od płatności idą wspólnie. Ten plik jest tekstową wersją tablicy, wygenerowaną z jej treści; wizja produktu jest w [`docs/vision.md`](../vision.md).

Tablica powstała w narzędziu zewnętrznym ([link](https://claude.ai/artifact/DoChkypyzaNPJAU4VsqZbM), strona „Układ jak w materiałach”; dostęp na zaproszenie). Jej eksport:

![Tablica Event Storming: sprzedaż kawy](event-storming.png)

## Zakres

| Obejmuje | Nie obejmuje |
| --- | --- |
| Zakup kawy w sklepie | Wypalanie kawy i jego planowanie |
| Subskrypcję miesięczną na pakiet kaw | Zarządzanie sklepem: kawy, ceny, rabaty i kody rabatowe (tu te reguły tylko działają) |
| Płatność, kompletację i wysyłkę | Obsługę magazynu poza sprzedażą: przyjmowanie partii, inwentaryzację, miejsca składowania |
| | Zwroty towaru: osobny proces po zakończonej sprzedaży, rzadki przy kawie i niewyróżniający palarni |

Założenie: kawa jest już wypalona i dodana do sklepu.

## Legenda

| Kolor na tablicy | Element |
| --- | --- |
| pomarańczowy | zdarzenie domenowe (czas przeszły); gruba ramka: zdarzenie przełomowe |
| niebieski | komenda (tryb rozkazujący) |
| żółty | aktor |
| fioletowy | polityka: „Gdy [zdarzenie], [komenda]” |
| jasnożółty | agregat |
| zielony | model odczytu: dane potrzebne do decyzji |
| różowy | system zewnętrzny |
| czerwony / szary | hot spot (pytanie) / decyzja zespołu |

## Oś czasu zdarzeń

Główny przebieg każdej drogi; linia przerywana prowadzi do wybranych wariantów.

```mermaid
flowchart LR
    classDef event fill:#f49d22,stroke:#d98816,color:#111;
    classDef pivotal fill:#f49d22,stroke:#111,stroke-width:3px,color:#111;
    subgraph S1 ["Zakup w sklepie i część wspólna"]
        direction LR
        a0("Dodano kawę do koszyka"):::event --> a1("Zarezerwowano kawę"):::event --> a2("Wybrano sposób dostawy"):::event --> a3("Złożono zamówienie"):::pivotal --> a4("Opłacono zamówienie"):::pivotal --> a5("Wystawiono paragon lub fakturę"):::event --> a6("Skompletowano zamówienie"):::event --> a7("Wydano kawy z magazynu"):::event --> a8("Nadano przesyłkę"):::pivotal --> a9("Doręczono przesyłkę"):::event
        a0 -.-> v0("Usunięto kawę z koszyka"):::event
        a1 -.-> v1("Wygasła rezerwacja w koszyku"):::event
        a3 -.-> v3("Upłynął czas na płatność"):::event
    end
    subgraph S2 ["Subskrypcja"]
        direction LR
        b0("Podpięto kartę"):::event --> b1("Założono subskrypcję"):::pivotal --> b2("Zamknięto zmiany w turze"):::event --> b3("Rozpoczęto turę wysyłek pakietów"):::event --> b4("Ustalono standardowy skład pakietu"):::event --> b5("Zarezerwowano kawy do pakietu"):::event --> b6("Utworzono zamówienie z subskrypcji"):::event
    end
    b6 --> a4
```

## Przebieg krok po kroku

Jeden wiersz to jeden krok, w kolejności z tablicy. Pogrubione zdarzenie jest przełomowe. Komendy bez aktora wywołuje polityka z następnej sekcji.

### Droga 1: zakup w sklepie

| Kontekst | Model odczytu | Aktor | Komenda | Agregat | Zdarzenie | Warianty | System zewnętrzny |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Sprzedaż | Oferta kawy: cena i dostępność | Klient | Dodaj kawę do koszyka | Koszyk | Dodano kawę do koszyka |  |  |
| Magazyn |  |  | Zarezerwuj kawę | Stan kawy | Zarezerwowano kawę |  |  |
| Sprzedaż |  | Klient | Usuń kawę z koszyka | Koszyk |  | Usunięto kawę z koszyka |  |
| Magazyn |  |  | Zwolnij kawy | Stan kawy |  | Zwolniono zarezerwowane kawy |  |
| Magazyn |  |  | Wygaś rezerwację | Stan kawy |  | Wygasła rezerwacja w koszyku |  |
| Sprzedaż | Sposoby dostawy z cenami | Klient | Wybierz sposób dostawy | Koszyk | Wybrano sposób dostawy |  |  |
| Sprzedaż |  |  | Nalicz rabat w koszyku | Koszyk |  | Naliczono rabat w koszyku |  |
| Sprzedaż | Podsumowanie koszyka | Klient | Złóż zamówienie | Zamówienie | **Złożono zamówienie** |  |  |
| Magazyn |  |  | Przedłuż rezerwację | Stan kawy |  | Przedłużono rezerwację |  |
| Sprzedaż |  | Klient | Zastosuj ogólny kod rabatowy | Zamówienie |  | Zastosowano ogólny kod rabatowy |  |
| Płatności |  |  | Wygaś płatność | Płatność |  | Upłynął czas na płatność |  |
| Sprzedaż |  |  | Anuluj zamówienie | Zamówienie |  | Anulowano nieopłacone zamówienie |  |
| Magazyn |  |  | Zwolnij kawy | Stan kawy |  | Zwolniono zarezerwowane kawy |  |
| Płatności |  |  |  |  |  | Wpłata dotarła po czasie | Operator płatności |
| Płatności |  |  | Zwróć wpłatę | Płatność |  | Zwrócono wpłatę | Operator płatności |

### Wspólnie: od płatności do doręczenia

| Kontekst | Model odczytu | Aktor | Komenda | Agregat | Zdarzenie | Warianty | System zewnętrzny |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Płatności | Metody płatności | Klient | Opłać zamówienie | Płatność | **Opłacono zamówienie** | Odrzucono płatność | Operator płatności |
| Płatności |  |  | Ponów obciążenie karty | Płatność |  | Ponowiono obciążenie karty | Operator płatności |
| Dokumenty sprzedaży |  |  | Wystaw paragon lub fakturę | Dokument sprzedaży | Wystawiono paragon lub fakturę |  |  |
| Wysyłka |  | Pracownik palarni | Zmiel kawę | Przesyłka |  | Zmielono kawę na życzenie |  |
| Wysyłka | Zamówienia do skompletowania | Pracownik palarni | Skompletuj zamówienie | Przesyłka | Skompletowano zamówienie |  |  |
| Magazyn |  |  | Wydaj kawy z magazynu | Stan kawy | Wydano kawy z magazynu |  |  |
| Wysyłka | Przesyłki do nadania | Pracownik palarni | Nadaj przesyłkę | Przesyłka | **Nadano przesyłkę** |  | Kurier |
| Wysyłka |  |  |  |  | Doręczono przesyłkę |  | Kurier |

### Droga 2: subskrypcja

| Kontekst | Model odczytu | Aktor | Komenda | Agregat | Zdarzenie | Warianty | System zewnętrzny |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Płatności | Wybrany wariant i cena | Klient | Podepnij kartę | Podpięta karta | Podpięto kartę |  | Operator płatności |
| Subskrypcje | Pakiety i ceny | Klient | Załóż subskrypcję | Subskrypcja | **Założono subskrypcję** |  |  |
| Subskrypcje | Moja subskrypcja | Klient | Zmień wariant subskrypcji | Subskrypcja |  | Zmieniono wariant subskrypcji |  |
| Subskrypcje | Moja subskrypcja | Klient | Zakończ subskrypcję | Subskrypcja |  | Zakończono subskrypcję |  |
| Subskrypcje |  |  | Zamknij zmiany w turze | Tura wysyłek | Zamknięto zmiany w turze |  |  |
| Subskrypcje |  |  | Rozpocznij turę wysyłek | Tura wysyłek | Rozpoczęto turę wysyłek pakietów |  |  |
| Subskrypcje | Świeże kawy według półek | Pracownik palarni | Ustal standardowy skład pakietu | Tura wysyłek | Ustalono standardowy skład pakietu |  |  |
| Magazyn |  |  | Zarezerwuj kawy do pakietu | Stan kawy | Zarezerwowano kawy do pakietu | Zabrakło kawy do pakietu |  |
| Subskrypcje | Dostępne świeże kawy | Pracownik palarni | Zmień skład pakietu ręcznie | Tura wysyłek |  | Zmieniono skład pakietu ręcznie; Odnotowano wyjątek od świeżości |  |
| Sprzedaż |  |  | Utwórz zamówienie z subskrypcji | Zamówienie | Utworzono zamówienie z subskrypcji |  |  |
| Subskrypcje |  |  | Wstrzymaj subskrypcję | Subskrypcja |  | Wstrzymano subskrypcję |  |
| Magazyn |  |  | Zwolnij kawy | Stan kawy |  | Zwolniono zarezerwowane kawy |  |
| Sprzedaż |  |  | Anuluj zamówienie | Zamówienie |  | Anulowano nieopłacone zamówienie |  |
| Subskrypcje | Moja subskrypcja | Klient | Wznów subskrypcję | Subskrypcja |  | Wznowiono subskrypcję |  |

## Polityki

| Gdy | Wykonaj |
| --- | --- |
| Gdy dodano kawę do koszyka | zarezerwuj kawę |
| Gdy dodano lub usunięto kawę z koszyka | nalicz rabat w koszyku |
| Po czasie rezerwacji (domyślnie 15 minut) | wygaś rezerwację |
| Gdy usunięto kawę z koszyka | zwolnij kawy |
| Gdy złożono zamówienie | przedłuż rezerwację na czas płatności |
| Po upływie czasu na płatność | wygaś płatność |
| Gdy upłynął czas na płatność | anuluj zamówienie |
| Gdy anulowano zamówienie | zwolnij kawy |
| Gdy wpłata dotarła po czasie | zwróć wpłatę |
| Gdy opłacono zamówienie | wystaw paragon lub fakturę |
| Gdy odrzucono płatność za pakiet | ponów obciążenie karty |
| Gdy odrzucono płatność za pakiet po raz trzeci | wstrzymaj subskrypcję |
| Gdy skompletowano zamówienie | wydaj kawy z magazynu |
| Tydzień przed turą wysyłek | zamknij zmiany w turze |
| Gdy nadszedł tydzień wysyłki | rozpocznij turę wysyłek |
| Gdy ustalono standardowy skład pakietu | zarezerwuj kawy do pakietu |
| Gdy zarezerwowano kawy do pakietu | utwórz zamówienie z subskrypcji |
| Gdy zmieniono skład pakietu ręcznie | zarezerwuj kawy do pakietu |
| Gdy utworzono zamówienie z subskrypcji | opłać je podpiętą kartą |
| Gdy wstrzymano subskrypcję | zwolnij kawy pakietu |
| Gdy wstrzymano subskrypcję | anuluj jej nieopłacone zamówienie |

## Hot spoty i decyzje

| Pytanie | Decyzja |
| --- | --- |
| Ile sztuk może kupić jeden klient? | Limit tylko w ofertach limited: domyślnie 5 sztuk, ustawia firma. |
| Darmowa dostawa od 150 zł: przed rabatem czy po? | Po rabacie w koszyku. Kod ogólny wpisany przed płatnością jej nie odbiera. |
| Co, gdy rezerwacja wygaśnie w trakcie płatności? | Płatność przedłuża rezerwację, ale ma własny limit czasu. Potem kawa wraca do sprzedaży. |
| Czy kod ogólny łączy się z rabatem w koszyku? | Nie. Promocje się nie łączą: obowiązuje większy rabat. |
| Co, gdy wpłata dotrze po upływie czasu? | Zwracamy wpłatę automatycznie. Kawa mogła już trafić do innego klienta. |
| Po ilu próbach wstrzymujemy subskrypcję? | Stała reguła: 3 próby. Do tego czasu kawy pakietu są zarezerwowane. |
| Magazyn: nasz system czy zewnętrzny? | Nasz, prosty: partie, ilości, rezerwacje i wydanie. Bez pełnego WMS. |
| Subskrypcja przez koszyk czy osobno? | Osobno. Zakup można opłacić BLIKIEM, a subskrypcja wymaga podpiętej karty. |
| Czy rabaty obejmują subskrypcję? | Nie. Rabaty dotyczą tylko zakupów w sklepie. |
| Do kiedy klient może zmienić wariant albo zakończyć subskrypcję? | Do tygodnia przed turą wysyłek. Później zmiana lub zakończenie działa od kolejnego miesiąca. |
| Co z piątym tygodniem miesiąca? | Tygodnie rozkładają pracownicy. Reguła: każda subskrypcja dostaje pakiet raz w miesiącu. |
| Co, gdy brakuje świeżych kaw do pakietu? | Pracownik ustala skład pojedynczych pakietów z tego, co jest, i odnotowuje to w systemie. |
| Czy można włożyć kawę starszą niż 14 dni? | Wyjątkowo tak, maksymalnie 15 dni. System ostrzega i zapisuje wyjątek. |

## Granice kontekstów i agregaty

```mermaid
flowchart LR
    classDef aggregate fill:#ffffb3,stroke:#b3b300,color:#111;
    classDef system fill:#f4a2c2,stroke:#c77394,color:#111;
    subgraph Sprzedaz ["Sprzedaż"]
        g1("Koszyk"):::aggregate
        g2("Zamówienie"):::aggregate
    end
    subgraph Subskrypcje ["Subskrypcje"]
        g3("Subskrypcja"):::aggregate
        g4("Tura wysyłek"):::aggregate
    end
    subgraph Magazyn ["Magazyn"]
        g5("Stan kawy"):::aggregate
    end
    subgraph Platnosci ["Płatności"]
        g6("Płatność"):::aggregate
        g7("Podpięta karta"):::aggregate
    end
    subgraph Wysylka ["Wysyłka"]
        g8("Przesyłka"):::aggregate
    end
    subgraph Dokumenty ["Dokumenty sprzedaży"]
        g9("Dokument sprzedaży"):::aggregate
    end
    OP("Operator płatności"):::system
    KU("Kurier"):::system
    Sprzedaz -->|"Dodano kawę, Usunięto kawę, Złożono zamówienie, Anulowano zamówienie"| Magazyn
    Sprzedaz -->|"Złożono zamówienie, Utworzono zamówienie z subskrypcji"| Platnosci
    Platnosci -->|"Upłynął czas na płatność"| Sprzedaz
    Platnosci -->|"Opłacono zamówienie"| Dokumenty
    Platnosci -.->|"Opłacono zamówienie: lista do kompletacji"| Wysylka
    Platnosci -->|"Odrzucono płatność po raz trzeci"| Subskrypcje
    Subskrypcje -->|"Ustalono lub zmieniono skład pakietu, Wstrzymano subskrypcję"| Magazyn
    Subskrypcje -->|"Wstrzymano subskrypcję"| Sprzedaz
    Magazyn -->|"Zarezerwowano kawy do pakietu"| Sprzedaz
    Wysylka -->|"Skompletowano zamówienie"| Magazyn
    Platnosci --- OP
    Wysylka --- KU
```

Strzałka prowadzi od kontekstu, w którym zachodzi zdarzenie, do kontekstu, którego polityka na nie reaguje. Linia przerywana: zdarzenie zasila model odczytu, a decyzję podejmuje człowiek.

| Kontekst | Agregat | Za co odpowiada |
| --- | --- | --- |
| Sprzedaż | Koszyk | Kawy z ceną i rezerwacją, sposób dostawy, rabat w koszyku |
| Sprzedaż | Zamówienie | Czas na płatność, ogólny kod rabatowy, anulowanie nieopłaconego |
| Subskrypcje | Subskrypcja | Wariant, podpięta karta, jeden pakiet w miesiącu, wstrzymanie i wznowienie |
| Subskrypcje | Tura wysyłek | Zamknięcie zmian, standardowy skład pakietu, ręczne zmiany, wyjątki od świeżości |
| Magazyn | Stan kawy | Ile paczek kawy mamy i ile zarezerwowano: rezerwacje, przedłużenia, zwolnienia, wydanie, ostatnia sztuka. |
| Płatności | Płatność | Opłata zamówienia z limitem czasu, ponowienia, zwrot wpłaty po czasie. Na zewnątrz: Operator płatności |
| Płatności | Podpięta karta | Zgoda klienta na comiesięczne obciążanie karty |
| Wysyłka | Przesyłka | Mielenie na życzenie, kompletacja, nadanie. Na zewnątrz: Kurier |
| Dokumenty sprzedaży | Dokument sprzedaży | Paragon albo faktura do opłaconego zamówienia. Osobny kontekst: rządzą nim przepisy podatkowe, nie sprzedaż kawy. |

## Słownik języka wszechobecnego

Nazwy w kodzie to propozycje; obowiązują od chwili, gdy pojawią się w modelu domeny.

| Pojęcie | Znaczenie | W kodzie (propozycja) | Nie mylić z |
| --- | --- | --- | --- |
| Klient | Osoba, która kupuje kawę albo subskrybuje pakiet | Customer | Użytkownik (pojęcie techniczne) |
| Pracownik palarni | Osoba z zespołu, która ustala skład pakietów, kompletuje zamówienia i nadaje przesyłki; w systemie rola Manager | Employee | Roaster (wypala kawę) |
| Kawa | Produkt w sprzedaży, sprzedawany w paczkach kawy | Coffee | Partia |
| Opakowanie | Pusta torebka; też typ opakowania: 250 g, 500 g, 1 kg (100 g tylko w ofercie limited) | Packaging | Paczka kawy |
| Paczka kawy | Torebka wypełniona kawą: to sprzedajemy i liczymy w magazynie. Potocznie też „torebka kawy” | Bag | Opakowanie, przesyłka |
| Partia | Kawa z jednego wypału: data wypału i liczba paczek kawy | Batch | Kawa |
| Półka | Kategoria oferty: Klasyczna, Odkrywcza, Rarytas | Shelf | Miejsce składowania w magazynie |
| Zestaw | Produkt z kilku kaw, np. kawy z Etiopii na święta | Bundle | Pakiet |
| Oferta limited | Jednorazowa premiera mikrolotu, z limitem sztuk na klienta | LimitedOffer | Rarytas (półka) |
| Limit na klienta | Ile sztuk oferty limited może kupić jeden klient; domyślnie 5, ustawia firma | PurchaseLimit |  |
| Koszyk | Kawy wybrane przez klienta przed złożeniem zamówienia | Cart | Zamówienie |
| Rezerwacja w koszyku | Kawa odłożona dla klienta na czas ustawiony przez firmę (domyślnie 15 minut), przedłużana na czas płatności | CartReservation | Rezerwacja na pakiet |
| Rezerwacja na pakiet | Kawy odłożone do pakietu subskrypcji do opłacenia albo wstrzymania subskrypcji | BoxReservation | Rezerwacja w koszyku |
| Sposób dostawy | Wybrany przez klienta sposób doręczenia przesyłki, z ceną | DeliveryMethod |  |
| Darmowa dostawa | Dostawa bez opłaty od 150 zł po rabacie w koszyku | FreeDelivery | Rabat |
| Rabat w koszyku | Obniżka liczona w koszyku; od kwoty po nim zależy darmowa dostawa | CartDiscount | Ogólny kod rabatowy |
| Ogólny kod rabatowy | Kod wpisany tuż przed płatnością, dotyczy złożonego zamówienia; nie łączy się z rabatem w koszyku | DiscountCode | Rabat w koszyku |
| Zamówienie | Zakup do opłacenia i wysłania; powstaje z koszyka albo z subskrypcji | Order | Koszyk, subskrypcja |
| Płatność | Opłata jednego zamówienia, z limitem czasu | Payment | Podpięta karta |
| Zwrot wpłaty | Oddanie pieniędzy za wpłatę, która dotarła po upływie czasu na płatność | PaymentRefund | Zwrot towaru (poza zakresem) |
| Podpięta karta | Zgoda klienta na comiesięczne obciążanie karty przez operatora płatności | CardMandate | Płatność |
| Subskrypcja | Umowa na comiesięczne pakiety, opłacane podpiętą kartą | Subscription | Zamówienie |
| Wariant subskrypcji | Espresso albo przelew; decyduje o składzie pakietu | SubscriptionVariant | Pakiet |
| Pakiet | Comiesięczna dostawa kaw w subskrypcji | SubscriptionBox | Zestaw, przesyłka |
| Cykl miesięczny | Miesięczny rytm jednej subskrypcji: dokładnie jeden pakiet w miesiącu | SubscriptionCycle | Tura wysyłek |
| Tura wysyłek | Cotygodniowa wysyłka pakietów dla subskrypcji przypisanych do danego tygodnia; zmiany zamyka tydzień wcześniej | ShippingRound | Cykl miesięczny |
| Standardowy skład pakietu | Skład ustalany w systemie przez pracownika dla całej tury (po uzgodnieniu z roasterem); przy braku kaw pracownik zmienia skład pojedynczych pakietów | StandardBoxContents |  |
| Wyjątek od świeżości | Kawa starsza niż 14 dni od wypału (maksymalnie 15) włożona do pakietu; system ostrzega i go zapisuje | FreshnessException |  |
| Stan kawy | Ile paczek danej kawy w danym opakowaniu mamy i ile jest zarezerwowanych | StockItem | Partia |
| Magazyn | Nasz prosty system: partie, ilości, rezerwacje i wydanie do kompletacji | Inventory | Pełny system WMS |
| Wydanie kaw | Zdjęcie ze stanu paczek kawy z kompletowanego zamówienia | StockIssue | Zwolnienie rezerwacji |
| Mielenie na życzenie | Zmielenie kawy dla klienta przed kompletacją; takiej kawy nie można zwrócić | Grinding |  |
| Kompletacja | Zebranie paczek kawy z zamówienia i przygotowanie przesyłki | Fulfillment | Ustalanie składu pakietu |
| Przesyłka | Zapakowane zamówienie przekazywane kurierowi. W firmie mówi się też „paczka”, w modelu tylko „przesyłka” | Shipment | Paczka kawy |
| Dokument sprzedaży | Paragon albo faktura wystawiane do opłaconego zamówienia | SalesDocument |  |
| Operator płatności | Zewnętrzna firma, która obsługuje płatności i podpięte karty | PaymentProvider |  |
| Kurier | Zewnętrzna firma, która doręcza przesyłki | Carrier |  |
