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
| `vision.md` | Wizja produktu: oferta, odbiorcy, wyróżnik, role, zakres. Bez modelu domeny (agregaty, niezmienniki, granice), który ma miejsce w `docs/architecture/`. |
| `docs/adr/` | Format Nygarda, plik `ADR-NNN-krotki-opis.md`. Każda nowa decyzja architektoniczna → nowy ADR; przyjętej decyzji nie łamie się bez nowego ADR, który ją zastępuje. |
| `docs/architecture/` | Model domeny, maszyny stanów (`stateDiagram-*.md`), mapa kontekstów, funkcje przystosowania i pozostałe specyfikacje. Diagramy jako bloki `mermaid`. Tablica Event Storming (narzędzie zewnętrzne): `event-storming.md` z eksportem `event-storming.png` i linkiem do tablicy; po zmianie tablicy podmieniasz eksport. |
| `docs/contracts/` | Kontrakty OpenAPI 3.1 usług (`openapi-<service>.yaml`), pisane przed kodem i zmieniane według [ADR-006](adr/ADR-006-wersjonowanie-api.md). Nowy plik dopisujesz do `apis` w [`redocly.yaml`](../redocly.yaml); sprawdza go `pnpm lint`. |
| `docs/labs/` | Raporty z laboratoriów ANC i tabela artefaktów AA według [`docs/labs/README.md`](labs/README.md); raporty pisze skill [`lab-report`](../.claude/skills/lab-report/SKILL.md). |

## 4. Sprawdzanie

Odnośniki relatywne i kotwice w plikach `*.md` sprawdza CI (zadanie `docs-links`, lychee w trybie offline). Lokalnie, z korzenia repo:

```bash
docker run --rm -v "$PWD":/input:ro -w /input lycheeverse/lychee --offline --include-fragments --exclude-path node_modules --exclude-path .claude/worktrees './**/*.md'
```
