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
        b0("Podpięto kartę"):::event --> b1("Założono subskrypcję"):::pivotal --> b2("Zamknięto zmiany w turze"):::event --> b3("Rozpoczęto realizację"):::event --> b4("Utworzono zamówienie z subskrypcji"):::event
        b2 --> b5("Ustalono standardowy skład pakietu"):::event --> b6("Zarezerwowano kawy do pakietu"):::event
        b7("Zakończono realizację"):::event
    end
    b4 --> a4
    a4 --> b6
    b6 --> a6
    a8 --> b7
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
| Płatności | Moja karta | Klient | Podepnij kartę | Podpięta karta | Podpięto kartę |  | Operator płatności |
| Subskrypcje | Rodzaje pakietów, ceny i najbliższe tury | Klient | Załóż subskrypcję | Subskrypcja | **Założono subskrypcję** |  |  |
| Subskrypcje | Moja subskrypcja | Klient | Zmień liczbę pakietów | Subskrypcja |  | Zmieniono liczbę pakietów |  |
| Subskrypcje | Moja subskrypcja | Klient | Wstrzymaj subskrypcję | Subskrypcja |  | Wstrzymano subskrypcję |  |
| Subskrypcje | Moja subskrypcja | Klient | Zrezygnuj z subskrypcji | Subskrypcja |  | Zakończono subskrypcję |  |
| Subskrypcje |  |  | Zamknij zmiany w turze | Tura wysyłek | Zamknięto zmiany w turze |  |  |
| Subskrypcje |  |  | Rozpocznij realizację | Subskrypcja | Rozpoczęto realizację |  |  |
| Subskrypcje | Moja subskrypcja | Klient | Zaplanuj zmianę liczby pakietów, wstrzymanie albo rezygnację | Subskrypcja |  | Zaplanowano zmianę |  |
| Subskrypcje | Moja subskrypcja | Klient | Cofnij zaplanowaną zmianę | Subskrypcja |  | Cofnięto zaplanowaną zmianę |  |
| Sprzedaż |  |  | Utwórz zamówienie z subskrypcji | Zamówienie | Utworzono zamówienie z subskrypcji |  |  |
| Subskrypcje | Świeże kawy według półek | Pracownik palarni | Ustal standardowy skład pakietu | Tura wysyłek | Ustalono standardowy skład pakietu |  |  |
| Magazyn |  |  | Zarezerwuj kawy do pakietu | Stan kawy | Zarezerwowano kawy do pakietu | Zabrakło kawy do pakietu |  |
| Subskrypcje | Dostępne świeże kawy | Pracownik palarni | Zmień skład pakietu ręcznie | Tura wysyłek |  | Zmieniono skład pakietu ręcznie |  |
| Subskrypcje |  |  | Zakończ realizację | Subskrypcja | Zakończono realizację | Wstrzymano subskrypcję; Zakończono subskrypcję |  |
| Subskrypcje |  |  | Odnotuj brak płatności | Subskrypcja |  | Wstrzymano subskrypcję; Zakończono subskrypcję |  |
| Sprzedaż |  |  | Anuluj zamówienie | Zamówienie |  | Anulowano nieopłacone zamówienie |  |
| Subskrypcje | Moja subskrypcja | Klient | Wznów subskrypcję | Subskrypcja |  | Wznowiono subskrypcję |  |
| Subskrypcje |  |  | Zakończ po terminie wznowienia | Subskrypcja |  | Zakończono subskrypcję |  |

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
| Gdy odrzucono płatność za pakiet po raz trzeci | odnotuj brak płatności w subskrypcji |
| Gdy skompletowano zamówienie | wydaj kawy z magazynu |
| 3 dni przed datą wysyłki tury | zamknij zmiany w turze |
| Gdy zamknięto zmiany w turze | rozpocznij realizację subskrypcji tej tury |
| Gdy zamknięto zmiany w turze | zakończ wstrzymane subskrypcje tej tury, którym minął termin wznowienia |
| Gdy rozpoczęto realizację | utwórz zamówienie z subskrypcji |
| Gdy utworzono zamówienie z subskrypcji | opłać je podpiętą kartą |
| Gdy opłacono zamówienie z subskrypcji | zarezerwuj kawy do pakietu według składu tury |
| Gdy zmieniono skład pakietu ręcznie | zarezerwuj kawy do pakietu |
| Gdy nadano przesyłkę z pakietem | zakończ realizację |
| Gdy wstrzymano lub zakończono subskrypcję z braku płatności | anuluj jej nieopłacone zamówienie |

## Hot spoty i decyzje

| Pytanie | Decyzja |
| --- | --- |
| Ile sztuk może kupić jeden klient? | Limit tylko w ofertach limited: domyślnie 5 sztuk, ustawia firma. |
| Darmowa dostawa od 150 zł: przed rabatem czy po? | Po rabacie w koszyku. Kod ogólny wpisany przed płatnością jej nie odbiera. |
| Co, gdy rezerwacja wygaśnie w trakcie płatności? | Płatność przedłuża rezerwację, ale ma własny limit czasu. Potem kawa wraca do sprzedaży. |
| Czy kod ogólny łączy się z rabatem w koszyku? | Nie. Promocje się nie łączą: obowiązuje większy rabat. |
| Co, gdy wpłata dotrze po upływie czasu? | Zwracamy wpłatę automatycznie. Kawa mogła już trafić do innego klienta. |
| Po ilu próbach wstrzymujemy subskrypcję? | Stała reguła: 3 próby, w dniach −3, −2 i −1 przed datą wysyłki. Kawy rezerwujemy dopiero po opłaceniu, bo cena pakietu nie zależy od składu. |
| Magazyn: nasz system czy zewnętrzny? | Nasz, prosty: partie, ilości, rezerwacje i wydanie. Bez pełnego WMS. |
| Subskrypcja przez koszyk czy osobno? | Osobno. Zakup można opłacić BLIKIEM, a subskrypcja wymaga podpiętej karty. |
| Czy rabaty obejmują subskrypcję? | Nie. Rabaty dotyczą tylko zakupów w sklepie. |
| Do kiedy klient może zmienić liczbę pakietów, wstrzymać albo zrezygnować? | Do zamknięcia zmian w turze, 3 dni przed datą wysyłki: trzy dni mieszczą trzy próby obciążenia karty. Potem tylko planuje zmianę, a plan wykonuje się po nadaniu przesyłki. |
| Co z piątym tygodniem miesiąca? | Są 4 tury. Klient wybiera turę raz, przy zakładaniu; domyślnie najbliższą możliwą. Daty wysyłki tur ustala firma w harmonogramie tur. |
| Co, gdy brakuje świeżych kaw do pakietu? | Pracownik ustala skład pojedynczych pakietów z tego, co jest, i odnotowuje to w systemie. |
| Czy można włożyć kawę starszą niż 14 dni? | Tak. 14 dni to cel świeżości, a nie granica; na stronie obiecujemy świeżą kawę bez dat. Granicę wyznacza maksymalny wiek partii ustawiany przez firmę (domyślnie 21 dni). |
| Espresso i przelew w jednej subskrypcji? | Nie. Rodzaj pakietu jest stały; klient może mieć kilka subskrypcji, także takich samych, każdą z własnym adresem i turą. Więcej kawy w jednej przesyłce daje liczba pakietów. |
| Karta na subskrypcję czy na klienta? | Jedna podpięta karta klienta dla wszystkich subskrypcji; każda subskrypcja jest obciążana osobno, w swojej turze. |
| Jak długo można wstrzymać subskrypcję? | Najwyżej 3 cykle; wstrzymuje klient albo system po trzeciej odrzuconej płatności. Bez wznowienia subskrypcja kończy się przy zamknięciu zmian w turze w czwartym cyklu. |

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
    Platnosci -->|"Opłacono zamówienie z subskrypcji"| Magazyn
    Subskrypcje -->|"Ustalono lub zmieniono skład pakietu"| Magazyn
    Subskrypcje -->|"Rozpoczęto realizację, Wstrzymano lub zakończono subskrypcję"| Sprzedaz
    Wysylka -->|"Nadano przesyłkę"| Subskrypcje
    Wysylka -->|"Skompletowano zamówienie"| Magazyn
    Platnosci --- OP
    Wysylka --- KU
```

Strzałka prowadzi od kontekstu, w którym zachodzi zdarzenie, do kontekstu, którego polityka na nie reaguje. Linia przerywana: zdarzenie zasila model odczytu, a decyzję podejmuje człowiek.

| Kontekst | Agregat | Za co odpowiada |
| --- | --- | --- |
| Sprzedaż | Koszyk | Kawy z ceną i rezerwacją, sposób dostawy, rabat w koszyku |
| Sprzedaż | Zamówienie | Czas na płatność, ogólny kod rabatowy, anulowanie nieopłaconego |
| Subskrypcje | Subskrypcja | Rodzaj pakietu, liczba pakietów, tura, stan i zaplanowana zmiana, jedna realizacja w cyklu, wstrzymanie i wznowienie ([maszyna stanów](stateDiagram-subscription.md)) |
| Subskrypcje | Tura wysyłek | Zamknięcie zmian według harmonogramu tur, standardowy skład pakietu, ręczne zmiany |
| Magazyn | Stan kawy | Partie z datą wypału; ile paczek kawy mamy i ile zarezerwowano: rezerwacje, przedłużenia, zwolnienia, wydanie, ostatnia sztuka, maksymalny wiek partii. |
| Płatności | Płatność | Opłata zamówienia z limitem czasu, ponowienia, zwrot wpłaty po czasie. Na zewnątrz: Operator płatności |
| Płatności | Podpięta karta | Zgoda klienta na comiesięczne obciążanie karty |
| Wysyłka | Przesyłka | Mielenie na życzenie, kompletacja, nadanie. Na zewnątrz: Kurier |
| Dokumenty sprzedaży | Dokument sprzedaży | Paragon albo faktura do opłaconego zamówienia. Osobny kontekst: rządzą nim przepisy podatkowe, nie sprzedaż kawy. |

Niezmienniki agregatów, obiekty wartości i identyfikatory są w [`aggregates-and-invariants.md`](aggregates-and-invariants.md), a klasyfikacja kontekstów, wzorce relacji i Anti-Corruption Layer w [`context-map.md`](context-map.md).

## Słownik języka wszechobecnego

Nazwy w kodzie to propozycje; obowiązują od chwili, gdy pojawią się w modelu domeny.

| Pojęcie | Znaczenie | W kodzie (propozycja) | Nie mylić z |
| --- | --- | --- | --- |
| Klient | Osoba, która kupuje kawę albo subskrybuje pakiet | Customer | Użytkownik (pojęcie techniczne) |
| Pracownik palarni | Osoba z zespołu, która ustala skład pakietów, kompletuje zamówienia i nadaje przesyłki; w systemie rola Manager | Employee | Roaster (wypala kawę) |
| Kawa | Produkt w sprzedaży, sprzedawany w paczkach kawy | Coffee | Partia |
| Opakowanie | Pusta torebka; też typ opakowania: 250 g, 500 g, 1 kg (100 g tylko w ofercie limited) | Packaging | Paczka kawy |
| Paczka kawy | Torebka wypełniona kawą: to sprzedajemy i liczymy w magazynie. Potocznie też „torebka kawy” | Bag | Opakowanie, przesyłka |
| Liczba paczek kawy | Ile paczek kawy jest w partii, w rezerwacji albo w wydaniu | BagCount | Liczba pakietów |
| Partia | Kawa z jednego wypału: data wypału i liczba paczek kawy | Batch | Kawa |
| Półka | Kategoria oferty: Klasyczna, Odkrywcza, Rarytas | Shelf | Miejsce składowania w magazynie |
| Zestaw | Produkt z kilku kaw, np. kawy z Etiopii na święta | Bundle | Pakiet |
| Oferta limited | Jednorazowa premiera mikrolotu, z limitem sztuk na klienta | LimitedOffer | Rarytas (półka) |
| Limit na klienta | Ile sztuk oferty limited może kupić jeden klient; domyślnie 5, ustawia firma | PurchaseLimit |  |
| Koszyk | Kawy wybrane przez klienta przed złożeniem zamówienia | Cart | Zamówienie |
| Rezerwacja w koszyku | Kawa odłożona dla klienta na czas ustawiony przez firmę (domyślnie 15 minut), przedłużana na czas płatności | CartReservation | Rezerwacja na pakiet |
| Rezerwacja na pakiet | Kawy odłożone do opłaconego pakietu subskrypcji, do kompletacji | BoxReservation | Rezerwacja w koszyku |
| Sposób dostawy | Wybrany przez klienta sposób doręczenia przesyłki, z ceną | DeliveryMethod |  |
| Adres dostawy | Odbiorca, ulica, kod pocztowy i miasto; każda subskrypcja ma własny | ShippingAddress |  |
| Darmowa dostawa | Dostawa bez opłaty od 150 zł po rabacie w koszyku | FreeDelivery | Rabat |
| Rabat w koszyku | Obniżka liczona w koszyku; od kwoty po nim zależy darmowa dostawa | CartDiscount | Ogólny kod rabatowy |
| Ogólny kod rabatowy | Kod wpisany tuż przed płatnością, dotyczy złożonego zamówienia; nie łączy się z rabatem w koszyku | DiscountCode | Rabat w koszyku |
| Zamówienie | Zakup do opłacenia i wysłania; powstaje z koszyka albo z subskrypcji | Order | Koszyk, subskrypcja |
| Płatność | Opłata jednego zamówienia, z limitem czasu | Payment | Podpięta karta |
| Kwota | Cena albo suma do zapłaty, liczona w groszach | Money |  |
| Zwrot wpłaty | Oddanie pieniędzy za wpłatę, która dotarła po upływie czasu na płatność | PaymentRefund | Zwrot towaru (poza zakresem) |
| Podpięta karta | Zgoda klienta na comiesięczne obciążanie karty przez operatora płatności | CardMandate | Płatność |
| Subskrypcja | Umowa na comiesięczne pakiety jednego rodzaju, opłacane podpiętą kartą klienta; klient może mieć kilka, każdą z własnym adresem i turą | Subscription | Zamówienie |
| Rodzaj pakietu | Espresso albo przelew; stały przez całe życie subskrypcji, decyduje o składzie pakietu | BoxType | Liczba pakietów |
| Pakiet | Zestaw kaw jednego rodzaju w subskrypcji; w cyklu klient dostaje tyle pakietów, ile wynosi liczba pakietów | SubscriptionBox | Zestaw, przesyłka |
| Liczba pakietów | Ile pakietów klient dostaje w cyklu, w jednej przesyłce; od 1 do limitu | BoxCount | Kilka subskrypcji |
| Limit liczby pakietów | Najwięcej pakietów w jednej subskrypcji; domyślnie 10, ustawia firma. Więcej to zamówienie B2B | BoxCountLimit | Limit na klienta |
| Cykl miesięczny | Miesięczny rytm jednej subskrypcji: najwyżej jedna realizacja w miesiącu | SubscriptionCycle | Tura wysyłek |
| Tura wysyłek | Wysyłka pakietów subskrypcji przypisanych do danego tygodnia miesiąca (tury 1–4); zmiany zamyka 3 dni przed datą wysyłki | ShippingRound | Cykl miesięczny |
| Tura subskrypcji | Tura (1–4) wybrana przy zakładaniu subskrypcji; nie zmienia się | ShippingRoundNumber | Tura wysyłek |
| Harmonogram tur | Daty wysyłki tur ustalane przez firmę, z dniami roboczymi i świętami | ShippingSchedule |  |
| Realizacja | Obsługa pakietów jednego cyklu od zamknięcia zmian w turze do nadania przesyłki; stan subskrypcji „W realizacji” | IN_PROGRESS (stan) | Kompletacja |
| Zaplanowana zmiana | Decyzja klienta podjęta w realizacji (liczba pakietów, wstrzymanie albo rezygnacja), wykonywana po nadaniu przesyłki; najwyżej jedna | PlannedChange |  |
| Rezygnacja | Decyzja klienta o końcu subskrypcji | cancel (komenda) | Zakończenie (stan, także z braku płatności) |
| Przyczyna wstrzymania | Klient albo brak płatności | PauseReason |  |
| Termin wznowienia | Zamknięcie zmian w turze subskrypcji w czwartym cyklu po ostatniej realizacji; bez wznowienia subskrypcja się kończy | ResumeDeadline |  |
| Standardowy skład pakietu | Skład ustalany w systemie przez pracownika dla całej tury (po uzgodnieniu z roasterem); przy braku kaw pracownik zmienia skład pojedynczych pakietów | StandardBoxContents |  |
| Cel świeżości | 14 dni od wypału; starsza partia może trafić do pakietu, a system ją oznacza | FreshnessTarget | Maksymalny wiek partii |
| Maksymalny wiek partii | Granica wieku partii, z której rezerwujemy do pakietu; domyślnie 21 dni, ustawia firma | MaxBatchAge | Cel świeżości |
| Stan kawy | Ile paczek danej kawy w danym opakowaniu mamy i ile jest zarezerwowanych, w podziale na partie | StockItem | Partia |
| Magazyn | Nasz prosty system: partie, ilości, rezerwacje i wydanie do kompletacji | Inventory | Pełny system WMS |
| Wydanie kaw | Zdjęcie ze stanu paczek kawy z kompletowanego zamówienia | StockIssue | Zwolnienie rezerwacji |
| Mielenie na życzenie | Zmielenie kawy dla klienta przed kompletacją; takiej kawy nie można zwrócić | Grinding |  |
| Kompletacja | Zebranie paczek kawy z zamówienia i przygotowanie przesyłki | Fulfillment | Ustalanie składu pakietu, realizacja |
| Przesyłka | Zapakowane zamówienie przekazywane kurierowi. W firmie mówi się też „paczka”, w modelu tylko „przesyłka” | Shipment | Paczka kawy |
| Dokument sprzedaży | Paragon albo faktura wystawiane do opłaconego zamówienia | SalesDocument |  |
| Operator płatności | Zewnętrzna firma, która obsługuje płatności i podpięte karty | PaymentProvider |  |
| Kurier | Zewnętrzna firma, która doręcza przesyłki | Carrier |  |
