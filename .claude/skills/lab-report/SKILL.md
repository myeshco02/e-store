---
name: lab-report
description: Przegląd projektu e-store względem zadania z laboratorium (polecenia i kryteria odbioru DoD) i zapis raportu docs/labs/lab-NN.md. Użyj po zakończeniu zadania z laboratorium albo gdy trzeba sprawdzić, jak repozytorium spełnia wymagania konkretnego laba.
---

# Raport z laboratorium

Raport mapuje wymagania zadania na pliki w repozytorium tak, żeby osoba lub agent sprawdzający mógł każde wymaganie zweryfikować bez zgadywania.

Dotyczy kursu ANC. Lab AA nie ma raportu: jego artefakty w `docs/architecture/`, `docs/contracts/` i `docs/adr/` dostają tylko wiersz w tabeli AA w [`docs/labs/README.md`](../../../docs/labs/README.md) i tag (sekcja „Po scaleniu PR”).

## Wejście

- Numer laba i treść zadania: polecenia oraz kryteria odbioru (DoD). Jeśli treści zadania nie masz, poproś o nią użytkownika; nie odtwarzaj jej z pamięci.
- Stan repozytorium po zakończeniu zadania.

## Procedura

1. **Zbierz wymagania.** Wypisz każde polecenie i każde kryterium DoD jako osobny wiersz. Nic nie łącz ani nie pomijaj.
2. **Znajdź dowód dla każdego wiersza:** plik, klasa, test, commit albo komenda. Sprawdzaj w kodzie, nie z pamięci.
3. **Oceń stan:** `spełnione`, `spełnione (odpowiednikiem)` albo `niespełnione`. Wymaganie niespełnione lub zrealizowane inaczej opisz wprost.
4. **Zbierz odstępstwa** zgodnie z sekcją „Cel i zasada nadrzędna” w [`AGENTS.md`](../../../AGENTS.md): odpowiednik narzędzia .NET, inna nazwa, poprawka błędu w przykładzie, rozwiązanie prostsze lub poprawniejsze architektonicznie. Każde z powodem; decyzje architektoniczne mają ADR, do którego odsyłasz.
5. **Uruchom weryfikację:** `pnpm build`, `pnpm test`, `pnpm lint`; liczby testów w raporcie bierz z tego uruchomienia. Dla API podaj żądania HTTP z oczekiwanymi wynikami.
6. **Zapisz** `docs/labs/lab-NN.md` według sekcji z [`docs/labs/README.md`](../../../docs/labs/README.md) (Zakres, Realizacja z tabelą DoD, Odstępstwa od materiałów, Weryfikacja) i dopisz wiersz do tabeli w tym pliku.
7. **Sprawdź raport:** każdy odnośnik prowadzi do istniejącego pliku (ścieżki relatywne), hashe commitów istnieją (`git log`), w treści nie ma ocen ani uwag o przebiegu zajęć.

## Po scaleniu PR

Gdy PR laba jest scalony do `main`, a CI na tym commicie jest zielone (proces z sekcji 5 [`AGENTS.md`](../../../AGENTS.md)):

1. `git tag -a <kurs>-lab-NN -m "<Kurs> Lab N: <temat>"` na commicie scalenia i `git push origin <kurs>-lab-NN`.
2. W tabeli w `docs/labs/README.md` uzupełnij kolumnę „Stan” linkiem `https://github.com/myeshco02/e-store/tree/<kurs>-lab-NN`.

## Zasady

- Raport opisuje projekt, nie przebieg pracy: bez narracji „najpierw zrobiłem…”, chyba że kolejność jest wymaganiem zadania (np. cykl Red → Green widoczny w historii commitów).
- Zwięźle: tabela zamiast prozy, jedno miejsce dla każdej informacji, odnośniki zamiast powtórzeń.
