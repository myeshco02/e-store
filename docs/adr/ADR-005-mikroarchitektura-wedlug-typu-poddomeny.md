# ADR-005: Mikroarchitektura usługi według złożoności kontekstu, bez wspólnego jądra

* **Status:** Accepted
* **Data:** 2026-12-18
* **Autorzy:** Mieszko
* **Kontekst projektu:** e-store, wnętrze każdej usługi w `services/<context>/` i kod wspólny między usługami

## 1. Kontekst i problem

[ADR-003](ADR-003-monorepo-usluga-na-bounded-context.md) daje każdemu bounded context własną usługę z czterema warstwami: `domain`, `application`, `infrastructure`, `presentation`. Konteksty różnią się jednak wagą: Subskrypcje są rdzeniem z maszyną stanów i niezmiennikami, a Dokumenty sprzedaży czy Katalog to głównie zapis i odczyt danych ([mapa kontekstów](../architecture/context-map.md)). Trzeba ustalić, czy wszystkie usługi mają ten sam pełny model domenowy, oraz domknąć otwarty punkt z ADR-003: co z kodem wspólnym (`Money`, `DomainException`, typy brandowane).

Siły:

* **Złożoność reguł.** Pełny model domenowy opłaca się tam, gdzie są niezmienniki i stany; w prostym kontekście to warstwy bez treści.
* **Spójność repozytorium.** Te same reguły zależności (`domain` bez frameworków, porty w `application`) mają działać w każdej usłudze, żeby testy architektury były proste.
* **Niezależność kontekstów.** Konteksty nie importują się nawzajem; wspólna paczka byłaby wyjątkiem od tej reguły.

## 2. Rozważane opcje

1. **Opcja A: ten sam pełny model (Rich Domain Model + Clean Architecture) w każdej usłudze.**
   * Zalety: jeden szablon, zero decyzji przy nowej usłudze.
   * Wady: w kontekstach bez niezmienników agregaty tylko przepisują dane; więcej kodu bez korzyści.

2. **Opcja B: wariant według złożoności kontekstu.** Rich Domain Model + Clean Architecture tam, gdzie są niezmienniki; Transaction Script w kontekstach prostych.
   * Zalety: kod odpowiada złożoności; rdzeń dostaje pełną ochronę reguł.
   * Wady: dwa warianty do znania; kontekst, który urośnie, trzeba świadomie przenieść na bogaty model.

3. **Kod wspólny jako paczka `packages/shared-kernel` (Shared Kernel).**
   * Zalety: jedna implementacja `Money`.
   * Wady: wspólny cykl wydań i ryzyko, że paczka obrośnie w encje; łamie regułę „konteksty się nie importują”.

4. **Kod wspólny jako kopia w każdej usłudze.**
   * Zalety: pełna niezależność usług; typy są małe i stabilne.
   * Wady: zmiana `Money` (np. operacja procentowa) trafia do kilku kopii.

## 3. Decyzja

Wybieram **Opcję B** i **kopię kodu wspólnego w każdej usłudze**, ponieważ różnica złożoności między kontekstami jest duża, a typy wspólne są małe i rzadko się zmieniają. Bogaty model dostają konteksty z niezmiennikami albo z rozgałęzionym cyklem życia z limitami czasu i ponowieniami (liniowe kroki, jak w Wysyłce, tego nie wymagają), także dwa Supporting (Sprzedaż, Magazyn) i Generic (Płatności); klasyfikacja mówi, co kupić albo uprościć, a nie ile reguł ma model.

Warianty (przypisanie kontekstów jest w [mapie kontekstów](../architecture/context-map.md#konteksty-i-ich-klasyfikacja)):

| Wariant | Konteksty | Wnętrze usługi |
| --- | --- | --- |
| Rich Domain Model + Clean Architecture | Subskrypcje, Sprzedaż, Magazyn, Płatności | Agregaty z niezmiennikami i rozgałęzionym cyklem życia w `domain`; przypadki użycia i porty w `application`. |
| Transaction Script | Katalog, Wysyłka, Dokumenty sprzedaży | Logika w serwisach `application`; `domain` z prostymi encjami, obiektami wartości i wyjątkami, bez niezmienników w encjach. |

Integracje z systemami zewnętrznymi (operator płatności, kurier) w obu wariantach idą przez port i Anti-Corruption Layer w `infrastructure`.

W obu wariantach obowiązuje ta sama reguła zależności z [`services/AGENTS.md`](../../services/AGENTS.md).

## 4. Konsekwencje

### Korzyści (+):
* Rdzeń (Subskrypcje) i konteksty z niezmiennikami mają pełną ochronę reguł w agregatach, a proste konteksty nie mają pustych warstw.
* Usługi nie mają zależności między sobą, więc każdą można wydzielić bez rozplątywania wspólnej paczki.

### Koszty i ryzyka do zaadresowania (-):
* Kontekst Transaction Script, w którym pojawią się niezmienniki (powielone warunki, sprzeczne stany), trzeba przenieść na bogaty model; decyzję zapisuje nowy ADR.
* Zmiana `Money` albo `DomainException` wymaga zmiany każdej kopii; zgodność kopii pilnują testy jednostkowe każdej usługi.
