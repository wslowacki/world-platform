# Stack technologiczny - World Studio

Dokument uzupełnia PRD (`.ai/init/studio/studio-prd.md`) i zamyka kwestie odłożone w sekcji 4.4 PRD:

- wybór bibliotek: ORM i migracje, biblioteka grafu i układu, kolejka, klient API,
- progi dla ilustracji,
- sprzęt referencyjny do testów wydajności.

Jest spójny ze stackami silnika (`.ai/init/engine/engine-tech-stack.md`) i strony (`.ai/init/website/website-tech-stack.md`): to samo monorepo, ta sama zasada minimalnej liczby zależności, te same narzędzia testowe i zasady łańcucha dostaw.

Wersje bibliotek podane są jako główne linie aktualne w chwili pisania. Na starcie prac wybierana jest najnowsza stabilna wersja i przypinana w lockfile.

## 1. Ograniczenia wynikające z PRD

- Studio działa wyłącznie lokalnie, dla jednego użytkownika, uruchamiane jedną komendą docker-compose (FR-001).
- Walidacja i układ grafu nie mogą blokować edytora: działają w Web Workerach (FR-055, FR-072, FR-151).
- Wydajność dla gry z 500 paragrafami:
  - walidacja < 500 ms,
  - graf ≥ 50 klatek na sekundę, przeliczenie układu < 1 s,
  - od zaznaczenia węzła do edycji ≤ 1 s.
- Autozapis bez utraty danych: blokada optymistyczna, kolejka offline, konflikty (FR-049 do FR-054).
- `engine/export` (PDF przez Playwright i Chromium) działa wyłącznie w Node.js.
- Kontrakty jako schematy zod w `packages/studio-contracts`, z dokumentem OpenAPI generowanym i commitowanym (FR-130, FR-131).
- Wygląd oparty na `packages/tokens`, bez Reacta (`packages/ui` i `packages/player` są poza Studiem).
- Dane Studia poza monorepo, brak zewnętrznej telemetrii, usługi tylko na `127.0.0.1` (FR-002, FR-007, FR-135).
- `apps/studio` jest wizytówką Angulara w publicznym repo, więc kod ma używać idiomatycznego, aktualnego Angulara: standalone, sygnały, tryb bez zone.js, Signal Forms, `HttpClient` z interceptorami, NgRx Signal Store dla stanu domenowego i RxJS tam, gdzie modeluje prawdziwy problem asynchroniczny (autozapis, walidacja w Workerze, SSE).
- Zasada ogólna (wspólna z silnikiem i stroną): minimalna liczba zależności, każda z wyraźnym uzasadnieniem.

## 2. Fundament (wspólny z monorepo)

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Język | TypeScript 6.0 (strict), ESM | Wspólny dla całego monorepo. Angular 22 wymaga TypeScriptu 6.0 |
| Środowisko | Node 26 LTS | Zgodnie ze stackiem silnika |
| Monorepo | Nx 24 + pnpm 12 workspaces | `nx affected`, `enforce-module-boundaries`, generatory Angulara i NestJS |
| Schematy | zod 4 | Ten sam ekosystem co silnik. `z.toJSONSchema()` i `.meta()` dla formularzy (ZST-06) |
| Testy | Vitest 5 (jednostkowe, integracyjne), Playwright (E2E, wydajność) | Jedna wersja w monorepo, wspólna z silnikiem i stroną |
| Lint | ESLint (flat config) z `typescript-eslint`, `angular-eslint`, `no-restricted-imports` i `packages/eslint-plugin-ds` | Jeden linter i jedna bramka CI w całym monorepo, łącznie z szablonami Angulara (decyzja z 14 grudnia 2026) |
| Formatowanie | Prettier | Zgodnie z resztą monorepo |
| Commity | commitlint + Husky | Zgodnie ze stackiem strony |

## 3. Architektura uruchomieniowa

### 3.1. Usługi docker-compose

| Usługa | Obraz | Rola |
| --- | --- | --- |
| `db` | Własny obraz na bazie `postgres:17` z polskim słownikiem wyszukiwania (sekcja 6.4) | Baza danych i kolejka zadań |
| `app` | Node 26 slim + `git` + `postgresql-client` | NestJS: API, sesja, SSE oraz serwowanie zbudowanej aplikacji Angulara |
| `worker` | Oficjalny obraz Playwright (z Chromium) w wersji zgodnej z Playwright w lockfile, uruchamiany jako `pwuser` (bez uprawnień roota) z profilem seccomp dostarczanym przez Playwright | Zadania w tle: PDF, paczka, symulacja, pełna walidacja, publikacja, kopie zapasowe. Sandbox Chromium włączony (bez `--no-sandbox`, sekcja 6.4 stacku silnika) |

- Port `app` jest wystawiony wyłącznie na `127.0.0.1` (domyślnie `127.0.0.1:4300`). `db` nie wystawia portu na hosta. W trybie deweloperskim opcjonalnie `127.0.0.1:5433`.
- `app` i `worker` to ten sam kod (`apps/api`) z dwoma punktami wejścia (`main.ts` i `worker.ts`). Osobny kontener workera izoluje Chromium i długie zadania od API: awaria lub wyciek pamięci w eksporcie PDF nie zatrzymuje edycji.
- Woluminy i katalogi:
  - dane PostgreSQL: nazwany wolumen Dockera (poza monorepo, szybki także na macOS),
  - `STUDIO_DATA_DIR`: katalog podpięty z hosta. Zawiera ilustracje, token, logi i wyniki eksportów,
  - `STUDIO_BACKUP_DIR`: katalog podpięty z hosta, poza wolumenem bazy, na kopie zapasowe,
  - `CONTENT_DIR`: lokalna kopia repo `content`, podpięta do `app` i `worker`.
- `app` przy starcie odrzuca konfigurację, w której którykolwiek z tych katalogów leży wewnątrz monorepo (FR-007). Sprawdzenie porównuje ścieżki po `realpath`.

### 3.2. Jedno źródło (origin) dla aplikacji i API

- NestJS serwuje zbudowaną aplikację Angulara (`@nestjs/serve-static`) i API pod prefiksem `/api` z tego samego adresu.
- W trybie deweloperskim serwer deweloperski Angulara przekierowuje `/api` do NestJS (proxy).
- Skutki:
  - brak żądań między różnymi adresami, więc CORS jest wyłączony, a nie tylko restrykcyjny,
  - ciasteczko sesji `SameSite=Strict` działa bez wyjątków,
  - `EventSource` (SSE) wysyła ciasteczko automatycznie.
- Obrona w głąb: middleware odrzuca żądania zmieniające dane z nagłówkiem `Origin` lub `Sec-Fetch-Site` wskazującym inne źródło (FR-005).

### 3.3. Komendy

| Komenda | Działanie |
| --- | --- |
| `pnpm studio:up` | `docker compose up --build` z plikiem `.env`. Pierwsze uruchomienie tworzy `.env` z szablonu i pyta o `CONTENT_DIR` (albo używa gry demonstracyjnej) |
| `pnpm studio:dev` | Baza w Dockerze, NestJS i Angular lokalnie z przeładowaniem |
| `pnpm studio:backup` / `pnpm studio:restore <plik>` | Ręczna kopia i odtworzenie (FR-134) |

## 4. Frontend (`apps/studio`)

### 4.1. Framework i stan

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Framework | Angular (najnowsza stabilna linia), komponenty standalone, tryb bez zone.js | Wymóg PRD. Tryb bez zone.js upraszcza współpracę z CodeMirror, Cytoscape i Workerami (brak niepotrzebnej detekcji zmian) |
| Build | `@angular/build` (esbuild + Vite) | Domyślny builder, natywne Web Workery (`new Worker(new URL(...))`) |
| Stan domenowy | NgRx Signal Store (`@ngrx/signals`): osobne store'y dla projektu, paragrafów, kolejki autozapisu, zadań w tle i problemów walidacji. Asynchroniczne efekty przez `rxMethod` | Jawny podział stanu, metod i efektów, testowalny bez komponentów. Autozapis z kolejką offline, konflikty, zadania w tle i walidacja w Workerze to współbieżne źródła zmian, które łatwiej utrzymać w store niż w luźnych serwisach |
| Stan lokalny komponentów | Sygnały Angulara (`signal`, `computed`, `linkedSignal`) | Prosty stan widoku bez narzutu store'a |
| RxJS | Strumienie tam, gdzie modelują prawdziwy problem: potok autozapisu (sekcja 4.7), walidacja w Workerze (sekcja 4.6), zdarzenia SSE (sekcja 4.8), szybkie wyszukiwanie (`debounceTime` + `switchMap`). Testy marble (`TestScheduler`) dla potoków autozapisu i walidacji | Anulowanie, kolejność, ponawianie i łączenie źródeł zdarzeń są tu naturalne. Zasada minimalnej liczby zależności: RxJS jest już zależnością Angulara, a NgRx Signal Store to jedna mała zależność z jasnym uzasadnieniem |
| Formularze | Signal Forms budowane dynamicznie z JSON Schema (sekcja 4.3) | Aktualne API Angulara, stabilne od Angulara 22, spójne z sygnałami. Reactive Forms nie są używane w nowych formularzach |
| Prymitywy dostępności | Angular CDK: `Overlay`, `Dialog`, `A11y` (FocusTrap, LiveAnnouncer, FocusKeyManager), `DragDrop` (kolejność wyborów), `Scrolling` (listy wirtualne). Do rozważenia przy S1: Angular Aria dla listy, zakładek i comboboxa | Sprawdzone wzorce klawiatury i fokusu bez narzuconych stylów |
| Komponenty | Własne, proste komponenty (przycisk, pole, lista, panel, zakładki, toast) stylowane zmiennymi CSS z `packages/tokens` | Spójność z design systemem strony bez Reacta. Bez Angular Material: jego motywy nie wspierają tokenów DTCG bez warstwy nadpisań |

Rozważane i odrzucone: klasyczny NgRx Store z akcjami i reducerami (więcej kodu bez korzyści przy jednym użytkowniku; Signal Store daje ten sam podział odpowiedzialności), stan wyłącznie w serwisach z sygnałami (wcześniejsza wersja stacku; trudniej testować współbieżne efekty autozapisu i walidacji), Reactive Forms (starsze API). Decyzja trafia do ADR „stan w Studiu”.

### 4.2. Style, motywy i fonty

- Style komponentów w plikach CSS z enkapsulacją Angulara, wyłącznie na zmiennych z `tokens.css`. Fonty z `packages/tokens/fonts/fonts.css`.
- Motyw: `data-theme` na `<html>` (`light`, `dark`, `system`), zapis w `localStorage`, ustawiany przed pierwszym renderem przez mały skrypt w `index.html` (ten sam wzorzec co strona).
- Stylelint z tą samą konfiguracją co strona (wymuszenie `var(--…)` dla kolorów, odstępów i czasów, zakaz zmiennych palety).
- Kolory grafu (Cytoscape rysuje na canvas, więc nie czyta zmiennych CSS): serwis motywu odczytuje wartości tokenów przez `getComputedStyle` przy zmianie motywu i przekazuje je do arkusza stylów grafu. Ten sam test kontrastu z `packages/tokens` obejmuje pary kolorów węzłów.

### 4.3. Formularze generowane z JSON Schema

- Źródło: JSON Schema eksportowane przez silnik z zod 4 (`z.toJSONSchema()` z metadanymi `.meta()`), dla pól mechanik i konfiguracji (FR-018, FR-045).
- Własny, mały renderer na Signal Forms (około 10 typów pól) zamiast biblioteki formularzy:
  - tekst, liczba, wyliczenie, wartość logiczna,
  - mapa tekstów językowych `{pl, en}`,
  - odwołanie do bytu (autouzupełnianie z akcją „utwórz nowy…”),
  - odwołanie do paragrafu,
  - lista z kolejnością (CDK DragDrop),
  - unia z wyborem wariantu (predykaty, efekty),
  - rekurencyjne drzewo warunków (`all`, `any`, `not`).
- Metadane `.meta()` w schematach silnika określają typ kontrolki (np. `widget: "entityRef"`, `entity: "item"`), etykietę i opis (dymek, FR-126).
- Walidacja pól w przeglądarce używa tych samych schematów zod (import z `engine/compiler` w Workerze i lekkich schematów DTO z `packages/studio-contracts` w formularzu).

Odrzucone: ngx-formly i podobne biblioteki. Ich obsługa JSON Schema jest częściowa, rekurencyjne drzewo warunków i odwołania do bytów i tak wymagałyby własnych typów pól, a schemat formatu jest zamknięty i kontrolowany przez nas.

### 4.4. Edytor treści

| Obszar | Wybór |
| --- | --- |
| Edytor | CodeMirror 6: `@codemirror/state`, `@codemirror/view`, `@codemirror/commands`, `@codemirror/lang-markdown`, `@codemirror/lint` |
| Integracja z Angularem | Własny komponent-opakowanie z sygnałami wejścia i wyjścia. Bez gotowych wrapperów |
| Problemy w tekście | Źródło `lint` zasilane raportem walidacji z Workera (zakresy z lokalizacji w modelu) |
| Pisownia | `EditorView.contentAttributes.of({ spellcheck: "true", lang })` z językiem bloku (FR-017) |
| Skróty | Własne komendy: pogrubienie, kursywa, wstawienie ilustracji, podział paragrafu w miejscu kursora |
| Tryb dwóch kolumn | Dwie instancje edytora, kolumna języka domyślnego `EditorState.readOnly` |
| Historia | `history()` CodeMirror dla tekstu. Historia struktury: stos niemutowalnych migawek stanu formularza (`structuredClone`, limit 100 kroków) |

### 4.5. Graf gry

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Renderowanie | Cytoscape.js (canvas) | Dojrzała biblioteka, płynna przy 500 węzłach i ok. 1500 krawędziach, style zależne od danych i powiększenia, zdarzenia klawiatury i myszy, brak zależności od frameworka |
| Układ | elkjs, algorytm `layered` (kierunek w dół), w osobnym Web Workerze | Układ warstwowy z obsługą pętli (odwracanie krawędzi przy łamaniu cykli), kolejność dzieci przez `considerModelOrder`, deterministyczny dla tej samej kolejności wejścia |
| Przekazanie pozycji | Cytoscape z układem `preset` (pozycje z Workera) i animacją przejścia | Układ nie blokuje wątku głównego. Edycja tekstu nie przelicza układu (FR-072) |
| Grupa „Niepodłączone” | Osobne wywołanie ELK dla podgrafu, umieszczone obok grafu głównego | Prosty, przewidywalny układ |
| Minimapa | Własna: druga, uproszczona instancja Cytoscape (tylko punkty) synchronizowana z widokiem | Brak utrzymywanego pluginu nawigatora dla aktualnej wersji Cytoscape |
| Szczegółowość zależna od powiększenia | Selektory stylów zależne od poziomu powiększenia i klasy przełączane przy zdarzeniu `zoom` (debounce) | Etykiety rysowane tylko przy powiększeniu, w którym są czytelne (FR-068) |
| Eksport SVG | `cytoscape-svg` | Jedyny element wymagający pluginu (FR-076) |
| Najkrótsza ścieżka, „osiągalne z”, „prowadzące do” | Algorytmy Cytoscape (BFS, Dijkstra) na bieżącym grafie | Bez osobnej biblioteki grafowej |

Plan B (gdy prototyp nie osiągnie 50 klatek na sekundę przy 500 węzłach): Sigma.js (WebGL) + graphology z pozycjami z tego samego Workera ELK. Wady: mniej elastyczne style krawędzi i etykiet, eksport SVG przez osobny moduł. Decyzja zapada w prototypie przed startem S2 (sekcja 13).

Odrzucone: ngx-graph (SVG i dagre, wolne przy 500 węzłach), D3 z własnym renderowaniem (duży nakład pracy przy etykietach, powiększeniu i zdarzeniach), React Flow (React).

### 4.6. Web Workery

| Worker | Zawartość | Komunikacja |
| --- | --- | --- |
| Walidacja | `engine/compiler`: parse modelu z DTO, walidacja w trybie szybkim, `diff` dla podglądów | Comlink |
| Układ grafu | elkjs, przygotowanie danych dla Cytoscape | Comlink |
| Testowa rozgrywka | Bez Workera: `engine/runtime` jest synchroniczny i lekki, działa w wątku głównym | Wywołania bezpośrednie |

- Comlink (ok. 1 KB) daje typowane wywołania funkcji Workera zamiast ręcznego `postMessage`. Jedna mała zależność zamiast własnego protokołu RPC.
- Każde wywołanie ma limit czasu. Przekroczenie albo wyjątek kończy Worker i uruchamia nowy (FR-060).
- Potok walidacji w RxJS: strumień zmian modelu → `debounceTime(300)` → `switchMap` do wywołania Workera (nieaktualne wywołanie jest anulowane, a jego wynik ignorowany) → `timeout` → wynik do store'a problemów. Test marble sprawdza anulowanie i limit czasu.
- Walidacja otrzymuje cały model przy otwarciu projektu, a potem tylko zmienione rekordy (model w Workerze jest kopią aktualizowaną przyrostowo). Pełna serializacja 500 paragrafów przy każdej zmianie nie jest potrzebna.

### 4.7. Autozapis i kolejka offline

| Obszar | Wybór |
| --- | --- |
| Magazyn kolejki | IndexedDB przez `idb` (ok. 1 KB, typowane obietnice nad API IndexedDB) |
| Kolejka | Rekordy `{projectId, entity, id, baseRevision, patch, createdAt}` wysyłane po kolei. Kolejne zmiany tego samego rekordu przed wysłaniem są łączone |
| Wysyłanie | Debounce 1,5 s, natychmiast przy `visibilitychange` (ukrycie), `pagehide` i zmianie paragrafu. Przy `pagehide` `fetch` z `keepalive: true` |
| Konflikt | Odpowiedź 409 z bieżącą wersją rekordu, a Studio pokazuje widok różnic (FR-053) |
| Inne karty | `BroadcastChannel` informuje pozostałe karty o zapisie nowej rewizji (US-049) |
| Status połączenia | Wynik ostatniego żądania + `navigator.onLine` jako wskazówka |

Potok autozapisu w RxJS (w `rxMethod` store'a kolejki):

- źródła: zmiany w edytorze, zmiana paragrafu, `visibilitychange` (ukrycie), `pagehide`, odzyskanie połączenia; łączone przez `merge`,
- zmiany tego samego rekordu są łączone przed wysłaniem, a zwykłe zmiany przechodzą przez `debounceTime(1500)`; zdarzenia ukrycia strony i zmiany paragrafu wysyłają natychmiast,
- wysyłka przez `concatMap`, więc zapisy idą w kolejności powstania,
- ponawianie przy błędach sieci z wykładniczym opóźnieniem (`retry` z `delay`), bez ponawiania przy 409,
- 409 przekazuje konflikt do store'a (interceptor, sekcja 4.8), a kolejka dla tego rekordu się zatrzymuje do rozwiązania konfliktu,
- testy marble: łączenie zmian, kolejność, natychmiastowa wysyłka przy ukryciu, backoff, zatrzymanie przy konflikcie.

### 4.8. Klient API i SSE

- Typy klienta są generowane z commitowanego `openapi.json` przez `openapi-typescript` (tylko typy, zero kodu w runtime).
- Wywołania przez `HttpClient` (`provideHttpClient(withFetch(), withInterceptors(...))`) i cienką, typowaną warstwę nad ścieżkami OpenAPI (funkcja przyjmująca ścieżkę i metodę z typów `openapi-typescript`, zwracająca typowaną odpowiedź). Żądania idą do tego samego źródła, więc ciasteczko sesji jest dołączane automatycznie.
- Interceptory:
  - 401: wygaśnięta sesja, przejście do ekranu z instrukcją ponownego otwarcia adresu z tokenem,
  - 409: przekazanie konfliktu do store'a autozapisu (sekcja 4.7),
  - w trybie deweloperskim i w testach: walidacja odpowiedzi schematami zod z `packages/studio-contracts`, żeby rozbieżność kontraktu wyszła od razu.
- Odczyty przez `httpResource` tam, gdzie pasuje (np. lista projektów, statystyki).
- Testy warstwy HTTP przez `HttpTestingController`.
- Wysyłka przy `pagehide` wymaga `keepalive`. Jeśli `HttpClient` w używanej wersji go nie obsługuje, tylko ta jedna wysyłka używa `fetch` bezpośrednio, z komentarzem w kodzie wyjaśniającym dlaczego.
- Postęp zadań przez natywny `EventSource` na `/api/projects/:id/events` (zadania, zapisy z innych kart, zmiany zewnętrzne), opakowany w `Observable` i konsumowany przez `rxMethod` store'a zadań.

Rozważane i odrzucone: generatory klientów Angulara (ng-openapi-gen, orval) produkują dużo kodu i serwisów na każdy endpoint; `openapi-fetch` (omija `HttpClient`, więc bez interceptorów i `HttpTestingController`).

### 4.9. Testowa rozgrywka

- `engine/runtime` w wątku głównym, opakowany w serwis z sygnałem stanu.
- Renderer drzewa rich-text jako komponent Angulara mapujący węzły na elementy. Bez `innerHTML` i bez `bypassSecurityTrust*` (zgodnie z sekcją 4 stacku silnika).
- Historia kroków przechowuje pełne zapisy stanu z `engine/runtime` (JSON). Cofnięcie wczytuje zapis, a deterministyczny generator liczb losowych gwarantuje identyczny wynik (US-074).
- Zestawy stanu startowego są zapisywane w bazie projektu przez API.

### 4.10. Wielojęzyczność interfejsu

- Bez biblioteki i18n, tak jak na stronie: słownik `apps/studio/src/i18n/pl.ts`, przyszły `en.ts` typowany jako `typeof pl`, więc brakujący klucz to błąd kompilacji.
- Dostęp przez prosty sygnał `t()` i potok w szablonach. Formatowanie dat i liczb przez `Intl`.
- Reguła `no-hardcoded-ui-text` z `packages/eslint-plugin-ds` obejmuje także szablony Studia (przez lint szablonów, sekcja 9).

Odrzucone: `@angular/localize` (osobny build na każdy język, a interfejs i tak jest jednojęzyczny w MVP) i Transloco (zależność bez korzyści przy jednym języku).

### 4.11. Pozostałe

| Obszar | Wybór |
| --- | --- |
| Różnice tekstu na poziomie słów | `diff` (jsdiff), funkcja `diffWordsWithSpace` |
| Różnice struktury | `diff` z `engine/compiler` (byt, pole, język) |
| Powiadomienia systemowe | Notification API, po zgodzie autora (FR-113) |
| Stan widoku | `localStorage` z kluczem zawierającym ID projektu (FR-077) |
| Slug ID | Funkcja eksportowana przez `engine/compiler` (ta sama, której używa `world format` przy generowaniu ID, FR-053 silnika) |

### 4.12. Widoczność dla odwiedzających repo

- Obowiązkowe w MVP: nagranie (GIF albo krótkie wideo) w README `platform` pokazujące na grze demonstracyjnej graf, edytor, panel problemów, autozapis z utratą sieci i testową rozgrywkę.
- Po MVP: publiczny „tryb demo”, czyli statyczny build `apps/studio` z atrapą API w przeglądarce (MSW na schematach z `packages/studio-contracts`) i grą demonstracyjną, bez trwałego zapisu i bez backendu. Atrapy kontraktów tworzone przed kamieniami silnika (PRD 1.7) są pisane tak, żeby dało się ich użyć ponownie w trybie demo.

## 5. Backend (`apps/api`)

### 5.1. Framework

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Framework | NestJS 11, adapter Express 5 | Wymóg PRD. Express: wbudowana obsługa przesyłania plików (multer) i `serve-static` bez dodatkowych pluginów |
| Kontrakty i walidacja | `nestjs-zod`: DTO z `createZodDto`, globalny `ZodValidationPipe`, walidacja odpowiedzi w testach | Te same schematy zod co w `packages/studio-contracts` |
| OpenAPI | `@nestjs/swagger` z integracją `nestjs-zod`. Skrypt zapisuje `apps/api/openapi.json`, który jest commitowany | FR-131. Swagger UI dostępne tylko w trybie deweloperskim |
| SSE | `@Sse()` z RxJS, zasilane zdarzeniami z PostgreSQL `LISTEN/NOTIFY` | Postęp zadań z kontenera workera trafia do przeglądarki bez dodatkowego brokera |
| Logi | `nestjs-pino` + `pino`, zapis do pliku w `STUDIO_DATA_DIR/logs` z rotacją (`pino-roll`) | FR-135. Strukturalne logi JSON, w trybie deweloperskim czytelne dzięki `pino-pretty` |
| Konfiguracja | `@nestjs/config` + schemat zod zmiennych środowiskowych | Błędna konfiguracja kończy start czytelnym błędem |

### 5.2. Dostęp i sesja

- Token lokalny: 32 losowe bajty (`crypto.randomBytes`) zapisane w `STUDIO_DATA_DIR/access-token` z uprawnieniami `0600`. Log startowy wypisuje adres `http://127.0.0.1:4300/?token=…`.
- Wymiana tokenu: `GET /api/session?token=…` porównuje token funkcją `crypto.timingSafeEqual`, tworzy sesję (losowe ID w tabeli `sessions`, ważność 30 dni z przedłużaniem) i ustawia ciasteczko `HttpOnly`, `SameSite=Strict`, `Path=/`. Aplikacja usuwa token z adresu (`history.replaceState`).
- Globalny guard wymaga ważnej sesji dla wszystkich tras poza wymianą tokenu i plikami statycznymi aplikacji.
- Interfejs `AuthStrategy` z implementacjami `LocalAuthStrategy` i `OidcAuthStrategy` (szkielet zwracający błąd konfiguracji). Test kontraktu uruchamia ten sam zestaw przypadków dla obu (US-003).
- Przyszła implementacja OIDC: `openid-client` (panva). Nie jest instalowany w MVP.

### 5.3. Baza danych

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Baza | PostgreSQL 17 | JSONB, wyszukiwanie pełnotekstowe, `LISTEN/NOTIFY`, kolejka zadań w tej samej bazie |
| Sterownik | `pg` (node-postgres) | Standard, obsługa `LISTEN`, współdzielony przez ORM i kolejkę |
| ORM | Drizzle ORM | Typowane zapytania bliskie SQL, wygodne JSONB i surowe SQL (FTS, `UPDATE … WHERE revision = $n`), lekki, bez generowanego klienta i silnika binarnego |
| Migracje | `drizzle-kit generate` (pliki SQL commitowane w repo), stosowane przy starcie `app` przez migrator Drizzle | FR-001. Migracje są przeglądane jako SQL |

Rozważane i odrzucone:

- Prisma: generowany klient, słabsza obsługa FTS i surowego SQL w transakcjach z kolejką.
- TypeORM i MikroORM: dekoratory encji i jednostka pracy są zbędne przy prostym modelu i jawnej blokadzie optymistycznej.
- Kysely: dobra alternatywa, ale bez narzędzia do migracji generowanych ze schematu.

### 5.4. Model danych

Najważniejsze tabele:

| Tabela | Zawartość |
| --- | --- |
| `projects` | ID, katalog gry, wersja formatu, stan archiwum, skrót ostatniej publikacji, manifest ostatniego eksportu (skróty plików) |
| `paragraphs` | `project_id`, `id` (slug), `title`, `revision`, `structure` (JSONB), `texts` (JSONB per język), `pinned_number`, `status`, `note`, `source`, `deleted_at` (kosz), `search` (`tsvector`, kolumna generowana) |
| `game_config`, `pages` | Konfiguracja gry i strony poza numeracją, każda z `revision` |
| `numbering_lock` | Plik blokady numeracji jako JSONB |
| `library_snapshot` | Kopia rozwiązanych bibliotek z chwili importu lub odświeżenia |
| `illustrations` | Ścieżka, skrót SHA-256, wymiary, rozmiar, opis |
| `snapshots` | Metadane, źródło, etykieta wydania i `payload` (`bytea`: JSON mapy `{ścieżka: tekst}` z `serialize`, skompresowany gzip z `node:zlib`) |
| `paragraph_history` | Mikro-migawki struktury paragrafu (czyszczone po 24 godzinach) |
| `start_presets` | Nazwane zestawy stanu startowego |
| `events` | Zdarzenia do statystyk (FR-136) |
| `sessions` | Sesje dostępu |
| `pgboss.*` | Schemat kolejki pg-boss |

Blokada optymistyczna: `UPDATE … SET …, revision = revision + 1 WHERE project_id = $1 AND id = $2 AND revision = $3 RETURNING *`. Brak wiersza oznacza konflikt i odpowiedź 409 z bieżącą wersją.

Operacje na wielu paragrafach (zmiana ID, zamiana, podział, import, przywrócenie) działają w jednej transakcji razem z utworzeniem migawki. Zwiększają rewizje wszystkich zmienionych rekordów, więc równoległe zapisy z innej karty dostają konflikt zamiast nadpisać wynik.

### 5.5. Kolejka zadań

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Biblioteka | pg-boss | Kolejka w PostgreSQL (bez Redis), harmonogramy (cron), ponawianie, `singletonKey` |
| Jedno zadanie typu na projekt | `singletonKey = projectId:typ` z polityką zastępowania zadania oczekującego | FR-111 |
| Zadanie w transakcji | Utworzenie zadania przez `db` pg-boss na kliencie transakcji Drizzle | Zadanie eksportu powstaje atomowo z migawką |
| Postęp | Worker zapisuje etap w tabeli zadań i wysyła `NOTIFY studio_events`. API nasłuchuje (`LISTEN`) i przekazuje zdarzenie przez SSE | FR-112 |
| Anulowanie | `cancel` w pg-boss + `AbortSignal` sprawdzany przez workera między etapami. Przy PDF zamknięcie przeglądarki Playwright | Brak częściowego wyniku (US-100) |
| Harmonogram | Kopia zapasowa co 6 godzin, czyszczenie migawek, wyników i historii paragrafów raz na dobę | FR-095, FR-115, FR-133 |

### 5.6. Integracja z silnikiem i plikami

| Obszar | Wybór |
| --- | --- |
| Parse, validate, serialize, diff, rename, format | `engine/compiler` w `app` i `worker` |
| PDF, paczka, HTML pojedynczego paragrafu | `engine/export` wyłącznie w `worker`. Podgląd druku (FR-027) to krótkie zadanie o wysokim priorytecie, którego wynik wraca do przeglądarki przez SSE |
| Kontrola publikacji | Wspólna funkcja z silnika (ZST-10) uruchamiana w `worker` |
| Adapter plików | Własny moduł na `node:fs/promises` z normalizacją ścieżek, kontrolą `realpath` wewnątrz `CONTENT_DIR/<gra>` i `STUDIO_DATA_DIR` oraz zakazem dowiązań symbolicznych (FR-006), zgodny z adapterem CLI |
| Git | `git` uruchamiany przez `execFile` z tablicą argumentów (bez powłoki): `status --porcelain=v2 -- <katalog gry>`, `rev-parse --abbrev-ref HEAD`, odczyt pliku workflow CI. Studio nie wykonuje `commit`, `push` ani `checkout` |
| Wykrywanie zmian zewnętrznych | Porównanie skrótów SHA-256 plików gry z manifestem ostatniego eksportu, przy otwarciu projektu i przed eksportem. Bez obserwowania plików |
| Wersja CLI w CI `content` | Odczyt przypiętego tagu z `.github/workflows/*.yml` w `CONTENT_DIR` (prosty parser YAML z `yaml`, tej samej biblioteki co w silniku) |

### 5.7. Ilustracje

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Przyjęcie pliku | multer (pamięć, limit rozmiaru) | Wbudowany w NestJS z Express |
| Rozpoznanie formatu i wymiarów | `image-size` (czysty JS, czyta nagłówek pliku) | Prawdziwy format z zawartości pliku, a nie z nagłówka `Content-Type` ani rozszerzenia (FR-006). Bez natywnych zależności |
| Dozwolone formaty | Lista ze schematu silnika. W MVP: PNG, JPEG, WebP | FR-041 |
| Limit rozmiaru pliku | 20 MB | Wystarczający dla ilustracji całostronicowych w wysokiej jakości |
| Ostrzeżenie o rozdzielczości | Dłuższy bok poniżej 1600 px | Ok. 300 dpi dla ilustracji o szerokości 13,5 cm na stronie A5. Wartość do korekty po zebraniu wymagań DriveThruRPG |
| Miniatury | Oryginał skalowany w przeglądarce (CSS) | Lokalne narzędzie, bez potrzeby generowania miniatur |

Odrzucone: `sharp` (natywna zależność ze skryptem instalacyjnym, niepotrzebna bez generowania miniatur i konwersji).

### 5.8. Wyszukiwanie pełnotekstowe

- PostgreSQL nie ma wbudowanego polskiego słownika Snowball. Obraz `db` zawiera słownik ispell dla polskiego (pliki z projektu sjp.pl, licencja zgodna z dystrybucją) skopiowany do `tsearch_data`.
- Konfiguracja wyszukiwania `polish` (ispell + `unaccent` + `simple` jako zapas) dla polskich tekstów. `english` dla angielskich.
- Kolumna generowana `tsvector` z wagami: tytuł roboczy (A), etykiety wyborów (B), treść (C). Indeks GIN.
- `pg_trgm` z indeksem dla ID i tytułów (literówki, fragmenty sluga). Numer PDF wyszukiwany dokładnie.
- Plan B (gdy słownik sprawi problemy z licencją lub jakością): konfiguracja `simple` + `unaccent` + `pg_trgm`. Wyszukiwanie odmian działa wtedy gorzej, a kryterium US-068 („jaskini” znajduje „jaskinia”) spełnia podobieństwo trigramowe.

### 5.9. Kopie zapasowe

- Zadanie pg-boss w `worker` uruchamia `pg_dump --format=custom` (klient PostgreSQL w obrazie workera) do `STUDIO_BACKUP_DIR` przy starcie i co 6 godzin. Rotacja usuwa kopie starsze niż 7 dni.
- Kopia obejmuje bazę. Ilustracje i wyniki eksportów w `STUDIO_DATA_DIR` są zabezpieczane eksportem do `content` (ilustracje) albo są odtwarzalne z migawek (wyniki).
- `pnpm studio:restore` zatrzymuje `app` i `worker`, odtwarza bazę przez `pg_restore --clean` i uruchamia usługi ponownie.

## 6. Kontrakty (`packages/studio-contracts`)

- Schematy zod 4 DTO: zasoby API, błędy (w tym konflikt 409 z bieżącą wersją), zdarzenia SSE.
- Schematy silnika (raport walidacji, stan gry, struktura paragrafu, konfiguracja) są importowane z `engine/compiler`, a nie kopiowane.
- Wszystkie obiekty `strictObject` (nieznane klucze są błędem), zgodnie z zasadą bezpieczeństwa silnika.
- Pakiet źródłowy TS bez osobnego buildu, konsumowany przez `apps/api` i `apps/studio` (w przeglądarce importowane są tylko typy i lekkie schematy).
- Reguły Nx:
  - `apps/studio` nie importuje `engine/export` ani `apps/api`,
  - `packages/studio-contracts` nie importuje `engine/export`,
  - silnik nie zależy od Studia.

## 7. Testy

| Obszar | Wybór |
| --- | --- |
| Jednostkowe (frontend) | Vitest 5 przez builder testów jednostkowych Angulara, środowisko `jsdom` dla serwisów i komponentów bez canvas |
| Jednostkowe (backend) | Vitest 5 (z `unplugin-swc` dla metadanych dekoratorów NestJS) |
| Integracyjne API | Vitest + Testcontainers (`@testcontainers/postgresql`) z obrazem `db` (ze słownikiem). Blokada optymistyczna, transakcje z kolejką, import i eksport, FTS (FR-140) |
| Kontrakty | Test porównujący wygenerowany `openapi.json` z zacommitowanym. Testy endpointów z walidacją odpowiedzi schematami zod (FR-139, FR-131) |
| Import i eksport bez zmian | Test integracyjny na grze demonstracyjnej: import, eksport, brak różnic w plikach (FR-141) |
| E2E | Playwright na Chromium i Firefox na pełnym docker-compose z grą demonstracyjną (FR-142):<br>- utrata sieci: `context.setOffline(true)` i `page.route` przerywające `/api/*`,<br>- dwie karty: dwie strony w jednym kontekście,<br>- przejście z problemu do pola: dla każdego kodu reguły z `fixtures/<kod-reguły>/` silnika |
| Brak ruchu sieciowego na zewnątrz | Test E2E rejestrujący wszystkie żądania i sprawdzający, że trafiają wyłącznie do `127.0.0.1` (US-107) |
| Renderer rich-text | Test snapshot na grze demonstracyjnej w obu językach (FR-144) |
| Wydajność | Playwright na wygenerowanej grze z 500 paragrafami (generatory `fast-check` z benchmarku silnika) (FR-143):<br>- czas walidacji w Workerze (`performance.measure`),<br>- czas układu ELK,<br>- czasy klatek podczas zaskryptowanego przewijania i powiększania (`requestAnimationFrame`),<br>- czas od kliknięcia węzła do fokusu w edytorze |
| Onboarding | Job CI: czysty runner, `pnpm studio:up` z grą demonstracyjną, pomiar czasu, test dymny Playwright (FR-145) |
| Dostępność | `@axe-core/playwright` na głównych widokach w obu motywach |

### 7.1. Sprzęt referencyjny i progi wydajności

- Wartości docelowe z PRD (500 ms, 50 klatek na sekundę, 1 s) dotyczą komputera autora (macOS, aktualna przeglądarka). Weryfikuje je ręczny przebieg testów wydajności przed zamknięciem S2 i S3.
- W CI (runner `ubuntu-latest`, Chromium headless bez GPU) testy wydajności działają jak benchmarki silnika:
  - osobne zadanie, nieblokujące merge,
  - blokada tylko przy przekroczeniu progu z zapasem (2× wartość docelowa),
  - wartości docelowe raportowane jako trend.
- Płynność grafu w CI mierzona jest jako 95. percentyl czasu klatki, a nie FPS (canvas bez GPU jest wolniejszy, ale trend pozostaje porównywalny).

## 8. Bezpieczeństwo

- Usługi tylko na `127.0.0.1`. Jedno źródło dla aplikacji i API. Kontrola `Origin` i `Sec-Fetch-Site` dla żądań zmieniających dane.
- Sesja: ciasteczko `HttpOnly`, `SameSite=Strict`, porównanie tokenu w czasie stałym, token w pliku `0600`.
- Nagłówki aplikacji serwowanej przez NestJS (`helmet`):
  - CSP: `default-src 'self'`, `script-src 'self'` z hashem skryptu motywu, `worker-src 'self' blob:`, `connect-src 'self'`, `img-src 'self' blob: data:`,
  - `frame-ancestors 'none'`.
- Brak `innerHTML` i `bypassSecurityTrust*` w Angularze (reguła lintera). Treść gry renderowana z drzewa rich-text.
- Dane wejściowe API: globalny `ZodValidationPipe` ze `strictObject`, limity rozmiaru ciała żądania i plików.
- Pliki: normalizacja ścieżek, `realpath` wewnątrz dozwolonych katalogów, zakaz dowiązań symbolicznych, rozpoznanie formatu z zawartości.
- `git` wywoływany przez `execFile` z tablicą argumentów, bez powłoki i bez interpolacji ścieżek z danych użytkownika.
- PDF: izolacja renderowania zgodnie z sekcją 6.4 stacku silnika (blokada sieci, wyłączony JavaScript, sandbox Chromium) w kontenerze `worker`.
- Ochrona treści przed agentem AI: katalogi danych poza monorepo (kontrola przy starcie), `.env` w `.gitignore`, zakazy w `AGENTS.md`, testy i rozwój wyłącznie na grze demonstracyjnej.
- Łańcuch dostaw jak w sekcji 9.3 stacku silnika:
  - `pnpm` blokuje skrypty instalacyjne,
  - `--frozen-lockfile`,
  - akcje przypięte do SHA,
  - Renovate z ręcznym zatwierdzaniem,
  - secret scanning.
- Obrazy Dockera są przypięte do skrótu (digest), a ich aktualizacje proponuje Renovate.

## 9. Lint i jakość kodu

| Obszar | Wybór |
| --- | --- |
| TS | ESLint (jak reszta monorepo) z `typescript-eslint`, `angular-eslint`, `no-restricted-imports` i regułami z `packages/eslint-plugin-ds` |
| Szablony Angulara | `angular-eslint` w tej samej konfiguracji ESLint (dostępność, `no-hardcoded-ui-text` przez adapter, zakaz `[innerHTML]`) |
| CSS | Stylelint z konfiguracją strony |
| Granice | Nx `enforce-module-boundaries` (sekcja 6) |

## 10. Zestawienie zależności

### 10.1. Frontend (trafiają do przeglądarki)

| Pakiet | Po co |
| --- | --- |
| `@angular/core`, `@angular/common`, `@angular/forms`, `@angular/router`, `@angular/platform-browser` | Framework |
| `@angular/cdk` | Overlay, dialogi, fokus, przeciąganie, listy wirtualne |
| `@ngrx/signals` | Signal Store dla stanu domenowego i `rxMethod` dla efektów (sekcja 4.1) |
| `@codemirror/state`, `@codemirror/view`, `@codemirror/commands`, `@codemirror/lang-markdown`, `@codemirror/lint` | Edytor treści |
| `cytoscape`, `cytoscape-svg` | Graf i eksport SVG |
| `elkjs` | Układ warstwowy w Workerze |
| `comlink` | RPC z Workerami |
| `idb` | Kolejka offline w IndexedDB |
| `diff` | Różnice tekstu na poziomie słów |
| `zod` | Schematy (przez silnik i kontrakty) |
| `rxjs` | Wymagany przez Angulara; potoki autozapisu, walidacji, SSE i wyszukiwania (sekcja 4.1) |

### 10.2. Backend

| Pakiet | Po co |
| --- | --- |
| `@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`, `@nestjs/config`, `@nestjs/serve-static`, `@nestjs/swagger` | Framework, konfiguracja, serwowanie aplikacji, OpenAPI |
| `nestjs-zod` | DTO i walidacja z zod |
| `drizzle-orm`, `pg` | Dostęp do bazy |
| `pg-boss` | Kolejka zadań |
| `nestjs-pino`, `pino`, `pino-roll` | Logi |
| `helmet` | Nagłówki bezpieczeństwa |
| `image-size` | Format i wymiary ilustracji |
| `yaml` | Odczyt workflow CI `content` (ta sama biblioteka co w silniku) |
| `playwright` (przez `engine/export`) | PDF w workerze |

### 10.3. Deweloperskie

| Pakiet | Po co |
| --- | --- |
| `drizzle-kit` | Generowanie migracji |
| `openapi-typescript` | Typy klienta z OpenAPI |
| `vitest`, `unplugin-swc`, `jsdom` | Testy jednostkowe |
| `@testcontainers/postgresql` | Testy integracyjne |
| `@playwright/test`, `@axe-core/playwright` | E2E, wydajność, dostępność |
| `fast-check` | Generowanie gier testowych (wspólne z silnikiem) |
| `eslint`, `typescript-eslint`, `angular-eslint` | Lint TS i szablonów |
| `pino-pretty` | Czytelne logi w trybie deweloperskim |

## 11. Wpływ na PRD

Zmiany naniesione w `studio-prd.md` 14 grudnia 2026:

| # | Wymaganie | Zmiana |
| --- | --- | --- |
| 1 | FR-001, sekcja 1.2 | Usługi docker-compose: `db`, `app` (API i aplikacja), `worker` (z Chromium) |
| 2 | FR-005 | API i aplikacja pod jednym źródłem, więc CORS jest wyłączony. Zostaje kontrola `Origin` i `Sec-Fetch-Site` |
| 3 | FR-027 | Podgląd druku jako krótkie zadanie o wysokim priorytecie w workerze, z wynikiem przez SSE |
| 4 | FR-041 | Limit pliku 20 MB, ostrzeżenie poniżej 1600 px dłuższego boku, formaty PNG, JPEG, WebP |
| 5 | FR-079, US-068 | Polski słownik ispell w obrazie bazy. Plan B: `simple` + `unaccent` + `pg_trgm` |
| 6 | FR-131 | Klient: typy z `openapi-typescript` i `HttpClient` z cienką typowaną warstwą i interceptorami zamiast generowanego kodu serwisów (zmienione przez B3) |
| 7 | FR-143, FR-147, sekcja 4.4 | Sprzęt referencyjny: komputer autora (macOS). W CI progi z zapasem 2×, nieblokujące, płynność jako 95. percentyl czasu klatki |

## 12. Wpływ na stack i PRD silnika

- Silnik eksportuje funkcję tworzenia sluga ID używaną przez `format` (FR-053 silnika), żeby Studio i CLI generowały identyczne ID.
- Metadane `.meta()` w schematach zod silnika zawierają typ kontrolki formularza (`widget`, `entity`), etykietę i opis, oprócz samej struktury (uzupełnienie ZST-06 i FR-027 silnika).
- `engine/compiler` musi być importowalny w Web Workerze zbudowanym przez builder Angulara (bez Node API, zgodnie z założeniem), a jego rozmiar po minifikacji nie blokuje startu Workera. Pomiar w CI obok pomiaru `engine/runtime`.
- Wersja Playwright w monorepo wyznacza wersję obrazu `worker`. Aktualizacja Playwright w silniku aktualizuje obraz w tym samym PR.
- Linter: ESLint w całym monorepo, łącznie z szablonami Angulara (decyzja z 14 grudnia 2026).

## 13. Ryzyka i decyzje do potwierdzenia

1. Wydajność Cytoscape i ELK przy 500 węzłach i ok. 1500 krawędziach (płynność ze szczegółowością zależną od powiększenia, układ < 1 s). Prototyp na wygenerowanej grze przed startem S2. Przy niepowodzeniu: Sigma.js + graphology (sekcja 4.5).
2. Polski słownik ispell w PostgreSQL: jakość odmiany, licencja plików i rozmiar obrazu. Przy problemach: plan B z sekcji 5.8.
3. `nestjs-zod` i integracja ze `@nestjs/swagger` przy zod 4: do potwierdzenia przy starcie S1. Alternatywa: własny pipe walidacji i generowanie OpenAPI przez `z.toJSONSchema()` z ręcznie składanym dokumentem.
4. pg-boss w transakcji Drizzle (wspólny klient `pg`): do potwierdzenia w prototypie modelu danych. Alternatywa: zapis zadania do własnej tabeli w transakcji i przeniesienie do pg-boss po zatwierdzeniu.
5. Pomiar płynności grafu w CI bez GPU może być zbyt niestabilny nawet z zapasem 2×. Wtedy test w CI tylko raportuje trend, a próg sprawdza ręczny przebieg na sprzęcie referencyjnym.
6. Wydajność podpiętego katalogu `CONTENT_DIR` na macOS (Docker Desktop) przy imporcie i eksporcie kilkuset plików: do sprawdzenia. Przy problemach eksport zapisuje pliki przez proces na hoście (`pnpm studio:sync`) zamiast z kontenera.
7. Próg rozdzielczości ilustracji (1600 px) i limit rozmiaru (20 MB) do korekty po zebraniu wymagań DriveThruRPG (otwarta decyzja z sekcji 4.4 PRD).

## Rejestr zmian

- 14 grudnia 2026: naniesiono pozycje z `.ai/init/przeglad-prd-zmiany.md`: A7, A13, B1, B2, B3, B4; tabela z sekcji 11 naniesiona w PRD (A8).
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
- 14 grudnia 2026: wersje narzędzi sprawdzone przy tworzeniu szkieletu monorepo: Node 26 LTS, pnpm 12, TypeScript 6.0 (TypeScript 7 nie jest jeszcze wspierany przez Nx, typescript-eslint i Angulara), Vitest 5, ESLint 10, Storybook 10 (Nx nie wspiera jeszcze Storybooka 11).
