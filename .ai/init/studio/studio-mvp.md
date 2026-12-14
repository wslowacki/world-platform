# MVP: Studio autora i backend platformy (Angular + NestJS)

Repozytorium: `platform` (`apps/studio`, `apps/api`, `packages/studio-contracts`). Silnik i tokeny importuje bezpośrednio z pakietów w tym samym monorepo. Nadrzędne są `studio-prd.md` i `studio-tech-stack.md`. Studio powstaje po wersji pokazowej (17 stycznia); kamienie S1–S3 nie mają dat, orientacyjny termin MVP to 22 lutego.

### Główny problem
Pisząc grę na kilkaset paragrafów w plikach tekstowych, trudno zobaczyć jej strukturę, sprawdzić ścieżki i wrócić do wcześniejszej wersji. Przygotowanie PDF do wydania wymaga ręcznej pracy przy każdej poprawce.

### Najmniejszy zestaw funkcjonalności
- Lokalny dostęp autora (token lokalny, interfejs gotowy na OIDC) i lista projektów gier
- Edytor paragrafu: tekst, wybory, warunki, słowa kodowe i przedmioty w formularzu generowanym z JSON Schema (Signal Forms), z autozapisem (NgRx Signal Store, potok RxJS)
- Widok grafu całej gry z nawigacją do paragrafu i wyróżnieniem błędów
- Walidacja na żywo (`engine/compiler` w Web Workerze, żeby nie blokować edytora) z listą problemów i przejściem do miejsca błędu
- Tryb testowej rozgrywki (`engine/runtime`, własny panel w Angularze, bez `packages/player`) od dowolnego paragrafu, z ręcznie ustawionym stanem startowym i podglądem stanu (słowa kodowe, inwentarz)
- Historia wersji (migawki) z możliwością przywrócenia
- Eksport do PDF i paczki gry jako zadanie w tle, z postępem
- Synchronizacja z repozytorium `content`: import przez parser, eksport przez serializer silnika do lokalnej kopii `content` (commit i push robi autor)
- API (NestJS): dostęp, projekty, paragrafy, wersje, ponowna walidacja każdego zapisu po stronie serwera, kolejka zadań eksportu (worker wywołuje `engine/export`, PDF powstaje tylko w Node.js); OpenAPI i wspólne kontrakty w `packages/studio-contracts`, klient przez `HttpClient`
- Nagranie Studia na grze demonstracyjnej w README `platform`

### Co NIE wchodzi w zakres MVP
- Współpraca wielu autorów na żywo
- Studio jako usługa dla innych autorów (multi-tenant, rozliczenia)
- Logowanie czytelników, Patreon, płatności i klucze licencyjne (następny etap backendu)
- Edycja połączeń przeciąganiem na grafie
- Podpowiedzi AI przy pisaniu
- Wersja mobilna
- Rozdziały i wyciszanie reguł walidacji
- Publiczny tryb demo (statyczny build z atrapą API)

### Kryteria sukcesu
- Co najmniej 150 paragrafów pierwszej gry powstaje w Studiu
- PDF wyeksportowany ze Studia przechodzi publikację na DriveThruRPG bez ręcznych poprawek
- Autozapis nie gubi danych: testy E2E z utratą sieci i równoległą edycją w dwóch kartach przechodzą
- Walidacja gry z 500 paragrafami zwraca wynik w mniej niż 500 ms; graf 500 węzłów przewija się bez zacięć
- Nowa osoba uruchamia projekt z `docs/onboarding.md` w mniej niż 15 minut

## Rejestr zmian

- 14 grudnia 2026: spójność z PRD i stackiem po przeglądzie `.ai/init/przeglad-prd-zmiany.md` (A9, A11, B1, B2, B3, B4).
