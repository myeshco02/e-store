# e-store-anc

Backend systemu e-commerce zbudowany zgodnie z Clean Architecture, DDD i TDD, rozwijany docelowo do mikroserwisów komunikujących się ze sobą.

Materiały kursu „Zaawansowany ASP.NET Core”, na których opiera się projekt, pokazują przykłady w .NET; ten projekt realizuje te same wzorce w **NestJS + TypeScript** z **Prismą** jako ORM. Uzasadnienie i odpowiedniki narzędzi: [ADR-001](docs/adr/ADR-001-nestjs-typescript-zamiast-dotnet.md), [ADR-002](docs/adr/ADR-002-prisma-z-osobnym-modelem-persystencji.md).

## Status

Etap startowy: dokumentacja i decyzje. Kod, instrukcja uruchomienia i struktura repozytorium pojawią się po ustaleniu struktury monorepo.

## Dokumentacja

| Ścieżka | Zawartość |
| --- | --- |
| [`docs/adr/`](docs/adr/) | decyzje architektoniczne (ADR) |
| `docs/architecture/` | model domeny, maszyny stanów, mapa kontekstów, polityki odporności |
| `docs/contracts/` | kontrakty OpenAPI usług |
| [`AGENTS.md`](AGENTS.md) | zasady pracy dla agentów AI |
