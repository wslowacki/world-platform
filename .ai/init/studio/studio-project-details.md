> Podsumowanie sesji planowania PRD (dokument źródłowy). Nadrzędne są `studio-prd.md` i `studio-tech-stack.md`. Decyzje zmienione lub rozstrzygnięte 14 grudnia 2026 (`.ai/init/przeglad-prd-zmiany.md`):
> - zmiany ZST-01 do ZST-11 są naniesione w PRD silnika (A8); metadane Studia leżą w przestrzeni nazw `studio` we frontmatter i są zachowywane przez `serialize` i `format` (punkt 5 otwartych kwestii rozstrzygnięty),
> - `simulate` w „Opublikuj” daje wyłącznie ostrzeżenia; publikację blokują błędy walidatora (A5),
> - ostrzeżenie o resecie zapisów graczy porównuje `structureHash`, więc poprawki samych tekstów go nie wywołują (A6),
> - push do `main` w `content` wysyła `repository_dispatch` przez GitHub App zamiast deploy hooka (A3),
> - stan domenowy w NgRx Signal Store, RxJS w autozapisie, walidacji i SSE, Signal Forms, `HttpClient` z interceptorami zamiast `openapi-fetch` (B1, B2, B3),
> - linter: ESLint w całym monorepo (A7),
> - nagranie Studia w README obowiązkowe, tryb demo po MVP (B4),
> - szablon PDF dostaje motyw z `packages/tokens` jako parametr eksportu (A4).

<conversation_summary>

<decisions>

**Użytkownik, uruchamianie i architektura**
1. Studio ma jednego użytkownika: autora. Działa wyłącznie lokalnie (docker-compose) i w najbliższym czasie nie przewiduje się innego wdrożenia.
2. Podział Angular (`apps/studio`) + NestJS (`apps/api`) zostaje. Kolejka zadań działa w PostgreSQL (pg-boss) zamiast Redis. Uwierzytelnianie siedzi za interfejsem modułu `auth`: w MVP działa tryb `local`, a `oidc` istnieje jako szkielet „gotowy do włączenia”.
3. Czas i harmonogram są nieistotne. Termin 22 lutego znika z dokumentów. Kamienie S1–S3 są opisane wyłącznie zakresem, warunkiem wejścia (wymagany kamień silnika, zmiany ZST) i kryterium wyjścia. Studio wymaga kamienia 3 silnika. Elementy niezależne od silnika mogą powstawać wcześniej, na atrapach kontraktów.
4. Kontrakty: pakiet `packages/studio-contracts` (zgodnie z konwencją `packages/*`) zawiera wyłącznie DTO API Studia i importuje schematy silnika zamiast je kopiować. Schematy zod generują OpenAPI i klienta dla Angulara. API nie ma numeru wersji. CI sprawdza, czy wygenerowany OpenAPI jest aktualny.
5. Model danych jest mieszany: osobny wiersz dla każdego paragrafu (rewizja, struktura w JSONB, teksty językowe w JSONB, numer przypięty, metadane Studia) oraz osobno konfiguracja gry, strony poza numeracją i plik blokady numeracji. Migawka to skompresowany wynik `serialize` całego projektu.
6. Każdy projekt ma zapisaną wersję formatu. Studio działające z nowszym silnikiem blokuje edycję projektu w starym formacie i proponuje ścieżkę migracji. Stare migawki zostają tylko do odczytu.
7. Dane Studia (wolumen bazy, ilustracje, kopie zapasowe, wyniki eksportów) leżą poza monorepo, a ich ścieżki są w `.env` dodanym do `.gitignore`. `AGENTS.md` zakazuje dostępu do tych miejsc. Rozwój, testy i onboarding używają wyłącznie gry demonstracyjnej. Zmiany treści spoza Studia wykonuje wyłącznie autor, nigdy agent AI.
8. Kopie zapasowe: automatyczny `pg_dump` przy starcie i co N godzin do katalogu poza wolumenem, rotacja 7 dni, a push `content` jako druga kopia. Odtworzenie zajmuje poniżej 10 minut i jest opisane w `docs/`.
9. Bezpieczeństwo lokalne: usługi nasłuchują tylko na `127.0.0.1`, CORS jest restrykcyjny, losowy token powstaje przy pierwszym starcie. Wgrywane pliki są sprawdzane (typ MIME, rozmiar), a ścieżki normalizowane tak jak w adapterze CLI (FR-123).
10. Wspierane przeglądarki: Chrome i Firefox na komputerze (dwie ostatnie wersje), okno ≥ 1280 px. Bez Safari i bez urządzeń mobilnych.
11. Szczegóły technologiczne trafią do osobnego `.ai/init/studio/studio-tech-stack.md`.

**Synchronizacja z `content` i publikacja**
12. Źródłem prawdy podczas pracy jest baza Studia. Eksport zapisuje pliki przez `serialize` (razem z plikiem blokady numeracji) do lokalnej kopii `content` wskazanej w konfiguracji. Commit i push wykonuje autor. Przed nadpisaniem Studio sprawdza niezacommitowane zmiany i pokazuje `diff`.
13. Import uruchamia się ręcznie, z podglądem różnic na poziomie paragrafów i migawką przed nadpisaniem. Przed pierwszym importem trzeba wykonać `world format` na `content` i zacommitować wynik osobno. Wymaganie: import, a potem eksport bez edycji, nie zmienia żadnego pliku. Kanoniczny format plików jest akceptowany.
14. Import gry z błędami parsowania lub schematu jest zablokowany i pokazuje raport `plik:linia:kolumna`. Błędy logiki gry nie blokują importu. Częściowego importu nie ma.
15. Studio jest głównym, ale nie jedynym miejscem edycji. Przy starcie i przed eksportem porównuje `content` z ostatnim eksportem i proponuje import zewnętrznych zmian dla każdego paragrafu osobno („weź z plików” lub „zachowaj ze Studia”), z migawką.
16. Biblioteki współdzielone są w Studiu tylko do odczytu. Studio trzyma kopię rozwiązanych bibliotek, wykrywa ich zmiany w `content`, pokazuje skutki dla gry i pozwala odświeżyć kopię (z migawką). Eksport nigdy nie zapisuje plików bibliotek.
17. Na stronę gra trafia wyłącznie przez `content` i build `apps/web`. Paczka ze Studia służy tylko do pobrania i testów. Eksport na gałąź `main` wymaga ostrzeżenia (push do `main` wdraża produkcję). Pracę roboczą eksportuje się na gałąź, a merge oznacza publikację.
18. Akcja „Opublikuj” uruchamia te same sprawdzenia co build strony: pełna walidacja dla każdego języka, `simulate`, eksport paczki z ostrzeżeniem powyżej 150 KB po gzip, lista języków, w których gra zostanie opublikowana. Zestaw sprawdzeń jest jedną funkcją wspólną dla CLI, builda strony i workera Studia. Po sprawdzeniach powstaje migawka i następuje eksport do `content`.
19. Przy publikacji Studio porównuje skrót paczki z ostatnią opublikowaną i ostrzega, że zapisy graczy zostaną zresetowane, pokazując listę zmian.
20. Studio pokazuje wersję silnika i formatu. Ostrzega, gdy CI `content` ma przypięty inny tag CLI.

**Format treści i zależności od silnika (zmiany ZST)**
21. Nie ma rozdziałów. Gra to płaski katalog paragrafów. Z PRD silnika usunąć FR-005 i US-013, a podkatalogi w katalogu gry zgłaszać jako błąd walidacji.
22. Paragraf ma wymagany tytuł roboczy: jednojęzyczny, może się powtarzać (z ostrzeżeniem walidatora), zapisany we frontmatter jako `title`. Parser go zachowuje, a PDF, paczka i model widoku go pomijają. ID generuje się ze sluga tytułu przy tworzeniu, a późniejsza zmiana tytułu nie zmienia ID.
23. Status roboczy (`szkic` / `do korekty` / `gotowy`) i prywatna notatka to metadane Studia we frontmatter, ignorowane przez silnik.
24. Wyciszanie reguł walidacji usunąć z Studia i z silnika (FR-064). Tryb ścisły eksportu PDF blokuje tylko błędy i ilustracje planowane. Ostrzeżenia trafiają na listę kontrolną przed eksportem i autor zatwierdza je jednym kliknięciem.
25. `engine/runtime` dostaje API do wymuszenia wyniku rzutu w trybie debug.
26. Silnik eksportuje JSON Schema dla konfiguracji gry, a nie tylko dla pól mechanik. Formularze paragrafu i konfiguracji są generowane z metadanych silnika.
27. Konfiguracja obejmuje pola wydania (autor, wersja wydania, rok, prawa autorskie, okładka jako osobny plik) oraz pola wymagane przez PRD strony: `gameOver` (ZS-01) i `description`.
28. Każdy kod reguły walidacji ma opis i przykład poprawki w dokumentacji silnika, sprawdzane testem.
29. Walidacja przyrostowa (FR-066) staje się wymaganiem obowiązkowym tylko wtedy, gdy pomiar na 500 paragrafach przekroczy 500 ms.
30. PRD Studia będzie miał sekcję „Zależności od silnika” z identyfikatorami ZST-xx (uzasadnienie, wymagany kamień, skutek braku). Zmiany zostaną naniesione do `engine-prd.md` po zatwierdzeniu PRD Studia.

**Edytor paragrafu**
31. Formularz obsługuje pełny zakres mechanik: statystyki, przedmioty z ilością, słowa kodowe (zamiast „flag”), kości (tabela przedziałów i test statystyki), `otherwise`, zakończenia, efekty `onEnter`, nadpisywanie tekstów efektów i warunków.
32. Treść edytuje się w CodeMirror 6 z ograniczonym podzbiorem Markdown, błędami podkreślonymi w tekście, skrótami formatowania, wstawianiem ilustracji, licznikiem słów (bez progów ostrzeżeń) i natywnym sprawdzaniem pisowni przeglądarki (`lang` zależny od bloku językowego).
33. Wielojęzyczność: domyślnie edytuje się język domyślny. Jest tryb dwóch kolumn (język domyślny tylko do odczytu) i wskaźnik kompletności. Struktura gry istnieje raz. Globalny przełącznik „język podglądu” ustawia język fragmentów w grafie, testowej rozgrywki i podglądu druku.
34. Pole celu wyboru ma autouzupełnianie po ID, tytule i treści oraz akcję „utwórz szkic paragrafu”. Przedmiot, słowo kodowe, statystykę i zakończenie można utworzyć prosto z formularza, w dialogu.
35. Wybory można przestawiać przeciąganiem i skrótami klawiszowymi. Etykieta nowego wyboru jest pusta, z podpowiedzią z tytułu celu. Pusta etykieta to błąd walidacji.
36. Wbudowane szablony struktury: jednorazowy efekt (US-010), test statystyki, tabela rzutu, zakończenie.
37. Dostępne operacje: duplikowanie paragrafu (nowe ID, tytuł z dopiskiem „(kopia)”, bez przenoszenia odwołań) oraz podział w miejscu kursora (nowy paragraf przejmuje dalszą część tekstu i wszystkie wyjścia, oryginał dostaje `otherwise`, a efekty zostają w oryginale).
38. Usunięcie paragrafu z odwołaniami pokazuje dialog z trzema opcjami: anuluj, zostaw martwe odnośniki, przekieruj do innego paragrafu. Usunięty paragraf trafia do kosza do następnej migawki. Numer zwalnia się dopiero przy eksporcie.
39. Zmiana ID działa wyłącznie przez akcję „Zmień ID” (`rename` na serwerze, z podglądem odwołań).
40. Nagłówek edytora pokazuje numer z PDF (z pliku blokady albo informację „zostanie przydzielony”) i listę „Prowadzą tutaj”. Numer można przypiąć w ustawieniach zaawansowanych. Wyszukiwarka akceptuje numer z PDF.
41. Karta „Podgląd druku” renderuje przez API HTML z etapu pośredniego eksportu dla jednego paragrafu, bez podziału na strony.
42. Ilustracje: tylko formaty rastrowe, wynikające ze schematu silnika, z limitem rozmiaru i ostrzeżeniem o niskiej rozdzielczości. Wgrywanie z poziomu paragrafu, miniatura, opis, zbiorczy widok ilustracji planowanych z eksportem listy. Skrót pliku trafia do migawki. Funkcje związane z pochodzeniem grafik (np. AI) są niepotrzebne.
43. Strony poza numeracją edytuje się w zakładce „Strony” w ustawieniach gry, tym samym edytorem, w kolejności z FR-087.
44. Konfigurację gry (statystyki, przedmioty, słowa kodowe, zakończenia, języki, start, ziarno, pola wydania, `gameOver`, `description`) edytuje się w Studiu formularzem generowanym ze schematu.

**Autozapis, walidacja i problemy**
45. Autozapis: rewizja dla każdego paragrafu, blokada optymistyczna, kolejka niewysłanych zmian w IndexedDB, interfejs konfliktu z porównaniem wersji, stale widoczny status zapisu. Debounce: walidacja w Workerze ok. 300 ms, zapis 1–2 s oraz przy opuszczeniu paragrafu lub karty.
46. Serwer odrzuca tylko dane niezgodne z kontraktem. Wynik walidacji silnika przy autozapisie (tryb szybki) jest wyłącznie informacyjny i nigdy nie blokuje zapisu (FR-057). Błędy blokują publikację i eksport. Rozbieżność raportu z Workera i z serwera jest logowana.
47. Błędy wewnętrzne silnika: Worker ma limit czasu i restartuje się, a panel pokazuje „walidacja niedostępna” zamiast pustej listy. Błąd silnika w API nie blokuje zapisu, ale blokuje publikację i eksport. Stos i dane wejściowe trafiają do logu.
48. Kliknięcie problemu otwiera paragraf, rozwija właściwy element, przewija do pola i ustawia na nim fokus (mapowanie ścieżki w modelu na kontrolkę oraz zakres w CodeMirror). Pokrycie mapowania jest sprawdzane na zestawie przypadków testowych silnika (FR-113). Problemy są grupowane według paragrafów, filtrowane według poziomu i mają link do opisu reguły.

**Graf: główny widok**
49. Głównym widokiem Studia jest pełny graf w układzie warstwowym od paragrafu startowego w dół (ELK `layered` w Web Workerze). Każdy paragraf występuje raz, a linie prowadzą do niego od wszystkich poprzedników. Pętle są rysowane innym stylem. Kolejność dzieci odpowiada kolejności wyjść. Paragrafy bez wejścia tworzą osobną grupę „Niepodłączone”.
50. Krawędzie mają typy i etykiety: wybór, wybór warunkowy (ikona i dymek z warunkiem), `otherwise`, wynik rzutu z zakresem, sukces i porażka testu. `onZero` jest warstwą włączaną osobno.
51. Etykieta węzła zawiera tytuł roboczy, ID, fragment treści w języku podglądu i ikony. Priorytet sygnałów wizualnych: błąd > ostrzeżenie > status (wypełnienie) > typ (kształt). Paleta pochodzi z `packages/tokens`.
52. Czytelność: szczegółowość zależna od powiększenia, tryb skupienia (poprzednicy i następnicy do n poziomów), zwijanie poddrzewa, minimapa, przycisk „pokaż start”. Filtry „osiągalne z”, „prowadzące do” i „używające bytu X” nie przeliczają układu. Najkrótsza ścieżka od startu jest podświetleniem.
53. Układ jest deterministyczny, przeliczany tylko po zmianie struktury, poniżej 1 s dla 500 węzłów, z animacją i widokiem zakotwiczonym na edytowanym węźle.
54. Ekran: graf jako główne płótno, edytor w prawym panelu o regulowanej szerokości (z trybem pełnoekranowym), panel problemów i wyszukiwarka do zwinięcia.
55. Pełna obsługa grafu z klawiatury (strzałki po krawędziach, Enter, Esc, `/` lub Ctrl+P).
56. Z grafu można tylko dodać wybór do nowego lub istniejącego paragrafu i otworzyć edytor. Zmiana celu, kolejności i usuwanie wyborów odbywa się w formularzu. Przeciąganie krawędzi i ręczne przesuwanie węzłów jest poza zakresem.
57. Graf można wyeksportować do SVG (bieżący widok z filtrami). DOT i Mermaid zostają w CLI.
58. Stan widoku (powiększenie, położenie, filtry, otwarty paragraf, panele) jest zapisywany w `localStorage` dla każdego projektu, z możliwością resetu.
59. Bez tagów i innej taksonomii. Bez informacji o możliwych stanach gry przy paragrafie.

**Wyszukiwanie i analiza**
60. Wyszukiwanie pełnotekstowe w PostgreSQL (konfiguracja polska) obejmuje treść, etykiety, tytuły i numery z PDF. Widok „Użycia” dla każdego bytu pokazuje, gdzie jest dodawany, usuwany i sprawdzany.
61. Wyszukiwanie z zamianą obejmuje wyłącznie teksty (nigdy ID), z podglądem trafień, możliwością odznaczenia pojedynczych i migawką przed wykonaniem.
62. Symulacja działa jako zadanie w tle. Raport jest tabelą, a nigdy nieosiągnięte paragrafy są podświetlane na grafie.

**Testowa rozgrywka**
63. Tryb „debug”: start od dowolnego paragrafu, nazwane zestawy stanu startowego, deterministyczne ziarno, wymuszanie wyniku rzutu (oznaczone w historii), historia kroków z cofaniem, wymuszanie zablokowanych wyborów, przycisk „edytuj ten paragraf”, wczytywanie ścieżki świadka z raportu.
64. Tryb „jak gracz”: start od strony tytułowej, przełączanie języka bez utraty stanu, ekrany game over i zakończenia zgodne z modelem widoku. Pełną zgodność wizualną zapewnia lokalny podgląd `apps/web`.
65. Rozgrywka działa domyślnie na bieżącym modelu z edytora, opcjonalnie na migawce. Po zmianie treści zachowuje się jak FR-111.
66. Renderer rich-text jest napisany w Angularze, z testem snapshot na grze demonstracyjnej. Interfejs korzysta z Angular CDK i własnych komponentów na `packages/tokens`. Bez osadzania Reacta i bez `packages/player`.

**Wersje, zadania w tle i eksport**
67. Migawki obejmują cały projekt. Powstają ręcznie (z opisem) i automatycznie: przed importem, przywróceniem, eksportem, publikacją i każdą operacją zmieniającą wiele paragrafów. Lista pokazuje źródło migawki. Dostępne są: porównanie z bieżącym stanem (`diff` silnika, różnice tekstu na poziomie słów, porównanie pól struktury), otwarcie tylko do odczytu, testowa rozgrywka na migawce i przywrócenie całości (poprzedzone migawką). Ten sam widok różnic obsługuje import i konflikty.
68. Migawkę można oznaczyć jako wydanie (kanał, wersja, data). Taka migawka i jej eksporty nie są czyszczone.
69. Cofanie i ponawianie działa w obrębie paragrafu w trakcie sesji, obejmując tekst i strukturę. Mikro-migawki paragrafu przy zmianach struktury są przechowywane 24 godziny.
70. Operacje zmieniające wiele paragrafów (`rename`, zamiana, podział, import, przywrócenie) kończą się komunikatem „Zmieniono N paragrafów” z akcjami „Pokaż zmiany” i „Cofnij”.
71. Zadania w tle (PDF, paczka, symulacja, pełna walidacja): jedno zadanie danego typu na projekt, anulowanie, postęp etapami przez SSE, lista w górnym pasku, powiadomienia w aplikacji i opcjonalnie systemowe. Wyniki są powiązane z migawką, czyszczone poza ostatnimi N i wydaniami.
72. PDF to wyłącznie wersja cyfrowa zgodna z wymaganiami DriveThruRPG (bez profilu do druku). Przed eksportem pojawia się lista kontrolna. Nazwa pliku zawiera numer migawki. Wersja testowa ma stopkę z wersją i numerem migawki. Szablonu składu nie konfiguruje się w Studiu.
73. Uwagi testerów autor wpisuje ręcznie do notatek. Zbieranie uwag w Studiu jest poza zakresem.

**Projekty i interfejs**
74. Nowy projekt: pusta gra (kreator z minimalną konfiguracją, graf z węzłem startowym i podpowiedzią), import z `content` albo gra demonstracyjna. Projekt jest powiązany z katalogiem gry w `content`.
75. Projekty można archiwizować i usuwać (z potwierdzeniem nazwą, poprzedzone eksportem i migawką). Usunięcie nigdy nie dotyka `content`. Bez duplikowania projektów.
76. Interfejs jest po polsku, z kluczami i18n od początku. Pełna obsługa klawiatury, tryb ciemny, podstawowa dostępność bez audytu WCAG.
77. Pomoc: dialog skrótów pod `?`, linki do opisów reguł, dymki z opisami pól z JSON Schema.
78. Zbieranie danych: lokalne logi (pino), tabela zdarzeń w bazie, widok „Statystyki projektu” (paragrafy według źródła i statusu, liczba słów, trend błędów). Bez zewnętrznej telemetrii.

**Zakres**
79. Poza zakresem (oprócz listy z `studio-mvp.md`): leksykon i opowiadania (MDX), rozdziały, tagi, wyciszanie reguł, duplikowanie projektów, profil do druku, osobny eksport archiwum projektu, podręcznik Studia, Safari i urządzenia mobilne, przeciąganie krawędzi na grafie, zbieranie uwag testerów, funkcje AI.

**Testy i kryteria sukcesu**
80. Testy: kontrakty z OpenAPI, integracja NestJS na prawdziwym PostgreSQL (Testcontainers), import → eksport bez zmian na grze demonstracyjnej, E2E w Playwright na Chromium i Firefox (utrata sieci, dwie karty), wydajność w CI (walidacja 500 paragrafów < 500 ms, płynność grafu z 500 węzłami).
81. Kryteria sukcesu po zmianach:
    - od wdrożenia Studia ≥ 150 paragrafów powstaje lub jest edytowanych wyłącznie w Studiu (mierzone polem źródła `studio`/`import`),
    - cyfrowy PDF przechodzi weryfikację DriveThruRPG dla produktów cyfrowych,
    - testy E2E autozapisu przechodzą,
    - wydajność: walidacja i graf jak wyżej,
    - na czystej maszynie od `git clone` do działającego Studia z grą demonstracyjną jedną komendą w ≤ 15 minut, sprawdzane w CI,
    - od problemu do fokusu na polu wystarcza 1 kliknięcie dla 100% kodów reguł,
    - od zaznaczenia węzła do edycji treści mija ≤ 1 s przy 500 paragrafach.
82. Dokumenty: PRD zostanie zapisany w `.ai/init/studio/studio-prd.md` w strukturze PRD silnika i strony (FR-xxx, US-xxx z kryteriami akceptacji, sekcja ZST i zależności od strony). Trzeba też zaktualizować `studio-mvp.md` (słowa kodowe, uwierzytelnianie lokalne, nazwa pakietu kontraktów, brak terminu, brak rozdziałów).

</decisions>

<matched_recommendations>

1. Baza Studia jako źródło prawdy, a synchronizacja z `content` przez eksport z `serialize` i ręczny import z podglądem `diff` i migawką. Bez dwukierunkowego łączenia zmian.
2. Blokada optymistyczna na poziomie paragrafu, kolejka w IndexedDB i interfejs konfliktu jako podstawa kryterium „autozapis nie gubi danych” i scenariuszy E2E.
3. Rozdzielenie poprawności kontraktu (blokuje zapis) od wyników walidacji gry (informacyjne przy autozapisie, blokujące przy publikacji i eksporcie), zgodnie z FR-057 silnika.
4. Formularze paragrafu i konfiguracji generowane z JSON Schema silnika, żeby nowe mechaniki i pola (np. `gameOver`) trafiały do Studia bez zmian w kodzie Studia.
5. „Opublikuj” jako ta sama funkcja kontrolna co build `apps/web` i CI `content`, żeby push nie mógł zepsuć buildu produkcyjnego. Do tego ostrzeżenie o resecie zapisów graczy.
6. Graf warstwowy od startu jako główne narzędzie nawigacji, z deterministycznym układem w Workerze, szczegółowością zależną od powiększenia, filtrami i obsługą klawiatury.
7. Sekcja zależności od silnika (ZST) z listą zmian: tytuł roboczy, metadane Studia we frontmatter, usunięcie rozdziałów, usunięcie wyciszeń i nowa semantyka trybu ścisłego, wymuszanie wyniku rzutu, JSON Schema konfiguracji, pola wydania, dokumentacja reguł.
8. Uproszczona infrastruktura lokalna (PostgreSQL + pg-boss, lokalny tryb uwierzytelniania za interfejsem) przy zachowaniu podziału na Angular i NestJS pod przyszłe wdrożenie.
9. Ochrona treści przed AI: dane Studia poza monorepo, zapis w `AGENTS.md`, wyłącznie gra demonstracyjna w środowisku deweloperskim i testach.
10. Kryteria sukcesu przeformułowane tak, żeby dało się je mierzyć automatycznie (źródło paragrafu, testy E2E, testy wydajności i onboardingu w CI, mierniki wygody pracy).
11. Migawki jako jeden mechanizm bezpieczeństwa dla wszystkich ryzykownych operacji, z jednym widokiem różnic używanym przy migawkach, imporcie i konfliktach.
12. Testowa rozgrywka w dwóch trybach („debug” i „jak gracz”) zamiast kopiowania `packages/player`.

</matched_recommendations>

<prd_planning_summary>

**a) Główne wymagania funkcjonalne**

- **Projekty:**
  - tworzenie projektu (pusta gra, import z `content`, gra demonstracyjna), archiwizacja, usuwanie,
  - każdy projekt powiązany z katalogiem gry w lokalnej kopii `content`,
  - lokalny tryb jednego użytkownika.
- **Edytor paragrafu:**
  - tytuł roboczy, tekst w blokach językowych (CodeMirror 6),
  - wybory z warunkami, `otherwise`, efekty `onEnter`, kości, zakończenia, nadpisywanie tekstów,
  - status i notatka, ilustracja,
  - szablony struktury, duplikowanie i podział paragrafu,
  - tworzenie bytów prosto z formularza, zmiana ID przez `rename`,
  - podgląd druku pojedynczego paragrafu, numer z PDF i jego przypinanie.
- **Konfiguracja gry i strony poza numeracją:** formularze generowane ze schematu silnika, biblioteki tylko do odczytu.
- **Autozapis z obsługą konfliktów i pracy bez sieci.** Cofanie i ponawianie w obrębie paragrafu.
- **Walidacja na żywo:**
  - `engine/compiler` w Web Workerze, ponowna walidacja po stronie serwera,
  - panel problemów z przejściem do pola,
  - opisy reguł.
- **Graf jako główny widok:**
  - układ warstwowy od startu, wszystkie typy krawędzi,
  - grupa „Niepodłączone”, filtry, tryb skupienia, minimapa,
  - dodawanie wyborów z węzła, obsługa z klawiatury, eksport do SVG.
- **Wyszukiwanie i analiza:** wyszukiwanie pełnotekstowe (także po numerze z PDF), widok „Użycia”, wyszukiwanie z zamianą w tekstach.
- **Testowa rozgrywka:**
  - tryb „debug”: stany startowe, ziarno, wymuszanie rzutu, historia z cofaniem, ścieżka świadka,
  - tryb „jak gracz”,
  - na bieżącym modelu lub na migawce.
- **Migawki:** ręczne i automatyczne, porównanie zmian, odczyt, przywracanie, oznaczanie wydań. Kosz usuniętych paragrafów.
- **Synchronizacja z `content`:**
  - import (blokowany przy błędach parsowania), eksport do lokalnej kopii,
  - wykrywanie zmian zewnętrznych i zmian bibliotek,
  - ostrzeżenie przy gałęzi `main`.
- **„Opublikuj”:** pełna walidacja dla każdego języka, symulacja, paczka, migawka, eksport, ostrzeżenie o resecie zapisów graczy.
- **Zadania w tle:**
  - PDF (cyfrowy, lista kontrolna, wersja testowa), paczka, symulacja, pełna walidacja,
  - postęp przez SSE, anulowanie, powiadomienia.
- **API NestJS:** paragrafy, konfiguracja, migawki, zadania, import i eksport. Kontrakty w `packages/studio-contracts`, OpenAPI.
- **Operacje:** kopie zapasowe, logi, statystyki projektu, onboarding jedną komendą.

**b) Kluczowe historie użytkownika i ścieżki korzystania**

1. **Start:** autor uruchamia docker-compose i otwiera Studio. Tworzy grę z kreatora albo importuje istniejącą z `content` (po wcześniejszym `world format`).
2. **Pisanie:** autor zaznacza węzeł na grafie, edytuje treść w panelu bocznym i dodaje wybór do nowego paragrafu. ID powstaje z tytułu, a graf przelicza się płynnie. Autozapis i walidacja działają w tle.
3. **Naprawa:** autor klika problem w panelu, trafia do właściwego pola, poprawia je, a błąd znika z grafu.
4. **Sprawdzanie ścieżek:** autor uruchamia rozgrywkę od wybranego paragrafu z zapisanym stanem startowym, wymusza wynik rzutu, cofa krok i przechodzi do edycji.
5. **Praca w dwóch kartach lub bez sieci:** zmiany czekają w kolejce. Przy konflikcie autor wybiera wersję w widoku różnic.
6. **Większa zmiana:** autor robi `rename`, wyszukiwanie z zamianą lub podział paragrafu. Powstaje migawka, a komunikat pozwala pokazać zmiany lub cofnąć.
7. **Publikacja na stronę:** autor eksportuje na gałąź, uruchamia „Opublikuj” (te same sprawdzenia co build), commituje, robi merge do `main` i build strony wdraża grę.
8. **Wydanie PDF:** autor przechodzi listę kontrolną, eksportuje w tle, oznacza migawkę jako wydanie i wgrywa plik na DriveThruRPG.
9. **Testy z ludźmi:** autor wysyła PDF w wersji testowej ze stopką migawki. Uwagi z numerem paragrafu odnajduje przez wyszukiwarkę.
10. **Zewnętrzna zmiana w `content` (tylko autor):** Studio wykrywa zmianę i proponuje import dla każdego paragrafu osobno.

**c) Kryteria sukcesu i sposób pomiaru**

| Kryterium | Sposób pomiaru |
| --- | --- |
| ≥ 150 paragrafów pierwszej gry tworzonych lub edytowanych wyłącznie w Studiu od jego wdrożenia | pole źródła paragrafu i widok statystyk projektu |
| Cyfrowy PDF przechodzi weryfikację DriveThruRPG bez ręcznych poprawek | lista kontrolna przed eksportem i wynik weryfikacji platformy |
| Autozapis nie gubi danych | testy E2E w Playwright: utrata sieci, dwie karty, konflikt |
| Walidacja 500 paragrafów w trybie szybkim < 500 ms w Web Workerze | test wydajności w CI |
| Graf 500 węzłów płynny we wszystkich poziomach powiększenia, przeliczenie układu < 1 s | test wydajności w CI |
| Czysta maszyna → działające Studio z grą demonstracyjną jedną komendą w ≤ 15 minut | job w CI |
| Od problemu do fokusu na polu: 1 kliknięcie dla 100% kodów reguł | test na zestawie przypadków silnika |
| Od zaznaczenia węzła do edycji treści ≤ 1 s przy 500 paragrafach | test E2E |
| Import → eksport bez edycji nie zmienia plików | test na grze demonstracyjnej |

**d) Ograniczenia, zależności i kamienie**

- Studio zależy od kamienia 3 silnika i od zmian ZST. Kamienie opisane zakresem, bez dat:
  - S1: API, model danych, edytor, autozapis, walidacja na żywo,
  - S2: import i eksport `content`, graf, problemy,
  - S3: testowa rozgrywka, migawki, zadania w tle (PDF, symulacja), publikacja.
- Zależności od PRD strony: `gameOver` (ZS-01), `description`, wspólna funkcja kontrolna publikacji, `packages/tokens`, zasady dotyczące AI i dostępu do `content`.

</prd_planning_summary>

<unresolved_issues>

1. Zmiany ZST w PRD silnika wymagają formalnego przyjęcia i naniesienia:
   - tytuł roboczy `title`,
   - metadane Studia (status, notatka) we frontmatter,
   - usunięcie rozdziałów (FR-005, US-013) i błąd dla podkatalogów,
   - usunięcie FR-064 i nowa semantyka trybu ścisłego,
   - API wymuszania rzutu w trybie debug,
   - JSON Schema konfiguracji,
   - pola wydania,
   - dokumentacja reguł z testem.

   Trzeba ustalić, do którego kamienia silnika trafia każda z nich.
2. Dokładna lista wymagań DriveThruRPG dla produktów cyfrowych (rozmiar strony, fonty, metadane, rozmiar pliku) nie została zebrana. Potrzebna do listy kontrolnej i kryterium sukcesu.
3. Ścieżka świadka w testowej rozgrywce zależy od analizy stanowej, którą PRD silnika wskazuje jako jedno z największych ryzyk. Trzeba ustalić, czy Studio ma działać bez niej, jeśli jej zakres zostanie ograniczony.
4. Wydajność układu ELK i wybranej biblioteki grafu przy 500 węzłach nie jest zweryfikowana. Potrzebny prototyp przed ustaleniem stacku.
5. Rozstrzygnięte 14 grudnia 2026: metadane Studia w przestrzeni nazw `studio` we frontmatter, zachowywane przez `serialize` i `format` (FR-003b silnika).
6. Proces pracy na gałęziach `content` a wdrożenie po pushu do `main` (`repository_dispatch`) i brak podglądów gałęzi na stronie (FR-101, FR-103): trzeba ustalić, czy Studio w ogóle zarządza gałęziami, czy tylko ostrzega.
7. Zakres szkieletu OIDC w MVP (sam interfejs czy działająca integracja z testem kontraktu) pozostaje otwarty.
8. Metodę migracji projektu po zmianie wersji formatu (skrypt czy ręcznie) trzeba doprecyzować razem z notatką o zmianach w silniku.
9. Wymagania minimalnej rozdzielczości ilustracji dla PDF (próg ostrzeżenia) i limity rozmiaru plików nie mają jeszcze konkretnych wartości.
10. Wybór konkretnych bibliotek (ORM i migracje, biblioteka grafu, pg-boss, generator klienta OpenAPI) należy do `studio-tech-stack.md`.

</unresolved_issues>

</conversation_summary>

## Rejestr zmian

- 14 grudnia 2026: nota o zmienionych decyzjach po przeglądzie `.ai/init/przeglad-prd-zmiany.md` (A3, A4, A5, A6, A7, A8, B1–B4).
