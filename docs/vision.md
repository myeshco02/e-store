# Wizja produktu

e-store to backend sklepu internetowego średniej palarni kawy speciality. Dokument opisuje, co sklep sprzedaje, komu i czym się wyróżnia. Model domeny (zdarzenia, agregaty, niezmienniki, granice kontekstów) wynika z sesji Event Storming i jest w `docs/architecture/`; decyzje o podziale na usługi są w [`docs/adr/`](adr/).

## Co sprzedajemy i komu

- **Palarnia:** zespół 10–20 osób bez działów; kawy speciality w krótkich seriach oraz kawy codzienne.
- **Klient indywidualny (B2C)** to główny kanał, w pełni obsługiwany przez system: zakupy jednorazowe i subskrypcja.
- **Klient firmowy (B2B)** składa w systemie zapytanie ofertowe, które Manager obsługuje ręcznie. Takich zamówień jest mało, ale są duże.
- **Wypalamy na stan.** Partia wypału zasila stan sklepu; wypał nie jest krokiem realizacji zamówienia.

## Wyróżnik: subskrypcja i świeżość

Klient co miesiąc dostaje świeżo wypaloną kawę, za każdym razem nowe kawy; celem jest najwyżej 14 dni od wypału. Wybiera rodzaj pakietu (espresso albo przelew), liczbę pakietów i tydzień wysyłki; skład pakietu wynika z półek oferty i reguły rotacji. Stan prowadzimy w partiach z datą wypału, więc system wie, jak świeża jest każda sztuka. Starsze partie trafiają do sprzedaży z przeceną, a najstarsze wypadają z oferty.

## Oferta

- **Karta kawy:** fakty o kawie (skład i pochodzenie, profil palenia, nuty smakowe), zmieniane rzadko.
- **Oferta:** decyzje sprzedażowe: opis, metoda parzenia (espresso, przelew), półka (Klasyczna, Odkrywcza, Rarytas), opakowania i ceny, kawy promowane na stronie głównej.
- **Premiery limited:** mikroloty sprzedawane jednorazowo, z ograniczoną pulą i limitem na klienta.
- **Promocje:** akcje czasowe, kody rabatowe i rabat za zapis do newslettera. Promocje się nie łączą.
- **Reguły sprzedaży ustawia firma:** limity na klienta, progi, czasy rezerwacji i zasady kodów rabatowych zmienia się w systemie, bez zmian w kodzie.

## Główny przepływ

1. Pracownik palarni przyjmuje partię wypału.
2. Klient zakłada subskrypcję: rodzaj i liczba pakietów, tura, adres, karta płatnicza.
3. Pakiety wysyłamy w cotygodniowych turach. Na 3 dni przed wysyłką zamykamy zmiany, a operator płatności obciąża kartę; powstaje paragon albo faktura.
4. Pracownik palarni ustala skład pakietu ze świeżych partii, a system rezerwuje kawy do opłaconych pakietów.
5. Przesyłka wyjeżdża, a klient dostaje powiadomienie w czasie rzeczywistym.

Gdy płatność się nie uda, system ponawia obciążenie. Po trzech nieudanych próbach pakiet nie wyjeżdża, a subskrypcja zostaje wstrzymana. Obok subskrypcji działa sprzedaż jednorazowa, w tym premiery limited, w których wielu klientów walczy o ostatnie sztuki.

## Role

| Rola | Uprawnienia |
| --- | --- |
| Klient | własne konto, zamówienia, subskrypcje i zwroty |
| Manager | wszystkie operacje sklepu: karty kaw, oferta, partie, promocje, zwroty, zapytania B2B |
| Administrator | to co Manager oraz konta pracowników i role |

## Systemy zewnętrzne

- Operator płatności.
- Kurier.
- Opcjonalnie sklep partnera, który sprzedaje z naszego stanu (uproszczony dropshipping).

## Poza zakresem

- Produkcja: planowanie wypałów, zielona kawa, profile palenia.
- Pełne B2B: cenniki, limity kredytowe, zamówienia hurtowe w systemie.
- Fiskalizacja i KSeF: dokumenty sprzedaży powstają w systemie, bez kasy fiskalnej i wysyłki do KSeF.
- Fizyczna logistyka magazynu; zwrócone sztuki nie wracają na stan.
- Rekomendacje, recenzje, preferencje klienta w subskrypcji.
- Frontend, wiele walut, wysyłka zagraniczna.

## Punkt wyjścia w kodzie

Usługa `catalog` (produkty i kategorie) rozwija się w katalog z ofertą, a `payments` obsługuje płatności kartą. Kolejne usługi wynikają z granic kontekstów ustalonych na Event Stormingu.
