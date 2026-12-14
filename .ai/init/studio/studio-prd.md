# Dokument wymagań produktu (PRD) - World Studio

## 1. Przegląd produktu

### 1.1. Opis

World Studio to lokalne narzędzie autora gier paragrafowych. Pozwala pisać, porządkować, sprawdzać i wydawać grę zbudowaną na silniku World Engine bez ręcznej edycji plików Markdown. Składa się z aplikacji w Angularze (`apps/studio`) i backendu w NestJS (`apps/api`). Oba korzystają z pakietów silnika z tego samego monorepo.

Studio zapewnia:

- typowany edytor paragrafu (tekst, wybory, warunki, efekty, kości, zakończenia) z autozapisem,
- pełny graf gry jako główny widok nawigacji, od paragrafu startowego w dół,
- walidację na żywo (`engine/compiler` w Web Workerze) z przejściem z problemu prosto do pola formularza,
- testową rozgrywkę (`engine/runtime`) w trybie debug i w trybie „jak gracz”,
- migawki całego projektu z porównywaniem zmian i przywracaniem,
- synchronizację z repozytorium `content` (import przez parser, eksport przez serializer silnika),
- zadania w tle: eksport cyfrowego PDF, paczki gry, symulację i pełną walidację,
- akcję „Opublikuj”, która wykonuje te same sprawdzenia co build strony `apps/web`.

### 1.2. Umiejscowienie i uruchamianie

- Repozytorium: monorepo `platform` (Nx + pnpm workspaces).
- Aplikacje i pakiety:
  - `apps/studio`: interfejs w Angularze, Angular CDK i własne komponenty oparte na `packages/tokens`,
  - `apps/api`: backend NestJS z workerem zadań w tle,
  - `packages/studio-contracts`: schematy zod DTO API Studia. Importuje schematy silnika zamiast je kopiować,
  - silnik importowany przez `workspace:*`: `engine/compiler`, `engine/runtime` (przeglądarka i Web Worker), `engine/export` (wyłącznie Node.js, w API i workerze).
- Studio działa wyłącznie lokalnie, w docker-compose (usługi `db`, `app` z API i aplikacją Studia, `worker` z Chromium). Wdrożenie poza komputerem autora nie jest planowane.
- Studio jest wizytówką Angulara w publicznym repo, więc musi być widoczne bez uruchamiania: README `platform` zawiera nagranie Studia na grze demonstracyjnej (FR-152). Publiczny tryb demo (statyczny build z atrapą API) jest poza MVP.
- Kolejka zadań w tle działa w PostgreSQL (np. pg-boss), bez Redis.
- Dane Studia (wolumen bazy, ilustracje, kopie zapasowe, wyniki eksportów) leżą poza katalogiem monorepo. Ich ścieżki są w pliku `.env` dodanym do `.gitignore`.
- Szczegóły technologiczne (ORM i migracje, biblioteka grafu, biblioteka kolejki, generator klienta) opisuje osobny dokument `.ai/init/studio/studio-tech-stack.md`.

### 1.3. Architektura na poziomie produktu

- Źródłem prawdy podczas pracy jest baza Studia. Pliki w repo `content` to reprezentacja eksportowana przez `serialize` i wczytywana przez `parse`.
- Model danych jest mieszany:
  - osobny wiersz dla każdego paragrafu: ID, tytuł roboczy, rewizja, struktura w JSONB, teksty językowe w JSONB, przypięty numer, status, notatka, źródło (`studio` lub `import`),
  - osobne rekordy dla konfiguracji gry, stron poza numeracją, pliku blokady numeracji, kopii rozwiązanych bibliotek i ilustracji.
- Migawka to skompresowany wynik `serialize` całego projektu, razem z plikiem blokady numeracji i skrótami plików ilustracji. Nie zależy od schematu bazy.
- Walidacja działa w dwóch miejscach:
  - w przeglądarce: tryb szybki w Web Workerze, po każdej zmianie,
  - na serwerze: tryb szybki po każdym zapisie, tryb pełny przy publikacji i eksporcie.

  Oba miejsca używają tej samej wersji silnika.
- Formularze paragrafu i konfiguracji są generowane z metadanych eksportowanych przez silnik (JSON Schema pól mechanik i konfiguracji). Nowe mechaniki i pola trafiają do Studia bez zmian w kodzie formularzy.
- Kontrakty API: schematy zod w `packages/studio-contracts`, z których generowany jest dokument OpenAPI i klient dla Angulara. API nie ma numeru wersji, bo Studio i API zawsze budują się z tego samego commita.
- Na stronę gra trafia wyłącznie przez repo `content` i build `apps/web`. Studio nie publikuje niczego bezpośrednio na stronie.

### 1.4. Użytkownicy

- Autor gier: jedyny użytkownik Studia. Pisze, testuje, publikuje grę na stronie i wydaje PDF na DriveThruRPG.
- Twórca platformy: ta sama osoba w innej roli. Rozwija Studio, korzysta z gry demonstracyjnej i testów automatycznych, a pracuje z agentem AI, który nie ma dostępu do treści gier.

### 1.5. Zależności od silnika (zmiany ZST)

Studio wymaga zmian w PRD silnika (`.ai/init/engine/engine-prd.md`). Wszystkie są naniesione 14 grudnia 2026 (sekcja 1.7 PRD silnika, status „naniesione”).

| ID | Zmiana w silniku | Uzasadnienie | Wymagany przez | Skutek braku |
| --- | --- | --- | --- | --- |
| ZST-01 | Wymagane pole `title` (tytuł roboczy) we frontmatter paragrafu. Parser je zachowuje, a model widoku, paczka i PDF je pomijają. Ostrzeżenie walidatora przy duplikacie tytułu. | Nawigacja w grafie i wyszukiwanie przy kilkuset paragrafach | S1 | Graf pokazuje tylko ID |
| ZST-02 | Metadane Studia we frontmatter (status roboczy, prywatna notatka) w wydzielonej przestrzeni nazw, ignorowanej przez walidator, runtime i eksport, a zachowywanej przez `serialize` i `format`. | Status i notatki przetrwają eksport do `content` | S1 | Metadane istnieją tylko w bazie Studia |
| ZST-03 | Usunięcie rozdziałów (FR-005, US-013). Gra to płaski katalog paragrafów, a podkatalog w katalogu paragrafów jest błędem walidacji. | Struktura gry wynika wyłącznie z grafu | S1 | Rozbieżność organizacji treści między Studiem a plikami |
| ZST-04 | Usunięcie wyciszania reguł (FR-064). Tryb ścisły blokuje wyłącznie błędy i ilustracje planowane, a ostrzeżenia zwraca w raporcie do zatwierdzenia przez autora. | Zamierzone wyjątki są zatwierdzane na liście kontrolnej przed każdym wydaniem | S3 | Zamierzone ostrzeżenia blokują eksport PDF |
| ZST-05 | API `engine/runtime` do wymuszenia wyniku rzutu w trybie debug. | Odtwarzanie gry z fizyczną kością i testowanie konkretnych gałęzi | S3 | Brak wymuszania rzutu w testowej rozgrywce |
| ZST-06 | JSON Schema dla konfiguracji gry (oprócz metadanych pól mechanik). | Formularz konfiguracji generowany ze schematu | S1 | Ręcznie utrzymywany formularz konfiguracji |
| ZST-07 | Pola wydania w konfiguracji: autor, wersja wydania, rok, prawa autorskie, ścieżka okładki. Trafiają do metadanych PDF. | Metadane wydania DriveThruRPG | S3 | Ręczne uzupełnianie metadanych PDF |
| ZST-08 | Każdy kod reguły walidacji ma opis i przykład poprawki w dokumentacji silnika. Test sprawdza, że żadnego kodu nie brakuje. | Linki z panelu problemów do opisów reguł | S1 | Problemy bez wyjaśnienia |
| ZST-09 | Funkcja eksportu HTML etapu pośredniego dla pojedynczego paragrafu. | Podgląd druku w edytorze | S3 | Podgląd wymaga pełnego eksportu PDF |
| ZST-10 | Wspólna funkcja kontroli publikacji: pełna walidacja dla każdego języka, `simulate` (wyłącznie ostrzeżenia, nigdy blokada), eksport paczki z ostrzeżeniem o rozmiarze, lista języków do publikacji. Blokują wyłącznie błędy walidatora. Używają jej CLI, build `apps/web` i worker Studia. | Publikacja ze Studia nie może zepsuć buildu strony | S3 | Rozbieżne wyniki Studia i buildu strony |
| ZST-11 | Parametr eksportu PDF „wersja testowa”: stopka z wersją i identyfikatorem migawki na każdej stronie. | Dopasowanie uwag testerów do wersji | S3 | Brak oznaczenia wersji testowej |

Walidacja przyrostowa (FR-066 silnika) pozostaje opcjonalna. Staje się wymagana tylko wtedy, gdy walidacja gry z 500 paragrafami w trybie szybkim przekroczy 500 ms w Web Workerze.

### 1.6. Zależności od strony

Studio korzysta z ustaleń PRD strony (`.ai/init/website/website-prd.md`):

- konfiguracja gry zawiera pole `gameOver` (ZS-01 strony) i pole `description` (FR-108 strony), edytowane w Studiu,
- build strony waliduje grę w trybie pełnym dla każdego języka, uruchamia `simulate` (tylko ostrzeżenia) i eksportuje paczkę (FR-096 i FR-097 strony), a Studio wykonuje te same sprawdzenia przez ZST-10,
- push do `main` repo `content` wysyła `repository_dispatch` i przebudowuje produkcję w GitHub Actions (FR-101 strony), a strona nie ma podglądów gałęzi (FR-103 strony),
- zmiana `structureHash` paczki unieważnia zapisy graczy, a zmiana wyłącznie tekstów nie (FR-081 strony, FR-080a silnika),
- wygląd Studia opiera się na `packages/tokens`. Komponenty `packages/ui` i `packages/player` są w React i nie są używane,
- agent AI nie ma dostępu do repo `content` ani do treści gier (FR-030, FR-119 strony).

### 1.7. Kamienie milowe

Kamienie są opisane zakresem i warunkami, bez dat. Studio powstaje po wersji pokazowej (`.ai/init/mvp.md`, 17 stycznia), której nie obejmuje.

1. Kamień S1, pisanie:
   - Warunek wejścia: kamień 1 silnika oraz ZST-01, ZST-02, ZST-03, ZST-06, ZST-08.
   - Zakres: docker-compose, dostęp lokalny, projekty (pusta gra, gra demonstracyjna, import), model danych, edytor paragrafu, konfiguracja gry, strony poza numeracją, ilustracje, autozapis, walidacja na żywo, panel problemów.
   - Kryterium wyjścia: można napisać fragment gry w Studiu bez edycji plików, a autozapis przechodzi testy E2E.
2. Kamień S2, struktura i wersje:
   - Warunek wejścia: kamień 3 silnika (`serialize`, `diff`, `format`, `rename`).
   - Zakres: graf jako główny widok, wyszukiwanie, użycia, wyszukiwanie z zamianą, zmiana ID, duplikowanie, podział, migawki, eksport do `content`, wykrywanie zmian zewnętrznych i zmian bibliotek.
   - Kryterium wyjścia: gra z `content` przechodzi import i eksport bez zmian w plikach, a nawigacja grafem spełnia wymagania wydajności.
3. Kamień S3, testowanie i wydanie:
   - Warunek wejścia: kamienie 2a i 2b silnika (paczka, `simulate`, analiza stanowa), eksport PDF z kamienia 3 oraz ZST-04, ZST-05, ZST-07, ZST-09, ZST-10, ZST-11.
   - Zakres: testowa rozgrywka, zadania w tle (PDF, paczka, symulacja, pełna walidacja), publikacja, podgląd druku, statystyki projektu.
   - Kryterium wyjścia: cyfrowy PDF ze Studia przechodzi weryfikację DriveThruRPG bez ręcznych poprawek.

Elementy niezależne od silnika (szkielet API, dostęp, lista projektów, autozapis, model danych) mogą powstawać wcześniej, na atrapach kontraktów z `packages/studio-contracts`. Atrapy są pisane tak, żeby dało się ich użyć ponownie w przyszłym trybie demo (MSW w przeglądarce).

## 2. Problem użytkownika

### 2.1. Główny problem

Pisząc grę na kilkaset paragrafów w plikach tekstowych, autor nie widzi jej struktury, trudno mu sprawdzić ścieżki i wrócić do wcześniejszej wersji. Walidator w CLI zgłasza błędy z lokalizacją w pliku, ale autor nadal musi przełączać się między edytorem tekstu, terminalem, odtwarzaczem debug i ręcznie sklejanym obrazem grafu. Przygotowanie PDF do wydania wymaga osobnych kroków przy każdej poprawce. Publikacja na stronie zależy od tego, czy wszystkie kontrole przeszły przed pushem.

### 2.2. Problemy szczegółowe

- Brak widoku struktury: przy 150–500 paragrafach nie widać zbiegających się ścieżek, pętli, paragrafów bez wejścia ani wąskich gardeł.
- Błędy w formacie: ręczna edycja frontmatter (warunki, efekty, tabele rzutu) prowadzi do błędów składni i schematu, które wychodzą dopiero po walidacji.
- Wolna pętla zwrotna: między poprawką a sprawdzeniem jej w grze jest kilka narzędzi i kilka kroków.
- Brak bezpiecznej historii: większe zmiany (zmiana nazwy, podział paragrafu, zamiana tekstu w całej grze) trudno cofnąć bez znajomości gita na poziomie pojedynczych plików.
- Niespójność mechaniki: trudno sprawdzić, gdzie przedmiot jest dodawany, gdzie sprawdzany i czy słowo kodowe w ogóle da się zdobyć.
- Ręczna praca przy wydaniu: każdy eksport PDF i publikacja na stronie wymaga osobnego uruchomienia walidacji, symulacji i buildu, a błąd odkryty po pushu blokuje build produkcyjny.
- Ryzyko utraty pracy: dwie otwarte karty, chwilowy brak połączenia lub awaria dysku mogą zniszczyć godziny pisania.

### 2.3. Wartość dla użytkownika

- Jedno narzędzie do pisania, nawigacji, sprawdzania, testowania i wydawania gry.
- Formularz zamiast ręcznego YAML: błędy składni i schematu są niemożliwe albo widoczne od razu.
- Graf gry jako mapa projektu z błędami, statusami i filtrami.
- Natychmiastowa walidacja i przejście z problemu do pola jednym kliknięciem.
- Testowa rozgrywka od dowolnego miejsca z dowolnym stanem.
- Migawki jako jeden mechanizm bezpieczeństwa dla wszystkich ryzykownych operacji.
- Publikacja i eksport PDF z tymi samymi kontrolami co build strony.

## 3. Wymagania funkcjonalne

### 3.1. Uruchomienie, dostęp i bezpieczeństwo

- FR-001: Całe środowisko Studia (usługi `db`, `app` z API i aplikacją Studia, `worker` z Chromium) uruchamia jedna komenda docker-compose. Worker działa jako użytkownik bez uprawnień roota z profilem seccomp Playwright i sandboxem Chromium. Pierwsze uruchomienie wykonuje migracje bazy i tworzy katalogi danych.
- FR-002: Wszystkie usługi nasłuchują wyłącznie na `127.0.0.1`.
- FR-003: Uwierzytelnianie działa za interfejsem modułu `auth` z dwiema implementacjami:
  - `local`: domyślna w MVP,
  - `oidc`: szkielet z testem kontraktu, gotowy do włączenia przy przyszłym wdrożeniu poza komputerem lokalnym.
- FR-004: Tryb `local`:
  - Przy pierwszym uruchomieniu powstaje losowy token dostępu, zapisany w katalogu danych.
  - Log startowy podaje adres Studia z tokenem. Otwarcie tego adresu ustawia ciasteczko sesji `HttpOnly`, `SameSite=Strict` i usuwa token z adresu.
  - Żądanie do API bez ważnej sesji kończy się odpowiedzią 401.
- FR-005: Aplikacja Studia i API działają pod jednym źródłem (origin), więc CORS jest wyłączony. Żądania zmieniające dane z nagłówkiem `Origin` lub `Sec-Fetch-Site` wskazującym inne źródło są odrzucane.
- FR-006: Wgrywane pliki są sprawdzane pod kątem typu MIME, rozszerzenia i rozmiaru. Operacje na plikach w lokalnej kopii `content` i w katalogu danych normalizują ścieżki i odrzucają wyjście poza dozwolone katalogi (przez `..` lub dowiązanie symboliczne), tak jak adapter systemu plików CLI (FR-123 silnika).
- FR-007: Konfiguracja Studia odrzuca przy starcie katalog danych ani ścieżkę wyników eksportu wskazujące wnętrze monorepo `platform`. Studio kończy się wtedy czytelnym błędem.
- FR-008: `AGENTS.md` w monorepo zawiera zakaz odczytu katalogu danych Studia, jego kopii zapasowych i lokalnej kopii repo `content`. Rozwój, testy i onboarding Studia używają wyłącznie gry demonstracyjnej z publicznego repo. Zagnieżdżone `apps/studio/AGENTS.md` i `apps/api/AGENTS.md` opisują konwencje Angulara i NestJS (wymagania wspólne: FR-129 do FR-134 PRD silnika).
- FR-008a: Skille Studia, czytelne dla Claude Code i Google Antigravity: „nowy endpoint” (kontrakt w `packages/studio-contracts`, OpenAPI, test integracyjny) i „nowa funkcja w Angularze” (store, komponent, testy, w tym marble dla potoków RxJS). Każdy skill kończy się listą komend, które egzekwuje też git hook `pre-push` i CI.

### 3.2. Projekty

- FR-009: Projekt to jedna gra, powiązana z katalogiem gry w lokalnej kopii repo `content`. Ścieżkę do lokalnej kopii `content` podaje konfiguracja Studia. Katalog gry wybiera się przy tworzeniu projektu i można go zmienić w ustawieniach projektu.
- FR-010: Projekt można utworzyć na trzy sposoby:
  - pusta gra: kreator pyta o tytuł, języki, język domyślny i moduły mechanik, a następnie tworzy konfigurację i paragraf startowy,
  - import gry z `content`,
  - kopia gry demonstracyjnej.
- FR-011: Lista projektów pokazuje tytuł, katalog gry, liczbę paragrafów, liczbę błędów z ostatniej walidacji i datę ostatniej zmiany.
- FR-012: Archiwizacja ukrywa projekt na liście domyślnej i przełącza go w tryb tylko do odczytu. Projekt można przywrócić z archiwum.
- FR-013: Usunięcie projektu:
  - wymaga wpisania jego nazwy,
  - jest poprzedzone automatyczną migawką i eksportem do katalogu wyników,
  - nigdy nie usuwa plików w `content`.
- FR-014: Każdy projekt ma zapisaną wersję formatu treści. Studio z nowszym silnikiem blokuje edycję projektu w starszym formacie i pokazuje ścieżkę migracji: eksport, konwersja zgodnie z notatką o zmianach formatu, ponowny import. Migawki w starszym formacie są dostępne tylko do odczytu i do pobrania.

### 3.3. Edytor paragrafu

- FR-015: Paragraf ma:
  - wymagany tytuł roboczy: jednojęzyczny, niewidoczny dla gracza, może się powtarzać,
  - ID: stały slug,
  - status roboczy: `szkic`, `do korekty` albo `gotowy`,
  - prywatną notatkę,
  - bloki tekstu w każdym języku gry,
  - strukturę: wybory, `otherwise`, efekty `onEnter`, rzut kością, zakończenie,
  - opcjonalnie przypięty numer PDF.
- FR-016: Przy tworzeniu paragrafu ID jest generowane ze sluga tytułu roboczego i można je zmienić przed pierwszym zapisem. Przy kolizji Studio dodaje przyrostek liczbowy. Późniejsza zmiana tytułu nie zmienia ID.
- FR-017: Treść paragrafu edytuje się w CodeMirror 6 w trybie ograniczonym do dozwolonego podzbioru Markdown (FR-012 silnika):
  - podświetlanie składni, skróty do pogrubienia i kursywy, wstawianie znacznika ilustracji,
  - problemy walidacji dotyczące treści podkreślone w tekście z opisem w dymku,
  - licznik słów,
  - natywne sprawdzanie pisowni przeglądarki z atrybutem `lang` zgodnym z językiem bloku.
- FR-018: Struktura paragrafu jest edytowana w formularzu generowanym z metadanych pól mechanik silnika. Formularz obsługuje cztery moduły mechanik (statystyki, przedmioty, słowa kodowe, kości) i kombinatory warunków `all`, `any`, `not`.
- FR-019: Wybór ma cel, etykietę w każdym języku i opcjonalny warunek. Pole celu ma autouzupełnianie po ID, tytule roboczym i treści oraz akcję „utwórz szkic paragrafu” dla nowego celu.
- FR-020: Etykieta nowego wyboru jest pusta, z podpowiedzią opartą na tytule roboczym celu. Tytuł roboczy nigdy nie jest wpisywany automatycznie do treści widocznej dla gracza.
- FR-021: Wybory można przestawiać przeciąganiem i skrótami klawiszowymi. Kolejność wpływa na PDF, odtwarzacz i układ grafu.
- FR-022: Edytor obsługuje:
  - wyjście `otherwise`,
  - efekty `onEnter` z kolejnością wykonania,
  - tabelę rzutu (wyrażenie i przedziały wyniku),
  - test statystyki (statystyka, rzut, próg, wyjścia „sukces” i „porażka”),
  - oznaczenie zakończenia z typem,
  - nadpisanie wygenerowanego tekstu efektu lub warunku w każdym języku.
- FR-023: Pole wyboru bytu (statystyka, przedmiot, słowo kodowe, zakończenie) ma autouzupełnianie i akcję „utwórz nowy…”. Akcja otwiera dialog z polami wymaganymi przez schemat (ID, nazwy w językach, pola specyficzne) i zapisuje byt w konfiguracji gry.
- FR-024: Wbudowane szablony struktury wypełniają formularz (nie tekst): jednorazowy efekt (warunek na słowie kodowym zgodnie z US-010 silnika), test statystyki, tabela rzutu, zakończenie.
- FR-025: Nagłówek edytora pokazuje:
  - tytuł roboczy, ID i status,
  - numer PDF z pliku blokady albo informację „numer zostanie przydzielony przy eksporcie”,
  - listę „Prowadzą tutaj” z tytułami poprzedników, każdy z przejściem do paragrafu.
- FR-026: Numer PDF można przypiąć w ustawieniach zaawansowanych paragrafu. Kolizja z innym numerem jest błędem walidacji.
- FR-027: Karta „Podgląd druku” pokazuje HTML etapu pośredniego eksportu PDF dla jednego paragrafu w wybranym języku: numer, treść, teksty efektów i warunków, tabelę rzutu, miejsce ilustracji. Podgląd nie uwzględnia podziału na strony (ZST-09). Podgląd powstaje jako krótkie zadanie o wysokim priorytecie w workerze, a wynik trafia do Studia przez SSE.
- FR-028: Edytor ma historię cofania i ponawiania dla bieżącego paragrafu w trakcie sesji, obejmującą tekst i strukturę.
- FR-029: Każda zmiana struktury paragrafu tworzy mikro-migawkę tego paragrafu, przechowywaną przez 24 godziny i dostępną w jego historii.

### 3.4. Operacje na paragrafach

- FR-030: Zmiana ID działa wyłącznie przez akcję „Zmień ID”:
  - wykonuje `rename` silnika na serwerze,
  - aktualizuje wszystkie odwołania i plik blokady,
  - przed wykonaniem pokazuje listę zmienianych odwołań.
- FR-031: Duplikowanie tworzy paragraf z kopią struktury i tekstów, nowym ID oraz tytułem z dopiskiem „(kopia)”. Nie przenosi odwołań prowadzących do oryginału ani przypiętego numeru.
- FR-032: Podział paragrafu w miejscu kursora:
  - tworzy nowy paragraf z dalszą częścią tekstu we wszystkich językach (od odpowiadającego akapitu) i ze wszystkimi wyjściami oryginału,
  - w oryginale zostawia efekty `onEnter` i jedno wyjście `otherwise` do nowego paragrafu.
- FR-033: Usunięcie paragrafu, do którego prowadzą odwołania, wymaga wyboru: anuluj, usuń i zostaw martwe odnośniki (pojawią się jako błędy walidacji) albo usuń i przekieruj odwołania do wskazanego paragrafu.
- FR-034: Usunięty paragraf trafia do kosza projektu, skąd można go przywrócić do czasu utworzenia następnej migawki. Numer PDF zwalnia się dopiero przy eksporcie do `content`.
- FR-035: Operacje zmieniające wiele paragrafów (zmiana ID, wyszukiwanie z zamianą, podział, import, przywrócenie migawki, przekierowanie odwołań) tworzą migawkę przed wykonaniem. Po wykonaniu pokazują komunikat „Zmieniono N paragrafów” z akcjami „Pokaż zmiany” i „Cofnij”. Cofnięcie jest dostępne do czasu kolejnej zmiany w projekcie.

### 3.5. Wielojęzyczność

- FR-036: Struktura paragrafu istnieje raz i jest wspólna dla wszystkich języków. Teksty (treść, etykiety, nazwy bytów, nadpisania, strony poza numeracją, `gameOver`) mają wersje językowe.
- FR-037: Domyślnie edytowany jest język domyślny gry. Tryb dwóch kolumn pokazuje język domyślny tylko do odczytu obok edytowalnego drugiego języka.
- FR-038: Lista problemów, graf i nagłówek edytora pokazują kompletność każdego języka (procent i braki w paragrafie).
- FR-039: Globalny przełącznik „język podglądu” ustawia język fragmentów treści w grafie, testowej rozgrywki i podglądu druku. Paragraf bez tekstu w języku podglądu jest oznaczony brakiem tłumaczenia.

### 3.6. Ilustracje

- FR-040: Ilustrację wgrywa się z poziomu paragrafu. Studio zapisuje plik w katalogu gry (po eksporcie do `content`) i wstawia znacznik w miejscu kursora.
- FR-041: Dozwolone formaty i limit rozmiaru pochodzą ze schematu silnika (w MVP tylko formaty rastrowe). Plik poniżej progu rozdzielczości dla PDF daje ostrzeżenie. Limity: plik do 20 MB, formaty PNG, JPEG i WebP, ostrzeżenie poniżej 1600 px dłuższego boku (do korekty po zebraniu wymagań DriveThruRPG).
- FR-042: Edytor pokazuje miniaturę ilustracji i pole opisu w języku domyślnym. Ilustracja planowana (pusta ścieżka) pokazuje opis zamiast obrazu.
- FR-043: Widok „Ilustracje” zawiera wszystkie ilustracje gotowe i planowane z paragrafem, opisem i stanem. Listę ilustracji planowanych można wyeksportować do pliku dla ilustratora.
- FR-044: Migawka zawiera skrót zawartości każdej ilustracji.

### 3.7. Konfiguracja gry i strony poza numeracją

- FR-045: Ustawienia gry są edytowane formularzem generowanym z JSON Schema konfiguracji (ZST-06):
  - tytuł w każdym języku, języki, język domyślny, paragraf startowy, moduły mechanik, ziarno tasowania,
  - definicje statystyk, przedmiotów, słów kodowych i typów zakończeń,
  - `gameOver`, `description`,
  - pola wydania (ZST-07).
- FR-046: Zakładka „Strony” zawiera strony poza numeracją (strona tytułowa, wstęp, zasady) w kolejności z PDF (FR-087 silnika). Edytuje się je tym samym edytorem co treść paragrafu.
- FR-047: Elementy bibliotek współdzielonych są widoczne w ustawieniach i w polach wyboru bytów jako tylko do odczytu, z przestrzenią nazw. Gra może nadpisać wartości elementu bibliotecznego w zakresie dozwolonym przez FR-022 silnika.
- FR-048: Okładka wydania jest przechowywana jako osobny plik projektu i dołączana do wyników eksportu wydania. Nie trafia do PDF.

### 3.8. Autozapis i konflikty

- FR-049: Zmiany w paragrafie, konfiguracji i stronach są zapisywane automatycznie:
  - z opóźnieniem 1–2 s od ostatniej zmiany,
  - natychmiast przy opuszczeniu paragrafu, zamknięciu karty i ukryciu strony.
- FR-050: Każdy rekord (paragraf, konfiguracja, strona) ma numer rewizji. Zapis z nieaktualną rewizją jest odrzucany jako konflikt (blokada optymistyczna).
- FR-051: Niewysłane zmiany są trzymane w IndexedDB i wysyłane po odzyskaniu połączenia z API, w kolejności powstania. Zamknięcie i ponowne otwarcie karty nie gubi kolejki.
- FR-052: Status zapisu jest zawsze widoczny: „zapisano”, „zapisywanie”, „oczekuje (brak połączenia)” albo „konflikt”.
- FR-053: Przy konflikcie Studio pokazuje obie wersje w widoku różnic. Autor wybiera jedną wersję lub łączy pola ręcznie. Studio nigdy nie nadpisuje nowszej wersji po cichu.
- FR-054: Serwer odrzuca zapis niezgodny z kontraktem (schemat DTO). Wynik walidacji gry przy autozapisie jest wyłącznie informacyjny i nigdy nie blokuje zapisu (FR-057 silnika).

### 3.9. Walidacja i problemy

- FR-055: Po każdej zmianie, z opóźnieniem ok. 300 ms, Studio uruchamia walidację w trybie szybkim w Web Workerze na bieżącym modelu (łącznie z niezapisanymi zmianami).
- FR-056: Po każdym zapisie serwer uruchamia walidację w trybie szybkim i zwraca raport. Rozbieżność między raportem Workera a raportem serwera dla tego samego stanu jest logowana jako błąd.
- FR-057: Panel problemów pokazuje problemy pogrupowane według paragrafów (oraz grupy „Konfiguracja” i „Cała gra”), z licznikami i filtrem według poziomu: błąd, ostrzeżenie, informacja.
- FR-058: Kliknięcie problemu otwiera właściwy paragraf lub sekcję ustawień, rozwija właściwy element formularza (wybór, warunek, efekt, przedział), przewija do pola, podświetla je i ustawia na nim fokus. Problemy w treści zaznaczają zakres tekstu w edytorze.
- FR-059: Każdy problem pokazuje komunikat, kod reguły i link do opisu reguły z przykładem poprawki (ZST-08).
- FR-060: Gdy Worker przekroczy limit czasu lub zgłosi wyjątek, Studio go restartuje, a panel pokazuje „walidacja niedostępna” zamiast listy problemów. Pusta lista nigdy nie oznacza braku wyniku.
- FR-061: Błąd wewnętrzny silnika w API nie blokuje zapisu, ale blokuje publikację i eksport. Stos wywołań i dane wejściowe trafiają do logu.
- FR-062: Pełna walidacja (z analizą stanową) działa jako zadanie w tle, uruchamiane ręcznie, przy publikacji i przy eksporcie. Jej wynik zastępuje w panelu wynik trybu szybkiego do czasu kolejnej zmiany, a problemy z ostatniej pełnej walidacji są oznaczone jako „z pełnej walidacji”.

### 3.10. Graf gry

- FR-063: Głównym widokiem projektu jest pełny graf gry w układzie warstwowym, od paragrafu startowego w dół. Każdy paragraf jest jednym węzłem. Do węzła prowadzą krawędzie od wszystkich paragrafów, które do niego kierują.
- FR-064: Kolejność dzieci węzła odpowiada kolejności wyjść w paragrafie. Krawędzie wracające do wcześniejszej warstwy (pętle) są rysowane innym stylem.
- FR-065: Paragrafy bez żadnego wejścia (poza startem) tworzą osobną grupę „Niepodłączone” obok grafu, każdy z własnymi potomkami.
- FR-066: Krawędzie są rozróżnione stylem i etykietą: wybór (etykieta), wybór warunkowy (ikona warunku, tekst warunku w dymku), `otherwise`, wynik rzutu (zakres), sukces i porażka testu. Przejścia `onZero` do zakończeń są osobną warstwą, domyślnie ukrytą.
- FR-067: Węzeł pokazuje tytuł roboczy, ID, fragment treści w języku podglądu i ikony (rzut, ilustracja, zakończenie, start). Priorytet sygnałów: błąd (czerwona obwódka), ostrzeżenie (pomarańczowa obwódka), status (wypełnienie), typ (kształt). Typy zakończeń są oznaczone kolorem w legendzie, którą można włączyć. Paleta pochodzi z `packages/tokens` i ma wystarczający kontrast w obu motywach.
- FR-068: Szczegółowość zależy od powiększenia:
  - przy oddaleniu: kolorowe punkty,
  - przy średnim powiększeniu: tytuł roboczy,
  - przy dużym powiększeniu: tytuł, ID, fragment treści i ikony.
- FR-069: Graf ma minimapę, przycisk „pokaż start”, tryb skupienia (zaznaczenie węzła przyciemnia wszystko poza poprzednikami i następnikami do wybranej liczby poziomów) i zwijanie potomków węzła.
- FR-070: Filtry widoku: „osiągalne z”, „prowadzące do”, „używające bytu X”, „ze statusem”, „z problemami”. Filtr ukrywa pozostałe węzły bez przeliczania układu.
- FR-071: Najkrótsza ścieżka od startu do zaznaczonego węzła jest podświetlana na żądanie.
- FR-072: Układ jest deterministyczny i liczony w Web Workerze. Przeliczenie następuje wyłącznie po zmianie struktury (nie tekstu). Węzły przechodzą do nowych pozycji z animacją, a widok zostaje zakotwiczony na edytowanym węźle.
- FR-073: Kliknięcie węzła otwiera paragraf w panelu edytora po prawej stronie (o regulowanej szerokości). Edytor można przełączyć na pełny ekran.
- FR-074: Z węzła można dodać wybór do nowego paragrafu (z tytułem roboczym, z którego powstaje ID) albo do istniejącego paragrafu (autouzupełnianie). Zmiana celu, kolejności i usunięcie wyboru odbywa się w formularzu. Przeciąganie krawędzi i ręczne przesuwanie węzłów nie istnieją.
- FR-075: Graf można obsługiwać z klawiatury:
  - strzałka w dół lub cyfra: przejście do kolejnych wyjść,
  - strzałka w górę: przejście do poprzednika, z wyborem przy kilku poprzednikach,
  - Enter: otwarcie edytora, Esc: powrót do grafu,
  - `/` lub Ctrl+P: szybkie wyszukiwanie.

  Fokus jest widoczny na węźle i zsynchronizowany z edytorem.
- FR-076: Bieżący widok grafu (z filtrami) można wyeksportować do SVG.
- FR-077: Stan widoku (powiększenie, położenie, filtry, warstwy, otwarty paragraf, szerokość paneli) jest zapisywany w `localStorage` dla każdego projektu i przywracany przy otwarciu. Akcja „Resetuj widok” przywraca ustawienia domyślne.
- FR-078: Paragrafy nigdy nieosiągnięte w ostatniej symulacji można podświetlić na grafie jako osobną warstwę.

### 3.11. Wyszukiwanie i analiza

- FR-079: Wyszukiwanie pełnotekstowe (PostgreSQL z polskim słownikiem ispell w obrazie bazy, plan B: `simple` + `unaccent` + `pg_trgm`, oraz prostą konfiguracją dla pozostałych języków) obejmuje treść, etykiety wyborów, tytuły robocze, ID i numery PDF. Wynik pokazuje paragraf, pole, język i fragment z trafieniem. Wybór wyniku centruje graf na węźle i otwiera edytor.
- FR-080: Widok „Użycia” dla każdej statystyki, przedmiotu, słowa kodowego i typu zakończenia pokazuje paragrafy, w których byt jest dodawany, usuwany, zmieniany lub sprawdzany, z przejściem do pola.
- FR-081: Wyszukiwanie z zamianą:
  - działa wyłącznie na tekstach (treść, etykiety, nazwy wyświetlane, nadpisania, strony poza numeracją), nigdy na ID,
  - pokazuje wszystkie trafienia z kontekstem i pozwala odznaczyć pojedyncze,
  - przed wykonaniem tworzy migawkę.

### 3.12. Testowa rozgrywka

- FR-082: Testowa rozgrywka działa w panelu Angulara na `engine/runtime` i modelu widoku, z rendererem drzewa rich-text napisanym w Angularze. Nie korzysta z `packages/player`.
- FR-083: Domyślnie rozgrywka działa na bieżącym modelu z edytora, łącznie z niezapisanymi zmianami. Opcjonalnie może działać na wybranej migawce.
- FR-084: Tryb „debug”:
  - start od dowolnego paragrafu ze stanem podanym ręcznie (statystyki, przedmioty z ilością, słowa kodowe, ziarno), walidowanym schematem (FR-074 silnika),
  - nazwane zestawy stanu startowego zapisywane w projekcie,
  - panel stanu (statystyki, inwentarz, słowa kodowe, ziarno, historia ścieżki) z ręczną edycją w trakcie gry,
  - wymuszenie wyniku rzutu w zakresie wyrażenia rzutu (ZST-05), oznaczone w historii,
  - historia kroków z cofaniem do dowolnego kroku,
  - wymuszenie wyboru z niespełnionym warunkiem,
  - przycisk „Edytuj ten paragraf”,
  - wczytanie ścieżki świadka z raportu pełnej walidacji i odtworzenie jej krok po kroku.
- FR-085: Tryb „jak gracz”:
  - start od strony tytułowej i wstępu,
  - rzut statystyk startowych,
  - przełączanie języka bez utraty stanu,
  - ekrany zakończenia (z typem) i game over (z tekstem `gameOver`),
  - wybory z niespełnionym warunkiem pokazane zgodnie z modelem widoku i niedostępne.
- FR-086: Po zmianie treści w trakcie rozgrywki Studio próbuje zachować bieżący stan. Gdy bieżący paragraf zniknął albo stan jest niezgodny, pokazuje komunikat i proponuje restart lub skok do innego paragrafu (FR-111 silnika).
- FR-087: Pełną zgodność wizualną z odtwarzaczem strony zapewnia lokalny podgląd `apps/web` (FR-103 strony). Studio nie odwzorowuje wyglądu strony.

### 3.13. Migawki i historia

- FR-088: Migawka obejmuje cały projekt: wynik `serialize`, plik blokady numeracji, skróty ilustracji i metadane Studia.
- FR-089: Migawki powstają:
  - ręcznie, z opisem,
  - automatycznie: przed importem, przed przywróceniem, przy eksporcie do `content`, przy publikacji, przed usunięciem projektu i przed każdą operacją zmieniającą wiele paragrafów.
- FR-090: Lista migawek pokazuje datę, opis, źródło (ręczna, import, przywrócenie, eksport, publikacja, operacja), liczbę paragrafów i etykietę wydania.
- FR-091: Porównanie migawki z bieżącym stanem albo z inną migawką pokazuje listę zmian z `diff` silnika (byt, pole, język). Po rozwinięciu paragrafu widać różnice tekstu na poziomie słów i porównanie pól struktury. Ten sam widok obsługuje podgląd importu i rozwiązywanie konfliktów autozapisu.
- FR-092: Migawkę można otworzyć w trybie tylko do odczytu (graf, edytor, podgląd druku) i uruchomić na niej testową rozgrywkę.
- FR-093: Przywrócenie migawki zastępuje cały projekt i jest poprzedzone automatyczną migawką bieżącego stanu. Historia migawek nie jest kasowana.
- FR-094: Migawkę można oznaczyć jako wydanie (kanał: PDF lub strona, numer wersji, data). Migawki wydań i ich eksporty nie podlegają automatycznemu czyszczeniu.
- FR-095: Migawki automatyczne starsze niż 90 dni są czyszczone, z wyjątkiem migawek wydań, migawek ręcznych i ostatnich 50 migawek.

### 3.14. Synchronizacja z repozytorium `content`

- FR-096: Import czyta katalog gry i biblioteki z lokalnej kopii `content` przez `parse` silnika. Przed zastąpieniem danych projektu pokazuje różnice na poziomie paragrafów i tworzy migawkę.
- FR-097: Import gry z błędami parsowania lub schematu jest zablokowany. Studio pokazuje raport `plik:linia:kolumna` z instrukcją naprawy w plikach (np. `world validate`, `world format`). Błędy logiki gry nie blokują importu. Częściowy import nie istnieje.
- FR-098: Eksport zapisuje do katalogu gry w lokalnej kopii `content` wynik `serialize`: paragrafy, konfigurację, strony poza numeracją, plik blokady numeracji i ilustracje. Eksport nigdy nie zapisuje plików bibliotek. Paragrafy usunięte w Studiu są usuwane z katalogu, a ich numery zwalniane w pliku blokady.
- FR-099: Przed eksportem Studio:
  - sprawdza, czy w katalogu gry nie ma niezacommitowanych zmian, i wymaga potwierdzenia, jeśli są,
  - pokazuje `diff` między obecnymi plikami a wynikiem eksportu.
- FR-100: Gdy bieżąca gałąź lokalnej kopii `content` to `main`, eksport wymaga potwierdzenia z informacją, że push do `main` wdraża stronę produkcyjną. Commit i push wykonuje autor poza Studiem.
- FR-101: Przy otwarciu projektu i przed eksportem Studio porównuje pliki gry w `content` z ostatnim eksportem. Zmiany zewnętrzne pokazuje jako propozycję importu dla każdego paragrafu osobno („weź z plików” albo „zachowaj ze Studia”). Każda zaakceptowana zmiana tworzy migawkę.
- FR-102: Studio przechowuje kopię rozwiązanych bibliotek z chwili importu. Przy otwarciu projektu i przed eksportem porównuje ją z bibliotekami w `content`. Różnice pokazuje jako „biblioteka zaktualizowana”, z listą zmian i ich skutkami dla walidacji gry, i pozwala odświeżyć kopię (z migawką).
- FR-103: Wymaganie zgodności: import gry, a następnie eksport bez żadnej edycji nie zmienia żadnego pliku w `content`. Przed pierwszym importem autor wykonuje `world format` i commituje wynik osobno. Studio przypomina o tym, gdy wykryje pliki w formie niekanonicznej.
- FR-104: Studio pokazuje wersję silnika i formatu treści. Ostrzega, gdy tag CLI przypięty w workflow CI repo `content` różni się od wersji silnika w Studiu.

### 3.15. Publikacja

- FR-105: Akcja „Opublikuj” uruchamia zadanie w tle, które wykonuje funkcję kontroli publikacji silnika (ZST-10):
  - pełna walidacja dla każdego języka gry,
  - `simulate` z ustalonym ziarnem (wyniki są ostrzeżeniami w raporcie, nigdy nie blokują),
  - eksport paczki z ostrzeżeniem powyżej 150 KB po gzip,
  - lista języków, w których gra zostanie opublikowana (tylko kompletne).
- FR-106: Błąd walidacji w trybie pełnym, błąd wewnętrzny silnika albo brak kompletnego języka domyślnego blokuje publikację. Wyniki `simulate` nie blokują publikacji. Raport wskazuje problemy z przejściem do pól.
- FR-107: Po udanych kontrolach Studio porównuje `structureHash` nowej paczki z `structureHash` ostatniej publikacji (FR-080a silnika). Zmiana wyłącznie tekstów nie unieważnia zapisów i nie daje ostrzeżenia. Jeśli `structureHash` się różni, pokazuje ostrzeżenie „zapisy graczy zostaną zresetowane” z listą zmian (`diff`).
- FR-108: Po potwierdzeniu publikacja tworzy migawkę oznaczoną jako wydanie dla kanału „strona” i wykonuje eksport do `content` zgodnie z FR-098 do FR-100. Autor kończy publikację commitem i merge do `main`.
- FR-109: Studio nie publikuje paczki ani strony bezpośrednio. Paczka ze Studia służy wyłącznie do pobrania i testów.

### 3.16. Zadania w tle i eksport

- FR-110: Zadania w tle: eksport PDF, eksport paczki, symulacja, pełna walidacja, publikacja. Worker wywołuje `engine/export` wyłącznie w Node.js.
- FR-111: W danym projekcie działa najwyżej jedno zadanie każdego typu. Kolejne zlecenie tego samego typu zastępuje zadanie oczekujące albo czeka na zakończenie bieżącego.
- FR-112: Zadanie raportuje postęp etapami (np. walidacja, HTML, PDF) przez Server-Sent Events. Można je anulować z interfejsu.
- FR-113: Lista zadań w górnym pasku pokazuje zadania aktywne i ostatnie. Zakończenie zadania daje powiadomienie w aplikacji z akcją „Otwórz wynik”. Opcjonalnie, po zgodzie autora, także powiadomienie systemowe przeglądarki.
- FR-114: Zadanie zakończone błędem zostaje na liście z logiem i komunikatem do czasu odrzucenia.
- FR-115: Wynik zadania jest powiązany z migawką źródłową i zapisany w katalogu wyników. Wyniki starsze niż ostatnie 10 dla każdego typu są czyszczone automatycznie, z wyjątkiem wyników powiązanych z migawkami wydań.
- FR-116: Eksport PDF:
  - jeden język na raz,
  - wyłącznie wersja cyfrowa zgodna z wymaganiami DriveThruRPG dla produktów cyfrowych (FR-090 silnika),
  - przed eksportem lista kontrolna: wynik trybu ścisłego (błędy blokują), ilustracje planowane (blokują), ostrzeżenia zatwierdzane pojedynczo (ZST-04; ta sama definicja trybu ścisłego co FR-056 silnika i `build pdf --strict --accept-warnings` w CLI), kompletność języka, metadane wydania,
  - nazwa pliku zawiera tytuł, język, wersję wydania i identyfikator migawki.
- FR-117: Eksport PDF w wersji testowej pomija blokadę ilustracji planowanych i zatwierdzanie ostrzeżeń. Każda strona ma stopkę z wersją i identyfikatorem migawki (ZST-11).
- FR-118: Eksport PDF wydania może od razu oznaczyć migawkę jako wydanie kanału „PDF”.
- FR-119: Eksport paczki daje plik JSON z ilustracjami do pobrania, z identyfikatorem migawki.
- FR-120: Symulacja przyjmuje liczbę przebiegów i ziarno. Raport jest tabelą: paragrafy nigdy nieosiągnięte, rozkład zakończeń, częstość game over z paragrafami, prawdopodobieństwa wyjść rzutów i testów, rozkład długości rozgrywki. Każdy paragraf w raporcie ma przejście do edytora.
- FR-121: Szablon składu PDF nie jest konfigurowalny w Studiu. Jest częścią `engine/export`. Worker w `apps/api` przekazuje do eksportu motyw składu (CSS z tokenami i fonty) z `packages/tokens`, bo silnik nie zależy od żadnego pakietu w repo (sekcja 1.3 PRD silnika).

### 3.17. Interfejs, dostępność i pomoc

- FR-122: Układ ekranu projektu:
  - górny pasek: projekt, wyszukiwanie, przełącznik języka podglądu, status zapisu, zadania, wersja silnika,
  - graf jako główne płótno,
  - edytor w prawym panelu,
  - zwijany panel problemów na dole,
  - zakładki „Ustawienia gry”, „Strony”, „Ilustracje”, „Migawki”, „Symulacja”, „Statystyki”.
- FR-123: Interfejs jest po polsku. Wszystkie napisy pochodzą z kluczy i18n, co umożliwia późniejsze tłumaczenie.
- FR-124: Studio ma motyw jasny i ciemny oparte na `packages/tokens`. Wybór jest zapamiętywany.
- FR-125: Wszystkie funkcje są dostępne z klawiatury, a fokus jest zawsze widoczny. Kontrolki formularzy są semantyczne i mają etykiety. Audyt WCAG nie jest wymagany.
- FR-126: Dialog `?` pokazuje listę skrótów klawiszowych. Pola formularza mają dymki z opisem z JSON Schema (`description`).
- FR-127: Pierwsze uruchomienie pokazuje ekran powitalny z trzema sposobami utworzenia projektu (FR-010). Pusta gra otwiera graf z jednym węzłem startowym, otwartym edytorem i podpowiedzią „Dodaj wybór, aby utworzyć następny paragraf”.
- FR-128: Wspierane przeglądarki: dwie ostatnie wersje Chrome i Firefox na komputerze, okno o szerokości co najmniej 1280 px.

### 3.18. API i kontrakty

- FR-129: API udostępnia zasoby: projekty, paragrafy, konfiguracja gry, strony poza numeracją, ilustracje, kosz, migawki, zadania, import i eksport, wyszukiwanie, użycia, zestawy stanu startowego, statystyki projektu, sesja.
- FR-130: Wszystkie DTO są schematami zod w `packages/studio-contracts`. Raport walidacji, stan gry, model treści i metadane mechanik pochodzą bezpośrednio ze schematów silnika.
- FR-131: Dokument OpenAPI jest generowany ze schematów i commitowany. CI kończy się błędem, gdy wygenerowany dokument różni się od zacommitowanego. Z tego samego dokumentu `openapi-typescript` generuje typy, a wywołania idą przez `HttpClient` z cienką typowaną warstwą i interceptorami (401, 409, walidacja odpowiedzi w trybie deweloperskim).
- FR-132: Reguły Nx `enforce-module-boundaries` zabraniają `apps/studio` importowania `engine/export` oraz kodu `apps/api`.

### 3.19. Operacje: kopie zapasowe, logi i statystyki

- FR-133: Kopia zapasowa bazy (`pg_dump`) powstaje przy starcie i co 6 godzin w katalogu kopii poza wolumenem Dockera wskazanym w `.env`. Rotacja zachowuje kopie z ostatnich 7 dni.
- FR-134: Procedura odtworzenia Studia z kopii zapasowej jest opisana w `docs/` i trwa poniżej 10 minut.
- FR-135: API i worker zapisują strukturalne logi lokalnie (np. pino). Studio nie wysyła żadnej telemetrii na zewnątrz.
- FR-136: Tabela zdarzeń w bazie rejestruje: utworzenie i edycję paragrafu (ze źródłem `studio` lub `import`), konflikty zapisu, czasy walidacji w Workerze i na serwerze, czasy i wyniki zadań.
- FR-137: Widok „Statystyki projektu” pokazuje:
  - liczbę paragrafów według źródła i statusu,
  - liczbę paragrafów utworzonych lub edytowanych wyłącznie w Studiu od wdrożenia,
  - liczbę słów łącznie, średnio na paragraf i najdłuższe paragrafy,
  - trend liczby błędów i ostrzeżeń,
  - kompletność języków.
- FR-138: Plik `docs/onboarding.md` opisuje uruchomienie Studia z grą demonstracyjną na czystej maszynie z Dockerem i Node.js jedną komendą.

### 3.20. Jakość i testy

- FR-139: Testy kontraktów API oparte na OpenAPI i `packages/studio-contracts`.
- FR-140: Testy integracyjne API na prawdziwym PostgreSQL (Testcontainers), w tym blokada optymistyczna, kolejka zadań, import i eksport.
- FR-141: Test import → eksport bez zmian na grze demonstracyjnej.
- FR-142: Testy E2E w Playwright na Chromium i Firefox, w tym:
  - utrata sieci w trakcie edycji,
  - równoległa edycja w dwóch kartach z konfliktem,
  - przejście z każdego kodu reguły z zestawu przypadków testowych silnika (FR-113 silnika) do właściwego pola.
- FR-143: Testy wydajności w CI na wygenerowanej grze z 500 paragrafami: walidacja w Workerze, przeliczenie układu grafu, płynność przewijania i powiększania, czas od zaznaczenia węzła do edycji. W CI progi z zapasem 2× są nieblokujące, a płynność jest mierzona jako 95. percentyl czasu klatki. Sprzęt referencyjny to komputer autora (macOS).
- FR-143a: Testy marble (RxJS `TestScheduler`) dla potoków autozapisu i walidacji: łączenie zmian, kolejność wysyłki, natychmiastowa wysyłka przy ukryciu strony, ponawianie z backoffem, zatrzymanie przy konflikcie, anulowanie nieaktualnej walidacji i limit czasu.
- FR-144: Test snapshot renderera rich-text Studia na grze demonstracyjnej w obu językach.
- FR-145: Job CI uruchamia środowisko z `docs/onboarding.md` na czystym runnerze i wykonuje test dymny Playwright na grze demonstracyjnej.
- FR-152: README `platform` zawiera nagranie Studia (GIF albo krótkie wideo) na grze demonstracyjnej: graf, edytor, panel problemów, autozapis z utratą sieci i testowa rozgrywka.

### 3.21. Wymagania niefunkcjonalne

- FR-146: Walidacja w trybie szybkim gry z 500 paragrafami w Web Workerze trwa mniej niż 500 ms (mediana z 10 pomiarów w CI).
- FR-147: Przewijanie i powiększanie grafu z 500 węzłami działa z co najmniej 50 klatkami na sekundę we wszystkich poziomach powiększenia na sprzęcie referencyjnym opisanym w dokumencie stacku.
- FR-148: Przeliczenie układu grafu z 500 węzłami trwa mniej niż 1 s i nie blokuje edytora.
- FR-149: Od zaznaczenia węzła do możliwości edycji treści mija nie więcej niż 1 s przy grze z 500 paragrafami.
- FR-150: Autozapis nie gubi danych: każda zmiana zatwierdzona w edytorze trafia do bazy albo jest widoczna jako oczekująca lub w konflikcie.
- FR-151: Edycja tekstu nie jest blokowana przez walidację, układ grafu ani zadania w tle (wszystkie działają poza głównym wątkiem przeglądarki albo na serwerze).

## 4. Granice produktu

### 4.1. W zakresie MVP

- Lokalne uruchomienie w docker-compose i dostęp chroniony tokenem lokalnym, z interfejsem uwierzytelniania gotowym na OIDC.
- Projekty: pusta gra, import z `content`, gra demonstracyjna, archiwizacja, usuwanie.
- Edytor paragrafu z pełnym zakresem czterech modułów mechanik, tytułem roboczym, statusem, notatką, szablonami, duplikowaniem, podziałem, zmianą ID, koszem, podglądem druku, cofaniem.
- Konfiguracja gry, strony poza numeracją, ilustracje, biblioteki tylko do odczytu.
- Wielojęzyczna edycja z trybem dwóch kolumn i kompletnością języków.
- Autozapis z kolejką offline i rozwiązywaniem konfliktów.
- Walidacja na żywo i na serwerze, panel problemów z przejściem do pól.
- Graf gry jako główny widok z filtrami, trybem skupienia, nawigacją z klawiatury i eksportem SVG.
- Wyszukiwanie, użycia bytów, wyszukiwanie z zamianą.
- Testowa rozgrywka w trybie debug i „jak gracz”.
- Migawki z porównywaniem, przywracaniem i oznaczaniem wydań.
- Synchronizacja z `content`: import, eksport, wykrywanie zmian zewnętrznych i zmian bibliotek.
- Publikacja z kontrolami zgodnymi z buildem strony.
- Zadania w tle: PDF (wydanie i wersja testowa), paczka, symulacja, pełna walidacja.
- Kopie zapasowe, logi, statystyki projektu, onboarding jedną komendą.

### 4.2. Poza zakresem MVP

- Współpraca wielu autorów na żywo i jakiekolwiek role użytkowników.
- Studio jako usługa dla innych autorów (multi-tenant, rozliczenia) oraz wdrożenie poza komputerem lokalnym.
- Logowanie czytelników, Patreon, płatności i klucze licencyjne.
- Działająca integracja OIDC (w MVP jest tylko interfejs i szkielet).
- Edycja połączeń przeciąganiem na grafie i ręczne przesuwanie węzłów.
- Funkcje AI w Studiu (podpowiedzi, generowanie treści, tłumaczenie).
- Wersja mobilna, Safari i okna węższe niż 1280 px.
- Leksykon i opowiadania (MDX) z repo `content`.
- Rozdziały, tagi i inna taksonomia paragrafów.
- Wyciszanie reguł walidacji.
- Edycja bibliotek współdzielonych.
- Informacja o możliwych stanach gry przy paragrafie.
- Duplikowanie projektów i osobny eksport archiwum projektu.
- Profil PDF do druku (spady, CMYK, marginesy pod oprawę) oraz konfiguracja szablonu składu.
- Zbieranie uwag testerów w Studiu.
- Bezpośrednia publikacja paczki lub strony ze Studia oraz zarządzanie gałęziami i commitami `content`.
- Zarządzanie pochodzeniem ilustracji (np. oznaczanie grafik AI).
- Zewnętrzna telemetria.
- Podręcznik Studia (wystarcza pomoc kontekstowa i dokumentacja formatu silnika).

### 4.3. Uwierzytelnianie i autoryzacja

- Studio ma jednego użytkownika i nie ma ról ani uprawnień na poziomie projektów.
- Dostęp chroni tryb `local`: losowy token generowany przy pierwszym uruchomieniu, wymieniany na ciasteczko sesji `HttpOnly` i `SameSite=Strict`. Usługi nasłuchują wyłącznie na `127.0.0.1`, a API przyjmuje żądania tylko z adresu Studia. Chroni to przed stronami w przeglądarce odpytującymi localhost i przed innymi procesami bez dostępu do katalogu danych.
- Moduł `auth` ma interfejs z implementacją `oidc` w formie szkieletu i testu kontraktu. Włączenie OIDC to zmiana konfiguracji przy przyszłym wdrożeniu poza komputer lokalny, z osobnym PRD.
- Dane treści gier są chronione przed agentem AI organizacyjnie: dane Studia leżą poza monorepo, `AGENTS.md` zakazuje ich odczytu, a środowisko deweloperskie i testy używają tylko gry demonstracyjnej (FR-007, FR-008).

### 4.4. Ograniczenia, założenia i otwarte decyzje

- Silnik nie jest jeszcze zrealizowany. Studio zależy od kamieni 1–3 silnika i zmian ZST-01 do ZST-11 (sekcja 1.5).
- Harmonogram nie jest określony. Kamienie S1–S3 są opisane zakresem i warunkami wejścia.
- Otwarte decyzje:
  - Dokładne wymagania DriveThruRPG dla produktów cyfrowych (rozmiar strony, fonty, metadane, rozmiar pliku) trzeba zebrać przed kamieniem S3. Lista kontrolna eksportu PDF powstanie na ich podstawie.
  - Ścieżka świadka zależy od analizy stanowej, wskazanej w PRD silnika jako ryzyko. Jeśli jej zakres zostanie ograniczony, Studio działa bez wczytywania ścieżki świadka, a pozostałe funkcje testowej rozgrywki pozostają bez zmian.
  - Wydajność układu warstwowego i biblioteki grafu przy 500 węzłach wymaga prototypu przed ustaleniem stacku.
  - Studio nie zarządza gałęziami `content` i tylko ostrzega przy gałęzi `main`. Ewentualna obsługa gałęzi wymaga osobnej decyzji.
  - Metoda migracji projektu po zmianie wersji formatu (skrypt czy ręcznie) zostanie ustalona razem z pierwszą notatką o zmianach formatu.
  - Progi rozdzielczości ilustracji, limity rozmiaru plików i sprzęt referencyjny do testów wydajności ustala dokument stacku.
  - Wybór bibliotek (ORM i migracje, biblioteka grafu i układu, kolejka, klient API, stan) należy do `studio-tech-stack.md`.

## 5. Historyjki użytkowników

### 5.1. Uruchomienie i dostęp

ID: US-001
Tytuł: Uruchomienie Studia jedną komendą
Opis: Jako autor chcę uruchomić całe Studio jedną komendą, aby zacząć pracę bez ręcznej konfiguracji usług.
Kryteria akceptacji:
- Komenda z `docs/onboarding.md` uruchamia bazę, API z workerem i aplikację Studia.
- Pierwsze uruchomienie wykonuje migracje bazy i tworzy katalogi danych wskazane w `.env`.
- Na czystej maszynie z Dockerem i Node.js droga od `git clone` do działającego Studia z grą demonstracyjną trwa nie dłużej niż 15 minut (job CI).
- Usługi są dostępne wyłącznie pod `127.0.0.1`, a próba połączenia przez inny interfejs sieciowy się nie udaje.

ID: US-002
Tytuł: Dostęp chroniony tokenem lokalnym
Opis: Jako autor chcę, żeby tylko ja mógł korzystać ze Studia i jego API, aby inne strony w przeglądarce ani inne procesy nie mogły odczytać ani zmienić mojej gry.
Kryteria akceptacji:
- Przy pierwszym uruchomieniu powstaje losowy token zapisany w katalogu danych, a log startowy podaje adres z tokenem.
- Otwarcie adresu z poprawnym tokenem ustawia ciasteczko sesji `HttpOnly` i `SameSite=Strict` i usuwa token z paska adresu.
- Żądanie do API bez sesji albo z błędnym tokenem kończy się odpowiedzią 401 i nie zwraca żadnych danych projektu.
- Żądanie zmieniające dane z nagłówkiem `Origin` innym niż adres Studia jest odrzucane.

ID: US-003
Tytuł: Szkielet OIDC
Opis: Jako twórca platformy chcę mieć gotowy interfejs uwierzytelniania z implementacją OIDC, aby w przyszłości wdrożyć Studio poza komputerem lokalnym bez przebudowy API.
Kryteria akceptacji:
- Moduł `auth` ma wspólny interfejs dla trybów `local` i `oidc`, wybierany konfiguracją.
- Test kontraktu sprawdza, że oba tryby spełniają ten interfejs.
- Uruchomienie w trybie `oidc` bez wymaganej konfiguracji dostawcy kończy się czytelnym błędem przy starcie.

ID: US-004
Tytuł: Ochrona treści przed agentem AI
Opis: Jako twórca platformy chcę, żeby dane Studia leżały poza monorepo, aby agent AI pracujący nad kodem nie miał dostępu do treści gier.
Kryteria akceptacji:
- Katalog danych lub katalog wyników wskazujący wnętrze monorepo powoduje błąd przy starcie z czytelnym komunikatem.
- `.env` z lokalizacjami danych jest w `.gitignore`.
- `AGENTS.md` zawiera zakaz odczytu katalogu danych, kopii zapasowych i lokalnej kopii `content`.
- Testy E2E i job onboardingu używają wyłącznie gry demonstracyjnej.

### 5.2. Projekty

ID: US-005
Tytuł: Utworzenie pustej gry
Opis: Jako autor chcę utworzyć nową grę z kreatora, aby od razu zacząć pisać pierwszy paragraf.
Kryteria akceptacji:
- Kreator pyta o tytuł, języki, język domyślny, moduły mechanik i katalog gry w `content`.
- Po zakończeniu kreatora projekt ma konfigurację i paragraf startowy, który przechodzi walidację schematu.
- Studio otwiera graf z jednym węzłem startowym, otwartym edytorem i podpowiedzią „Dodaj wybór, aby utworzyć następny paragraf”.
- Katalog gry, który już istnieje w `content` i zawiera pliki, wymaga wyboru importu zamiast tworzenia pustej gry.

ID: US-006
Tytuł: Projekt z gry demonstracyjnej
Opis: Jako autor lub twórca platformy chcę utworzyć projekt z gry demonstracyjnej, aby wypróbować Studio bez prywatnych treści.
Kryteria akceptacji:
- Projekt zawiera wszystkie paragrafy, konfigurację, strony poza numeracją i ilustracje gry demonstracyjnej.
- Projekt przechodzi walidację z tym samym wynikiem co `world validate` na grze demonstracyjnej.
- Zmiany w projekcie nie modyfikują plików gry demonstracyjnej w repo `platform`.

ID: US-007
Tytuł: Import gry z repozytorium `content`
Opis: Jako autor chcę zaimportować grę napisaną wcześniej w plikach, aby dalej pracować nad nią w Studiu.
Kryteria akceptacji:
- Autor wybiera katalog gry z listy gier w lokalnej kopii `content`.
- Paragrafy, konfiguracja, strony poza numeracją, plik blokady numeracji, ilustracje i rozwiązane biblioteki trafiają do projektu.
- Każdy zaimportowany paragraf ma źródło `import`.
- Gdy pliki nie są w formie kanonicznej, Studio przypomina o wykonaniu `world format` i osobnym commicie przed importem.
- Import do istniejącego projektu pokazuje różnice na poziomie paragrafów i tworzy migawkę przed zastąpieniem danych.

ID: US-008
Tytuł: Import zablokowany błędami parsowania
Opis: Jako autor chcę dostać jasny raport, gdy gry nie da się wczytać, aby wiedzieć, co naprawić w plikach.
Kryteria akceptacji:
- Gra z błędem składni frontmatter lub schematu nie zostaje zaimportowana ani częściowo zaimportowana.
- Raport pokazuje każdy błąd w formacie `plik:linia:kolumna` z kodem i komunikatem.
- Raport zawiera wskazówkę uruchomienia `world validate` lub `world format`.
- Gra z martwymi odnośnikami lub nieosiągalnymi paragrafami importuje się poprawnie, a problemy są widoczne w panelu.

ID: US-009
Tytuł: Lista projektów
Opis: Jako autor chcę widzieć listę moich gier z podstawowymi informacjami, aby szybko otworzyć właściwą.
Kryteria akceptacji:
- Lista pokazuje tytuł, katalog gry, liczbę paragrafów, liczbę błędów z ostatniej walidacji i datę ostatniej zmiany.
- Kliknięcie projektu otwiera graf z ostatnio zapisanym widokiem.
- Projekty zarchiwizowane są ukryte na liście domyślnej i widoczne po włączeniu filtra.

ID: US-010
Tytuł: Archiwizacja projektu
Opis: Jako autor chcę zarchiwizować zakończoną grę, aby nie zaśmiecała listy, a jednocześnie pozostała dostępna.
Kryteria akceptacji:
- Zarchiwizowany projekt otwiera się tylko do odczytu, a próba edycji pokazuje informację o archiwum.
- Projekt można przywrócić z archiwum do normalnej edycji.

ID: US-011
Tytuł: Usunięcie projektu
Opis: Jako autor chcę usunąć projekt, którego już nie potrzebuję, bez ryzyka utraty plików w repozytorium.
Kryteria akceptacji:
- Usunięcie wymaga wpisania nazwy projektu.
- Przed usunięciem powstaje migawka i eksport do katalogu wyników.
- Pliki gry w `content` pozostają nienaruszone.
- Usunięty projekt znika z listy, a jego dane nie są dostępne przez API.

ID: US-012
Tytuł: Projekt w starszej wersji formatu
Opis: Jako autor chcę wiedzieć, że projekt wymaga migracji po aktualizacji silnika, aby nie zapisać danych w niezgodnym formacie.
Kryteria akceptacji:
- Projekt z wersją formatu inną niż bieżąca otwiera się tylko do odczytu z komunikatem o obu wersjach i odesłaniem do notatki o zmianach formatu.
- Studio pokazuje kroki migracji: eksport, konwersja, ponowny import.
- Migawki w starszym formacie można pobrać, ale nie przywrócić.

### 5.3. Edycja paragrafu

ID: US-013
Tytuł: Utworzenie paragrafu z tytułem roboczym
Opis: Jako autor chcę utworzyć paragraf, podając tylko tytuł roboczy, aby ID powstało automatycznie i było czytelne.
Kryteria akceptacji:
- ID jest generowane ze sluga tytułu (np. „Wejście do jaskini” → `wejscie-do-jaskini`).
- Przy kolizji ID Studio dodaje przyrostek liczbowy.
- ID można zmienić przed pierwszym zapisem, a po zapisie wyłącznie przez „Zmień ID”.
- Paragraf bez tytułu roboczego nie może zostać utworzony.
- Tytuł roboczy nie pojawia się w podglądzie druku, paczce ani testowej rozgrywce w trybie „jak gracz”.

ID: US-014
Tytuł: Edycja treści paragrafu
Opis: Jako autor chcę pisać treść w wygodnym edytorze z kontrolą dozwolonego Markdown, aby od razu widzieć niedozwolone elementy.
Kryteria akceptacji:
- Skróty klawiszowe wstawiają pogrubienie i kursywę.
- Wpisanie nagłówka, listy, linku lub dyrektywy tekstowej daje podkreślenie z opisem problemu w dymku.
- Licznik słów aktualizuje się w trakcie pisania.
- Sprawdzanie pisowni działa w języku bloku (np. polski dla `pl`, angielski dla `en`).

ID: US-015
Tytuł: Wybór do istniejącego paragrafu
Opis: Jako autor chcę dodać wybór prowadzący do istniejącego paragrafu, wyszukując go po tytule, ID lub treści.
Kryteria akceptacji:
- Autouzupełnianie pokazuje pasujące paragrafy z tytułem, ID i fragmentem treści.
- Po wyborze celu na grafie pojawia się krawędź do wskazanego węzła.
- Wybór z pustą etykietą w walidowanym języku daje błąd „brakujący tekst”.

ID: US-016
Tytuł: Wybór z utworzeniem nowego paragrafu
Opis: Jako autor chcę wpisać tytuł nowego celu w polu wyboru i od razu utworzyć szkic paragrafu, aby nie przerywać pisania.
Kryteria akceptacji:
- Wpisanie tytułu, którego nie ma w grze, pokazuje akcję „utwórz szkic paragrafu”.
- Nowy paragraf ma status `szkic`, ID z tytułu i pojawia się na grafie pod rodzicem.
- Etykieta wyboru pozostaje pusta, z podpowiedzią opartą na tytule, i nie jest wypełniana automatycznie.

ID: US-017
Tytuł: Wybór warunkowy
Opis: Jako autor chcę dodać do wyboru warunek złożony z predykatów i kombinatorów, aby wybór zależał od stanu gry.
Kryteria akceptacji:
- Formularz pozwala zbudować warunek z `all`, `any`, `not` i predykatów zadeklarowanych modułów.
- Pola predykatów są generowane z metadanych mechanik.
- Predykat modułu niezadeklarowanego w konfiguracji jest niedostępny w formularzu.
- Na grafie wybór warunkowy ma ikonę, a dymek pokazuje tekst warunku.

ID: US-018
Tytuł: Wyjście domyślne
Opis: Jako autor chcę dodać wyjście `otherwise`, aby paragraf z warunkowymi wyborami zawsze miał wyjście.
Kryteria akceptacji:
- Paragraf może mieć najwyżej jedno wyjście `otherwise`.
- Paragraf z wyłącznie warunkowymi wyborami bez `otherwise` daje błąd „ślepy zaułek”, który znika po dodaniu `otherwise`.
- Krawędź `otherwise` na grafie ma osobny styl i etykietę.

ID: US-019
Tytuł: Efekty przy wejściu do paragrafu
Opis: Jako autor chcę zdefiniować efekty `onEnter`, aby paragraf zmieniał statystyki, inwentarz i słowa kodowe.
Kryteria akceptacji:
- Formularz pozwala dodać, usunąć i przestawić efekty modułów: zmiana statystyki, dodanie i usunięcie przedmiotu (z ilością), zapisanie i usunięcie słowa kodowego.
- Efekty można objąć warunkiem.
- Podgląd druku pokazuje wygenerowany tekst każdego efektu.
- Efekt odwołujący się do nieistniejącego bytu daje błąd z przejściem do pola.

ID: US-020
Tytuł: Tabela rzutu
Opis: Jako autor chcę zdefiniować rzut kością z przedziałami wyników prowadzącymi do różnych paragrafów.
Kryteria akceptacji:
- Formularz przyjmuje wyrażenie rzutu i listę przedziałów z celami.
- Niepełne pokrycie wyników daje błąd z brakującymi wartościami, a przedziały nakładające się dają błąd ze wspólnymi wartościami.
- Na grafie każde wyjście rzutu jest krawędzią z etykietą zakresu.
- Podgląd druku pokazuje tabelę „wynik → numer paragrafu”.

ID: US-021
Tytuł: Test statystyki
Opis: Jako autor chcę zdefiniować test statystyki z wyjściami „sukces” i „porażka”.
Kryteria akceptacji:
- Formularz przyjmuje statystykę, wyrażenie rzutu, próg oraz cele sukcesu i porażki.
- Brak któregokolwiek wyjścia daje błąd.
- Na grafie oba wyjścia mają etykiety „sukces” i „porażka”.

ID: US-022
Tytuł: Zakończenie
Opis: Jako autor chcę oznaczyć paragraf jako zakończenie wybranego typu.
Kryteria akceptacji:
- Typ zakończenia wybiera się z listy typów w konfiguracji albo tworzy w dialogu.
- Oznaczenie zakończenia ukrywa sekcję wyjść. Jeśli paragraf miał wyjścia, Studio pyta o ich usunięcie.
- Węzeł zakończenia ma osobny kształt na grafie.

ID: US-023
Tytuł: Nadpisanie wygenerowanego tekstu
Opis: Jako autor chcę zastąpić automatyczny tekst efektu lub warunku własnym sformułowaniem w konkretnym miejscu.
Kryteria akceptacji:
- Przy każdym efekcie i warunku jest akcja „nadpisz tekst” z polem dla każdego języka.
- Podgląd druku i testowa rozgrywka pokazują nadpisany tekst.
- Nadpisanie bez tekstu w walidowanym języku daje błąd brakującego tłumaczenia.

ID: US-024
Tytuł: Utworzenie bytu prosto z formularza
Opis: Jako autor chcę utworzyć nowy przedmiot, słowo kodowe, statystykę lub typ zakończenia bez opuszczania edytora paragrafu.
Kryteria akceptacji:
- Pole wyboru bytu ma akcję „utwórz nowy…”, która otwiera dialog z polami wymaganymi przez schemat.
- Po zapisaniu byt jest dostępny w konfiguracji i od razu wybrany w polu.
- Dialog odrzuca ID kolidujące z istniejącym bytem lub elementem biblioteki.

ID: US-025
Tytuł: Zmiana kolejności wyborów
Opis: Jako autor chcę ustalić kolejność wyborów, bo wpływa ona na PDF, odtwarzacz i graf.
Kryteria akceptacji:
- Wybory można przestawiać przeciąganiem i skrótami klawiszowymi.
- Po zmianie kolejności dzieci węzła na grafie zmieniają kolejność.
- Podgląd druku pokazuje wybory w nowej kolejności.

ID: US-026
Tytuł: Szablony struktury
Opis: Jako autor chcę wstawić gotowy wzorzec struktury, aby nie budować typowych konstrukcji od zera.
Kryteria akceptacji:
- Dostępne są szablony: jednorazowy efekt, test statystyki, tabela rzutu, zakończenie.
- Szablon „jednorazowy efekt” tworzy efekt warunkowy „jeśli nie masz słowa X: … zapisz słowo X” i pozwala wybrać lub utworzyć słowo kodowe.
- Szablon wypełnia formularz, a nie treść, i jest jedną pozycją w historii cofania.

ID: US-027
Tytuł: Status i notatka
Opis: Jako autor chcę oznaczać stan pracy nad paragrafem i zapisywać prywatne notatki.
Kryteria akceptacji:
- Status można ustawić na `szkic`, `do korekty` albo `gotowy`. Wypełnienie węzła na grafie odpowiada statusowi.
- Notatka jest widoczna w edytorze i nie trafia do PDF, paczki ani testowej rozgrywki.
- Status i notatka przetrwają eksport do `content` i ponowny import (ZST-02).

ID: US-028
Tytuł: Zmiana tytułu roboczego
Opis: Jako autor chcę zmienić tytuł roboczy bez wpływu na ID i odwołania.
Kryteria akceptacji:
- Zmiana tytułu aktualizuje graf, wyszukiwarkę i listy „Prowadzą tutaj”.
- ID paragrafu nie zmienia się.
- Duplikat tytułu daje ostrzeżenie, a nie błąd.

ID: US-029
Tytuł: Zmiana ID paragrafu
Opis: Jako autor chcę zmienić ID paragrafu, aby wszystkie odwołania zaktualizowały się automatycznie.
Kryteria akceptacji:
- Akcja „Zmień ID” pokazuje listę odwołań do zaktualizowania.
- Po wykonaniu wszystkie wybory, wyjścia rzutów i plik blokady wskazują nowe ID, a numer PDF się nie zmienia.
- Nowe ID kolidujące z istniejącym jest odrzucane.
- Operacja tworzy migawkę i kończy się komunikatem z akcjami „Pokaż zmiany” i „Cofnij”.

ID: US-030
Tytuł: Duplikowanie paragrafu
Opis: Jako autor chcę skopiować paragraf, aby szybko utworzyć podobny wariant.
Kryteria akceptacji:
- Kopia ma tę samą strukturę i teksty, nowe ID i tytuł z dopiskiem „(kopia)”.
- Odwołania do oryginału i przypięty numer nie są kopiowane.
- Kopia pojawia się w grupie „Niepodłączone”, dopóki nic do niej nie prowadzi.

ID: US-031
Tytuł: Podział paragrafu
Opis: Jako autor chcę podzielić zbyt długi paragraf w miejscu kursora na dwa połączone paragrafy.
Kryteria akceptacji:
- Nowy paragraf dostaje tekst od akapitu z kursorem do końca we wszystkich językach oraz wszystkie wyjścia oryginału.
- Oryginał zachowuje efekty `onEnter` i dostaje jedno wyjście `otherwise` do nowego paragrafu.
- Autor podaje tytuł roboczy nowego paragrafu przed wykonaniem.
- Operację można cofnąć jednym działaniem.

ID: US-032
Tytuł: Usunięcie paragrafu z odwołaniami
Opis: Jako autor chcę świadomie zdecydować, co się stanie z wyborami prowadzącymi do usuwanego paragrafu.
Kryteria akceptacji:
- Usunięcie paragrafu bez odwołań wymaga tylko potwierdzenia.
- Usunięcie paragrafu z odwołaniami pokazuje ich listę i opcje: anuluj, zostaw martwe odnośniki, przekieruj do wskazanego paragrafu.
- Opcja „zostaw martwe odnośniki” daje błędy walidacji w paragrafach źródłowych.
- Opcja „przekieruj” zmienia cel wszystkich odwołań i tworzy migawkę.
- Usunięcie paragrafu startowego jest zablokowane, dopóki w konfiguracji nie wskaże się innego startu.

ID: US-033
Tytuł: Przywrócenie paragrafu z kosza
Opis: Jako autor chcę przywrócić przypadkowo usunięty paragraf bez cofania całego projektu.
Kryteria akceptacji:
- Kosz pokazuje paragrafy usunięte od ostatniej migawki.
- Przywrócony paragraf odzyskuje ID, treść, strukturę i numer PDF.
- Jeśli ID zostało w międzyczasie zajęte, Studio prosi o nowe ID.
- Utworzenie migawki opróżnia kosz.

ID: US-034
Tytuł: Numer z PDF i przypięcie numeru
Opis: Jako autor chcę znać numer paragrafu w PDF i móc go przypiąć, aby uwagi testerów i ilustracje wskazywały stały numer.
Kryteria akceptacji:
- Nagłówek edytora pokazuje numer z pliku blokady albo „numer zostanie przydzielony przy eksporcie”.
- Przypięcie numeru zajętego przez inny paragraf daje błąd walidacji.
- Wyszukanie numeru otwiera właściwy paragraf.

ID: US-035
Tytuł: Podgląd druku paragrafu
Opis: Jako autor chcę zobaczyć, jak paragraf będzie wyglądał w PDF, bez eksportu całej gry.
Kryteria akceptacji:
- Karta „Podgląd druku” pokazuje numer, treść, teksty efektów i warunków, wybory z numerami celów, tabelę rzutu i miejsce ilustracji w języku podglądu.
- Podgląd odświeża się po zapisie zmian.
- Niedostępność podglądu (np. błąd silnika) jest pokazana komunikatem, a nie pustą kartą.

ID: US-036
Tytuł: Cofanie i ponawianie
Opis: Jako autor chcę cofać i ponawiać zmiany w paragrafie, łącznie ze zmianami struktury.
Kryteria akceptacji:
- Ctrl+Z i Ctrl+Shift+Z cofają i ponawiają zmiany tekstu i struktury w bieżącym paragrafie.
- Historia paragrafu pokazuje mikro-migawki zmian struktury z ostatnich 24 godzin i pozwala przywrócić jedną z nich.
- Cofnięcie jest zapisywane przez autozapis jak każda inna zmiana.

### 5.4. Wielojęzyczność

ID: US-037
Tytuł: Tłumaczenie w trybie dwóch kolumn
Opis: Jako autor chcę tłumaczyć paragraf, widząc obok tekst w języku domyślnym.
Kryteria akceptacji:
- Tryb dwóch kolumn pokazuje język domyślny tylko do odczytu i edytowalny wybrany język.
- Etykiety wyborów, nadpisania i nazwy bytów są tłumaczone w tym samym widoku.
- Struktura paragrafu nie jest edytowalna w kolumnie tłumaczenia.

ID: US-038
Tytuł: Kompletność języków
Opis: Jako autor chcę wiedzieć, ile brakuje do kompletnego tłumaczenia, aby zaplanować wydanie w drugim języku.
Kryteria akceptacji:
- Nagłówek projektu pokazuje procent kompletności każdego języka.
- Paragraf z brakami w danym języku ma w edytorze listę brakujących pól.
- Filtr grafu „z problemami” uwzględnia braki w wybranym języku.

ID: US-039
Tytuł: Język podglądu
Opis: Jako autor chcę przełączyć język, w którym widzę fragmenty treści, podgląd druku i rozgrywkę.
Kryteria akceptacji:
- Zmiana języka podglądu zmienia fragmenty treści w węzłach grafu, podgląd druku i język testowej rozgrywki.
- Paragraf bez tekstu w języku podglądu ma znacznik braku tłumaczenia.
- Tytuły robocze nie zmieniają się po zmianie języka.

### 5.5. Ilustracje

ID: US-040
Tytuł: Wgranie ilustracji
Opis: Jako autor chcę wgrać ilustrację do paragrafu i od razu zobaczyć jej miniaturę.
Kryteria akceptacji:
- Wgranie pliku w dozwolonym formacie wstawia znacznik ilustracji w miejscu kursora i pokazuje miniaturę.
- Ścieżka ilustracji jest taka sama we wszystkich językach.
- Plik poniżej progu rozdzielczości daje ostrzeżenie.
- Po eksporcie plik znajduje się w katalogu gry w `content`.

ID: US-041
Tytuł: Odrzucenie niedozwolonego pliku
Opis: Jako autor chcę, żeby Studio odrzuciło plik, który nie może być ilustracją.
Kryteria akceptacji:
- Plik w formacie spoza listy ze schematu silnika (np. SVG, PDF) jest odrzucany z komunikatem.
- Plik przekraczający limit rozmiaru jest odrzucany z komunikatem.
- Plik o rozszerzeniu niezgodnym z typem MIME jest odrzucany.

ID: US-042
Tytuł: Ilustracja planowana i lista dla ilustratora
Opis: Jako autor chcę zaplanować ilustrację opisem i przekazać listę planowanych ilustracji ilustratorowi.
Kryteria akceptacji:
- Ilustracja z pustą ścieżką pokazuje w edytorze opis zamiast obrazu i daje ostrzeżenie walidacji.
- Widok „Ilustracje” pokazuje liczbę i listę ilustracji planowanych z paragrafem i opisem.
- Listę można wyeksportować do pliku.
- Wgranie pliku do ilustracji planowanej zamienia ją w gotową.

### 5.6. Konfiguracja gry

ID: US-043
Tytuł: Definicje mechaniki
Opis: Jako autor chcę definiować statystyki, przedmioty, słowa kodowe i typy zakończeń w jednym miejscu.
Kryteria akceptacji:
- Formularze są generowane z JSON Schema konfiguracji i pokazują opisy pól w dymkach.
- Statystyka wymaga ID, nazw, wartości startowej lub formuły, min, max i `onZero` zgodnie z regułami silnika.
- Usunięcie bytu używanego w paragrafach pokazuje listę użyć i wymaga potwierdzenia, a po nim te użycia dają błędy walidacji.

ID: US-044
Tytuł: Ustawienia gry i wydania
Opis: Jako autor chcę ustawić tytuł, języki, paragraf startowy, ziarno tasowania, tekst game over, opis gry i metadane wydania.
Kryteria akceptacji:
- Ustawienia zawierają tytuł w każdym języku, języki, język domyślny, paragraf startowy, moduły, ziarno, `gameOver`, `description` i pola wydania.
- Zmiana języka domyślnego zmienia język walidacji i źródło opisów ilustracji.
- Brak `gameOver` w walidowanym języku daje błąd walidacji.
- Okładkę wydania można wgrać jako osobny plik projektu.

ID: US-045
Tytuł: Strony poza numeracją
Opis: Jako autor chcę edytować stronę tytułową, wstęp i dodatkowe zasady, aby trafiły do PDF przed paragrafami.
Kryteria akceptacji:
- Zakładka „Strony” pokazuje strony w kolejności z PDF i pozwala dodać, edytować i usunąć stronę.
- Strony mają bloki językowe i ten sam edytor co paragrafy.
- Strony nie są węzłami grafu i nie dostają numerów.

ID: US-046
Tytuł: Elementy bibliotek tylko do odczytu
Opis: Jako autor chcę używać elementów z bibliotek współdzielonych bez ryzyka ich zmiany w Studiu.
Kryteria akceptacji:
- Elementy bibliotek są widoczne z przestrzenią nazw (np. `podstawy/miecz`) i oznaczeniem „biblioteka”.
- Formularz pozwala nadpisać tylko wartości dozwolone przez silnik, a struktura elementu jest zablokowana.
- Eksport nie zmienia plików bibliotek.

### 5.7. Autozapis i konflikty

ID: US-047
Tytuł: Autozapis
Opis: Jako autor chcę, żeby każda zmiana zapisywała się sama, aby nie myśleć o zapisywaniu.
Kryteria akceptacji:
- Zmiana jest wysłana do API w ciągu 2 s od ostatniego naciśnięcia klawisza.
- Przejście do innego paragrafu, zamknięcie karty lub ukrycie strony wysyła oczekujące zmiany natychmiast.
- Status zapisu zmienia się z „zapisywanie” na „zapisano” po potwierdzeniu przez API.
- Po odświeżeniu strony widoczna jest ostatnia zapisana wersja.

ID: US-048
Tytuł: Praca bez połączenia z API
Opis: Jako autor chcę pisać dalej, gdy API jest chwilowo niedostępne, bez utraty zmian.
Kryteria akceptacji:
- Przy braku połączenia status zapisu pokazuje „oczekuje (brak połączenia)” z liczbą oczekujących zmian.
- Oczekujące zmiany są trzymane w IndexedDB i przetrwają zamknięcie karty.
- Po odzyskaniu połączenia zmiany są wysyłane w kolejności powstania, a status wraca do „zapisano”.
- Test E2E z odcięciem sieci w trakcie edycji kończy się zapisem wszystkich zmian.

ID: US-049
Tytuł: Konflikt edycji w dwóch kartach
Opis: Jako autor chcę, żeby edycja tego samego paragrafu w dwóch kartach nie nadpisała po cichu żadnej wersji.
Kryteria akceptacji:
- Zapis z nieaktualną rewizją jest odrzucany przez API jako konflikt.
- Karta z odrzuconym zapisem pokazuje status „konflikt” i widok różnic obu wersji.
- Autor może wybrać wersję albo połączyć pola ręcznie, a wynik zapisuje się jako nowa rewizja.
- Druga karta po zapisie w pierwszej pokazuje informację o nowszej wersji i pozwala ją wczytać.
- Test E2E z równoległą edycją w dwóch kartach kończy się bez utraty danych.

ID: US-050
Tytuł: Zapis niezgodny z kontraktem
Opis: Jako autor chcę, żeby uszkodzone dane nie trafiły do bazy, a ja wiedział, co się stało.
Kryteria akceptacji:
- Zapis niezgodny ze schematem DTO jest odrzucany przez API z opisem pól.
- Studio pokazuje błąd przy polu i zachowuje lokalną zmianę w kolejce jako nieudaną do czasu poprawy.
- Błędy logiki gry (np. martwy odnośnik) nie blokują zapisu.

### 5.8. Walidacja i problemy

ID: US-051
Tytuł: Walidacja na żywo
Opis: Jako autor chcę widzieć problemy w grze w trakcie pisania, bez uruchamiania walidacji ręcznie.
Kryteria akceptacji:
- Panel problemów aktualizuje się w ciągu ok. 300 ms od zakończenia zmiany, łącznie z niezapisanymi zmianami.
- Problemy są pogrupowane według paragrafów, z licznikami i filtrem według poziomu.
- Węzły z błędami i ostrzeżeniami mają odpowiednią obwódkę na grafie.
- Pisanie nie zacina się podczas walidacji gry z 500 paragrafami.

ID: US-052
Tytuł: Przejście z problemu do pola
Opis: Jako autor chcę jednym kliknięciem trafić z problemu do miejsca, które trzeba poprawić.
Kryteria akceptacji:
- Kliknięcie problemu otwiera paragraf lub sekcję ustawień, rozwija właściwy element, przewija do pola i ustawia na nim fokus.
- Problem w treści zaznacza zakres tekstu w edytorze.
- Test E2E potwierdza poprawne przejście dla każdego kodu reguły z zestawu przypadków testowych silnika.

ID: US-053
Tytuł: Opis reguły walidacji
Opis: Jako autor chcę rozumieć, co oznacza problem i jak go poprawić.
Kryteria akceptacji:
- Każdy problem pokazuje kod reguły i link do opisu z przykładem poprawki.
- Opis otwiera się w Studiu bez opuszczania projektu.

ID: US-054
Tytuł: Awaria walidacji
Opis: Jako autor chcę wiedzieć, że walidacja nie działa, zamiast widzieć pustą listę problemów.
Kryteria akceptacji:
- Gdy Worker przekroczy limit czasu lub zgłosi wyjątek, panel pokazuje „walidacja niedostępna”, a Worker jest restartowany.
- Gdy walidacja na serwerze zgłosi błąd wewnętrzny, zapis się udaje, a publikacja i eksport są zablokowane z komunikatem.
- Stos wywołań i dane wejściowe trafiają do logu.

ID: US-055
Tytuł: Pełna walidacja na żądanie
Opis: Jako autor chcę uruchomić pełną walidację z analizą stanową, aby znaleźć problemy niewidoczne w trybie szybkim.
Kryteria akceptacji:
- Pełna walidacja działa jako zadanie w tle z postępem.
- Wynik zastępuje w panelu wynik trybu szybkiego do czasu kolejnej zmiany, a problemy są oznaczone jako „z pełnej walidacji”.
- Problem ze ścieżką świadka ma akcję „Odtwórz w testowej rozgrywce”.
- Ostrzeżenie „analiza niepełna” pokazuje listę paragrafów, które nie zostały w pełni zbadane.

### 5.9. Graf gry

ID: US-056
Tytuł: Graf od paragrafu startowego
Opis: Jako autor chcę widzieć całą grę jako graf rozwijający się od startu zgodnie z wyborami, aby rozumieć jej strukturę.
Kryteria akceptacji:
- Paragraf startowy jest na górze, a kolejne warstwy wynikają z wyjść.
- Każdy paragraf występuje jako jeden węzeł, a do węzła prowadzą krawędzie od wszystkich jego poprzedników.
- Kolejność dzieci odpowiada kolejności wyjść w paragrafie.
- Krawędzie wracające do wcześniejszych warstw mają osobny styl.

ID: US-057
Tytuł: Paragrafy niepodłączone
Opis: Jako autor chcę widzieć paragrafy, do których nic nie prowadzi, aby ich nie zgubić.
Kryteria akceptacji:
- Paragrafy bez wejścia tworzą grupę „Niepodłączone” obok grafu, z licznikiem.
- Każdy paragraf w tej grupie ma błąd walidacji „nieosiągalny”.
- Dodanie wyboru prowadzącego do takiego paragrafu przenosi go do grafu głównego.

ID: US-058
Tytuł: Typy krawędzi i warstwa onZero
Opis: Jako autor chcę rozróżniać rodzaje przejść na grafie.
Kryteria akceptacji:
- Wybór, wybór warunkowy, `otherwise`, wynik rzutu i wyjścia testu mają różne style i etykiety.
- Dymek krawędzi warunkowej pokazuje tekst warunku.
- Warstwa `onZero` jest domyślnie ukryta i po włączeniu pokazuje przejścia do zakończeń przy spadku statystyki do zera.
- Kliknięcie krawędzi otwiera paragraf źródłowy z zaznaczonym wyjściem.

ID: US-059
Tytuł: Sygnały wizualne węzłów
Opis: Jako autor chcę na pierwszy rzut oka widzieć błędy, ostrzeżenia, statusy i typy paragrafów.
Kryteria akceptacji:
- Błąd daje czerwoną obwódkę, ostrzeżenie pomarańczową, a przy obu widoczny jest tylko błąd.
- Wypełnienie węzła odpowiada statusowi, a kształt typowi (start, zwykły, rzut, zakończenie).
- Legenda typów zakończeń jest dostępna po włączeniu.
- Kolory mają wystarczający kontrast w motywie jasnym i ciemnym.

ID: US-060
Tytuł: Poruszanie się po dużym grafie
Opis: Jako autor chcę płynnie przeglądać graf z kilkuset paragrafami.
Kryteria akceptacji:
- Przy oddaleniu węzły są punktami, przy średnim powiększeniu pokazują tytuł, przy dużym tytuł, ID, fragment treści i ikony.
- Minimapa pokazuje bieżący widok i pozwala przejść w inne miejsce.
- Przycisk „pokaż start” centruje graf na paragrafie startowym.
- Przewijanie i powiększanie grafu z 500 węzłami działa z co najmniej 50 klatkami na sekundę.

ID: US-061
Tytuł: Tryb skupienia i zwijanie
Opis: Jako autor chcę skupić się na fragmencie gry wokół wybranego paragrafu.
Kryteria akceptacji:
- Tryb skupienia przyciemnia wszystko poza poprzednikami i następnikami zaznaczonego węzła do wybranej liczby poziomów.
- Zwinięcie węzła ukrywa jego potomków, którzy nie są osiągalni inną drogą, a węzeł pokazuje liczbę ukrytych.
- Stan zwinięcia przetrwa ponowne otwarcie projektu.

ID: US-062
Tytuł: Filtry i najkrótsza ścieżka
Opis: Jako autor chcę zawęzić graf do interesującej mnie części i zobaczyć, jak gracz dochodzi do paragrafu.
Kryteria akceptacji:
- Filtry „osiągalne z”, „prowadzące do”, „używające bytu X”, „ze statusem” i „z problemami” ukrywają pozostałe węzły bez przeliczania układu.
- Filtry można łączyć i wyłączyć jednym przyciskiem.
- Akcja „najkrótsza ścieżka od startu” podświetla ścieżkę do zaznaczonego węzła.

ID: US-063
Tytuł: Stabilny układ po edycji
Opis: Jako autor chcę, żeby graf nie przeskakiwał przy każdej zmianie.
Kryteria akceptacji:
- Ten sam model daje zawsze ten sam układ.
- Edycja tekstu nie przelicza układu.
- Zmiana struktury przelicza układ w mniej niż 1 s dla 500 węzłów, z animacją i widokiem zakotwiczonym na edytowanym węźle.
- Edytor pozostaje responsywny podczas przeliczania.

ID: US-064
Tytuł: Nawigacja klawiaturą
Opis: Jako autor chcę poruszać się po grafie bez myszy.
Kryteria akceptacji:
- Strzałka w dół i cyfry przechodzą do kolejnych wyjść, a strzałka w górę do poprzednika, z wyborem przy kilku poprzednikach.
- Enter otwiera edytor, a Esc wraca do grafu z fokusem na tym samym węźle.
- `/` i Ctrl+P otwierają szybkie wyszukiwanie.
- Fokus jest widoczny na węźle.

ID: US-065
Tytuł: Dodanie wyboru z węzła
Opis: Jako autor chcę rozbudowywać grę bezpośrednio z grafu.
Kryteria akceptacji:
- Akcja „Dodaj wybór → nowy paragraf” przy węźle prosi o tytuł, tworzy paragraf z ID z tytułu i otwiera go w edytorze.
- Akcja „Dodaj wybór → istniejący paragraf” pozwala wskazać cel przez autouzupełnianie.
- Graf nie pozwala przeciągać krawędzi ani przesuwać węzłów.

ID: US-066
Tytuł: Eksport grafu do SVG
Opis: Jako autor chcę zapisać obraz grafu, np. do notatek projektowych.
Kryteria akceptacji:
- Eksport zapisuje bieżący widok, z aktywnymi filtrami i warstwami, do pliku SVG.
- Plik zawiera tytuły węzłów i style krawędzi widoczne na ekranie.

ID: US-067
Tytuł: Zapamiętany widok
Opis: Jako autor chcę wracać do projektu w tym samym miejscu, w którym skończyłem.
Kryteria akceptacji:
- Po ponownym otwarciu projektu powiększenie, położenie, filtry, warstwy, otwarty paragraf i szerokość paneli są przywrócone.
- „Resetuj widok” przywraca ustawienia domyślne.

### 5.10. Wyszukiwanie i analiza

ID: US-068
Tytuł: Wyszukiwanie w grze
Opis: Jako autor chcę szybko znaleźć paragraf po fragmencie tekstu, tytule, ID lub numerze z PDF.
Kryteria akceptacji:
- Wyszukiwanie obejmuje treść, etykiety wyborów, tytuły, ID i numery PDF.
- Wyszukiwanie polskich słów uwzględnia odmianę (np. „jaskini” znajduje „jaskinia”).
- Wynik pokazuje paragraf, pole, język i fragment z trafieniem.
- Wybór wyniku centruje graf na węźle i otwiera edytor.

ID: US-069
Tytuł: Użycia bytu
Opis: Jako autor chcę wiedzieć, gdzie przedmiot, słowo kodowe, statystyka lub zakończenie są dodawane i sprawdzane.
Kryteria akceptacji:
- Widok „Użycia” pokazuje paragrafy pogrupowane na: dodaje, usuwa, zmienia, sprawdza.
- Każda pozycja przenosi do pola w edytorze.
- Z widoku „Użycia” można włączyć filtr grafu „używające bytu X”.

ID: US-070
Tytuł: Wyszukaj i zamień
Opis: Jako autor chcę zmienić tekst w całej grze, np. imię postaci, w kontrolowany sposób.
Kryteria akceptacji:
- Podgląd pokazuje wszystkie trafienia z paragrafem, polem, językiem i kontekstem.
- Pojedyncze trafienia można odznaczyć przed wykonaniem.
- Zamiana nie dotyczy ID ani odwołań.
- Przed wykonaniem powstaje migawka, a po wykonaniu komunikat z akcjami „Pokaż zmiany” i „Cofnij”.

### 5.11. Testowa rozgrywka

ID: US-071
Tytuł: Start od dowolnego paragrafu ze stanem
Opis: Jako autor chcę zacząć testową grę od wybranego paragrafu z ręcznie ustawionym stanem.
Kryteria akceptacji:
- Autor wybiera paragraf i ustawia statystyki, przedmioty z ilością, słowa kodowe i ziarno.
- Stan niezgodny ze schematem (np. nieistniejący przedmiot) jest odrzucany z opisem.
- Rozgrywka startuje w wybranym paragrafie i wykonuje jego efekty `onEnter`.
- Panel stanu pokazuje statystyki, inwentarz, słowa kodowe, ziarno i historię ścieżki.

ID: US-072
Tytuł: Zestawy stanu startowego
Opis: Jako autor chcę zapisać często używane stany startowe, aby nie ustawiać ich za każdym razem.
Kryteria akceptacji:
- Bieżący stan startowy można zapisać pod nazwą w projekcie.
- Zapisany zestaw można wczytać, edytować i usunąć.
- Zestaw odwołujący się do usuniętego bytu pokazuje ostrzeżenie przy wczytaniu.

ID: US-073
Tytuł: Wymuszenie wyniku rzutu
Opis: Jako autor chcę wpisać wynik rzutu, aby sprawdzić konkretną gałąź tabeli lub testu.
Kryteria akceptacji:
- Przy rzucie w trybie debug dostępne jest pole „wymuś wynik” z zakresem wynikającym z wyrażenia rzutu.
- Wartość spoza zakresu jest odrzucana.
- Wymuszony rzut jest oznaczony w historii kroków.

ID: US-074
Tytuł: Historia kroków i cofanie
Opis: Jako autor chcę wrócić do wcześniejszego kroku rozgrywki i spróbować innego wyboru.
Kryteria akceptacji:
- Historia pokazuje każdy krok: paragraf, wybór, wynik rzutu, zmiany stanu.
- Cofnięcie do kroku przywraca dokładny stan z tego kroku, łącznie z generatorem liczb losowych.
- Ponowny rzut po cofnięciu bez wymuszenia daje ten sam wynik co poprzednio.

ID: US-075
Tytuł: Wybór mimo niespełnionego warunku
Opis: Jako autor chcę w trybie debug przejść przez zablokowany wybór, aby sprawdzić dalszą część gry bez ustawiania stanu.
Kryteria akceptacji:
- Wybory z niespełnionym warunkiem są wyróżnione i pokazują tekst warunku.
- Przełącznik debug pozwala je wybrać, a krok jest oznaczony w historii.

ID: US-076
Tytuł: Odtworzenie ścieżki świadka
Opis: Jako autor chcę zobaczyć krok po kroku, jak gracz trafia na problem wykryty przez analizę stanową.
Kryteria akceptacji:
- Akcja „Odtwórz w testowej rozgrywce” przy problemie wczytuje ścieżkę świadka.
- Rozgrywka przechodzi przez kolejne wybory i wyniki rzutów ze ścieżki, z możliwością przejścia krok po kroku.
- Ostatni krok pokazuje stan, w którym występuje problem.

ID: US-077
Tytuł: Rozgrywka jak gracz
Opis: Jako autor chcę przejść grę tak, jak zobaczy ją gracz, od strony tytułowej do zakończenia.
Kryteria akceptacji:
- Rozgrywka zaczyna się od strony tytułowej i wstępu, a potem rzutu statystyk startowych.
- Wybory z niespełnionym warunkiem są niedostępne zgodnie z modelem widoku.
- Zmiana języka w trakcie gry nie zmienia stanu.
- Zakończenie pokazuje ekran z typem, a game over ekran z tekstem `gameOver`.
- Tytuły robocze, statusy i notatki nie są widoczne.

ID: US-078
Tytuł: Zmiana treści w trakcie rozgrywki
Opis: Jako autor chcę poprawić paragraf w trakcie testu i od razu zobaczyć efekt.
Kryteria akceptacji:
- Przycisk „Edytuj ten paragraf” otwiera bieżący paragraf w edytorze bez przerywania rozgrywki.
- Po zmianie treści rozgrywka odświeża bieżący paragraf z zachowaniem stanu.
- Gdy bieżący paragraf został usunięty albo stan jest niezgodny, Studio proponuje restart lub skok do innego paragrafu.

ID: US-079
Tytuł: Rozgrywka na migawce
Opis: Jako autor chcę zagrać w starszą wersję gry, aby porównać jej zachowanie z bieżącą.
Kryteria akceptacji:
- Rozgrywkę można uruchomić na wybranej migawce.
- Panel rozgrywki pokazuje, że działa na migawce, z jej datą i opisem.
- „Edytuj ten paragraf” jest niedostępne w rozgrywce na migawce.

### 5.12. Migawki

ID: US-080
Tytuł: Ręczna migawka
Opis: Jako autor chcę zapisać stan gry z opisem przed większą zmianą.
Kryteria akceptacji:
- Migawka powstaje z opisem podanym przez autora i źródłem „ręczna”.
- Migawka zawiera wszystkie paragrafy, konfigurację, strony, plik blokady, skróty ilustracji i metadane Studia.
- Utworzenie migawki opróżnia kosz projektu.

ID: US-081
Tytuł: Migawki automatyczne
Opis: Jako autor chcę, żeby ryzykowne operacje zawsze dało się cofnąć.
Kryteria akceptacji:
- Migawka powstaje automatycznie przed importem, przywróceniem, usunięciem projektu i każdą operacją zmieniającą wiele paragrafów oraz przy eksporcie i publikacji.
- Lista migawek pokazuje źródło każdej migawki.
- Migawki automatyczne starsze niż 90 dni są czyszczone, z wyjątkiem migawek wydań, ręcznych i ostatnich 50.

ID: US-082
Tytuł: Porównanie wersji
Opis: Jako autor chcę zobaczyć, co zmieniło się między dwiema wersjami gry.
Kryteria akceptacji:
- Porównanie migawki z bieżącym stanem lub z inną migawką pokazuje listę zmienionych bytów z polami i językami.
- Rozwinięcie paragrafu pokazuje różnice tekstu na poziomie słów i porównanie pól struktury.
- Migawkę można otworzyć tylko do odczytu w grafie, edytorze i podglądzie druku.

ID: US-083
Tytuł: Przywrócenie migawki
Opis: Jako autor chcę wrócić do wcześniejszej wersji całej gry.
Kryteria akceptacji:
- Przywrócenie wymaga potwierdzenia i tworzy migawkę bieżącego stanu.
- Po przywróceniu projekt odpowiada migawce, a historia migawek pozostaje kompletna.
- Komunikat po przywróceniu pozwala cofnąć operację.

ID: US-084
Tytuł: Oznaczenie wydania
Opis: Jako autor chcę oznaczyć wersję, którą wydałem, aby zawsze móc ją odtworzyć.
Kryteria akceptacji:
- Migawkę można oznaczyć jako wydanie z kanałem (PDF lub strona), numerem wersji i datą.
- Migawki wydań i powiązane z nimi wyniki eksportu nie są czyszczone automatycznie.
- Lista migawek pozwala filtrować wydania.

ID: US-085
Tytuł: Podsumowanie operacji na wielu paragrafach
Opis: Jako autor chcę wiedzieć, co zmieniła operacja na wielu paragrafach, i móc ją cofnąć jednym kliknięciem.
Kryteria akceptacji:
- Po operacji pojawia się komunikat „Zmieniono N paragrafów” z akcjami „Pokaż zmiany” i „Cofnij”.
- „Pokaż zmiany” otwiera widok różnic względem migawki sprzed operacji.
- „Cofnij” przywraca migawkę sprzed operacji, o ile w projekcie nie wprowadzono kolejnych zmian. W przeciwnym razie akcja jest niedostępna z wyjaśnieniem.

### 5.13. Synchronizacja z repozytorium `content`

ID: US-086
Tytuł: Eksport do `content`
Opis: Jako autor chcę zapisać grę ze Studia do lokalnej kopii repozytorium `content`, aby ją zacommitować.
Kryteria akceptacji:
- Eksport zapisuje paragrafy, konfigurację, strony, plik blokady i ilustracje w formacie kanonicznym.
- Paragrafy usunięte w Studiu są usuwane z katalogu, a ich numery zwalniane w pliku blokady.
- Pliki bibliotek nie są modyfikowane.
- Eksport tworzy migawkę.
- Commit i push wykonuje autor poza Studiem.

ID: US-087
Tytuł: Ochrona niezacommitowanych zmian
Opis: Jako autor chcę, żeby eksport nie nadpisał po cichu moich niezacommitowanych zmian w plikach.
Kryteria akceptacji:
- Gdy katalog gry ma niezacommitowane zmiany, eksport wymaga potwierdzenia z ich listą.
- Przed eksportem Studio pokazuje `diff` między plikami a wynikiem eksportu.
- Autor może anulować eksport bez żadnych zmian w plikach.

ID: US-088
Tytuł: Ostrzeżenie dla gałęzi main
Opis: Jako autor chcę, żeby Studio przypomniało mi, że praca na `main` oznacza wdrożenie produkcji.
Kryteria akceptacji:
- Eksport, gdy bieżącą gałęzią jest `main`, wymaga potwierdzenia z informacją o wdrożeniu strony po pushu.
- Eksport na innej gałęzi nie pokazuje tego ostrzeżenia.

ID: US-089
Tytuł: Wykrycie zmian zewnętrznych
Opis: Jako autor chcę wiedzieć, że zmieniłem pliki gry poza Studiem, i zdecydować, którą wersję zachować.
Kryteria akceptacji:
- Przy otwarciu projektu i przed eksportem Studio wykrywa różnice między plikami a ostatnim eksportem.
- Każdy zmieniony paragraf ma wybór „weź z plików” albo „zachowaj ze Studia”, z widokiem różnic.
- Zaakceptowanie zmian z plików tworzy migawkę.
- Zmiany w plikach z błędami parsowania są pokazane jako niemożliwe do zaimportowania, z raportem.

ID: US-090
Tytuł: Zmiana biblioteki współdzielonej
Opis: Jako autor chcę wiedzieć, że biblioteka zmieniła się w `content`, i zobaczyć skutki dla gry.
Kryteria akceptacji:
- Studio pokazuje informację „biblioteka zaktualizowana” z listą zmian elementów.
- Podgląd pokazuje problemy walidacji gry po odświeżeniu biblioteki (np. usunięty przedmiot używany w paragrafie).
- Odświeżenie kopii biblioteki tworzy migawkę.

ID: US-091
Tytuł: Import i eksport bez zmian
Opis: Jako autor chcę mieć pewność, że przejście gry przez Studio nie zmienia plików, jeśli niczego nie edytowałem.
Kryteria akceptacji:
- Import gry w formie kanonicznej, a następnie eksport bez edycji daje zero zmian w `git status` repo `content`.
- Test automatyczny sprawdza to na grze demonstracyjnej.

ID: US-092
Tytuł: Zgodność wersji silnika z CI `content`
Opis: Jako autor chcę wiedzieć, że CI repozytorium `content` waliduje inną wersją silnika niż Studio.
Kryteria akceptacji:
- Stopka Studia pokazuje wersję silnika i formatu.
- Gdy tag CLI w workflow CI `content` różni się od wersji silnika Studia, przy eksporcie pojawia się ostrzeżenie z obiema wersjami.

### 5.14. Publikacja

ID: US-093
Tytuł: Publikacja gry na stronę
Opis: Jako autor chcę jedną akcją sprawdzić grę tak jak build strony i przygotować ją do publikacji.
Kryteria akceptacji:
- „Opublikuj” uruchamia zadanie: pełna walidacja dla każdego języka, `simulate` (ostrzeżenia), eksport paczki.
- Raport pokazuje wynik walidacji, języki, w których gra zostanie opublikowana, rozmiar paczki po gzip (ostrzeżenie powyżej 150 KB) i podsumowanie symulacji.
- Po potwierdzeniu powstaje migawka wydania kanału „strona” i eksport do `content`.
- Wynik kontroli jest identyczny z wynikiem `apps/web` dla tej samej treści (wspólna funkcja ZST-10).

ID: US-094
Tytuł: Publikacja zablokowana
Opis: Jako autor chcę, żeby Studio nie pozwoliło przygotować publikacji, która zepsuje build strony.
Kryteria akceptacji:
- Błąd walidacji w trybie pełnym, błąd wewnętrzny silnika albo niekompletny język domyślny blokuje publikację.
- Ostrzeżenia `simulate` (np. możliwa nieskończona pętla) nie blokują publikacji.
- Raport pokazuje każdy problem z przejściem do pola.
- Zablokowana publikacja nie tworzy migawki wydania ani nie zapisuje plików w `content`.

ID: US-095
Tytuł: Ostrzeżenie o resecie zapisów graczy
Opis: Jako autor chcę wiedzieć, że publikacja unieważni zapisy graczy, aby świadomie łączyć poprawki w rzadsze wydania.
Kryteria akceptacji:
- Gdy `structureHash` nowej paczki różni się od `structureHash` ostatniej publikacji, Studio pokazuje ostrzeżenie „zapisy graczy zostaną zresetowane”.
- Ostrzeżenie zawiera listę zmian względem ostatniej publikacji.
- Gdy zmieniły się wyłącznie teksty (`structureHash` bez zmian), ostrzeżenie się nie pojawia.

### 5.15. Zadania w tle i eksport

ID: US-096
Tytuł: Eksport PDF wydania
Opis: Jako autor chcę wyeksportować cyfrowy PDF gotowy do wgrania na DriveThruRPG.
Kryteria akceptacji:
- Przed eksportem lista kontrolna pokazuje: błędy trybu ścisłego (blokują), ilustracje planowane (blokują), ostrzeżenia do zatwierdzenia jednym kliknięciem, kompletność języka, metadane wydania.
- Eksport bez zatwierdzenia ostrzeżeń lub z blokadą jest niemożliwy.
- PDF powstaje dla wybranego języka, z osadzonymi fontami, zakładkami, klikalnymi odnośnikami i metadanymi.
- Nazwa pliku zawiera tytuł, język, wersję wydania i identyfikator migawki.
- Eksport może oznaczyć migawkę jako wydanie kanału „PDF”.

ID: US-097
Tytuł: PDF w wersji testowej
Opis: Jako autor chcę wysłać testerom PDF, którego wersję rozpoznam po ich uwagach.
Kryteria akceptacji:
- Eksport wersji testowej nie blokuje się na ilustracjach planowanych ani ostrzeżeniach.
- Każda strona ma stopkę z wersją i identyfikatorem migawki.
- Wyszukanie numeru paragrafu z uwagi testera w migawce tej wersji otwiera właściwy paragraf.

ID: US-098
Tytuł: Eksport paczki gry
Opis: Jako autor chcę pobrać paczkę gry do testów poza Studiem.
Kryteria akceptacji:
- Eksport daje plik JSON paczki i ilustracje do pobrania, z identyfikatorem migawki.
- Błąd walidacji w trybie pełnym przerywa eksport z raportem.

ID: US-099
Tytuł: Symulacja
Opis: Jako autor chcę uruchomić tysiące losowych rozgrywek, aby ocenić balans gry.
Kryteria akceptacji:
- Autor podaje liczbę przebiegów i opcjonalnie ziarno.
- Raport pokazuje paragrafy nigdy nieosiągnięte, rozkład zakończeń, częstość game over, prawdopodobieństwa wyjść rzutów i testów oraz rozkład długości rozgrywki.
- Każdy paragraf w raporcie przenosi do edytora.
- Warstwa grafu podświetla paragrafy nigdy nieosiągnięte.
- To samo ziarno daje ten sam raport.

ID: US-100
Tytuł: Postęp, anulowanie i powiadomienia
Opis: Jako autor chcę śledzić zadania w tle i dostać informację o ich zakończeniu, pracując dalej.
Kryteria akceptacji:
- Lista zadań w górnym pasku pokazuje aktywne zadania z bieżącym etapem.
- Zadanie można anulować, a anulowane zadanie nie zostawia częściowego wyniku.
- Zakończenie zadania daje powiadomienie w aplikacji z akcją „Otwórz wynik”.
- Po zgodzie autora zakończenie daje też powiadomienie systemowe przeglądarki.
- Zlecenie drugiego zadania tego samego typu zastępuje zadanie oczekujące albo czeka na zakończenie bieżącego.

ID: US-101
Tytuł: Błąd zadania
Opis: Jako autor chcę wiedzieć, dlaczego zadanie się nie udało.
Kryteria akceptacji:
- Zadanie zakończone błędem zostaje na liście z komunikatem i logiem.
- Zadanie można uruchomić ponownie z listy.
- Błąd zostaje na liście do czasu odrzucenia przez autora.

ID: US-102
Tytuł: Przechowywanie wyników
Opis: Jako autor chcę mieć dostęp do ostatnich eksportów bez zapełniania dysku.
Kryteria akceptacji:
- Każdy wynik jest powiązany z migawką źródłową i można go pobrać z listy wyników.
- Wyniki starsze niż ostatnie 10 dla każdego typu są usuwane automatycznie.
- Wyniki powiązane z migawkami wydań nigdy nie są usuwane automatycznie.

### 5.16. Interfejs i operacje

ID: US-103
Tytuł: Motyw jasny i ciemny
Opis: Jako autor chcę pracować w ciemnym motywie podczas długich sesji pisania.
Kryteria akceptacji:
- Przełącznik zmienia motyw całego Studia, łącznie z grafem i edytorem.
- Wybór jest zapamiętywany między sesjami.
- Kolory pochodzą z `packages/tokens` i mają wystarczający kontrast w obu motywach.

ID: US-104
Tytuł: Skróty klawiszowe i pomoc kontekstowa
Opis: Jako autor chcę szybko sprawdzić skróty i znaczenie pól formularza.
Kryteria akceptacji:
- Klawisz `?` otwiera dialog z listą skrótów.
- Pola formularza mają dymki z opisem ze schematu.
- Wszystkie funkcje są dostępne z klawiatury, a fokus jest zawsze widoczny.

ID: US-105
Tytuł: Statystyki projektu
Opis: Jako autor chcę widzieć postęp pracy nad grą i mierzyć, ile powstało w Studiu.
Kryteria akceptacji:
- Widok pokazuje liczbę paragrafów według źródła i statusu oraz liczbę paragrafów utworzonych lub edytowanych wyłącznie w Studiu od jego wdrożenia.
- Widok pokazuje liczbę słów łącznie, średnią na paragraf i najdłuższe paragrafy.
- Widok pokazuje trend liczby błędów i ostrzeżeń oraz kompletność języków.

ID: US-106
Tytuł: Kopia zapasowa i odtworzenie
Opis: Jako autor chcę, żeby awaria dysku lub uszkodzony wolumen nie oznaczały utraty pracy.
Kryteria akceptacji:
- Kopia bazy powstaje przy starcie i co 6 godzin w katalogu kopii poza wolumenem Dockera.
- Kopie starsze niż 7 dni są usuwane.
- Procedura z `docs/` odtwarza Studio z kopii w mniej niż 10 minut, a projekt po odtworzeniu ma wszystkie paragrafy i migawki z chwili kopii.

ID: US-107
Tytuł: Lokalne logi bez telemetrii
Opis: Jako autor chcę mieć logi do diagnozy problemów, bez wysyłania danych na zewnątrz.
Kryteria akceptacji:
- API i worker zapisują strukturalne logi w katalogu danych.
- Studio nie wykonuje żadnych żądań sieciowych poza `127.0.0.1` (test E2E z zablokowaną siecią zewnętrzną).
- Tabela zdarzeń rejestruje edycje ze źródłem, konflikty, czasy walidacji i wyniki zadań.

## 6. Metryki sukcesu

| Metryka | Cel | Sposób pomiaru |
| --- | --- | --- |
| Adopcja Studia | Co najmniej 150 paragrafów pierwszej gry utworzonych lub edytowanych wyłącznie w Studiu od jego wdrożenia, bez ręcznej edycji plików | Pole źródła paragrafu, tabela zdarzeń, widok „Statystyki projektu” (FR-136, FR-137) |
| Gotowość PDF do wydania | Cyfrowy PDF wyeksportowany ze Studia przechodzi weryfikację DriveThruRPG dla produktów cyfrowych bez ręcznych poprawek | Lista kontrolna eksportu i wynik weryfikacji platformy dla migawki wydania |
| Niezawodność autozapisu | Zero utraconych zmian | Testy E2E w Playwright na Chromium i Firefox: utrata sieci, równoległa edycja w dwóch kartach, konflikt (FR-142) |
| Wydajność walidacji | Walidacja w trybie szybkim gry z 500 paragrafami w Web Workerze < 500 ms (mediana z 10 pomiarów) | Test wydajności w CI na wygenerowanej grze (FR-143, FR-146) |
| Wydajność grafu | Przewijanie i powiększanie grafu z 500 węzłami ≥ 50 klatek na sekundę, przeliczenie układu < 1 s | Test wydajności w CI w Playwright (FR-147, FR-148) |
| Szybkość nawigacji | Od zaznaczenia węzła do edycji treści ≤ 1 s przy 500 paragrafach | Test E2E (FR-149) |
| Skuteczność panelu problemów | Przejście z problemu do właściwego pola jednym kliknięciem dla 100% kodów reguł | Test E2E na zestawie przypadków testowych silnika (FR-142) |
| Wierność synchronizacji | Import, a następnie eksport bez edycji daje zero zmian w plikach | Test automatyczny na grze demonstracyjnej (FR-141) |
| Zgodność z buildem strony | Gra, która przeszła „Opublikuj”, przechodzi build `apps/web` bez błędów | Wspólna funkcja kontroli publikacji (ZST-10) i brak nieudanych buildów strony po publikacji ze Studia |
| Onboarding | Czysta maszyna z Dockerem i Node.js: od `git clone` do działającego Studia z grą demonstracyjną jedną komendą w ≤ 15 minut | Job CI uruchamiający `docs/onboarding.md` i test dymny Playwright (FR-145) |
| Odtwarzalność po awarii | Odtworzenie Studia z kopii zapasowej w < 10 minut | Ręczny test procedury z `docs/` przed zakończeniem kamienia S1 i po każdej zmianie schematu kopii |

## Rejestr zmian

- 14 grudnia 2026: naniesiono pozycje z `.ai/init/przeglad-prd-zmiany.md`: A2, A3, A4, A5, A6, A8 (tabela z sekcji 11 stacku: FR-001, FR-005, FR-027, FR-041, FR-079, FR-131, FR-143), A10, A11, A13, B1, B3, B4, B7.
