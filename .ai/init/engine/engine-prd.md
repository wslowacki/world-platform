# Dokument wymagań produktu (PRD) - World Engine

## 1. Przegląd produktu

### 1.1. Opis

World Engine to silnik gier paragrafowych napisany w TypeScript. Zamienia treść gry zapisaną w plikach Markdown z frontmatter w model gry w pamięci, waliduje jego strukturę i mechanikę, odtwarza rozgrywkę i buduje z jednej treści wszystkie formaty wydania: paczkę gry (JSON) dla odtwarzacza w przeglądarce i aplikacji desktop oraz cyfrowy PDF.

Silnik jest centrum platformy. Korzystają z niego:

- `packages/player` (React, MVP 2): odtwarzacz na stronie świata i w aplikacji desktop, przez `engine/runtime`,
- `apps/web` (Next.js, MVP 2): walidacja i budowa paczek gier podczas buildu strony, przez `engine/compiler` i `engine/export`,
- `apps/studio` (Angular, MVP 3): walidacja na żywo w Web Workerze, widok grafu, tryb testowej rozgrywki, przez `engine/compiler` i `engine/runtime`,
- `apps/api` (NestJS, MVP 3): walidacja przy zapisie, serializacja do repo `content`, eksport PDF i paczki w kolejce zadań, przez `engine/compiler` i `engine/export`,
- `apps/desktop` (Electron, MVP 4): odtwarzanie paczki przez `packages/player`,
- `apps/cli` (MVP 1): narzędzie autora i CI repo `content`.

### 1.2. Umiejscowienie i dystrybucja

- Repozytorium: publiczne monorepo `platform` (Nx + pnpm workspaces), pakiet `packages/engine` oraz aplikacja `apps/cli`. Repozytorium pozostaje publiczne (jest częścią portfolio). Ewentualne przełączenie na prywatne wymaga decyzji właściciela.
- Bez publikacji w npm. Aplikacje w monorepo importują silnik przez `workspace:*`.
- Treści gier leżą w prywatnym repo `content`. Jego CI pobiera zbudowane CLI silnika (jeden plik `world.mjs`) z GitHub Release przypiętego tagu `platform`, weryfikuje sumę kontrolną i uruchamia walidację, bez instalowania całego monorepo.
- W publicznym repo `platform` znajduje się tylko gra demonstracyjna i zestaw przypadków testowych, bez fragmentów gier sprzedażowych.

### 1.3. Architektura na poziomie produktu

- Rdzeń działa wyłącznie na modelu gry w pamięci: paragrafach, wyborach, warunkach, efektach i konfiguracji. Pliki i baza danych to tylko reprezentacje tego modelu.
- `parse({ścieżka: tekst}) → model`: wejściem jest mapa ścieżek i treści, a nie dysk. Kompilator nie korzysta z systemu plików.
- `validate(model)`, runtime i eksport pracują wyłącznie na modelu.
- `serialize(model) → {ścieżka: tekst}`.
- Odczyt i zapis na dysk to adapter w CLI. API ma własny adapter model ↔ baza.
- Trzy punkty wejścia:
  - `engine/runtime`: maszyna stanów, model widoku, zapis i wczytanie stanu. Czysty TypeScript, bez DOM i bez Node API. Działa w przeglądarce, Electronie i Web Workerze.
  - `engine/compiler`: parser, serializer, walidator, `diff`, rozwiązywanie bibliotek. Bez Node API, działa także w Web Workerze.
  - `engine/export`: paczka gry i PDF. Tylko Node.js.
- Silnik nie zależy od żadnego innego pakietu w repo ani od żadnego frameworka UI. Granice wymuszają reguły Nx `enforce-module-boundaries` oraz ESLint `no-restricted-imports` (np. `packages/player` nie może importować `engine/compiler` ani `engine/export`). ESLint (flat config) jest jedynym linterem w monorepo.
- Motyw składu PDF (ścieżka do CSS z tokenami i lista plików fontów) jest parametrem wejściowym `engine/export`. Wywołujący (`apps/cli`, worker w `apps/api`) czyta go z `packages/tokens`, które jest jedynym źródłem fontów (`packages/tokens/fonts`). `apps/cli` i `apps/api` mogą zależeć od `packages/tokens`, `packages/engine` nie zależy od niczego w repo.

### 1.4. Użytkownicy

- Autor gier (jedyny użytkownik w MVP): pisze treść w plikach lub w Studiu, uruchamia walidację, podgląd, symulację i buildy.
- Twórca aplikacji platformy (ta sama osoba w innej roli): integruje silnik ze stroną, Studiem, API i aplikacją desktop przez publiczne API pakietu i wersjonowane kontrakty.
- CI repo `content` i CI `platform`: automatyczni konsumenci CLI i raportu walidacji.

### 1.5. Kontrakty, których właścicielem jest silnik

Każdy kontrakt ma schemat zod i numer wersji. Zmiana kontraktu to zawsze nowa wersja schematu i test, że starsze dane dają jasny błąd.

| Kontrakt | Produkuje | Konsumuje |
| --- | --- | --- |
| Format treści (Markdown + frontmatter, konfiguracja gry, biblioteki) | autor, `api` (serialize) | CLI, `web`, `api`, `studio` |
| Paczka gry (JSON) | `engine/export` | `player`, `desktop` |
| Stan gry (zapis JSON) | `engine/runtime` | `player`, `desktop`, `studio` |
| Raport walidacji | `engine/compiler` | CLI, `studio`, `api`, CI |
| Metadane pól mechanik (JSON Schema) | moduły mechanik | `studio` |

### 1.6. Kamienie milowe

Harmonogram jest względny. Jedynym terminem jest wersja pokazowa z `.ai/init/mvp.md` (17 stycznia, publiczny link od 18 stycznia), która obejmuje kamień 1. Termin MVP (22 lutego) jest orientacyjny.

1. Kamień 1: format treści, konfiguracja gry, parser, walidator w trybie szybkim, runtime, model widoku, zapis i wczytanie stanu. Zadanie prototypowe: PDF z włączonym sandboxem Chromium w CI i w kontenerze (FR-124). Część wersji pokazowej razem z głównym `AGENTS.md`, ADR i zielonym CI (sekcja 3.20).
2. Kamień 2a: stabilny model widoku, eksport paczki gry, pola `gameOver` i `description` (ZS-01 do ZS-03), dwa skróty paczki (`contentHash`, `structureHash`, FR-080a). Odblokowuje etap C strony (odtwarzacz na stronie).
3. Kamień 2b: biblioteki współdzielone, odtwarzacz debug (`dev`), `simulate`, analiza stanowa (tryb pełny). Od tego kamienia gra sprzedażowa powstaje w docelowym formacie.
4. Kamień 3: `serialize`, `diff`, `format`, `rename`, eksport PDF. Wymagane przez Studio (MVP 3).

Największe ryzyko harmonogramu niosą analiza stanowa i eksport PDF. Dlatego są w kamieniach 2b i 3, a odtwarzacz na stronie czeka wyłącznie na kamień 2a. Do czasu kamienia 2b build strony waliduje w trybie szybkim plus statycznymi regułami trybu pełnego.

### 1.7. Zmiany zgłoszone przez stronę i Studio

Zmiany zgłoszone w PRD strony (ZS) i Studia (ZST) są częścią tego dokumentu. Status „naniesione” oznacza, że odpowiednie wymagania silnika zostały zmienione.

| ID | Zmiana | Wymagania silnika | Status |
| --- | --- | --- | --- |
| ZS-01 | Wymagane pole `gameOver` w konfiguracji gry (tekst w każdym języku, opcjonalna ilustracja) | FR-015, FR-058 | naniesione |
| ZS-02 | Opcjonalne pole `description` w konfiguracji gry (każdy język, SEO i Open Graph) | FR-015 | naniesione |
| ZS-03 | Model widoku zwraca tekst `gameOver` | FR-072 | naniesione |
| ZS-04 | Gra demonstracyjna neutralna, bez elementów settingu, używa każdego modułu | FR-114 | naniesione |
| ZS-05 | Odtwarzacz korzysta z zapisu i wczytania stanu z runtime; zapis niezależny od języka; porównanie po `structureHash` | FR-067, FR-075 | naniesione (z korektą A6) |
| ZS-06 | Build strony korzysta z walidacji pełnej i eksportu paczki; `simulate` tylko jako ostrzeżenia | FR-057, FR-080, FR-082a | naniesione (z korektą A5) |
| ZST-01 | Wymagane pole `title` (tytuł roboczy) we frontmatter; pomijane przez model widoku, paczkę i PDF; ostrzeżenie o duplikacie | FR-003a, FR-059 | naniesione |
| ZST-02 | Metadane Studia we frontmatter w przestrzeni nazw `studio`, ignorowane przez walidator, runtime i eksport, zachowywane przez `serialize` i `format` | FR-003b, FR-050 | naniesione |
| ZST-03 | Usunięcie rozdziałów; płaski katalog paragrafów, podkatalog jest błędem | FR-005, FR-058 | naniesione |
| ZST-04 | Usunięcie wyciszeń; tryb ścisły blokuje błędy i ilustracje planowane, ostrzeżenia do zatwierdzenia | FR-056, FR-057, FR-060, FR-064 | naniesione |
| ZST-05 | API runtime do wymuszenia wyniku rzutu w trybie debug | FR-074a | naniesione |
| ZST-06 | JSON Schema konfiguracji gry | FR-015a | naniesione |
| ZST-07 | Pola wydania w konfiguracji (autor, wersja wydania, rok, prawa autorskie, okładka) w metadanych PDF | FR-015, FR-089 | naniesione |
| ZST-08 | Opis i przykład poprawki dla każdego kodu reguły, z testem kompletności | FR-117a | naniesione |
| ZST-09 | Eksport HTML etapu pośredniego dla pojedynczego paragrafu | FR-084a | naniesione |
| ZST-10 | Wspólna funkcja kontroli publikacji (walidacja pełna per język, `simulate` jako ostrzeżenia, paczka z ostrzeżeniem o rozmiarze, lista języków) | FR-082a | naniesione (z korektą A5) |
| ZST-11 | Parametr PDF „wersja testowa” ze stopką wersji i identyfikatorem migawki | FR-091a | naniesione |

## 2. Problem użytkownika

### 2.1. Główny problem

Gra paragrafowa pisana ręcznie w edytorze tekstu szybko zbiera błędy: martwe odnośniki, nieosiągalne paragrafy, ślepe zaułki, pętle bez wyjścia, niespójną mechanikę (np. warunek na przedmiocie, którego nigdzie nie można zdobyć, rzut kością bez wyniku dla części wartości) i brakujące tłumaczenia. Autor nie widzi ich bez przejścia wszystkich ścieżek, a liczba ścieżek rośnie wykładniczo z liczbą paragrafów, słów kodowych i przedmiotów.

Każdy format wydania (PDF na DriveThruRPG, gra w przeglądarce, aplikacja na Steam) wymaga dodatkowo osobnej, ręcznej pracy nad tą samą treścią: tasowania i numerowania paragrafów, składu, przygotowania karty postaci, przeniesienia logiki do kodu odtwarzacza. Każda poprawka treści oznacza powtórzenie tej pracy i ryzyko rozjechania się wersji.

### 2.2. Problemy szczegółowe

- Brak natychmiastowej informacji zwrotnej: błąd strukturalny wychodzi dopiero u testera lub gracza.
- Brak wglądu w balans: autor nie wie, jak często gracz ginie, które zakończenia są praktycznie nieosiągalne i jak rozkładają się wyniki rzutów.
- Niestabilna numeracja: ponowne tasowanie po poprawce zmienia numery wszystkich paragrafów, co psuje korektę, notatki testerów i ilustracje.
- Rozbieżność między drukiem a wersją cyfrową: efekty opisane w narracji ręcznie nie zgadzają się z faktyczną logiką gry.
- Brak stałych identyfikatorów: bez nich nie da się porównać wersji gry, zsynchronizować Studia z repo treści ani bezpiecznie zmieniać nazw.
- Wielojęzyczność: planowane wydania po polsku i angielsku wymagają kontroli kompletności tłumaczeń bez dublowania logiki gry.
- Wielokrotne użycie: kolejne gry w tym samym settingu korzystają z tych samych statystyk, przedmiotów i słów kodowych, które dziś trzeba kopiować.

### 2.3. Wartość dla użytkownika

- Jedno źródło treści i logiki dla wszystkich formatów i języków.
- Automatyczna walidacja z błędami wskazującymi paragraf, pole i miejsce w pliku.
- Symulacja tysięcy rozgrywek jako narzędzie balansowania.
- Deterministyczne, powtarzalne buildy PDF i paczki, ze stabilną numeracją.
- Podgląd gry na żywo w odtwarzaczu debug podczas pisania.

## 3. Wymagania funkcjonalne

### 3.1. Model gry i format treści

- FR-001: Format treści jest opisany schematem zod i ma numer wersji zapisany w konfiguracji gry. Silnik obsługuje dokładnie jedną, bieżącą wersję formatu. Przy niezgodności zwraca czytelny błąd z odesłaniem do notatki o zmianach formatu.
- FR-002: Jeden plik to jeden paragraf. Plik składa się z części strukturalnej (frontmatter) i bloków tekstu w poszczególnych językach. Składnię opisuje dokument stacku technologicznego (`.ai/init/engine/engine-tech-stack.md`): frontmatter i konfiguracja w YAML 1.2, bloki językowe jako dyrektywy kontenerowe `:::kod-języka ... :::` (decyzje przyjęte).
- FR-003: Każdy paragraf ma obowiązkowy, stały identyfikator we frontmatter w postaci czytelnego sluga (np. `jaskinia-wejscie`). Identyfikator nie zależy od nazwy pliku ani od numeru w PDF. Po pierwszej publikacji zmiana identyfikatora jest możliwa tylko przez operację `rename`.
- FR-003a: Każdy paragraf ma wymagane pole `title` (tytuł roboczy) we frontmatter. Służy nawigacji w grafie i wyszukiwaniu w Studiu. Parser je zachowuje, a model widoku, paczka i PDF je pomijają (ZST-01).
- FR-003b: Frontmatter może zawierać metadane Studia (status roboczy, prywatna notatka) w wydzielonej przestrzeni nazw `studio`. Walidator, runtime i eksport je ignorują, a `serialize` i `format` je zachowują (ZST-02).
- FR-004: Nazwa pliku jest dowolna. Walidator ostrzega, gdy różni się od identyfikatora.
- FR-005: Gra to płaski katalog paragrafów. Struktura gry wynika wyłącznie z grafu wyborów, format nie ma rozdziałów. Podkatalog w katalogu paragrafów jest błędem walidacji (ZST-03). Kanoniczny serializer zapisuje ten sam układ plików, który odczytuje parser.
- FR-006: Wybory są zapisane wyłącznie w strukturze paragrafu. Wybór to przejście do paragrafu docelowego (po ID), opcjonalnie z warunkiem i z etykietą w każdym języku. Treść Markdown jest wyłącznie narracją.
- FR-007: Paragraf może mieć wyjście domyślne `otherwise`, dostępne, gdy żaden inny wybór nie jest dostępny.
- FR-008: Warunki to zamknięta, deklaratywna struktura zod: kombinatory `all`, `any`, `not` oraz predykaty dostarczane przez moduły mechanik (np. posiada przedmiot, ma słowo kodowe, statystyka w relacji do wartości). Format nie zawiera wyrażeń tekstowych ani języka skryptowego.
- FR-009: Efekty są wykonywane wyłącznie przy wejściu do paragrafu (`onEnter`). Wybory nie mają efektów, bo w druku zdradzałyby wynik wyboru.
- FR-010: Efekty jednorazowe realizuje jawny warunek na słowie kodowym zapisany przez autora (np. „jeśli nie masz słowa X: weź Miecz i zapisz słowo X”). Format nie ma ukrytych liczników odwiedzin.
- FR-011: Paragraf może być oznaczony jako zakończenie (`ending`) z dowolnym identyfikatorem typu (`type: string`), np. `zwyciestwo`, `smierc-w-bagnach`. Zakończenie nie ma wyjść.
- FR-012: Dozwolony podzbiór Markdown w treści: akapity, pogrubienie, kursywa, cytat, dialogi oraz jeden znacznik ilustracji. Linki, nagłówki, listy i surowy HTML są błędem walidacji. Dyrektywy tekstowe (`:nazwa`) i liniowe (`::nazwa`) też są błędem, z komunikatem sugerującym spację po dwukropku albo `\:`, żeby zapis typu „Uwaga:to” nie znikał po cichu z treści. Dozwolone są wyłącznie dyrektywy kontenerowe bloków językowych.
- FR-013: Strony spoza numeracji (strona tytułowa, wstęp, dodatkowe zasady) są osobnymi plikami Markdown oznaczonymi jako treść poza paragrafami, z blokami językowymi.

### 3.2. Konfiguracja gry

- FR-014: Każda gra to katalog z plikiem konfiguracji i plikiem blokady numeracji. Repo `content` może zawierać wiele gier.
- FR-015: Konfiguracja zawiera co najmniej: wersję formatu, tytuł (w każdym języku), listę obsługiwanych języków, język domyślny, ID paragrafu startowego, listę używanych modułów mechanik, definicje statystyk, przedmiotów, słów kodowych i zakończeń, tekst `gameOver` (wymagany, w każdym języku, z opcjonalną ilustracją, ZS-01), opcjonalny opis `description` (w każdym języku, krótki i bez spoilerów, dla SEO i Open Graph, ZS-02), pola wydania (autor, wersja wydania, rok, prawa autorskie, ścieżka okładki, ZST-07), ziarno tasowania PDF oraz importy bibliotek.
- FR-015a: Silnik eksportuje JSON Schema konfiguracji gry, z którego Studio generuje formularz konfiguracji (ZST-06).
- FR-016: Każdy byt konfiguracji (statystyka, przedmiot, słowo kodowe, zakończenie, ilustracja) ma stały, czytelny identyfikator oddzielony od nazwy wyświetlanej w poszczególnych językach.
- FR-017: Definicja statystyki zawiera: ID, nazwy wyświetlane, wartość startową (stałą albo formułę rzutu, np. 2k6+6), minimum, maksimum oraz `onZero`: ID zakończenia albo game over.
- FR-018: Definicja przedmiotu zawiera: ID, nazwy wyświetlane oraz informację, czy przedmiot ma ilość.
- FR-019: Definicja słowa kodowego zawiera: ID i nazwę wyświetlaną w każdym języku (to, co gracz zapisuje na karcie postaci). Wszystkie słowa kodowe są jawne dla gracza.

### 3.3. Biblioteki współdzielone

- FR-020: Repo `content` może zawierać wspólny katalog bibliotek z definicjami statystyk, przedmiotów, słów kodowych i zestawów konfiguracji mechanik.
- FR-021: Konfiguracja gry jawnie importuje biblioteki i wybiera z nich elementy. Nie ma dziedziczenia konfiguracji między grami.
- FR-022: Gra może lokalnie nadpisać wartości elementu bibliotecznego (np. wartość startową statystyki, nazwę wyświetlaną), ale nie jego strukturę (np. typ, obecność ilości).
- FR-023: Identyfikatory elementów bibliotecznych mają prefiks przestrzeni nazw biblioteki (np. `podstawy/miecz`). Identyfikatory lokalne nie mają prefiksu. Kolizja identyfikatorów jest błędem.
- FR-024: Parser rozwiązuje importy do jednego, samowystarczalnego modelu gry. Walidator, runtime i eksport nie wiedzą o bibliotekach.
- FR-025: Zapis gry i paczka przechowują pełne identyfikatory, z przestrzenią nazw.
- FR-026: Biblioteki nie są wersjonowane. Spójność zapewnia walidacja w CI wszystkich gier, które z nich korzystają.

### 3.4. Moduły mechanik

- FR-027: Mechanika to moduł kodu w silniku o jednym kontrakcie:
  - fragment schematu zod (warunki, efekty, konfiguracja),
  - wykonanie w runtime,
  - reguły walidacji,
  - szablony tekstu dla druku i odtwarzacza w każdym języku,
  - sposób przedstawienia w druku (karta postaci, sekcja zasad),
  - metadane pól eksportowane jako JSON Schema dla formularzy Studia.
- FR-028: Gra deklaruje w konfiguracji, których modułów używa. Użycie warunku lub efektu niezadeklarowanego modułu jest błędem.
- FR-029: Logika mechanik nie jest definiowana w treściach. Nowa mechanika oznacza nowy moduł w silniku i nową wersję formatu.
- FR-030: Moduł „statystyki”: efekty zmiany wartości (dodaj, odejmij, ustaw) z obcięciem do min i max, predykaty porównania, reguła `onZero`.
- FR-031: Moduł „kości”, w dwóch wariantach:
  - tabela przedziałów: wyrażenie rzutu (np. 2k6) i przedziały wyniku → paragraf docelowy,
  - test statystyki: rzut plus wartość statystyki porównany z progiem, z wyjściem „sukces” i „porażka”.
- FR-032: Moduł „słowa kodowe”: efekty zapisania i usunięcia słowa, predykat „ma słowo”.
- FR-033: Moduł „przedmioty”: efekty dodania i usunięcia przedmiotu (opcjonalnie z ilością), predykat „posiada” (opcjonalnie co najmniej N sztuk). Brak limitu pojemności inwentarza.
- FR-034: Teksty efektów i warunków (np. „Odejmij 2 punkty ZDROWIA”, „Jeśli masz Klucz…”) są generowane z szablonów modułu w danym języku. Autor może je nadpisać własnym sformułowaniem dla konkretnego miejsca. Ten sam tekst trafia do PDF i do modelu widoku odtwarzacza.
- FR-035: Każdy element mechaniki musi mieć reprezentację w druku. Element, którego nie da się przedstawić w PDF, jest błędem buildu PDF.

### 3.5. Wielojęzyczność

- FR-036: Wszystko, co widzi gracz, ma wersje językowe: treść paragrafu, etykiety wyborów, nazwy statystyk, przedmiotów, słów kodowych i zakończeń, tytuł gry, strony poza numeracją oraz nadpisane teksty efektów i warunków.
- FR-037: Opisy ilustracji nie wymagają tłumaczenia i pochodzą z języka domyślnego.
- FR-038: Struktura gry (ID, warunki, efekty, wyjścia) istnieje dokładnie raz i jest wspólna dla wszystkich języków.
- FR-039: Język domyślny jest ustawiony w konfiguracji gry i można go zmienić. Od niego zależą: walidacja bez parametru `--lang`, źródło opisów ilustracji i tekst zastępczy w odtwarzaczu.
- FR-040: Stan gry nie zależy od języka. Język jest ustawieniem odtwarzacza.

### 3.6. Ilustracje

- FR-041: Paragraf ma najwyżej jedną ilustrację, oznaczoną standardowym znacznikiem Markdown `![opis](ścieżka)` w dowolnym miejscu treści: przed tekstem, między akapitami lub pod tekstem.
- FR-042: Numer paragrafu jest zawsze renderowany przez skład lub odtwarzacz poza treścią, więc ilustracja nigdy nie pojawia się przed numerem.
- FR-043: Znacznik z pustą ścieżką (`![opis]()`) oznacza ilustrację planowaną: opis mówi, co ma się na niej znaleźć.
- FR-044: Opis ilustracji jest zapisywany w języku domyślnym. W pozostałych językach znacznik może mieć pusty opis i wskazuje jedynie miejsce ilustracji. Miejsce może się różnić między językami.
- FR-045: Ścieżka pliku ilustracji musi być taka sama we wszystkich językach. Plik o niepustej ścieżce musi istnieć.
- FR-045a: Ścieżka ilustracji musi być względna i wskazywać plik wewnątrz katalogu gry lub zaimportowanej biblioteki. Po normalizacji nie może zawierać segmentów `..`, nie może mieć protokołu (`http:`, `https:`, `javascript:`, `data:`, `file:`) i musi mieć dozwolone rozszerzenie. W MVP dozwolone są wyłącznie formaty rastrowe. SVG (z sanityzacją) jest poza MVP.

### 3.7. Parser

- FR-046: Parser przyjmuje mapę `{ścieżka: tekst}` z plikami gry, konfiguracją i bibliotekami. Zwraca model gry albo listę błędów.
- FR-047: Każdy węzeł modelu przechowuje lokalizację źródłową (plik, linia, kolumna), jeśli źródłem były pliki.
- FR-048: Błędy parsowania i schematu mają format zgodny z raportem walidacji i wskazują plik, linię i kolumnę.
- FR-049: Parser zbiera wszystkie błędy w jednym przebiegu, nie zatrzymuje się na pierwszym.

### 3.8. Serializer, porównanie i narzędzia treści

- FR-050: `serialize(model)` zwraca mapę `{ścieżka: tekst}` w kanonicznym formacie. Gwarancja: `parse(serialize(m))` daje model równoważny `m`.
- FR-051: Serializer zachowuje podział na elementy biblioteczne i lokalne: nie rozwija importów do pliku gry i nie przenosi nadpisań do biblioteki.
- FR-052: `diff(modelA, modelB)` zwraca listę zmian per byt według ID: dodany, usunięty, zmieniony (ze zmienionymi polami i językami), z rozróżnieniem zmian w bibliotece i w grze.
- FR-053: Operacja `format` przepisuje pliki do postaci kanonicznej i uzupełnia brakujące ID paragrafów (wygenerowane z nazwy pliku).
- FR-054: Operacja `rename` zmienia ID bytu (paragrafu, statystyki, przedmiotu, słowa kodowego, zakończenia) i aktualizuje wszystkie odwołania oraz plik blokady numeracji.

### 3.9. Walidator

- FR-055: Walidator działa na modelu i zwraca raport walidacji zgodny ze schematem zod. Każdy element raportu zawiera: kod reguły, poziom (błąd, ostrzeżenie, informacja), ID paragrafu lub bytu, ścieżkę w modelu (np. `choices[2].condition`), język (jeśli dotyczy), komunikat oraz opcjonalnie lokalizację `plik:linia:kolumna`.
- FR-056: Tryby walidacji:
  - szybki: wyłącznie reguły statyczne,
  - pełny: reguły statyczne i analiza stanowa,
  - ścisły (`--strict`): tryb pełny, w którym blokują błędy i ilustracje planowane, a ostrzeżenia trafiają do raportu jako lista do zatwierdzenia przez autora. Eksport w trybie ścisłym przechodzi dopiero, gdy każde ostrzeżenie jest zatwierdzone. W CLI `--accept-warnings` jawnie zatwierdza wszystkie ostrzeżenia z raportu i wypisuje ich listę. Studio zatwierdza ostrzeżenia pojedynczo na liście kontrolnej eksportu. Ta sama definicja obowiązuje w CLI, CI i Studiu (ZST-04).
- FR-057: Profile użycia:
  - autozapis w Studiu: tryb szybki, wynik tylko informacyjny, nigdy nie blokuje zapisu,
  - eksport do repo `content` ze Studia, CI repo `content`, build `web`: tryb pełny, blokują wyłącznie błędy walidatora (wyniki `simulate` są ostrzeżeniami w raporcie kontroli publikacji),
  - eksport PDF do sprzedaży: tryb ścisły (`build pdf --strict`, a w CLI z zatwierdzeniem przez `--accept-warnings`).
- FR-058: Reguły statyczne (błędy):
  - niezgodność ze schematem, nieznana wersja formatu,
  - duplikat ID paragrafu lub bytu, kolizja ID z biblioteką,
  - podkatalog w katalogu paragrafów (FR-005),
  - brak tekstu `gameOver` w walidowanym języku,
  - brak paragrafu startowego lub start wskazujący nieistniejący paragraf,
  - martwy odnośnik (wybór lub wyjście kości do nieistniejącego paragrafu),
  - odwołanie do nieistniejącej statystyki, przedmiotu, słowa kodowego lub zakończenia,
  - użycie niezadeklarowanego modułu mechaniki,
  - paragraf nieosiągalny ze startu w grafie,
  - ślepy zaułek: paragraf niebędący zakończeniem bez wyjść albo z wyłącznie warunkowymi wyjściami bez `otherwise`,
  - pętla bez wyjścia: silnie spójna składowa grafu bez krawędzi wychodzącej i bez zakończenia,
  - zakończenie nieosiągalne ze startu,
  - niepełne lub nakładające się przedziały w tabeli rzutu,
  - statystyka, którą może zmniejszyć jakikolwiek efekt, bez zdefiniowanego `onZero`,
  - niedozwolony element Markdown,
  - więcej niż jeden znacznik ilustracji w bloku językowym, różne ścieżki ilustracji w różnych językach, brak pliku ilustracji o niepustej ścieżce,
  - niedozwolona ścieżka ilustracji (FR-045a): ścieżka bezwzględna, wyjście poza katalog gry lub biblioteki, protokół, niedozwolone rozszerzenie,
  - dyrektywa tekstowa lub liniowa w treści (FR-012),
  - brakujący tekst w walidowanym języku (treść, etykieta wyboru, nazwa wyświetlana),
  - brak opisu ilustracji w języku domyślnym.
- FR-059: Reguły statyczne (ostrzeżenia):
  - ilustracja planowana (pusta ścieżka), z łączną liczbą takich ilustracji w podsumowaniu,
  - rozbieżność nazwy pliku i ID paragrafu,
  - duplikat tytułu roboczego (`title`) paragrafu,
  - warunek sprawdzający przedmiot, którego żaden paragraf nie dodaje,
  - warunek sprawdzający słowo kodowe, którego żaden paragraf nie zapisuje.
- FR-060: Informacje: procent kompletności języków innych niż walidowany.
- FR-061: Analiza stanowa przeszukuje przestrzeń stanów gry od startu, z limitami liczby stanów, głębokości i czasu. Rozgałęzia się po wszystkich możliwych wynikach rzutów, zamiast je losować. Może upraszczać stan (np. sprowadzać statystyki do przedziałów istotnych dla warunków), a wtedy wyniki traktuje zgodnie z FR-061a. Wykrywa:
  - stanowe ślepe zaułki: osiągalny stan, w którym w paragrafie niebędącym zakończeniem nie ma dostępnego wyjścia,
  - paragrafy i zakończenia osiągalne w grafie, ale nieosiągalne w żadnym stanie (błąd; wynik pewny także przy uproszczonym stanie),
  - stany, z których nie da się dojść do żadnego zakończenia ani game over.
- FR-061a: Ścieżka świadka. Stanowy ślepy zaułek i stan bez drogi do zakończenia są zgłaszane jako błąd tylko wtedy, gdy walidator poda konkretną ścieżkę świadka (sekwencję wyborów i wyników rzutów od startu) i odtworzy ją w prawdziwym runtime z identycznym wynikiem. Jeśli odtworzenie się nie powiedzie, wynik jest ostrzeżeniem „możliwy problem, nie potwierdzony”. Ścieżka świadka jest częścią raportu walidacji i można ją wczytać w odtwarzaczu debug.
- FR-062: Przekroczenie limitu analizy stanowej daje ostrzeżenie „analiza niepełna” z listą paragrafów, które nie zostały w pełni zbadane. Walidator nigdy nie zgłasza błędu na podstawie niepełnej analizy.
- FR-063: Domyślne limity analizy stanowej są zapisane w konfiguracji gry i można je nadpisać parametrem CLI.
- FR-064: (usunięte, ZST-04) Format nie ma wyciszeń reguł. Zamierzone wyjątki autor zatwierdza jako ostrzeżenia w trybie ścisłym (FR-056).
- FR-065: Walidacja z parametrem `--lang X` sprawdza kompletność języka X (braki to błędy). Bez parametru sprawdzany jest język domyślny.
- FR-066: Walidacja przyrostowa pojedynczego zmienionego paragrafu (should have) dla Studia.

### 3.10. Runtime (maszyna stanów)

- FR-067: Stan gry zawiera: bieżący paragraf, wartości statystyk, inwentarz z ilościami, słowa kodowe, historię odwiedzonych paragrafów, ziarno rozgrywki i stan generatora liczb losowych, wersję formatu stanu oraz skrót struktury paczki gry (`structureHash`, FR-080a).
- FR-068: Nowa gra losuje ziarno (o ile nie zostało podane), wyznacza statystyki startowe z formuł i wchodzi do paragrafu startowego, wykonując jego efekty.
- FR-069: Wybór opcji jest dozwolony tylko, gdy jej warunek jest spełniony (poza trybem debug). Przejście wykonuje efekty `onEnter` paragrafu docelowego w zdefiniowanej kolejności.
- FR-070: Spadek statystyki do zera uruchamia `onZero`: przejście do wskazanego zakończenia albo game over. Game over to stan terminalny poza grafem, po którym gracz może tylko zacząć od nowa.
- FR-071: Generator liczb losowych jest deterministyczny i przechowywany w stanie. Wczytanie zapisu sprzed rzutu daje ten sam wynik rzutu. Runtime nie używa `Math.random` ani `Date`. Sekwencja liczb dla danego ziarna nie może się zmienić przy aktualizacji zależności. Zmiana algorytmu jest możliwa tylko razem z nową wersją formatu stanu.
- FR-072: Model widoku: funkcja, która dla stanu i języka zwraca strukturę do wyświetlenia: numer lub ID paragrafu, treść z miejscem ilustracji (ścieżka i opis), wygenerowane teksty efektów, listę wyborów z etykietą, tekstem warunku i informacją o dostępności, dane rzutu kości oraz informację o zakończeniu lub game over, a przy game over tekst `gameOver` z konfiguracji gry (ZS-03). Przy braku tłumaczenia struktura zawiera tekst w języku domyślnym z oznaczeniem braku.
- FR-073: Runtime emituje zdarzenia: start gry, wejście do paragrafu, rzut kością (z wynikiem), zmiana stanu, zakończenie (z typem), game over. Konsument (np. testy E2E i Studio) subskrybuje je bez zależności silnika od konsumenta.
- FR-074: Runtime tworzy stan z częściowej specyfikacji (paragraf, słowa kodowe, przedmioty, statystyki, ziarno), walidowanej schematem. Służy trybowi debug i testowej rozgrywce w Studiu.
- FR-074a: W trybie debug runtime pozwala wymusić wynik najbliższego rzutu kością (np. przy grze z fizyczną kością albo testowaniu konkretnej gałęzi). Poza trybem debug ta funkcja jest niedostępna (ZST-05).
- FR-075: Zapis stanu to JSON zgodny ze schematem zod. Wczytanie waliduje schemat, wersję formatu i `structureHash` paczki. Zmiana wyłącznie tekstów (poprawka literówki, nowe tłumaczenie) nie unieważnia zapisów graczy. Niezgodny lub uszkodzony zapis jest odrzucany z czytelnym błędem, bez migracji i bez częściowego wczytania. Runtime nie liczy skrótów, tylko porównuje `structureHash` zapisany w paczce z wartością w zapisie, więc API zapisu i wczytania jest synchroniczne.

### 3.11. Symulator

- FR-076: Symulator wykonuje N rozgrywek losowego gracza na modelu gry z podanym albo losowym ziarnem bazowym. Wynik jest powtarzalny dla tego samego ziarna.
- FR-077: Raport symulacji zawiera: paragrafy nigdy nieosiągnięte, rozkład zakończeń według typu i ID, częstość game over i paragrafy, w których występował, najczęstsze ścieżki, rozkład długości rozgrywki, rozkład wyników rzutów i prawdopodobieństwo każdego wyjścia rzutu, ścieżki ze spadkiem statystyk do zera.
- FR-078: Symulator ma limit kroków na rozgrywkę. Przekroczenie limitu jest raportowane jako możliwa nieskończona pętla. Wyniki symulatora nigdy nie są błędami i nie blokują żadnego buildu: w raporcie kontroli publikacji są ostrzeżeniami. Jedynym źródłem błędów jest walidator.
- FR-079: Raport jest dostępny w formie czytelnej dla człowieka i jako JSON.

### 3.12. Eksport paczki gry

- FR-080: Paczka gry to samowystarczalny JSON zgodny z wersjonowanym schematem: model gry z rozwiązanymi bibliotekami, teksty we wszystkich kompletnych językach, listę zasobów (ilustracji) i dwa skróty (FR-080a). Teksty są zapisane jako gotowe drzewo rich-text (akapit, pogrubienie, kursywa, cytat, ilustracja), a nie jako Markdown, więc odtwarzacze nie potrzebują parsera Markdown. Skróty (SHA-256) liczy eksport.
- FR-080a: Paczka ma dwa skróty:
  - `contentHash`: cała paczka; służy do cache i rozpoznania wersji,
  - `structureHash`: ID paragrafów i bytów, cele wyjść, warunki, efekty, mechaniki i konfiguracja gry, bez tekstów. Poza skrótem są treść paragrafów, etykiety wyborów, tytuły, opisy, nadpisane teksty efektów i ilustracje.

  Zapis gry przechowuje i porównuje `structureHash`. Test property-based: zmiana dowolnego tekstu nie zmienia `structureHash`, a zmiana dowolnego wyjścia, warunku lub efektu go zmienia.
- FR-081: Domyślnie build wymaga kompletności języka domyślnego, a pozostałe języki dołącza z raportem kompletności. Parametr `--lang` pozwala zbudować paczkę jednojęzyczną.
- FR-082: Build paczki uruchamia walidację w trybie pełnym. Błąd przerywa build.
- FR-082a: Wspólna funkcja kontroli publikacji (ZST-10): walidacja w trybie pełnym dla każdego języka, `simulate` z ustalonym ziarnem, eksport paczki z ostrzeżeniem o rozmiarze i lista języków do publikacji. Blokują wyłącznie błędy walidatora, a wyniki `simulate` są ostrzeżeniami. Używają jej CLI, build `apps/web` i worker Studia. Do czasu kamienia 2b funkcja uruchamia tryb szybki plus statyczne reguły trybu pełnego i pomija `simulate`.
- FR-083: Pliki ilustracji są kopiowane do katalogu wyjściowego obok paczki.

### 3.13. Eksport PDF

- FR-084: PDF powstaje dla jednego języka na raz (`--lang`, domyślnie język domyślny), z jednego szablonu składu przez etap pośredni HTML. Motyw składu (CSS z tokenami i fonty z `packages/tokens`) jest parametrem wejściowym przekazywanym przez wywołującego (sekcja 1.3).
- FR-084a: Eksport HTML etapu pośredniego dla pojedynczego paragrafu, używany przez podgląd druku w Studiu (ZST-09).
- FR-085: Paragrafy są tasowane deterministycznie ze stałym ziarnem z konfiguracji gry. Paragraf startowy zawsze ma numer 1. Autor może przypiąć numer paragrafu we frontmatter.
- FR-086: Plik blokady numeracji (oparty na ID, wspólny dla wszystkich języków) zapamiętuje przydzielone numery. Kolejne buildy zachowują numery istniejących paragrafów. Nowe paragrafy dostają wolne numery, a usunięte zwalniają swoje (bez przenumerowania pozostałych).
- FR-087: Kolejność dokumentu: strona tytułowa, wstęp, zasady, karta postaci, paragrafy.
- FR-088: Karta postaci jest generowana automatycznie z konfiguracji: statystyki z instrukcją rzutu startowego, miejsce na inwentarz, lista pól na słowa kodowe. Sekcja zasad jest generowana z modułów mechaniki w danym języku i uzupełniana ręcznymi stronami autora.
- FR-089: Każdy odnośnik do paragrafu w PDF jest klikalny. PDF ma zakładki, osadzone fonty i metadane (tytuł, autor, język, wersja wydania, rok, prawa autorskie z pól wydania, ZST-07).
- FR-090: PDF jest wersją cyfrową zgodną z wymaganiami DriveThruRPG dla produktów cyfrowych.
- FR-091: Ilustracje gotowe są osadzane w miejscu znacznika. Ilustracje planowane nie trafiają do PDF. W trybie ścisłym ich obecność blokuje build.
- FR-091a: Parametr „wersja testowa” dodaje na każdej stronie stopkę z wersją i identyfikatorem migawki, żeby dopasować uwagi testerów do wersji (ZST-11).
- FR-092: Polska typografia w składzie: dzielenie wyrazów, brak sierot (jednoliterowe wyrazy na końcu wiersza), poprawne cudzysłowy dla danego języka.

### 3.14. CLI (`apps/cli`)

- FR-093: CLI jest osobną aplikacją łączącą `engine/compiler`, `engine/export`, adapter systemu plików i serwer odtwarzacza debug.
- FR-094: Polecenia must have: `validate`, `build bundle`, `build pdf`, `dev`, `simulate`, `format`, `rename`.
- FR-095: Polecenie should have: `graph` (eksport grafu do DOT lub Mermaid, z oznaczeniem błędów).
- FR-096: Każde polecenie przyjmuje ścieżkę do katalogu gry (domyślnie bieżący katalog). `validate` uruchomione w korzeniu repo `content` waliduje wszystkie gry.
- FR-097: Polecenia poza `simulate` przyjmują `--lang`, domyślnie język domyślny gry.
- FR-098: Wszystkie polecenia obsługują `--format json` z wyjściem zgodnym z kontraktem (raport walidacji, raport symulacji, wynik buildu).
- FR-099: Błędy w trybie tekstowym mają format `plik:linia:kolumna: poziom kod komunikat`, klikalny w terminalu i edytorze.
- FR-100: Kody wyjścia: 0 dla sukcesu, różny od zera dla błędów walidacji, błędów wejścia i błędów wewnętrznych, rozróżnialne w CI.
- FR-101: Parametry walidacji: `--mode fast|full`, `--strict`, nadpisanie limitów analizy stanowej.

### 3.15. Odtwarzacz debug

- FR-102: Uruchamiany poleceniem `dev`: lokalny serwer z najprostszą, czytelną stroną HTML bez frameworka UI, działającą na `engine/runtime` i modelu widoku. Serwer nasłuchuje wyłącznie na `127.0.0.1` i serwuje tylko odtwarzacz oraz zasoby z katalogu gry.
- FR-103: Tryb `--watch`: zmiana plików gry powoduje ponowne parsowanie, walidację w trybie szybkim i odświeżenie odtwarzacza. Błędy walidacji są widoczne w odtwarzaczu.
- FR-104: Widok paragrafu: numer lub ID, treść, ilustracja (obraz albo opis ilustracji planowanej), teksty efektów, wybory i rzuty kośćmi.
- FR-105: Wybory z niespełnionym warunkiem są wizualnie wyróżnione i pokazują treść warunku. Przełącznik debug pozwala wybrać je mimo niespełnionego warunku.
- FR-106: Panel stanu: statystyki, inwentarz, słowa kodowe, historia ścieżki, ziarno. Ręczna edycja statystyk, przedmiotów i słów kodowych oraz ustawienie ziarna.
- FR-107: Skok do dowolnego paragrafu po ID lub wyszukiwaniu.
- FR-108: Ekran nowej gry z rzutem statystyk startowych, z widocznym ziarnem i możliwością ponownego rzutu.
- FR-109: Przełącznik języka. Zmiana języka ponownie renderuje bieżący paragraf bez zmiany stanu. Brakujące tłumaczenie jest oznaczone jako „[brak tłumaczenia XX]” z tekstem w języku domyślnym.
- FR-110: Automatyczny zapis bieżącego stanu w przeglądarce. Ręczny eksport i import zapisu JSON.
- FR-111: Po przebudowie treści odtwarzacz próbuje wczytać bieżący stan. Jeśli bieżący paragraf zniknął albo stan jest niezgodny, pokazuje komunikat i proponuje restart lub skok do innego paragrafu.
- FR-112: Ekran zakończenia (z typem zakończenia) i ekran game over z opcją rozpoczęcia od nowa.

### 3.16. Jakość, testy i dokumentacja

- FR-113: Zestaw przypadków testowych: co najmniej jeden przypadek na każdy kod reguły walidacji (błędy i ostrzeżenia), każdy z oczekiwanym raportem.
- FR-114: Gra demonstracyjna w publicznym repo: jedna gra neutralna, bez postaci, miejsc i frakcji settingu (ZS-04), 50+ paragrafów, używająca wszystkich modułów mechanik, obu wariantów kości, wielu typów zakończeń, game over, ilustracji gotowych i planowanych, dwóch języków (drugi co najmniej częściowo) i małej biblioteki. Służy jako test regresji i przykład formatu.
- FR-115: Testy property-based: round-trip zapisu i wczytania stanu z identyczną kontynuacją, `parse(serialize(m)) = m`, poprawność tasowania (paragraf startowy ma numer 1, numery przypięte są zachowane, plik blokady jest respektowany, numeracja jest bijekcją), każdy odnośnik w HTML przed PDF wskazuje istniejący numer.
- FR-116: Testy snapshot HTML (przed konwersją do PDF) dla gry demonstracyjnej w obu językach.
- FR-117: Dokumentacja formatu w README pakietu z odwołaniami do gry demonstracyjnej oraz notatka o zmianach formatu dla każdej wersji.
- FR-117a: Każdy kod reguły walidacji ma w dokumentacji silnika opis i przykład poprawki. Test sprawdza, że żadnego kodu nie brakuje (ZST-08). Studio linkuje do tych opisów z panelu problemów.

### 3.17. Wymagania niefunkcjonalne

- FR-118: Walidacja w trybie szybkim gry z 500 paragrafami trwa mniej niż 500 ms.
- FR-119: Walidacja i build jednego formatu w jednym języku dla gry demonstracyjnej trwa mniej niż 10 s.
- FR-120: `simulate` z 10 000 przebiegów gry demonstracyjnej trwa mniej niż 30 s.
- FR-121: `engine/runtime` nie zawiera kodu parsera, walidatora, eksportu ani schematu formatu treści. Przeglądarka gracza ładuje wyłącznie runtime ze schematami stanu i paczki. Rozmiar `engine/runtime` po minifikacji i gzip jest mierzony w CI.
- FR-122: Wszystkie dane wejściowe z zewnątrz (pliki treści, zapisy gry, paczki, stan z częściowej specyfikacji) są walidowane schematem przed użyciem. Schematy są ścisłe: nieznane klucze, w tym `__proto__`, są błędem, a nie są cicho pomijane. Rozmiar pliku treści, zapisu i paczki jest sprawdzany przed parsowaniem. Silnik nie wykonuje kodu z treści gry (brak `eval`, `new Function` i dynamicznych importów ścieżek z treści).

### 3.18. Bezpieczeństwo

- FR-123: Adapter systemu plików w CLI czyta i kopiuje wyłącznie pliki wewnątrz katalogu gry i zadeklarowanych katalogów bibliotek. Ścieżki są normalizowane, a wyjście poza te katalogi (przez `..` lub dowiązanie symboliczne) jest błędem. Sprawdzenie działa niezależnie od walidatora (obrona w głąb).
- FR-124: Renderowanie PDF jest odizolowane: wszystkie żądania sieciowe poza lokalnymi zasobami buildu są blokowane, JavaScript na stronie jest wyłączony, a przeglądarka działa z włączonym sandboxem, także w CI i w kontenerze. Build nie zależy od sieci. Wymaga to uruchamiania Chromium jako użytkownik bez uprawnień roota (`pwuser`) z profilem seccomp dostarczanym przez Playwright, a na runnerach Ubuntu sprawdzenia ograniczeń przestrzeni nazw użytkownika. Zadanie prototypowe w kamieniu 1: zielony test w CI generujący PDF z włączonym sandboxem. Jeśli sandbox nie zadziała, decyzję o obejściu (w tym ewentualnym `--no-sandbox`) podejmuje właściciel, nie agent.
- FR-125: Łańcuch dostaw w publicznym repo `platform`: zablokowane domyślnie skrypty instalacyjne zależności (wyjątki jawnie wymienione), instalacja z zamrożonym lockfile w każdym CI, akcje CI przypięte do SHA commita, automatyczne propozycje aktualizacji zależności z ręcznym zatwierdzaniem, włączone skanowanie sekretów. Każda nowa zależność silnika wymaga uzasadnienia.
- FR-126: CI repo `content` używa tokena tylko do odczytu. Pobranie CLI z publicznego wydania `platform` nie wymaga sekretów.

### 3.19. Dystrybucja CLI

- FR-127: Przy każdym tagu `platform` CI buduje CLI jako jeden plik `world.mjs` (wszystkie zależności poza Playwright) i dołącza go do GitHub Release razem z sumą kontrolną SHA-256. To nie jest publikacja w npm.
- FR-128: `build pdf` wymaga Playwright i Chromium, ładowanych dynamicznie. Przy ich braku CLI kończy się czytelnym błędem z instrukcją instalacji. `validate`, `simulate`, `build bundle`, `format`, `rename` i `dev` działają bez nich.

### 3.20. Proces, praca z AI i decyzje architektoniczne

Silnik powstaje jako pierwszy, więc ta sekcja opisuje wymagania procesowe dla całego monorepo `platform`. PRD strony i Studia dodają do nich własne skille i pliki.

- FR-129: Główny `AGENTS.md` w korzeniu repo (mapa repo, komendy, zakazy, w tym zakaz dostępu do repo `content` i treści settingu) oraz zagnieżdżone `AGENTS.md` w `packages/engine`, `apps/web`, `apps/studio` i `apps/api`. `AGENTS.md` jest jedynym źródłem reguł dla agentów AI. Pliki konkretnych narzędzi (`CLAUDE.md` dla Claude Code, reguły Google Antigravity) tylko odsyłają do `AGENTS.md` i nie powtarzają jego treści.
- FR-130: Guardrails niezależne od narzędzia AI: lint, typecheck i testy dotkniętych projektów (`nx affected`) w git hooku `pre-push` i w CI. Hooki agentów (Claude Code, Antigravity) wywołują te same komendy przed zakończeniem zadania, ale twardą bramką są hook i CI.
- FR-131: Skille silnika, w formacie czytelnym dla obu narzędzi: „nowa reguła walidatora” (kod reguły, przypadek w `fixtures/`, opis i przykład poprawki zgodnie z FR-117a) oraz „nowy moduł mechaniki”.
- FR-132: `docs/ai-workflow.md` po angielsku: przepływ `.ai/` (PRD → stack → zadania → PR), co robi agent, co weryfikuje człowiek, jak chronione są treści settingu. Szablon PR z sekcją „AI usage and verification”. README `platform` ma sekcję „How this repo is built with AI agents” z odnośnikami do tych plików oraz angielskie podsumowanie procesu z jednym przetłumaczonym przykładem (np. skrót tego PRD).
- FR-133: Decyzje architektoniczne jako ADR po angielsku w `docs/adr/`, jeden ADR na decyzję, z indeksem linkowanym z README. Na wersję pokazową co najmniej 8 ADR, m.in.: monorepo Nx, linter (ESLint), własny generator liczb losowych, Chromium zamiast Paged.js (Typst jako plan B), YAML i dyrektywy `:::kod-języka`, ilustracje rastrowe w MVP, eksport statyczny Next.js („static first”), brak mikrofrontendów (z warunkami, kiedy miałyby sens). Kolejne ADR dochodzą razem ze stackami strony i Studia.
- FR-134: Pliki procesu: `CONTRIBUTING.md`, `CODEOWNERS`, szablony PR i issue, tablica GitHub Projects z kamieniami.

## 4. Granice produktu

### 4.1. W zakresie MVP

- Format treści, konfiguracja gry, biblioteki współdzielone, cztery moduły mechanik.
- Parser, kanoniczny serializer, `diff`, `format`, `rename`.
- Walidator statyczny i stanowy z profilami, trybem ścisłym z zatwierdzaniem ostrzeżeń i wersjonowanym raportem.
- Runtime z modelem widoku, zdarzeniami, deterministycznym RNG, zapisem i wczytaniem.
- Symulator.
- Eksport paczki gry i cyfrowego PDF.
- CLI i odtwarzacz debug.
- Wielojęzyczna struktura formatu i walidacja kompletności języków.
- Gra demonstracyjna, zestaw przypadków testowych, dokumentacja formatu.

### 4.2. Poza zakresem MVP

- Jakikolwiek interfejs graficzny w pakiecie silnika i zależność od Reacta, Angulara czy DOM. Produkcyjny odtwarzacz to `packages/player` (MVP 2), a edytor to Studio (MVP 3).
- Wizualny edytor treści.
- Rozgrywka w terminalu (`play`), zastąpiona odtwarzaczem debug.
- Profil do druku i druk na żądanie: spady, CMYK, marginesy pod oprawę. Bardziej zaawansowane narzędzie do publikacji powstanie później.
- Rozbudowany system walki i mechaniki RPG poza testami kośćmi, statystykami, przedmiotami i słowami kodowymi.
- Limit pojemności inwentarza i ukryte flagi.
- Efekty przy wyborze opcji.
- Własny język skryptowy (DSL) i definiowanie logiki mechanik w treściach.
- Migracje zapisów gry i automatyczne migracje treści między wersjami formatu (jest tylko notatka o zmianach).
- Wersjonowanie bibliotek współdzielonych.
- Tłumaczenie treści gier nie jest pracą nad silnikiem (format je obsługuje).
- Edycja bibliotek w Studiu.
- Bezstratne zachowanie ręcznego formatowania autora przy serializacji (serializer jest kanoniczny).
- Generowanie treści przez AI.
- Publikacja pakietów w npm.

### 4.3. Uwierzytelnianie i autoryzacja

Silnik i CLI są narzędziami lokalnymi jednego autora i nie mają kont, logowania ani ról. Uwierzytelnianie autora (OIDC) i autoryzacja dostępu do projektów należą do Studia i API (MVP 3). Dostęp CI do prywatnego repo `content` zapewnia token GitHub Actions. Odpowiedzialność silnika w obszarze bezpieczeństwa to:

- bezpieczna obsługa danych wejściowych: ścisła walidacja schematem, limity rozmiaru, brak wykonywania kodu z treści, odrzucanie uszkodzonych zapisów (FR-075, FR-122),
- bezpieczne ścieżki zasobów i dostęp do plików tylko w katalogu gry i bibliotek (FR-045a, FR-123),
- serwer `dev` dostępny wyłącznie lokalnie (FR-102),
- izolacja renderowania PDF od sieci (FR-124),
- brak XSS w odtwarzaczach: model widoku i paczka zawierają drzewo rich-text zamiast HTML (FR-072, FR-080),
- łańcuch dostaw i CI (FR-125, FR-126, FR-127),
- brak treści prywatnych w publicznym repo `platform`.

### 4.4. Ograniczenia i założenia

- Stack technologiczny opisuje `.ai/init/engine/engine-tech-stack.md`. Przyjęte decyzje: YAML dla frontmatter i konfiguracji, dyrektywy `:::kod-języka` dla bloków językowych, natywny skład Chromium dla PDF (z Typst jako planem B), w MVP wyłącznie rastrowe formaty ilustracji. Decyzje trafią do ADR (sekcja 3.20).
- Domyślne limity analizy stanowej zostaną dobrane empirycznie na grze demonstracyjnej.
- Licencja publicznego repo `platform`: MIT dla kodu, osobna licencja gry demonstracyjnej w jej katalogu, treści w `content` z zastrzeżeniem wszystkich praw. Zakres materiałów settingu dopuszczalnych w publicznym repo pozostaje do ustalenia.
- Liczba godzin tygodniowo nie jest znana. Kamień 1 ma termin wersji pokazowej (17 stycznia), pozostałe szacunki zostaną ustalone po kamieniu 1.

## 5. Historyjki użytkowników

### 5.1. Projekt gry i konfiguracja

ID: US-001
Tytuł: Utworzenie minimalnego projektu gry
Opis: Jako autor chcę utworzyć katalog gry z plikiem konfiguracji i jednym paragrafem startowym będącym zakończeniem, aby rozpocząć pracę nad nową grą.
Kryteria akceptacji:
- Katalog z konfiguracją (wersja formatu, tytuł, języki, język domyślny, start, moduły) i jednym paragrafem-zakończeniem przechodzi `validate` bez błędów.
- Brak pliku konfiguracji w katalogu gry daje błąd wskazujący katalog.
- Brak paragrafu startowego albo start wskazujący nieistniejące ID daje błąd z lokalizacją w konfiguracji.

ID: US-002
Tytuł: Niezgodna wersja formatu
Opis: Jako autor chcę dostać jasny komunikat, gdy gra jest zapisana w innej wersji formatu niż obsługiwana przez silnik, aby wiedzieć, co poprawić.
Kryteria akceptacji:
- Konfiguracja z wersją formatu inną niż bieżąca daje jeden błąd z obiema wersjami i odesłaniem do notatki o zmianach.
- Przy niezgodnej wersji silnik nie zgłasza dziesiątek wtórnych błędów schematu.

ID: US-003
Tytuł: Definicja statystyk
Opis: Jako autor chcę zdefiniować statystyki w konfiguracji gry z wartością startową lub formułą, limitami i regułą `onZero`, aby zarządzać mechaniką w jednym miejscu.
Kryteria akceptacji:
- Statystyka z ID, nazwami w każdym języku, formułą (np. 2k6+6), min, max i `onZero` przechodzi walidację.
- Formuła rzutu o niepoprawnej składni daje błąd z lokalizacją.
- `onZero` wskazujące nieistniejące zakończenie daje błąd.
- min większe niż max daje błąd.

ID: US-004
Tytuł: Definicja przedmiotów i słów kodowych
Opis: Jako autor chcę zdefiniować przedmioty (z ilością lub bez) i słowa kodowe z nazwami wyświetlanymi, aby używać ich w warunkach i efektach.
Kryteria akceptacji:
- Przedmiot i słowo kodowe z ID i nazwami we wszystkich obsługiwanych językach przechodzą walidację.
- Brak nazwy wyświetlanej w walidowanym języku daje błąd.
- Duplikat ID w konfiguracji daje błąd.

ID: US-005
Tytuł: Deklaracja modułów mechanik
Opis: Jako autor chcę zadeklarować w konfiguracji, których modułów mechanik używa gra, aby silnik pilnował spójności mechaniki.
Kryteria akceptacji:
- Gra deklarująca moduły statystyki, kości, słowa kodowe i przedmioty może używać ich warunków i efektów.
- Użycie warunku lub efektu niezadeklarowanego modułu daje błąd wskazujący paragraf i pole.
- Deklaracja nieistniejącego modułu daje błąd.

### 5.2. Paragrafy, wybory i efekty

ID: US-006
Tytuł: Napisanie paragrafu
Opis: Jako autor chcę napisać paragraf jako plik Markdown z ID we frontmatter i treścią narracyjną, aby tworzyć grę w edytorze tekstu.
Kryteria akceptacji:
- Plik z ID, blokiem tekstu w języku domyślnym i co najmniej jednym wyjściem parsuje się do paragrafu w modelu.
- Brak ID we frontmatter daje błąd z lokalizacją pliku.
- Nazwa pliku różna od ID daje ostrzeżenie, nie błąd.

ID: US-007
Tytuł: Wybory z warunkami
Opis: Jako autor chcę dodać do paragrafu wybory z etykietami i opcjonalnymi warunkami (`all`, `any`, `not`, predykaty modułów), aby gracz miał opcje zależne od stanu.
Kryteria akceptacji:
- Wybór bez warunku i wybór z warunkiem złożonym (np. `all: [posiada klucz, not ma słowo X]`) przechodzą walidację.
- Warunek o nieznanej strukturze daje błąd schematu ze ścieżką w modelu.
- Wybór wskazujący nieistniejący paragraf daje błąd „martwy odnośnik”.

ID: US-008
Tytuł: Wyjście domyślne
Opis: Jako autor chcę dodać wyjście `otherwise`, aby paragraf z warunkowymi wyborami zawsze miał wyjście.
Kryteria akceptacji:
- Paragraf z wyłącznie warunkowymi wyborami i wyjściem `otherwise` nie jest ślepym zaułkiem.
- W runtime `otherwise` jest dostępne wyłącznie, gdy żaden inny wybór nie jest dostępny.

ID: US-009
Tytuł: Efekty przy wejściu do paragrafu
Opis: Jako autor chcę zdefiniować efekty `onEnter` (zmiana statystyk, dodanie lub usunięcie przedmiotu, zapisanie lub usunięcie słowa kodowego), aby paragraf zmieniał stan gry.
Kryteria akceptacji:
- Efekty wykonują się przy każdym wejściu do paragrafu, w kolejności zapisu.
- Próba zdefiniowania efektu przy wyborze daje błąd schematu.
- Wygenerowany tekst efektu (np. „Odejmij 2 punkty ZDROWIA”) jest dostępny w modelu widoku i w HTML przed PDF.

ID: US-010
Tytuł: Efekt jednorazowy
Opis: Jako autor chcę, żeby efekt w paragrafie wykonał się tylko przy pierwszej wizycie, przez warunek na słowie kodowym, aby gracz nie zdobywał przedmiotu wielokrotnie, także w druku.
Kryteria akceptacji:
- Efekt warunkowy „jeśli nie ma słowa X: dodaj przedmiot, zapisz słowo X” wykonuje się przy pierwszej wizycie i nie wykonuje przy kolejnych.
- Tekst w druku zawiera warunek i polecenie zapisania słowa kodowego.

ID: US-011
Tytuł: Nadpisanie wygenerowanego tekstu
Opis: Jako autor chcę nadpisać automatycznie wygenerowany tekst efektu lub warunku w konkretnym miejscu, aby dopasować go do narracji.
Kryteria akceptacji:
- Nadpisany tekst pojawia się w modelu widoku i w PDF zamiast szablonu.
- Nadpisanie bez tekstu w walidowanym języku daje błąd brakującego tłumaczenia.

ID: US-012
Tytuł: Zakończenia
Opis: Jako autor chcę oznaczyć paragraf jako zakończenie z własnym identyfikatorem typu, aby rozróżniać rodzaje zakończeń w grze i symulacji.
Kryteria akceptacji:
- Paragraf z `ending: { type: "dowolny-typ" }` jest traktowany jako terminalny.
- Zakończenie z wyjściami daje błąd.
- Typ zakończenia jest widoczny w modelu widoku, zdarzeniu zakończenia i raporcie symulacji.

ID: US-013
Tytuł: Płaski katalog paragrafów
Opis: Jako autor chcę dostać błąd, gdy w katalogu paragrafów pojawi się podkatalog, aby układ plików był zawsze taki sam w CLI, Studiu i repo `content`.
Kryteria akceptacji:
- Podkatalog w katalogu paragrafów daje błąd walidacji wskazujący jego ścieżkę.
- Zestaw przypadków testowych w `fixtures/` zawiera przypadek z podkatalogiem.
- `serialize(parse(pliki))` zachowuje układ plików.

ID: US-014
Tytuł: Strony poza numeracją
Opis: Jako autor chcę napisać stronę tytułową, wstęp i dodatkowe zasady jako osobne pliki, aby trafiły do PDF przed paragrafami.
Kryteria akceptacji:
- Pliki oznaczone jako treść poza paragrafami nie dostają numerów i nie są węzłami grafu.
- W PDF występują w kolejności: tytuł, wstęp, zasady, karta postaci, paragrafy.

### 5.3. Kości

ID: US-015
Tytuł: Rzut kością z tabelą wyników
Opis: Jako autor chcę zdefiniować rzut (np. 2k6) z przedziałami wyniku prowadzącymi do różnych paragrafów, aby wprowadzić losowość.
Kryteria akceptacji:
- Tabela z pełnym i rozłącznym pokryciem możliwych wyników przechodzi walidację.
- Brak pokrycia części wyników (np. 2–6 i 8–12 dla 2k6) daje błąd wskazujący brakujące wartości.
- Nakładające się przedziały dają błąd wskazujący wspólne wartości.
- W PDF rzut jest przedstawiony jako tabela „wynik → numer paragrafu”.

ID: US-016
Tytuł: Test statystyki
Opis: Jako autor chcę zdefiniować test: rzut plus statystyka porównane z progiem, z wyjściem „sukces” i „porażka”.
Kryteria akceptacji:
- Test bez wyjścia „sukces” lub „porażka” daje błąd.
- Odwołanie do nieistniejącej statystyki daje błąd.
- Runtime wybiera wyjście zgodnie z wynikiem rzutu i bieżącą wartością statystyki.
- Symulator raportuje prawdopodobieństwo sukcesu dla tego testu.

### 5.4. Statystyki, przedmioty, słowa kodowe i game over

ID: US-017
Tytuł: Zmiana statystyk w granicach
Opis: Jako autor chcę, żeby zmiany statystyk respektowały minimum i maksimum, aby stan gry był zawsze poprawny.
Kryteria akceptacji:
- Efekt podnoszący statystykę ponad maksimum ustawia wartość maksymalną.
- Efekt obniżający poniżej minimum ustawia minimum i uruchamia `onZero`, jeśli wartość wynosi 0.

ID: US-018
Tytuł: Śmierć bohatera jako zakończenie lub game over
Opis: Jako autor chcę, żeby spadek statystyki do zera prowadził do wskazanego zakończenia albo do game over, aby śmierć zawsze kończyła grę.
Kryteria akceptacji:
- `onZero` z ID zakończenia przenosi gracza do tego zakończenia.
- `onZero: game over` przenosi gracza do stanu terminalnego, z którego jedyną akcją jest nowa gra.
- Statystyka, którą może zmniejszyć jakikolwiek efekt, bez `onZero` daje błąd walidacji.

ID: US-019
Tytuł: Przedmioty z ilością
Opis: Jako autor chcę dodawać i usuwać przedmioty w ilościach (np. 3 mikstury) i sprawdzać ich posiadanie, aby obsłużyć zasoby gracza.
Kryteria akceptacji:
- Dodanie 3 sztuk i usunięcie 1 daje stan 2 sztuk.
- Usunięcie przedmiotu, którego gracz nie ma, nie powoduje wartości ujemnej.
- Warunek „posiada co najmniej N” działa zgodnie z ilością.
- Ilość dla przedmiotu zdefiniowanego bez ilości daje błąd.

ID: US-020
Tytuł: Ostrzeżenia o niespójnych warunkach
Opis: Jako autor chcę dostać ostrzeżenie, gdy warunek sprawdza przedmiot lub słowo kodowe, którego żaden paragraf nie dodaje, aby wykryć niemożliwe ścieżki.
Kryteria akceptacji:
- Warunek „posiada klucz” bez żadnego efektu dodającego klucz daje ostrzeżenie wskazujące paragraf i warunek.
- Analogicznie dla słowa kodowego, którego nikt nie zapisuje.

### 5.5. Biblioteki współdzielone

ID: US-021
Tytuł: Import elementów z biblioteki
Opis: Jako autor chcę zaimportować do gry statystyki, przedmioty i słowa kodowe ze wspólnej biblioteki, aby nie kopiować ich między grami.
Kryteria akceptacji:
- Zaimportowany element jest dostępny w grze pod ID z przestrzenią nazw (np. `podstawy/miecz`).
- Import nieistniejącej biblioteki lub elementu daje błąd z lokalizacją w konfiguracji.
- Paczka gry zawiera rozwiązane elementy i nie wymaga biblioteki do działania.

ID: US-022
Tytuł: Nadpisanie wartości z biblioteki
Opis: Jako autor chcę nadpisać w grze wartość elementu bibliotecznego (np. wartość startową), aby dostosować go bez zmiany biblioteki.
Kryteria akceptacji:
- Nadpisana wartość obowiązuje w modelu tej gry, a biblioteka i inne gry pozostają bez zmian.
- Próba zmiany struktury elementu (np. dodanie ilości) daje błąd.

ID: US-023
Tytuł: Kolizja identyfikatorów
Opis: Jako autor chcę wykrywać kolizje identyfikatorów między biblioteką a grą, aby odwołania były jednoznaczne.
Kryteria akceptacji:
- Element lokalny o ID identycznym z pełnym ID elementu bibliotecznego daje błąd wskazujący oba miejsca.

ID: US-024
Tytuł: Zmiana biblioteki psująca grę
Opis: Jako autor chcę, żeby zmiana biblioteki była walidowana na wszystkich grach z niej korzystających, aby nie zepsuć gry niezauważenie.
Kryteria akceptacji:
- `validate` w korzeniu repo `content` waliduje wszystkie gry i zwraca kod błędu, jeśli którakolwiek ma błąd.
- Usunięcie z biblioteki przedmiotu używanego przez grę daje błąd w tej grze ze wskazaniem odwołania.

### 5.6. Wielojęzyczność

ID: US-025
Tytuł: Teksty w wielu językach
Opis: Jako autor chcę pisać teksty paragrafu w kilku językach przy wspólnej strukturze, aby logika gry istniała tylko raz.
Kryteria akceptacji:
- Paragraf z blokami `pl` i `en` ma w modelu jedną strukturę wyborów i dwa zestawy tekstów.
- Blok w języku spoza listy języków gry daje błąd.

ID: US-026
Tytuł: Walidacja kompletności języka
Opis: Jako autor chcę sprawdzić, czy w danym języku nie brakuje tekstów, aby przygotować wydanie w tym języku.
Kryteria akceptacji:
- `validate --lang en` zgłasza błąd dla każdej brakującej treści, etykiety wyboru, nazwy wyświetlanej i nadpisanego tekstu w języku angielskim.
- `validate` bez parametru sprawdza wyłącznie język domyślny, a dla pozostałych pokazuje procent kompletności jako informację.
- Brak opisu ilustracji w języku innym niż domyślny nie jest błędem.

ID: US-027
Tytuł: Zmiana języka domyślnego
Opis: Jako autor chcę zmienić język domyślny gry (np. z `pl` na `en`), aby prowadzić projekt w innym języku.
Kryteria akceptacji:
- Po zmianie konfiguracji `validate` sprawdza nowy język domyślny i zgłasza wszystkie braki, w tym brakujące opisy ilustracji.
- Tekst zastępczy w odtwarzaczu pochodzi z nowego języka domyślnego.

### 5.7. Ilustracje

ID: US-028
Tytuł: Ilustracja gotowa
Opis: Jako autor chcę umieścić ilustrację w dowolnym miejscu treści paragrafu znacznikiem Markdown, aby ilustracja pojawiła się w odtwarzaczu i w PDF.
Kryteria akceptacji:
- Znacznik `![opis](ścieżka)` przed tekstem, między akapitami lub pod tekstem jest renderowany w tym miejscu w odtwarzaczu i w PDF.
- Numer paragrafu jest zawsze nad ilustracją.
- Brak pliku pod niepustą ścieżką daje błąd.
- Ścieżka bezwzględna, ścieżka wychodząca poza katalog gry (np. `../../.ssh/id_rsa`), ścieżka z protokołem (`https:`, `javascript:`, `data:`) albo niedozwolone rozszerzenie dają błąd walidacji.

ID: US-029
Tytuł: Ilustracja planowana
Opis: Jako autor chcę zadeklarować ilustrację bez pliku, tylko z opisem, aby zaplanować ją dla ilustratora.
Kryteria akceptacji:
- Znacznik z pustą ścieżką daje ostrzeżenie, nie błąd.
- Raport walidacji podaje łączną liczbę ilustracji planowanych i listę paragrafów.
- Odtwarzacz debug pokazuje opis ilustracji w jej miejscu.
- Build PDF w trybie ścisłym kończy się błędem, jeśli istnieją ilustracje planowane.

ID: US-030
Tytuł: Błędy ilustracji
Opis: Jako autor chcę wykrywać niepoprawne użycie ilustracji, aby uniknąć niespójności między językami.
Kryteria akceptacji:
- Dwa znaczniki ilustracji w jednym bloku językowym dają błąd.
- Różne ścieżki ilustracji w blokach różnych języków dają błąd.
- Brak opisu w języku domyślnym daje błąd.
- Inne położenie znacznika w różnych językach nie jest błędem.

### 5.8. Treść i parser

ID: US-031
Tytuł: Niedozwolone elementy Markdown
Opis: Jako autor chcę dostać błąd, gdy użyję elementów Markdown spoza dozwolonego podzbioru, aby treść wyglądała tak samo w PDF i w odtwarzaczu.
Kryteria akceptacji:
- Link, nagłówek, lista i surowy HTML w treści dają błąd z linią i kolumną.
- Akapity, pogrubienie, kursywa, cytat i dialogi przechodzą walidację.
- Zapis „Uwaga:to” (dyrektywa tekstowa) daje błąd z sugestią dodania spacji lub użycia `\:`, a tekst nie znika z modelu po cichu.

ID: US-032
Tytuł: Błędy parsowania z lokalizacją
Opis: Jako autor chcę, żeby każdy błąd wskazywał plik, linię i kolumnę, aby szybko go poprawić.
Kryteria akceptacji:
- Niepoprawny frontmatter daje błąd z plikiem i linią.
- Parser zgłasza wszystkie błędy w plikach w jednym przebiegu.
- W trybie tekstowym CLI błąd ma format `plik:linia:kolumna: poziom kod komunikat`.

ID: US-033
Tytuł: Parsowanie z mapy plików
Opis: Jako twórca aplikacji platformy chcę wywołać parser z mapą `{ścieżka: tekst}` bez dostępu do dysku, aby używać go w Web Workerze Studia i w API.
Kryteria akceptacji:
- `parse` działa w środowisku bez Node API (test w środowisku przeglądarkowym lub workerze).
- Wynik dla tej samej mapy plików jest identyczny jak przy odczycie z dysku przez CLI.

### 5.9. Walidacja grafu i stanów

ID: US-034
Tytuł: Martwe odnośniki
Opis: Jako autor chcę wykrywać odwołania do nieistniejących paragrafów, aby gracz nigdy nie trafił donikąd.
Kryteria akceptacji:
- Każdy wybór, wyjście kości, `otherwise` i `onZero` wskazujące nieistniejący cel daje błąd ze ścieżką w modelu.

ID: US-035
Tytuł: Nieosiągalne paragrafy i zakończenia
Opis: Jako autor chcę wykrywać paragrafy i zakończenia, do których nie da się dojść ze startu, aby nie pisać martwej treści.
Kryteria akceptacji:
- Paragraf bez ścieżki w grafie od startu daje błąd.
- Zakończenie bez ścieżki od startu daje błąd.
- W trybie pełnym paragraf osiągalny w grafie, ale nieosiągalny w żadnym stanie gry, daje błąd.

ID: US-036
Tytuł: Ślepe zaułki
Opis: Jako autor chcę wykrywać paragrafy bez wyjścia, które nie są zakończeniem, aby gracz nie utknął.
Kryteria akceptacji:
- Paragraf bez wyjść, niebędący zakończeniem, daje błąd.
- Paragraf z wyłącznie warunkowymi wyjściami bez `otherwise` daje błąd w trybie szybkim.
- W trybie pełnym osiągalny stan, w którym w paragrafie żadne wyjście nie jest dostępne, daje błąd ze ścieżką świadka (wybory i wyniki rzutów od startu), odtworzoną w runtime.
- Problem znaleziony w uproszczonej analizie, którego ścieżki nie da się odtworzyć w runtime, jest ostrzeżeniem „możliwy problem, nie potwierdzony”, a nie błędem.
- Ścieżkę świadka można wczytać w odtwarzaczu debug i przejść krok po kroku.

ID: US-037
Tytuł: Pętle bez wyjścia
Opis: Jako autor chcę wykrywać grupy paragrafów, z których nie da się wyjść, aby gracz nie krążył w nieskończoność.
Kryteria akceptacji:
- Silnie spójna składowa bez krawędzi wychodzącej i bez zakończenia daje błąd z listą paragrafów.
- W trybie pełnym stan, z którego nie da się dojść do żadnego zakończenia ani game over, daje błąd ze ścieżką świadka odtworzoną w runtime. Bez potwierdzonej ścieżki jest ostrzeżeniem.

ID: US-038
Tytuł: Analiza niepełna
Opis: Jako autor chcę wiedzieć, kiedy analiza stanowa nie zmieściła się w limitach, aby nie ufać jej ślepo i nie dostawać fałszywych błędów.
Kryteria akceptacji:
- Przekroczenie limitu stanów, głębokości lub czasu daje ostrzeżenie „analiza niepełna” z listą niezbadanych paragrafów.
- Po przekroczeniu limitu nie są zgłaszane błędy stanowe oparte na niepełnych danych.
- Limity można nadpisać parametrem CLI i w konfiguracji gry.

ID: US-039
Tytuł: Zatwierdzanie ostrzeżeń w trybie ścisłym
Opis: Jako autor chcę jawnie zatwierdzić zamierzone ostrzeżenia przed eksportem do sprzedaży, aby celowy wyjątek nie blokował PDF na zawsze i nie znikał z raportu.
Kryteria akceptacji:
- W trybie ścisłym raport zawiera listę ostrzeżeń do zatwierdzenia.
- `build pdf --strict` bez zatwierdzenia ostrzeżeń kończy się niezerowym kodem i wypisuje listę ostrzeżeń.
- `build pdf --strict --accept-warnings` zatwierdza wszystkie ostrzeżenia z raportu, wypisuje ich listę i buduje PDF.
- Format treści nie ma wyciszeń reguł.

ID: US-040
Tytuł: Tryby i profile walidacji
Opis: Jako autor chcę wybierać tryb walidacji (szybki, pełny, ścisły), aby dopasować ją do sytuacji: pisania, publikacji, druku.
Kryteria akceptacji:
- `--mode fast` uruchamia wyłącznie reguły statyczne.
- `--mode full` dodaje analizę stanową.
- `--strict` zwraca kod błędu przy błędach, ilustracjach planowanych i niezatwierdzonych ostrzeżeniach (`--accept-warnings` je zatwierdza).
- Domyślnym trybem `validate` w CLI jest tryb pełny.

ID: US-041
Tytuł: Raport walidacji jako kontrakt
Opis: Jako twórca aplikacji platformy chcę otrzymać raport walidacji zgodny z wersjonowanym schematem, z ID bytu i ścieżką w modelu, aby wyróżniać błędy w Studiu i w CI bez znajomości plików.
Kryteria akceptacji:
- Każdy element raportu zawiera kod, poziom, ID bytu, ścieżkę w modelu, komunikat i opcjonalnie język oraz lokalizację w pliku.
- Raport z modelu niepochodzącego z plików (np. z bazy) jest poprawny bez lokalizacji plikowych.
- Raport przechodzi walidację własnym schematem zod.

ID: US-042
Tytuł: Wydajność walidacji na żywo
Opis: Jako twórca Studia chcę, żeby szybka walidacja gry z 500 paragrafami trwała mniej niż 500 ms, aby działała na żywo w edytorze.
Kryteria akceptacji:
- Test wydajnościowy na wygenerowanej grze z 500 paragrafami w trybie szybkim kończy się w mniej niż 500 ms na referencyjnym sprzęcie.
- Walidator działa w Web Workerze bez Node API.

ID: US-043
Tytuł: Walidacja przyrostowa (should have)
Opis: Jako twórca Studia chcę walidować tylko zmieniony paragraf i jego otoczenie, aby skrócić czas odpowiedzi przy edycji.
Kryteria akceptacji:
- Wynik walidacji przyrostowej po zmianie jednego paragrafu jest identyczny z wynikiem pełnej walidacji szybkiej.

### 5.10. Runtime

ID: US-044
Tytuł: Nowa gra z losowaniem statystyk
Opis: Jako gracz (autor testujący grę) chcę rozpocząć grę z wylosowanymi statystykami startowymi, aby grać zgodnie z zasadami.
Kryteria akceptacji:
- Nowa gra wyznacza statystyki z formuł i wchodzi do paragrafu startowego z wykonaniem jego efektów.
- Nowa gra z tym samym ziarnem daje identyczne statystyki startowe.
- Zdarzenie „start gry” jest emitowane z ziarnem.

ID: US-045
Tytuł: Wybór opcji
Opis: Jako gracz chcę wybrać dostępną opcję i przejść do kolejnego paragrafu, aby rozgrywka postępowała.
Kryteria akceptacji:
- Wybór dostępnej opcji przenosi do paragrafu docelowego i wykonuje jego efekty.
- Wybór niedostępnej opcji poza trybem debug jest odrzucany błędem, a stan pozostaje bez zmian.
- Zdarzenie „wejście do paragrafu” jest emitowane z ID paragrafu.

ID: US-046
Tytuł: Deterministyczne rzuty
Opis: Jako gracz chcę, żeby wynik rzutu był ustalony przez stan gry, aby przeładowanie nie dawało ponownego rzutu.
Kryteria akceptacji:
- Wczytanie zapisu sprzed rzutu i wykonanie rzutu daje ten sam wynik co pierwotnie.
- Ta sama sekwencja wyborów z tym samym ziarnem daje identyczną rozgrywkę.

ID: US-047
Tytuł: Model widoku
Opis: Jako twórca odtwarzacza chcę otrzymać dla stanu i języka gotową strukturę do wyświetlenia, aby nie powielać logiki prezentacji w React, Angularze i odtwarzaczu debug.
Kryteria akceptacji:
- Model widoku zawiera treść z miejscem ilustracji, teksty efektów, wybory z etykietą, tekstem warunku i dostępnością, dane rzutu oraz informację o zakończeniu lub game over.
- Brakujący tekst w wybranym języku jest zastąpiony tekstem z języka domyślnego i oznaczony jako brakujący.
- Zmiana języka nie zmienia stanu gry.

ID: US-048
Tytuł: Zdarzenia runtime
Opis: Jako twórca strony chcę subskrybować zdarzenia rozgrywki, aby mierzyć odsetek graczy kończących mini grę.
Kryteria akceptacji:
- Runtime emituje zdarzenia: start, wejście do paragrafu, rzut, zakończenie (z typem), game over.
- Subskrypcja i jej anulowanie nie wymagają żadnej zależności od biblioteki analitycznej.

ID: US-049
Tytuł: Zapis i wczytanie gry
Opis: Jako gracz chcę zapisać stan gry jako JSON i później go wczytać, aby kontynuować rozgrywkę.
Kryteria akceptacji:
- Zapis zawiera wersję formatu stanu i `structureHash` paczki gry.
- Wczytanie poprawnego zapisu i kontynuacja dają identyczny przebieg jak gra bez przerwy (test property-based).
- Zapis nie zawiera informacji o języku.

ID: US-050
Tytuł: Odrzucenie niezgodnego lub uszkodzonego zapisu
Opis: Jako gracz chcę dostać jasny komunikat, gdy zapis pochodzi z innej wersji gry lub jest uszkodzony, a jako twórca platformy chcę, żeby niezaufane dane nie mogły doprowadzić runtime do niepoprawnego stanu.
Kryteria akceptacji:
- Zapis z innym `structureHash` jest odrzucany z komunikatem o niezgodnej wersji gry.
- Zapis z paczki, w której zmieniły się wyłącznie teksty, wczytuje się poprawnie.
- Zapis z inną wersją formatu jest odrzucany bez próby migracji.
- Zapis niezgodny ze schematem (brakujące pola, złe typy, nieistniejące ID paragrafu lub przedmiotu) jest odrzucany w całości, bez częściowego wczytania.
- Żadne pole zapisu nie jest wykonywane jako kod.

ID: US-051
Tytuł: Stan z częściowej specyfikacji
Opis: Jako autor (w odtwarzaczu debug lub w Studiu) chcę rozpocząć grę od dowolnego paragrafu z ręcznie ustawionym stanem, aby testować konkretne sytuacje.
Kryteria akceptacji:
- Stan utworzony z paragrafu, słów kodowych, przedmiotów i statystyk jest poprawnym stanem runtime.
- Brakujące pola są uzupełniane wartościami startowymi.
- Specyfikacja z nieistniejącym ID lub wartością spoza zakresu statystyki daje błąd walidacji.

### 5.11. Symulator

ID: US-052
Tytuł: Symulacja rozgrywek
Opis: Jako autor chcę uruchomić `simulate --runs N`, aby zobaczyć, jak gra zachowuje się w tysiącach rozgrywek, i ją zbalansować.
Kryteria akceptacji:
- Raport zawiera paragrafy nigdy nieosiągnięte, rozkład zakończeń, częstość game over z paragrafami, najczęstsze ścieżki, rozkład długości gry, rozkład rzutów i prawdopodobieństwa wyjść oraz ścieżki ze spadkiem statystyk do zera.
- 10 000 przebiegów gry demonstracyjnej kończy się w mniej niż 30 s.
- `--format json` zwraca raport zgodny ze schematem.

ID: US-053
Tytuł: Powtarzalna symulacja
Opis: Jako autor chcę powtórzyć symulację z tym samym ziarnem, aby porównać wyniki przed i po zmianie.
Kryteria akceptacji:
- Dwie symulacje z tym samym ziarnem bazowym i tą samą treścią dają identyczny raport.

ID: US-054
Tytuł: Wykrycie możliwej nieskończonej pętli w symulacji
Opis: Jako autor chcę wiedzieć, gdy losowy gracz krąży bez końca, aby znaleźć problemy, których nie wykryła analiza statyczna.
Kryteria akceptacji:
- Rozgrywka przekraczająca limit kroków jest przerwana i raportowana z ostatnimi odwiedzonymi paragrafami.

### 5.12. Eksport paczki gry

ID: US-055
Tytuł: Budowa paczki gry
Opis: Jako autor chcę zbudować paczkę gry JSON, aby odtwarzacz na stronie i w aplikacji desktop mógł ją uruchomić.
Kryteria akceptacji:
- `build bundle` tworzy paczkę zgodną ze schematem, z rozwiązanymi bibliotekami, kompletnymi językami, listą zasobów oraz skrótami `contentHash` i `structureHash`.
- Pliki ilustracji są kopiowane obok paczki.
- Błąd walidacji w trybie pełnym przerywa build z kodem błędu.

ID: US-056
Tytuł: Paczka a kompletność języków
Opis: Jako autor chcę, żeby paczka zawierała tylko kompletne języki albo wybrany język, aby gracz nie trafiał na luki.
Kryteria akceptacji:
- Język niekompletny inny niż domyślny jest pomijany z informacją w raporcie.
- Niekompletny język domyślny przerywa build.
- `build bundle --lang en` tworzy paczkę wyłącznie z językiem angielskim i wymaga jego kompletności.

### 5.13. Eksport PDF

ID: US-057
Tytuł: Budowa PDF
Opis: Jako autor chcę zbudować cyfrowy PDF gry w wybranym języku, aby wydać go na DriveThruRPG.
Kryteria akceptacji:
- `build pdf --lang pl` tworzy PDF z tytułem, wstępem, zasadami, kartą postaci i ponumerowanymi paragrafami.
- PDF ma osadzone fonty, zakładki, metadane i klikalne odnośniki do numerów paragrafów.
- Build gry demonstracyjnej w jednym języku trwa mniej niż 10 s.

ID: US-058
Tytuł: Tasowanie i przypinanie numerów
Opis: Jako autor chcę, żeby paragrafy były deterministycznie tasowane, start miał numer 1, a wybrane paragrafy miały przypięte numery.
Kryteria akceptacji:
- Paragraf startowy zawsze ma numer 1.
- Paragraf z przypiętym numerem ma ten numer.
- Dwa przypięcia tego samego numeru albo przypięcie numeru 1 do innego paragrafu niż startowy dają błąd.
- Build z tym samym ziarnem i tą samą treścią daje identyczną numerację.

ID: US-059
Tytuł: Stabilna numeracja po poprawkach
Opis: Jako autor chcę, żeby dodanie lub usunięcie paragrafu nie przenumerowało całej książki, aby nie psuć korekty i notatek testerów.
Kryteria akceptacji:
- Po dodaniu paragrafu istniejące paragrafy zachowują numery zapisane w pliku blokady.
- Po usunięciu paragrafu pozostałe zachowują numery.
- Plik blokady jest oparty na ID i wspólny dla wszystkich języków: ten sam paragraf ma ten sam numer w PDF polskim i angielskim.

ID: US-060
Tytuł: Karta postaci i zasady
Opis: Jako autor chcę, żeby karta postaci i podstawowe zasady były generowane z konfiguracji i modułów, aby zawsze zgadzały się z mechaniką.
Kryteria akceptacji:
- Karta zawiera wszystkie statystyki z instrukcją rzutu startowego, miejsce na inwentarz i pola na słowa kodowe.
- Sekcja zasad zawiera opis każdego zadeklarowanego modułu w języku PDF.
- Zmiana definicji statystyki zmienia kartę bez ręcznej edycji.

ID: US-061
Tytuł: Mechanika niemożliwa do wydrukowania
Opis: Jako autor chcę dostać błąd przy buildzie PDF, gdy użyję elementu mechaniki bez reprezentacji w druku, aby wersja drukowana i cyfrowa się nie rozjechały.
Kryteria akceptacji:
- Element mechaniki bez reprezentacji w druku daje błąd buildu PDF ze wskazaniem paragrafu.
- Słowo kodowe bez nazwy wyświetlanej w języku PDF daje błąd.

ID: US-062
Tytuł: PDF do sprzedaży w trybie ścisłym
Opis: Jako autor chcę zbudować PDF do sprzedaży tylko wtedy, gdy gra nie ma błędów ani ilustracji planowanych, a każde ostrzeżenie świadomie zatwierdziłem, aby nie wydać gry z brakami.
Kryteria akceptacji:
- `build pdf --strict` kończy się błędem przy błędach, ilustracjach planowanych i niezatwierdzonych ostrzeżeniach.
- `build pdf --strict --accept-warnings` buduje PDF mimo ostrzeżeń i wypisuje listę zatwierdzonych ostrzeżeń.
- Ilustracje planowane blokują build także z `--accept-warnings`.

ID: US-063
Tytuł: Typografia języka
Opis: Jako autor chcę poprawnego składu polskiego tekstu, aby PDF wyglądał profesjonalnie.
Kryteria akceptacji:
- W PDF polskim nie ma jednoliterowych wyrazów na końcu wiersza.
- Cudzysłowy są zgodne z konwencją języka PDF.
- Dzielenie wyrazów jest włączone dla języka PDF.

### 5.14. Serializer i narzędzia treści

ID: US-064
Tytuł: Serializacja modelu do plików
Opis: Jako twórca API chcę zapisać model gry z bazy do plików w formacie silnika, aby opublikować go w repo `content`.
Kryteria akceptacji:
- `serialize(model)` zwraca mapę plików w formacie kanonicznym.
- `parse(serialize(m))` daje model równoważny `m` (test property-based na losowo generowanych modelach).
- Elementy biblioteczne pozostają w bibliotece, a nadpisania w konfiguracji gry.

ID: US-065
Tytuł: Porównanie wersji gry
Opis: Jako twórca Studia chcę porównać dwa modele gry per byt, aby pokazać autorowi różnice przy konflikcie publikacji.
Kryteria akceptacji:
- `diff` zwraca listę bytów dodanych, usuniętych i zmienionych według ID, ze zmienionymi polami i językami.
- Zmiany w bibliotece są oznaczone inaczej niż zmiany w grze.
- `diff(m, m)` zwraca pustą listę.
- Zmiana nazwy pliku bez zmiany treści nie jest różnicą.

ID: US-066
Tytuł: Kanoniczne formatowanie
Opis: Jako autor chcę uruchomić `format`, aby ujednolicić pliki i uzupełnić brakujące ID.
Kryteria akceptacji:
- Po `format` pliki są identyczne z wynikiem `serialize(parse(pliki))`.
- Paragraf bez ID dostaje ID wygenerowane z nazwy pliku. Konflikt z istniejącym ID daje błąd zamiast nadpisania.
- Drugie uruchomienie `format` nie zmienia żadnego pliku.

ID: US-067
Tytuł: Zmiana identyfikatora
Opis: Jako autor chcę zmienić ID paragrafu lub innego bytu poleceniem `rename`, aby nie poprawiać ręcznie wszystkich odwołań.
Kryteria akceptacji:
- `rename stare-id nowe-id` aktualizuje ID, wszystkie odwołania w wyborach, warunkach, efektach, `onZero` i plik blokady.
- Numer paragrafu w PDF po zmianie ID pozostaje taki sam.
- Zmiana na ID już istniejące daje błąd bez żadnych zmian w plikach.

ID: US-068
Tytuł: Eksport grafu (should have)
Opis: Jako autor chcę wyeksportować graf gry do DOT lub Mermaid, aby zobaczyć strukturę gry.
Kryteria akceptacji:
- `graph` tworzy plik DOT lub Mermaid z paragrafami jako węzłami i wyborami jako krawędziami.
- Paragrafy z błędami i zakończenia są wyróżnione.

### 5.15. Odtwarzacz debug

ID: US-069
Tytuł: Podgląd gry na żywo
Opis: Jako autor chcę uruchomić `dev` i grać w przeglądarce w grę, którą właśnie piszę, aby od razu widzieć efekty zmian.
Kryteria akceptacji:
- `dev` uruchamia lokalny serwer nasłuchujący wyłącznie na `127.0.0.1` i wypisuje adres odtwarzacza.
- Żądanie pliku spoza katalogu gry (np. `/../../etc/passwd`) jest odrzucane.
- Zapis zmienionego pliku odświeża odtwarzacz z nową treścią w ciągu kilku sekund.
- Błędy walidacji szybkiej są widoczne w odtwarzaczu.

ID: US-070
Tytuł: Panel stanu i jego edycja
Opis: Jako autor chcę widzieć i ręcznie zmieniać statystyki, przedmioty i słowa kodowe, aby testować różne sytuacje bez przechodzenia całej gry.
Kryteria akceptacji:
- Panel pokazuje statystyki, inwentarz z ilościami, słowa kodowe, historię ścieżki i ziarno.
- Ręczna zmiana wartości aktualizuje dostępność wyborów w bieżącym paragrafie.
- Wartość spoza zakresu statystyki jest odrzucana z komunikatem.

ID: US-071
Tytuł: Skok do paragrafu
Opis: Jako autor chcę przejść do dowolnego paragrafu po ID lub wyszukiwaniu, aby szybko sprawdzić konkretny fragment.
Kryteria akceptacji:
- Skok do istniejącego ID wyświetla paragraf i wykonuje jego efekty.
- Wyszukiwanie po fragmencie ID zwraca listę pasujących paragrafów.

ID: US-072
Tytuł: Wybory niedostępne
Opis: Jako autor chcę widzieć wybory z niespełnionym warunkiem jako wyróżnione z treścią warunku i móc je wymusić, aby testować wszystkie gałęzie.
Kryteria akceptacji:
- Wybór z niespełnionym warunkiem jest wizualnie odróżniony i pokazuje tekst warunku.
- Po włączeniu przełącznika debug taki wybór można wykonać.

ID: US-073
Tytuł: Przełączanie języka
Opis: Jako autor chcę przełączać język w odtwarzaczu, aby sprawdzać tłumaczenia w kontekście gry.
Kryteria akceptacji:
- Zmiana języka ponownie renderuje bieżący paragraf bez zmiany stanu.
- Brakujący tekst jest oznaczony „[brak tłumaczenia XX]” i pokazany w języku domyślnym.

ID: US-074
Tytuł: Ilustracje w odtwarzaczu
Opis: Jako autor chcę widzieć ilustracje gotowe i opisy ilustracji planowanych w odtwarzaczu, aby ocenić układ paragrafu.
Kryteria akceptacji:
- Ilustracja gotowa jest wyświetlana w miejscu znacznika.
- Ilustracja planowana jest wyświetlana jako wyróżniony opis w miejscu znacznika.

ID: US-075
Tytuł: Ziarno i nowa gra
Opis: Jako autor chcę ustawić ziarno i ponowić rzut statystyk startowych, aby odtwarzać konkretne rozgrywki.
Kryteria akceptacji:
- Ekran nowej gry pokazuje wylosowane statystyki i ziarno.
- Ponowny rzut zmienia ziarno i statystyki.
- Ręczne ustawienie ziarna daje powtarzalne statystyki i rzuty.

ID: US-076
Tytuł: Autozapis i zapisy ręczne w odtwarzaczu
Opis: Jako autor chcę, żeby postęp zapisywał się automatycznie w przeglądarce i żebym mógł eksportować oraz importować zapis JSON, aby nie tracić stanu przy odświeżaniu.
Kryteria akceptacji:
- Po odświeżeniu strony odtwarzacz wraca do ostatniego stanu.
- Eksport zapisuje plik JSON zgodny ze schematem stanu.
- Import niepoprawnego pliku pokazuje komunikat błędu i nie zmienia bieżącego stanu.

ID: US-077
Tytuł: Stan po przebudowie treści
Opis: Jako autor chcę, żeby odtwarzacz poradził sobie z sytuacją, gdy po zmianie treści bieżący paragraf zniknął lub stan jest niezgodny.
Kryteria akceptacji:
- Jeśli bieżący paragraf nie istnieje, odtwarzacz pokazuje komunikat i proponuje restart lub skok do innego paragrafu.
- Jeśli stan jest zgodny z nową treścią, rozgrywka trwa dalej bez przerwy.

ID: US-078
Tytuł: Zakończenie i game over w odtwarzaczu
Opis: Jako autor chcę widzieć ekran zakończenia z jego typem i ekran game over, aby sprawdzić finał każdej ścieżki.
Kryteria akceptacji:
- Wejście do zakończenia pokazuje ekran z typem zakończenia i opcją nowej gry.
- Spadek statystyki z `onZero: game over` pokazuje ekran game over z jedyną opcją nowej gry.

### 5.16. CLI i CI

ID: US-079
Tytuł: Wyjście maszynowe
Opis: Jako twórca CI i integracji chcę uruchamiać polecenia z `--format json`, aby przetwarzać wyniki automatycznie.
Kryteria akceptacji:
- `validate`, `simulate`, `build bundle` i `build pdf` z `--format json` wypisują wyłącznie JSON zgodny ze schematem.
- Komunikaty diagnostyczne trafiają na stderr, nie psują JSON na stdout.

ID: US-080
Tytuł: Kody wyjścia
Opis: Jako twórca CI chcę rozróżnialnych kodów wyjścia, aby blokować merge tylko przy faktycznych błędach.
Kryteria akceptacji:
- Sukces zwraca 0.
- Błędy walidacji, błędy wejścia (np. brak katalogu) i błędy wewnętrzne zwracają różne niezerowe kody, opisane w dokumentacji.
- Same ostrzeżenia bez `--strict` zwracają 0. W trybie ścisłym niezatwierdzone ostrzeżenia zwracają kod niezerowy.

ID: US-081
Tytuł: Walidacja w CI repo treści
Opis: Jako autor chcę, żeby CI repo `content` uruchamiało `validate` z przypiętej wersji `platform` dla wszystkich gier, aby błąd blokował merge.
Kryteria akceptacji:
- CI `content` pobiera `world.mjs` z GitHub Release przypiętego tagu `platform`, weryfikuje sumę kontrolną i waliduje wszystkie gry w korzeniu repo w trybie pełnym.
- Niezgodna suma kontrolna przerywa CI przed uruchomieniem CLI.
- Błąd w dowolnej grze daje niezerowy kod wyjścia i raport wskazujący grę i plik.
- CLI nie wymaga instalacji z npm ani `pnpm install` monorepo, a `validate` działa bez Playwright i Chromium.

### 5.17. Architektura i jakość

ID: US-082
Tytuł: Granice modułów
Opis: Jako twórca platformy chcę, żeby niedozwolone importy były wykrywane automatycznie, aby przeglądarka gracza nie ładowała kodu walidatora ani PDF.
Kryteria akceptacji:
- Import `engine/compiler` lub `engine/export` w `packages/player` kończy lint błędem.
- Import DOM lub Node API w `engine/runtime` kończy lint lub build błędem.
- Silnik nie importuje żadnego pakietu z repo.

ID: US-083
Tytuł: Metadane pól dla formularzy
Opis: Jako twórca Studia chcę pobrać JSON Schema i metadane pól warunków i efektów każdego modułu, aby generować formularze bez kodu UI w silniku.
Kryteria akceptacji:
- Każdy moduł eksportuje JSON Schema swoich warunków, efektów i konfiguracji.
- Metadane zawierają etykiety, typy pól i informację, do jakiego rodzaju bytu (statystyka, przedmiot, słowo kodowe, paragraf) odwołuje się pole.

ID: US-084
Tytuł: Zestaw przypadków testowych walidatora
Opis: Jako autor chcę mieć zestaw przypadków z celowymi błędami, aby mieć pewność, że walidator wykrywa każdy typ błędu.
Kryteria akceptacji:
- Każdy kod reguły walidacji ma co najmniej jeden przypadek z oczekiwanym raportem.
- Test porównuje faktyczny raport z oczekiwanym dla każdego przypadku.
- Gra demonstracyjna daje raport bez błędów i ostrzeżeń poza zamierzonymi (ilustracje planowane).

ID: US-085
Tytuł: Gra demonstracyjna
Opis: Jako autor chcę mieć w publicznym repo grę demonstracyjną pokazującą wszystkie możliwości formatu, aby służyła jako test regresji i dokumentacja.
Kryteria akceptacji:
- Gra ma co najmniej 50 paragrafów, używa wszystkich modułów, obu wariantów kości, co najmniej dwóch typów zakończeń, game over, ilustracji gotowych i planowanych, dwóch języków i małej biblioteki.
- Gra przechodzi walidację pełną i buduje się do paczki i PDF.
- Repo `platform` nie zawiera treści gier sprzedażowych.

ID: US-086
Tytuł: Dokumentacja formatu
Opis: Jako autor chcę mieć dokumentację formatu z przykładami, aby pisać grę bez zaglądania do kodu silnika.
Kryteria akceptacji:
- README pakietu opisuje strukturę projektu, paragrafu, konfiguracji, bibliotek, wszystkie warunki i efekty modułów oraz polecenia CLI, z odwołaniami do gry demonstracyjnej.
- Każda wersja formatu ma notatkę o zmianach.

ID: US-087
Tytuł: Bezpieczny dostęp do plików przy buildzie
Opis: Jako autor chcę, żeby CLI nigdy nie czytało ani nie kopiowało plików spoza katalogu gry i bibliotek, aby treść gry (także pochodząca od agenta AI lub z importu) nie mogła wyciągnąć prywatnych plików do paczki.
Kryteria akceptacji:
- `build bundle` z ilustracją wskazującą plik poza katalogiem gry kończy się błędem, nawet przy wyłączonej walidacji danej reguły.
- Dowiązanie symboliczne wskazujące poza katalog gry jest odrzucane.
- Paczka zawiera wyłącznie zasoby z katalogu gry i bibliotek.

ID: US-088
Tytuł: Izolowany build PDF
Opis: Jako autor chcę, żeby build PDF nie pobierał niczego z sieci, aby był bezpieczny i powtarzalny.
Kryteria akceptacji:
- Treść odwołująca się do zasobu sieciowego nie powoduje żadnego żądania sieciowego podczas buildu (test z przechwyceniem żądań).
- Build PDF działa bez dostępu do sieci.
- Dwa buildy tej samej treści dają identyczny HTML przed konwersją.

ID: US-089
Tytuł: Ścisłe schematy danych wejściowych
Opis: Jako twórca platformy chcę, żeby zapisy gry, paczki i stan z częściowej specyfikacji z nieznanymi polami były odrzucane, aby nie wprowadzać do runtime niekontrolowanych danych.
Kryteria akceptacji:
- Zapis gry z dodatkowym kluczem (np. `__proto__` albo `hack`) jest odrzucany w całości.
- Plik przekraczający limit rozmiaru jest odrzucany przed parsowaniem, z komunikatem o limicie.

ID: US-090
Tytuł: CLI bez Playwright dla poleceń innych niż PDF
Opis: Jako autor chcę uruchamiać walidację, symulację i build paczki bez instalowania przeglądarki, aby CI i praca lokalna były szybkie.
Kryteria akceptacji:
- `validate`, `simulate`, `build bundle`, `format`, `rename` i `dev` działają w środowisku bez Playwright.
- `build pdf` bez Playwright kończy się błędem z instrukcją instalacji i niezerowym kodem wyjścia.

ID: US-091
Tytuł: Lekki runtime w przeglądarce gracza
Opis: Jako twórca strony chcę, żeby `engine/runtime` był mały, aby odtwarzacz nie pogarszał wyników Lighthouse.
Kryteria akceptacji:
- Bundle `engine/runtime` nie zawiera parsera Markdown, parsera YAML, walidatora, eksportu ani schematu formatu treści (test analizy bundla).
- Rozmiar runtime po minifikacji i gzip jest raportowany w CI.
- Odtwarzacz renderuje paczkę bez parsowania Markdown.

ID: US-092
Tytuł: Stabilny generator liczb losowych
Opis: Jako autor chcę, żeby to samo ziarno zawsze dawało tę samą sekwencję rzutów, także po aktualizacji zależności, aby zapisy, testy i raporty symulacji pozostały ważne.
Kryteria akceptacji:
- Test z zamrożonymi wektorami (znane ziarno → znana sekwencja liczb) przechodzi.
- Losowanie liczb z zakresu nie ma obciążenia (test rozkładu na dużej próbie).
- Tasowanie PDF i rzuty w runtime używają tego samego generatora.

## 6. Metryki sukcesu

### 6.1. Jakość walidacji

- M-001: Walidator wykrywa 100% przypadków z zestawu testowego (co najmniej jeden przypadek na każdy kod reguły, w praktyce 30–40 przypadków). Pomiar: automatyczny test porównujący raporty z oczekiwanymi.
- M-002: Zero fałszywych alarmów na grze demonstracyjnej (poza zamierzonymi ostrzeżeniami o ilustracjach planowanych). Pomiar: test na grze demonstracyjnej.

### 6.2. Wydajność

- M-003: Walidacja i build jednego formatu w jednym języku dla gry demonstracyjnej (50+ paragrafów) poniżej 10 s. Pomiar: test wydajnościowy w CI.
- M-004: Walidacja szybka gry z 500 paragrafami poniżej 500 ms. Pomiar: benchmark na wygenerowanej grze.
- M-005: `simulate` z 10 000 przebiegów gry demonstracyjnej poniżej 30 s. Pomiar: benchmark.

### 6.3. Jakość kodu

- M-006: Pokrycie testami rdzenia (parser, serializer, walidator, runtime) co najmniej 90%. Pomiar: raport pokrycia w CI.
- M-007: Testy property-based przechodzą: round-trip zapisu stanu z identyczną kontynuacją, `parse(serialize(m)) = m`, poprawność tasowania i blokady numeracji, poprawność odnośników w HTML przed PDF.
- M-008: Testy snapshot HTML dla gry demonstracyjnej w obu językach przechodzą. PDF jest sprawdzony ręcznie przy kamieniu 3.

### 6.4. Wartość dla autora i platformy

- M-009 (pośrednia): od ukończenia kamienia 2b gra sprzedażowa jest pisana w docelowym formacie, a jej kolejne części przechodzą walidację i budują się bez ręcznych poprawek.
- M-010 (końcowa): pierwsza gra przeznaczona do sprzedaży jest w całości napisana w tym formacie i zbudowana silnikiem do PDF i paczki gry.
- M-011: `packages/player` (MVP 2) i Studio (MVP 3) korzystają wyłącznie z publicznego API silnika i kontraktów, bez własnych kopii logiki gry. Pomiar: przegląd kodu i reguły granic modułów.
- M-012: PDF z silnika przechodzi publikację na DriveThruRPG jako produkt cyfrowy bez ręcznych poprawek.

### 6.5. Lekkość, wiarygodność i bezpieczeństwo

- M-013: Rozmiar `engine/runtime` po minifikacji i gzip mieści się w progu ustalonym po kamieniu 1 i nie rośnie bez uzasadnienia. Pomiar: raport w CI.
- M-014: Każdy błąd stanowy w raporcie ma ścieżkę świadka odtwarzalną w runtime. Pomiar: automatyczny test na zestawie przypadków i grze demonstracyjnej.
- M-015: Walidacja w CI repo `content` trwa poniżej 60 s od startu zadania, dzięki dystrybucji CLI jako jednego pliku. Pomiar: czas zadania CI.
- M-016: Zero znanych podatności wysokiego i krytycznego poziomu w zależnościach silnika i CLI w chwili wydania tagu. Pomiar: audyt zależności w CI.

Benchmarki wydajności (M-003…M-005) działają w CI jako osobne zadanie: blokują dopiero przy przekroczeniu progu z zapasem (2× wartość docelowa), a wartości docelowe są raportowane jako trend, żeby szum współdzielonych runnerów nie blokował pracy.

## Rejestr zmian

- 14 grudnia 2026: naniesiono pozycje z `.ai/init/przeglad-prd-zmiany.md`: A1, A2, A4, A5, A6, A8 (ZS-01 do ZS-06, ZST-01 do ZST-11, sekcja 1.7), A10, A11, A12, A13, A7, B7, B8, B10, C1, C4, C5.
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
