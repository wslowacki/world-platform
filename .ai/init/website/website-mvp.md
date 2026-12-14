# MVP: Strona świata i design system (React + Next.js)

Repozytorium: `platform` (`packages/tokens`, `packages/ui`, `packages/eslint-plugin-ds`, `packages/player`, `apps/docs`, `apps/web`). Korzysta z `packages/engine`: `player` tylko z `engine/runtime`, build strony z `engine/compiler` i eksportu paczki. Nadrzędne są `website-prd.md` i `website-tech-stack.md`. Termin: etap A (design system i publiczny Storybook) do 17 stycznia jako część wersji pokazowej, etap B (szkielet strony PL i EN) do końca stycznia, odtwarzacz po kamieniu 2a silnika.

### Główny problem
Setting nie ma miejsca, w którym czytelnik może poznać świat i za darmo spróbować gry. Bez tego nie ma z czego budować odbiorców dla PDF na DriveThruRPG, Patreona i gry na Steamie.

### Najmniejszy zestaw funkcjonalności
- Design system jako identyfikacja wizualna settingu: tokeny (kolory, typografia, odstępy, ruch), motyw jasny i ciemny, 8–10 komponentów z pełną obsługą klawiatury
- Storybook z dokumentacją komponentów, testami interakcji i testami dostępności, wdrożony publicznie; obowiązkowe testy wizualnej regresji w CI
- Własne reguły ESLint pilnujące używania tokenów oraz `AGENTS.md` i skille opisujące, jak agent AI ma tworzyć komponenty (agent nie tworzy treści settingu)
- Strona główna, leksykon świata (postacie, miejsca, frakcje) i opowiadania w MDX
- Odtwarzacz mini gry paragrafowej w przeglądarce (na silniku), z zapisem postępu w przeglądarce i obsługą czytników ekranu
- Build strony pobiera repo `content`, waliduje gry i buduje z nich paczki; błąd walidacji przerywa build
- Podstawowe SEO: tytuły, opisy, Open Graph, mapa strony

### Co NIE wchodzi w zakres MVP
- Konta użytkowników i logowanie przez Patreon (etap 2)
- Treści płatne i sklep
- CMS (treści leżą w MDX w repozytorium treści)
- Komentarze i funkcje społecznościowe
- Newsletter
- Języki inne niż polski i angielski (strona jest w PL i EN)
- Serwer MCP dla design systemu (etap 2)

### Kryteria sukcesu
- Lighthouse na mobile co najmniej 95 w każdej kategorii; w danych od użytkowników LCP poniżej 2,5 s, INP poniżej 200 ms, CLS poniżej 0,1
- Co najmniej 30% osób, które zaczną mini grę, dochodzi do zakończenia
- Test moderowany: co najmniej 5 osób z grupy docelowej, z których co najmniej 3 kończą grę
- Każdy komponent ma story, test dostępności bez błędów i zrzut w wizualnej regresji
- Publiczny link do repozytorium i Storybooka od 18 stycznia (wersja pokazowa); link do strony po etapie B

## Rejestr zmian

- 14 grudnia 2026: spójność z PRD po przeglądzie `.ai/init/przeglad-prd-zmiany.md` (A7, A9, A11, B5, B6).
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
