# docs/AGENTS.md – reguły dokumentacji

Uzupełnia [główny `AGENTS.md`](../AGENTS.md) (zasada harcerza, linki, mapa dokumentów). Obowiązuje przy każdej zmianie w `docs/`.

## 1. Zakres i język

- Dokumentacja opisuje system: decyzje, model, kontrakty. Po polsku; nazwy z kodu (klasy, wyjątki, endpointy) w oryginale.
- Odwołania do zadań kursu (numery labów, DoD) tylko w `docs/labs/`. Bez ocen i uwag o przebiegu zajęć.
- Różnice względem materiałów kursu (odpowiednik .NET → TypeScript, poprawka, prostsze rozwiązanie) opisuj wprost, z powodem.

## 2. Spójność

Dokumenty muszą być ze sobą zgodne: te same nazwy usług, agregatów, niezmienników, wyjątków, endpointów, topiców i zdarzeń w `docs/architecture/`, `docs/adr/`, `docs/contracts/` i w kodzie. Zmieniasz nazwę lub regułę w jednym miejscu → poprawiasz wszystkie miejsca, które jej używają, w tej samej zmianie.

## 3. Rodzaje dokumentów

| Katalog | Zasady |
| --- | --- |
| `docs/adr/` | Format Nygarda, plik `ADR-NNN-krotki-opis.md`. Każda nowa decyzja architektoniczna → nowy ADR; przyjętej decyzji nie łamie się bez nowego ADR, który ją zastępuje. |
| `docs/architecture/` | Model domeny, maszyny stanów (`stateDiagram-*.md`), mapa kontekstów, funkcje przystosowania i pozostałe specyfikacje. Diagramy jako bloki `mermaid`. |
| `docs/contracts/` | Kontrakty OpenAPI usług (`openapi-<service>.yaml`). |
| `docs/labs/` | Raporty z laboratoriów według [`docs/labs/README.md`](labs/README.md); pisze je skill [`lab-report`](../.claude/skills/lab-report/SKILL.md). |
