# Mapa kontekstów

Strategiczny obraz systemu: które konteksty są najważniejsze, jak się ze sobą komunikują i gdzie chronimy nasz język przed obcym modelem. Konteksty i zdarzenia pochodzą z [tablicy Event Storming](event-storming.md), agregaty i niezmienniki z [`aggregates-and-invariants.md`](aggregates-and-invariants.md), a wybór mikroarchitektury uzasadnia [ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md).

## Konteksty i ich klasyfikacja

Katalog nie był częścią sesji Event Storming (zarządzanie ofertą leży poza jej zakresem), ale jest na mapie, bo Sprzedaż i Subskrypcje czytają z niego ofertę, a w kodzie istnieje już usługa `catalog`.

| Kontekst | Klasyfikacja | Główne agregaty | Uzasadnienie biznesowe | Mikroarchitektura wewnątrz modułu |
| --- | --- | --- | --- | --- |
| Subskrypcje | Core | Subskrypcja, Tura wysyłek | Comiesięczny pakiet świeżej kawy z wybraną turą, planowaniem zmian i wstrzymaniem to wyróżnik palarni; sklepy z kawą zwykle sprzedają tylko jednorazowo. Reguły (zamknięcie zmian, limit wstrzymania, plan) będą się zmieniać razem z ofertą. | Rich Domain Model + Clean Architecture: maszyna stanów i niezmienniki INV-01–04 żyją w agregacie, a polityki tylko wydają komendy. |
| Sprzedaż | Supporting, na granicy z Core | Koszyk, Zamówienie | Koszyk i zamówienie działają jak u konkurencji, ale premiery limited z limitem na klienta, rezerwacja na czas zakupu i niełączące się promocje to reguły, które ustalamy i zmieniamy sami. | Rich Domain Model + Clean Architecture: limity, rezerwacja i zasada „obowiązuje większy rabat” to niezmienniki, a nie CRUD. |
| Magazyn | Supporting | Stan kawy (z partiami) | Świeżość wspiera wyróżnik, ale prowadzenie stanu i rezerwacji to rozwiązany problem; magazyn jest świadomie prosty, bez pełnego WMS. | Rich Domain Model + Clean Architecture: INV-05–06 i wyścig o ostatnią paczkę wymagają spójności w jednym agregacie. |
| Katalog | Supporting | Kawa | Karta kawy i oferta (półki, opakowania, ceny) to typowe zarządzanie produktem; wartość daje treść, nie model. | Transaction Script: edycja i odczyt oferty bez złożonych reguł. |
| Wysyłka | Supporting | Przesyłka | Mielenie na życzenie, kompletacja i nadanie to logistyka bez przewagi; doręczenie robi kurier. | Transaction Script z adapterem kuriera: kroki kompletacji są liniowe. |
| Płatności | Generic | Płatność, Podpięta karta | Obciążanie kart robi operator płatności; po naszej stronie zostaje czas na płatność, ponowienia i zgoda na obciążanie. | Transaction Script + Anti-Corruption Layer do operatora płatności: najważniejsza jest granica z obcym modelem. |
| Dokumenty sprzedaży | Generic | Dokument sprzedaży | Paragon i faktura według przepisów podatkowych; każdy sklep robi to tak samo. | Transaction Script: dokument powstaje z danych opłaconego zamówienia. |

## Karta Bounded Context Canvas: Subskrypcje

| Pole | Treść |
| --- | --- |
| Nazwa i cel | Subskrypcje: comiesięczna dostawa świeżej kawy w wybranej turze, którą klient zmienia, wstrzymuje albo kończy bez kontaktu ze sklepem. |
| Klasyfikacja strategiczna | Core; źródło przychodu cyklicznego; budowane samodzielnie, bo gotowe systemy subskrypcji nie znają tur, świeżości ani planowania zmian w realizacji. |
| Język (Ubiquitous Language) | Subskrypcja, Rodzaj pakietu, Liczba pakietów, Tura subskrypcji, Cykl miesięczny, Realizacja, Zaplanowana zmiana, Termin wznowienia ([słownik](event-storming.md#słownik-języka-wszechobecnego)). |
| Reguły biznesowe | INV-01 limit liczby pakietów, INV-02 operacje dozwolone według stanu, INV-03 jedna realizacja w cyklu, INV-04 działająca karta przy wznowieniu po braku płatności ([niezmienniki](aggregates-and-invariants.md#niezmienniki-biznesowe)); rodzaj pakietu i tura stałe; plan najwyżej jeden. |
| Komendy przychodzące | Od klienta: Załóż subskrypcję, Zmień liczbę pakietów, Wstrzymaj subskrypcję, Zrezygnuj z subskrypcji, Zaplanuj zmianę, Cofnij zaplanowaną zmianę, Wznów subskrypcję. Od polityk: Rozpocznij realizację, Zakończ realizację, Odnotuj brak płatności, Zakończ po terminie wznowienia. |
| Zapytania przychodzące | Moja subskrypcja (stan, plan, data najbliższej wysyłki, termin wznowienia); Pakiety, ceny i tury (najbliższe tury do wyboru). |
| Zdarzenia wychodzące | Założono subskrypcję, Zamknięto zmiany w turze, Rozpoczęto realizację, Ustalono standardowy skład pakietu, Zakończono realizację, Wstrzymano subskrypcję, Wznowiono subskrypcję, Zakończono subskrypcję. |
| Zależności | Katalog (Open Host Service: półki i ceny), Sprzedaż (Customer–Supplier: zamówienie z subskrypcji), Magazyn (Customer–Supplier: rezerwacja według składu tury), Płatności (Open Host Service: wynik obciążenia, stan karty), Wysyłka (Customer–Supplier: nadanie przesyłki). |

## Diagram mapy kontekstów

Krawędź biegnie od kontekstu upstream `[U]`, którego model spływa na innych, do kontekstu downstream `[D]`, który się do niego dostosowuje. Na etykiecie jest wzorzec relacji.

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
    Magazyn -->|"[U] → [D] Customer–Supplier"| Sprzedaz
    Subskrypcje -->|"[U] → [D] Customer–Supplier"| Sprzedaz
    Subskrypcje -->|"[U] → [D] Customer–Supplier"| Magazyn
    Sprzedaz -->|"[U] → [D] Customer–Supplier"| Platnosci
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Sprzedaz
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Subskrypcje
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Magazyn
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Wysylka
    Platnosci -->|"[U] → [D] Open Host Service + Published Language"| Dokumenty
    Sprzedaz -->|"[U] → [D] Conformist"| Dokumenty
    Magazyn -->|"[U] → [D] Customer–Supplier"| Wysylka
    Wysylka -->|"[U] → [D] Customer–Supplier"| Subskrypcje
    Operator -->|"[U] → [D] Anti-Corruption Layer"| Platnosci
    Kurier -->|"[U] → [D] Conformist"| Wysylka
```

Shared Kernel nie występuje: każda usługa ma własny `Money` i własny `DomainException`, bo konteksty nie importują się nawzajem ([ADR-005](../adr/ADR-005-mikroarchitektura-wedlug-typu-poddomeny.md)).

| Relacja (`[U]` → `[D]`) | Wzorzec | Kto dyktuje model | Dlaczego ten wzorzec | Główne ryzyko |
| --- | --- | --- | --- | --- |
| Katalog → Sprzedaż, Subskrypcje | Open Host Service + Published Language | Katalog | Jeden stabilny kontrakt oferty (kawa, opakowanie, cena, półka) dla dwóch odbiorców; żaden nie negocjuje osobnego. | Zmiana kontraktu oferty wymaga wersjonowania, bo dotyka obu odbiorców naraz. |
| Magazyn → Sprzedaż | Customer–Supplier | Magazyn, z uwzględnieniem potrzeb Sprzedaży | Rezerwacja w koszyku, jej przedłużenie na czas płatności i ostatnia sztuka to potrzeby Sprzedaży, które Magazyn realizuje w swoim modelu stanu. | Magazyn staje się wąskim gardłem, gdy Sprzedaż potrzebuje nowej reguły rezerwacji. |
| Subskrypcje → Sprzedaż | Customer–Supplier | Subskrypcje | Zamówienie z subskrypcji powstaje i jest anulowane na zdarzenia Subskrypcji; zespoły tej samej firmy uzgadniają kontrakt. | Zmiana w cyklu życia subskrypcji wymaga zmiany obsługi zamówień w Sprzedaży. |
| Subskrypcje → Magazyn | Customer–Supplier | Subskrypcje | Magazyn rezerwuje kawy według składu tury, który ustala się w Subskrypcjach. | Rozjazd znaczenia „pakietu” i „paczki kawy”, jeśli kontrakt składu nie używa słownika. |
| Sprzedaż → Płatności | Customer–Supplier | Sprzedaż | Płatność dotyczy jednego zamówienia: Sprzedaż przekazuje jego identyfikator, kwotę i czas na płatność. | Nowy rodzaj zamówienia (np. B2B) wymusza zmiany w Płatnościach. |
| Płatności → Sprzedaż, Subskrypcje, Magazyn, Wysyłka, Dokumenty sprzedaży | Open Host Service + Published Language | Płatności | Wynik płatności (Opłacono zamówienie, Odrzucono płatność, Upłynął czas na płatność) to jeden opublikowany kontrakt zdarzeń dla pięciu odbiorców. | Zmiana zdarzenia płatności dotyka wszystkich odbiorców; potrzebne wersjonowanie i zgodność wstecz. |
| Sprzedaż → Dokumenty sprzedaży | Conformist | Sprzedaż | Dokument przepisuje pozycje i kwoty zamówienia bez własnej interpretacji; tłumaczenie nic nie daje. | Zmiana modelu zamówienia przenosi się wprost na dokumenty. |
| Magazyn → Wysyłka | Customer–Supplier | Magazyn | Po kompletacji Wysyłka zleca wydanie kaw ze stanu w modelu Magazynu. | Rozbieżność między skompletowanymi a wydanymi paczkami kawy, gdy kontrakt się zmieni. |
| Wysyłka → Subskrypcje | Customer–Supplier | Wysyłka | Subskrypcje potrzebują tylko faktu „Nadano przesyłkę” dla pakietów cyklu, żeby zakończyć realizację. | Opóźnione zdarzenie nadania trzyma subskrypcję w stanie W realizacji. |
| Operator płatności → Płatności | Anti-Corruption Layer | Operator płatności | Obcy model (kwoty jako tekst, własne kody odrzuceń i identyfikatory) skaziłby nasz język; tłumaczymy go na granicy. | Koszt utrzymania translatora i ryzyko błędu tłumaczenia przy zmianie API operatora. |
| Kurier → Wysyłka | Conformist | Kurier | Wysyłka jest Supporting, a model kuriera (etykieta, numer przesyłki, statusy) jest prosty i stabilny; przyjmujemy go wprost. | Zmiana kuriera albo jego API wymaga zmian w Wysyłce. |

## Anti-Corruption Layer: Płatności i operator płatności

Granica chroni Płatności przed modelem operatora. Port leży w `services/payments/src/application/ports`, a translator i adapter w `services/payments/src/infrastructure/acl`. Adapter implementuje port: tłumaczy żądanie translatorem, wysyła je do operatora i tłumaczy odpowiedź z powrotem.

```mermaid
flowchart LR
    App["Warstwa aplikacji<br/>(Płatności)"] -->|"charge(paymentId, cardMandateId, Money)"| Port["Port<br/>CardChargePort"]
    Port --> Tr["Translator<br/>OperatorChargeTranslator"]
    Tr -->|"żądanie operatora:<br/>amount 129.99, currency PLN, mandate_ref"| Ad["Adapter<br/>OperatorCardChargeAdapter"]
    Ad -->|"HTTPS POST /charges"| Op["Operator płatności"]
    Op -->|"201 status succeeded, charge_id"| Ad
    Ad --> Tr
    Tr -->|"CardChargeResult: CHARGED"| App
    Op -.->|"402 error_code card_declined"| Ad
    Tr -.->|"CardChargeResult: REJECTED, CARD_DECLINED"| App
    Ad -.->|"timeout albo 5xx:<br/>PaymentProviderUnavailableException"| App
```

Linia przerywana to ścieżki błędu. Odrzucenie karty to spodziewany wynik biznesowy, więc wraca jako wynik `REJECTED` i kończy się zdarzeniem „Odrzucono płatność”. Awaria operatora jest przejściowa, więc kończy się wyjątkiem integracyjnym i ponowieniem.

Port w języku domeny (TypeScript, [ADR-001](../adr/ADR-001-nestjs-typescript-zamiast-dotnet.md)):

```typescript
export type RejectionReason = 'CARD_DECLINED' | 'INSUFFICIENT_FUNDS' | 'CARD_EXPIRED';

export type CardChargeResult =
  | { outcome: 'CHARGED'; chargeReference: string; chargedAt: Date }
  | { outcome: 'REJECTED'; reason: RejectionReason };

export abstract class CardChargePort {
  // Obciąża podpiętą kartę klienta kwotą płatności.
  abstract charge(
    paymentId: PaymentId,
    cardMandateId: CardMandateId,
    amount: Money,
  ): Promise<CardChargeResult>;

  // Sprawdza, czy podpięta karta działa (np. przed wznowieniem subskrypcji po braku płatności).
  abstract isCardWorking(cardMandateId: CardMandateId): Promise<boolean>;
}
```

| Obcy element (operator płatności) | Nasz model | Reguła tłumaczenia |
| --- | --- | --- |
| `amount: "129.99"` i `currency: "PLN"` | `Money` (12 999 groszy, [obiekt wartości](aggregates-and-invariants.md#obiekty-wartości)) | Translator czyta kwotę bez zależności od ustawień regionalnych; waluta inna niż PLN to błąd tłumaczenia. |
| `mandate_ref` | `CardMandateId` | Identyfikator zgody operatora zapisany przy Podpiętej karcie; w żądaniu tłumaczony z powrotem. |
| `charge_id` | `chargeReference` w `CardChargeResult` | Tylko do uzgodnień z operatorem; nie staje się naszym identyfikatorem płatności. |
| `error_code: "card_declined"` | `RejectionReason` `CARD_DECLINED` | Wynik `REJECTED`, zdarzenie „Odrzucono płatność”, ponowienie według polityki. |
| `error_code: "insufficient_funds"` | `RejectionReason` `INSUFFICIENT_FUNDS` | Jak wyżej. |
| `error_code: "expired_card"` | `RejectionReason` `CARD_EXPIRED` | Jak wyżej; klient musi podpiąć nową kartę. |
| HTTP 5xx, timeout, nieznany `error_code` | `PaymentProviderUnavailableException` | Wyjątek integracyjny (przejściowy): ponowienie, a nieznany kod także alert. |
