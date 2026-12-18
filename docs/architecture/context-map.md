# Mapa kontekstów

Strategiczny obraz systemu: które konteksty są najważniejsze, jak się ze sobą komunikują i gdzie chronimy nasz język przed obcym modelem. Konteksty i zdarzenia pochodzą z [tablicy Event Storming](event-storming.md), agregaty i niezmienniki z [`aggregates-and-invariants.md`](aggregates-and-invariants.md), a wybór mikroarchitektury uzasadnia [ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md).

## Konteksty i ich klasyfikacja

Katalog nie był częścią sesji Event Storming (zarządzanie ofertą leży poza jej zakresem), ale jest na mapie, bo Sprzedaż i Subskrypcje czytają z niego ofertę, a w kodzie istnieje już usługa `catalog`.

| Kontekst | Klasyfikacja | Główne agregaty | Uzasadnienie biznesowe | Mikroarchitektura wewnątrz modułu |
| --- | --- | --- | --- | --- |
| Subskrypcje | Core | Subskrypcja, Tura wysyłek | Comiesięczny pakiet świeżej kawy z wybraną turą, planowaniem zmian i wstrzymaniem to wyróżnik palarni; sklepy z kawą zwykle sprzedają tylko jednorazowo. Reguły (zamknięcie zmian, limit wstrzymania, plan) będą się zmieniać razem z ofertą. | Rich Domain Model + Clean Architecture: maszyna stanów i niezmienniki INV-01–04 żyją w agregacie, a polityki tylko wydają komendy. |
| Sprzedaż | Supporting | Koszyk, Zamówienie | Koszyk i zamówienie działają jak u konkurencji; parametry (limity, progi, czasy) firma zmienia konfiguracją. Na granicy z Core, bo premiery limited z limitem na klienta i niełączące się promocje to nasze reguły. | Rich Domain Model + Clean Architecture: limit na klienta, anulowanie tylko nieopłaconego zamówienia i zasada „obowiązuje większy rabat” to niezmienniki, a nie CRUD. |
| Magazyn | Supporting | Stan kawy (z partiami) | Świeżość wspiera wyróżnik, ale prowadzenie stanu i rezerwacji to rozwiązany problem; magazyn jest świadomie prosty, bez pełnego WMS. | Rich Domain Model + Clean Architecture: INV-05–06 i wyścig o ostatnią paczkę wymagają spójności w jednym agregacie. |
| Katalog | Supporting | Kawa | Karta kawy i oferta (półki, opakowania, ceny) to typowe zarządzanie produktem; wartość daje treść, nie model. | Transaction Script: edycja i odczyt oferty bez złożonych reguł. |
| Wysyłka | Supporting | Przesyłka | Mielenie na życzenie, kompletacja i nadanie to logistyka bez przewagi; doręczenie robi kurier. | Transaction Script z Anti-Corruption Layer do kuriera: kroki kompletacji są liniowe. |
| Płatności | Generic | Płatność, Podpięta karta | Obciążanie kart każdy sklep kupuje u operatora płatności i my też; po naszej stronie zostaje tylko cykl życia płatności i zgoda na obciążanie. | Rich Domain Model + Clean Architecture, z Anti-Corruption Layer do operatora: Płatność ma rozgałęziony cykl życia z limitem czasu i ponowieniami (3 próby, wygaśnięcie, zwrot wpłaty). |
| Dokumenty sprzedaży | Generic | Dokument sprzedaży | Paragon i faktura według przepisów podatkowych; każdy sklep robi to tak samo. | Transaction Script: dokument powstaje z danych opłaconego zamówienia. |

## Karta Bounded Context Canvas: Subskrypcje

| Pole | Treść |
| --- | --- |
| Nazwa i cel | Subskrypcje: comiesięczna dostawa świeżej kawy w wybranej turze, którą klient zmienia, wstrzymuje albo kończy bez kontaktu ze sklepem. |
| Klasyfikacja strategiczna | Core; źródło przychodu cyklicznego; budowane samodzielnie, bo gotowe systemy subskrypcji nie znają tur, świeżości ani planowania zmian w realizacji. |
| Język (Ubiquitous Language) | Subskrypcja, Rodzaj pakietu, Liczba pakietów, Tura subskrypcji, Cykl miesięczny, Realizacja, Zaplanowana zmiana, Termin wznowienia ([słownik](event-storming.md#słownik-języka-wszechobecnego)). |
| Reguły biznesowe | INV-01 limit liczby pakietów, INV-02 operacje dozwolone według stanu, INV-03 jedna realizacja w cyklu, INV-04 działająca karta przy wznowieniu po braku płatności ([niezmienniki](aggregates-and-invariants.md#niezmienniki-biznesowe)); rodzaj pakietu i tura stałe; plan najwyżej jeden. |
| Komendy przychodzące | Klient: Załóż subskrypcję, Zmień liczbę pakietów, Wstrzymaj subskrypcję, Zrezygnuj z subskrypcji, Zaplanuj zmianę, Cofnij zaplanowaną zmianę, Wznów subskrypcję. Pracownik palarni: Ustal standardowy skład pakietu, Zmień skład pakietu ręcznie. Polityki: Zamknij zmiany w turze, Rozpocznij realizację, Zakończ realizację, Odnotuj brak płatności, Zakończ po terminie wznowienia. |
| Zapytania przychodzące | Moja subskrypcja (stan, plan, data najbliższej wysyłki, termin wznowienia); Pakiety, ceny i tury (najbliższe tury do wyboru); Świeże kawy według półek i Dostępne świeże kawy (dla pracownika palarni). |
| Zdarzenia wychodzące | Założono subskrypcję, Zamknięto zmiany w turze, Rozpoczęto realizację, Ustalono standardowy skład pakietu, Zmieniono skład pakietu ręcznie, Zakończono realizację, Wstrzymano subskrypcję, Wznowiono subskrypcję, Zakończono subskrypcję. |
| Zależności | Upstream: Katalog (Open Host Service: półki i ceny), Płatności (Open Host Service: wynik obciążenia, stan karty), Wysyłka (Customer–Supplier: nadanie przesyłki). Downstream: Sprzedaż (Customer–Supplier: zamówienie z subskrypcji), Magazyn (Customer–Supplier: rezerwacja według składu tury; daty wypału Subskrypcje czytają z Magazynu). Systemów zewnętrznych bezpośrednio nie ma; operator płatności jest za Płatnościami. |

## Diagram mapy kontekstów

Krawędź biegnie od kontekstu upstream `[U]`, którego model (zdarzenia, kontrakt, dane) spływa na innych, do kontekstu downstream `[D]`, który się do niego dostosowuje; kierunek zgadza się ze strzałkami zdarzeń na [tablicy](event-storming.md#granice-kontekstów-i-agregaty), a krawędzie bez strzałki (Sprzedaż → Wysyłka, Sprzedaż → Dokumenty sprzedaży) wynikają z danych, które downstream czyta. Na etykiecie jest wzorzec relacji. Para kontekstów ma jedną krawędź według głównej zależności, a przepływy poboczne opisuje tabela; wyjątkiem jest para Sprzedaż–Płatności, w której każda strona publikuje inny kontrakt (zamówienie do opłacenia i wynik płatności).

```mermaid
flowchart LR
    classDef core fill:#f49d22,stroke:#111,color:#111;
    classDef supporting fill:#8fc8f4,stroke:#111,color:#111;
    classDef generic fill:#e0e0e0,stroke:#111,color:#111;
    classDef external fill:#f4a2c2,stroke:#111,color:#111;

    Katalog["Katalog<br/>(Supporting)"]:::supporting
    Sprzedaz["Sprzedaż<br/>(Supporting)"]:::supporting
    Subskrypcje["Subskrypcje<br/>(Core)"]:::core
    Magazyn["Magazyn<br/>(Supporting)"]:::supporting
    Platnosci["Płatności<br/>(Generic)"]:::generic
    Wysylka["Wysyłka<br/>(Supporting)"]:::supporting
    Dokumenty["Dokumenty sprzedaży<br/>(Generic)"]:::generic

    subgraph Zewnetrzne ["Systemy zewnętrzne"]
        Operator["Operator płatności"]:::external
        Kurier["Kurier"]:::external
    end

    Katalog -->|"[U] → [D] Open Host Service + Published Language"| Sprzedaz
    Katalog -->|"[U] → [D] Open Host Service + Published Language"| Subskrypcje
    Sprzedaz -->|"[U] → [D] Customer–Supplier"| Magazyn
    Subskrypcje -->|"[U] → [D] Customer–Supplier"| Sprzedaz
    Subskrypcje -->|"[U] → [D] Customer–Supplier"| Magazyn
    Sprzedaz -->|"[U] → [D] Customer–Supplier"| Platnosci
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Sprzedaz
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Subskrypcje
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Magazyn
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Wysylka
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Dokumenty
    Sprzedaz -->|"[U] → [D] Conformist"| Dokumenty
    Wysylka -->|"[U] → [D] Customer–Supplier"| Magazyn
    Sprzedaz -->|"[U] → [D] Customer–Supplier"| Wysylka
    Wysylka -->|"[U] → [D] Customer–Supplier"| Subskrypcje
    Operator -->|"[U] → [D] Anti-Corruption Layer"| Platnosci
    Kurier -->|"[U] → [D] Anti-Corruption Layer"| Wysylka
```

Shared Kernel nie występuje: każda usługa ma własną kopię `Money` i `DomainException`, bo konteksty nie importują się nawzajem ([ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md)).

| Relacja (`[U]` → `[D]`) | Wzorzec | Kto dyktuje model | Dlaczego ten wzorzec | Główne ryzyko |
| --- | --- | --- | --- | --- |
| Katalog → Sprzedaż, Subskrypcje | Open Host Service + Published Language | Katalog | Jeden stabilny kontrakt oferty (kawa, opakowanie, cena, półka) dla dwóch odbiorców; żaden nie negocjuje osobnego. | Zmiana kontraktu oferty wymaga wersjonowania, bo dotyka obu odbiorców naraz. |
| Sprzedaż → Magazyn | Customer–Supplier | Sprzedaż, z uwzględnieniem potrzeb Magazynu | Zdarzenia koszyka i zamówienia (dodano i usunięto kawę, złożono i anulowano zamówienie) uruchamiają rezerwacje, przedłużenia i zwolnienia w Magazynie; dostępność do oferty Sprzedaż czyta z Magazynu. | Nowy sposób sprzedaży (np. przedsprzedaż) wymaga zmian w rezerwacjach Magazynu. |
| Subskrypcje → Sprzedaż | Customer–Supplier | Subskrypcje | Zamówienie z subskrypcji powstaje i jest anulowane na zdarzenia Subskrypcji; zespoły tej samej firmy uzgadniają kontrakt. | Zmiana w cyklu życia subskrypcji wymaga zmiany obsługi zamówień w Sprzedaży. |
| Subskrypcje → Magazyn | Customer–Supplier | Subskrypcje | Magazyn rezerwuje kawy według składu tury, który ustala się w Subskrypcjach; daty wypału do modelu „Świeże kawy według półek” Subskrypcje czytają z Magazynu. | Rozjazd znaczenia „pakietu” i „paczki kawy”, jeśli kontrakt składu nie używa słownika. |
| Sprzedaż → Płatności | Customer–Supplier | Sprzedaż | Płatność dotyczy jednego zamówienia: Sprzedaż przekazuje jego identyfikator, kwotę i czas na płatność. | Nowy rodzaj zamówienia (np. B2B) wymusza zmiany w Płatnościach. |
| Płatności → Sprzedaż, Subskrypcje, Magazyn, Wysyłka, Dokumenty sprzedaży | Open Host Service + Published Language | Płatności | Wynik płatności (Opłacono zamówienie, Odrzucono płatność, Upłynął czas na płatność) to jeden opublikowany kontrakt zdarzeń dla pięciu odbiorców; Subskrypcje dodatkowo pytają o stan karty przy zakładaniu subskrypcji i przed wznowieniem (INV-04). Wywołania HTTP opisuje [kontrakt Płatności](../contracts/openapi-payments.yaml). | Zmiana zdarzenia płatności dotyka wszystkich odbiorców; potrzebne wersjonowanie i zgodność wstecz. |
| Sprzedaż → Dokumenty sprzedaży | Conformist | Sprzedaż | Pozycje, ceny i kwoty dokumentu to wprost pozycje opłaconego zamówienia; numerację i stawki VAT Dokumenty dokładają same, nie zmieniając znaczenia pozycji. | Zmiana modelu pozycji zamówienia przenosi się wprost na dokumenty. |
| Sprzedaż → Wysyłka | Customer–Supplier | Sprzedaż | Do kompletacji Wysyłka potrzebuje pozycji zamówienia, adresu, sposobu dostawy i informacji o mieleniu (model „Zamówienia do skompletowania”). | Zmiana zamówienia (np. nowy sposób dostawy) wymaga zmian w kompletacji. |
| Wysyłka → Magazyn | Customer–Supplier | Wysyłka | Zdarzenie „Skompletowano zamówienie” uruchamia w Magazynie wydanie kaw ze stanu; kompletując pakiet, Wysyłka korzysta z rezerwacji na pakiet z Magazynu. | Rozbieżność między skompletowanymi a wydanymi paczkami kawy, gdy kontrakt się zmieni. |
| Wysyłka → Subskrypcje | Customer–Supplier | Wysyłka | Subskrypcje potrzebują tylko faktu „Nadano przesyłkę” dla pakietów cyklu, żeby zakończyć realizację. | Opóźnione zdarzenie nadania trzyma subskrypcję w stanie W realizacji. |
| Operator płatności → Płatności | Anti-Corruption Layer | Płatności (nasz model); operator dyktuje tylko swój kontrakt, tłumaczony na granicy | Obcy model (kwoty jako tekst, własne kody odrzuceń i identyfikatory) skaziłby nasz język; tłumaczymy go na granicy. | Koszt utrzymania translatora i ryzyko błędu tłumaczenia przy zmianie API operatora. |
| Kurier → Wysyłka | Anti-Corruption Layer | Wysyłka (nasz model); kurier dyktuje tylko swój kontrakt | Słownik kuriera koliduje z naszym („paczka” to u nas paczka kawy, a u kuriera przesyłka), a sposobów dostawy może być kilka; adapter tłumaczy statusy i numer przesyłki. | Każdy nowy przewoźnik to nowy adapter. |

## Anti-Corruption Layer: Płatności i operator płatności

Granica chroni Płatności przed modelem operatora. Port leży w `services/payments/src/application/ports`, a translator i adapter w `services/payments/src/infrastructure/acl`. Adapter implementuje port: odczytuje `mandate_ref` zapisany przy Podpiętej karcie, tłumaczy żądanie translatorem (czyste funkcje), wysyła je do operatora i tłumaczy odpowiedź z powrotem. Numeru karty nie przechowujemy: `CreditCardService` w usłudze `payments` waliduje go przy podpinaniu karty i od razu przekazuje operatorowi.

```mermaid
flowchart LR
    App["Warstwa aplikacji<br/>(Płatności)"] -->|"chargeCard(paymentId, attempt, cardMandateId, Money)"| Port["Port<br/>PaymentProviderPort"]
    Port --> Tr["Translator<br/>PaymentProviderChargeTranslator"]
    Tr -->|"żądanie operatora:<br/>amount 129.99, currency PLN, mandate_ref,<br/>idempotency_key"| Ad["Adapter<br/>PaymentProviderAdapter"]
    Ad -->|"HTTPS POST /charges"| Op["Operator płatności"]
    Op -->|"201 status succeeded, charge_id"| Ad
    Ad --> Tr
    Tr -->|"CardChargeResult: CHARGED"| App
    Op -.->|"402 error_code card_declined"| Ad
    Tr -.->|"CardChargeResult: REJECTED, CARD_DECLINED"| App
    Ad -.->|"timeout albo 5xx:<br/>PaymentProviderUnavailableException"| App
```

Linia przerywana to ścieżki błędu. Odrzucenie karty to spodziewany wynik biznesowy, więc wraca jako wynik `REJECTED` i kończy się zdarzeniem „Odrzucono płatność”. Awaria operatora jest przejściowa, więc kończy się wyjątkiem integracyjnym i ponowieniem.

Port nazwany według słownika (Operator płatności, `PaymentProvider`), w TypeScript ([ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)):

```typescript
export type RejectionReason = 'CARD_DECLINED' | 'INSUFFICIENT_FUNDS' | 'CARD_EXPIRED';

export type CardChargeResult =
  | { outcome: 'CHARGED'; chargeReference: string; chargedAt: Date }
  | { outcome: 'REJECTED'; reason: RejectionReason };

export abstract class PaymentProviderPort {
  // Obciąża podpiętą kartę klienta kwotą płatności. Ponowienie tej samej próby
  // (attempt) po timeoucie nie obciąża karty drugi raz.
  abstract chargeCard(
    paymentId: PaymentId,
    attempt: number,
    cardMandateId: CardMandateId,
    amount: Money,
  ): Promise<CardChargeResult>;

  // Sprawdza, czy podpięta karta działa (np. przed wznowieniem subskrypcji po braku płatności).
  abstract isCardWorking(cardMandateId: CardMandateId): Promise<boolean>;
}
```

| Obcy element (operator płatności) | Nasz model | Reguła tłumaczenia |
| --- | --- | --- |
| `amount: "129.99"` i `currency: "PLN"` | `Money` (12 999 groszy, [obiekt wartości](aggregates-and-invariants.md#obiekty-wartości)) | Translator czyta kwotę bez zależności od ustawień regionalnych; waluta inna niż PLN to błąd kontraktu operatora: `PaymentProviderContractException`, wyjątek integracyjny bez ponowienia. |
| `mandate_ref` | `CardMandateId` | Identyfikator zgody operatora zapisany przy Podpiętej karcie; w żądaniu tłumaczony z powrotem. |
| `idempotency_key` | `PaymentId` i numer próby (`attempt`) | Translator składa klucz z obu wartości. Gdy operator obciążył kartę, ale odpowiedź przepadła, ponowienie z tym samym kluczem zwraca wynik pierwszego obciążenia. Kolejna próba po odrzuceniu ma nowy numer, więc i nowy klucz. |
| `charge_id` | `chargeReference` w `CardChargeResult` | Tylko do uzgodnień z operatorem; nie staje się naszym identyfikatorem płatności. |
| `error_code`: `card_declined`, `insufficient_funds`, `expired_card` | `RejectionReason`: `CARD_DECLINED`, `INSUFFICIENT_FUNDS`, `CARD_EXPIRED` | Wynik `REJECTED`, zdarzenie „Odrzucono płatność”, ponowienie według polityki; przy `CARD_EXPIRED` klient musi podpiąć nową kartę. |
| HTTP 5xx, timeout | `PaymentProviderUnavailableException` | Wyjątek integracyjny (przejściowy): ponowienie tej samej próby. |
| nieznany `error_code` | `PaymentProviderContractException` | Wyjątek integracyjny bez ponowienia, z alertem: ta sama próba ma ten sam klucz, więc operator zwróciłby ten sam kod. |
