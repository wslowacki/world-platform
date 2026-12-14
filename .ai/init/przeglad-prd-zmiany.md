# Przegląd PRD i stacków: lista zmian

Data przeglądu: 14 grudnia 2026.
Zakres: `engine-prd.md`, `engine-tech-stack.md`, `website-prd.md`, `website-tech-stack.md`, `studio-prd.md`, `studio-tech-stack.md` oraz dokumenty planu w `.ai/init/` (`mvp.md`, `*-mvp.md` i wcześniejsze dokumenty planu, usunięte 14 grudnia 2026).

## Instrukcja dla agenta

- Nanieś zmiany w kolejności ID. Każda pozycja ma: priorytet, dokumenty, problem, zmianę, uzasadnienie i kryterium wykonania.
- Priorytety:
  - **P1**: sprzeczność, która zepsuje integrację albo harmonogram. Nanieś przed rozpoczęciem implementacji.
  - **P2**: luka w widoczności projektu i aktualności stacku albo ryzyko techniczne.
  - **P3**: porządkowe.
- Pozycje z oznaczeniem **[Decyzja]** zawierają rekomendację. Zastosuj rekomendację, chyba że właściciel dopisał inną decyzję.
- Po naniesieniu zmian każdy zmieniony dokument dostaje na końcu sekcję „Rejestr zmian” z datą i listą ID z tego pliku.
- Nie zmieniaj niczego w repo `content` i nie czytaj go.

---

## A. Sprzeczności między dokumentami i ryzyka techniczne

### A1. Rozdziały w podkatalogach (P1)

- **Status (14 grudnia 2026):** naniesione z korektą: M-009 tylko doprecyzowane (tam „rozdziały” oznaczały kolejne części gry).
- **Dokumenty:** `engine-prd.md` FR-005, US-013, M-009, sekcja 4.1; `studio-prd.md` ZST-03.
- **Problem:** silnik traktuje podkatalogi jako rozdziały. Studio wymaga płaskiego katalogu i traktuje podkatalog jako błąd. Zmiana ZST-03 nie została naniesiona w PRD silnika.
- **Zmiana:** nanieś ZST-03. Usuń FR-005 i US-013. Dodaj regułę walidatora „podkatalog w katalogu paragrafów” (błąd) z przypadkiem w `fixtures/`. W M-009 zamień „rozdziały” na „kolejne części gry”.
- **Uzasadnienie:** Studio nie ma reprezentacji rozdziałów, a kanoniczny serializer musi zapisać ten sam układ plików, który odczytał parser. Inaczej import i eksport bez zmian (Studio FR-103, FR-141) jest niemożliwy.
- **Kryterium:** w żadnym dokumencie nie ma rozdziałów jako elementu formatu.

### A2. Wyciszanie reguł i tryb ścisły (P1)

- **Status (14 grudnia 2026):** naniesione z korektą: poprawiono też FR-060 silnika (liczył wyciszenia), którego przegląd nie wymieniał.
- **Dokumenty:** `engine-prd.md` FR-056, FR-057, FR-064, sekcja 4.1; `studio-prd.md` ZST-04, FR-116.
- **Problem:** silnik ma wyciszenia i tryb ścisły „ostrzeżenia jak błędy”. Studio usuwa wyciszenia i w trybie ścisłym blokuje tylko błędy i ilustracje planowane, a ostrzeżenia zatwierdza autor. Ta sama gra dałaby inny wynik w CLI i w Studiu.
- **Zmiana:** nanieś ZST-04 w PRD silnika. Usuń FR-064. Zmień definicję trybu ścisłego na: błędy i ilustracje planowane blokują, ostrzeżenia trafiają do raportu jako lista do zatwierdzenia. W CLI dodaj `build pdf --strict --accept-warnings`, które jawnie zatwierdza wszystkie ostrzeżenia z raportu i wypisuje ich listę. Studio zatwierdza ostrzeżenia pojedynczo w liście kontrolnej eksportu.
- **Uzasadnienie:** jedna definicja trybu ścisłego dla CLI, CI i Studia. Bez tej zmiany zamierzone ostrzeżenie blokuje eksport PDF z CLI na zawsze.
- **Kryterium:** FR-056 i FR-057 silnika oraz FR-116 Studia opisują ten sam tryb ścisły.

### A3. Wdrożenie strony: deploy hook czy GitHub Actions (P1)

- **Status (14 grudnia 2026):** naniesione z korektą: „deploy hook” nie występował dosłownie w PRD Studia (tylko odwołanie w 1.6, poprawione). Wybrano GitHub App.
- **Dokumenty:** `website-prd.md` FR-094, FR-101, FR-144, historyjki w 5.11; `website-tech-stack.md` 8.1, 10, 12.
- **Problem:** PRD mówi o deploy hooku Vercela i tokenie do `content` w sekretach hostingu. Stack buduje w GitHub Actions, wdraża `--prebuilt`, a token nigdy nie trafia do hostingu. Tabela „Wpływ na PRD” w stacku nie została naniesiona.
- **Zmiana:**
  - Nanieś wszystkie 7 pozycji z sekcji 12 `website-tech-stack.md` do `website-prd.md`.
  - Dopisz w obu dokumentach, czym CI repo `content` wysyła `repository_dispatch`: GitHub App albo fine-grained token ograniczony do repo `platform`. Ruleset na `main` w `platform` blokuje bezpośredni push, więc wyciek tokenu nie pozwala zmienić kodu.
- **Uzasadnienie:** dwa sprzeczne opisy wdrożenia to dwa różne modele bezpieczeństwa tokenu do prywatnych treści.
- **Kryterium:** słowo „deploy hook” nie występuje w PRD strony ani w PRD Studia (Studio 1.6).

### A4. Silnik a `packages/tokens` i fonty PDF (P1)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `engine-prd.md` 1.3; `engine-tech-stack.md` 6.3; `studio-prd.md` FR-121; `website-tech-stack.md` 3.3.
- **Problem:** silnik „nie zależy od żadnego innego pakietu w repo”, a Studio FR-121 mówi, że szablon PDF w `engine/export` korzysta z `packages/tokens`. Fonty są opisane dwa razy: jako pliki silnika i jako pliki w `packages/tokens/fonts`.
- **Zmiana:** `engine/export` przyjmuje motyw składu jako parametr wejściowy (ścieżka CSS z tokenami i lista plików fontów). Wywołujący (`apps/cli`, worker w `apps/api`) czyta je z `packages/tokens`. Jedynym źródłem fontów jest `packages/tokens/fonts`. Reguła Nx: `packages/engine` nie zależy od niczego w repo; `apps/cli` i `apps/api` mogą zależeć od `packages/tokens`. Popraw FR-121 Studia i 6.3 stacku silnika.
- **Uzasadnienie:** silnik zostaje bez zależności, a PDF ma tę samą identyfikację wizualną co strona.
- **Kryterium:** `nx graph` nie pokazuje krawędzi z `packages/engine` do żadnego pakietu.

### A5. Symulator jako bramka buildu (P1)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `website-prd.md` FR-097, 6.5, 6.6; `studio-prd.md` ZST-10, FR-105; `engine-prd.md` FR-061a, FR-078, M-002.
- **Problem:** strona blokuje build na „pętli bez wyjścia wykrytej przez symulator”. Silnik zakłada zero fałszywych alarmów i błędy tylko z potwierdzoną ścieżką świadka, a symulator zgłasza jedynie „możliwą nieskończoną pętlę” u losowego gracza. Losowy gracz może krążyć w poprawnie zaprojektowanej pętli.
- **Zmiana:** build i publikacja blokują się wyłącznie na błędach walidatora w trybie pełnym. Wyniki `simulate` (z ustalonym ziarnem) są w raporcie kontroli publikacji ostrzeżeniami. Popraw FR-097 i 6.5 strony oraz opis ZST-10.
- **Uzasadnienie:** jedno źródło błędów (walidator) i brak fałszywych blokad produkcji.
- **Kryterium:** żaden dokument nie wymienia wyniku symulatora jako warunku przerwania buildu.

### A6. Unieważnianie zapisów graczy po każdej poprawce (P1)

- **Status (14 grudnia 2026):** naniesione. Etykiety wyborów są tekstem (poza `structureHash`).
- **Dokumenty:** `engine-prd.md` FR-067, FR-075, FR-080; `website-prd.md` FR-081; `studio-prd.md` FR-107.
- **Problem:** zapis gry jest powiązany ze skrótem całej paczki. Poprawka literówki resetuje zapisy wszystkich graczy. Dla 15-minutowej gry na stronie to akceptowalne, ale dla gry na Steamie (MVP 4) każda łatka kasowałaby postęp.
- **Zmiana:** paczka ma dwa skróty: `contentHash` (cała paczka) i `structureHash` (ID, struktura, mechaniki i konfiguracja bez tekstów). Zapis przechowuje `structureHash` i z nim jest porównywany. Zmiana wyłącznie tekstów nie unieważnia zapisów. Ostrzeżenie Studia FR-107 porównuje `structureHash`.
- **Uzasadnienie:** zmiana kontraktu paczki i zapisu jest tania teraz, a droga po pierwszym wydaniu.
- **Kryterium:** test property-based: zmiana dowolnego tekstu nie zmienia `structureHash`; zmiana dowolnego wyjścia, warunku lub efektu go zmienia.

### A7. Lint: ESLint czy Oxlint (P1) [Decyzja]

- **Status (14 grudnia 2026):** naniesione: ESLint, Oxlint usunięty z MVP. Cytat o PRD silnika był nieścisły (konflikt dotyczył stacków i PRD strony).
- **Dokumenty:** `engine-prd.md` 1.3; `engine-tech-stack.md` 2.1, 8; `website-prd.md` FR-026; `website-tech-stack.md` 5, 13; `studio-tech-stack.md` 2, 9.
- **Problem:** silnik zakłada ESLint, strona i Studio proponują Oxlint w całym monorepo, a Studio i tak potrzebuje ESLint do szablonów Angulara. Pluginy JS w Oxlint ogłoszono jako alfa w marcu 2026, z ograniczoną obsługą formatów frameworków (w tym Angulara). Na alfie opiera się `packages/eslint-plugin-ds`, czyli jedna z wizytówek design systemu.
- **Rekomendacja:** ESLint (flat config, `typescript-eslint`, `angular-eslint`, `packages/eslint-plugin-ds`) jako jedyne źródło reguł i bramka w CI. Oxlint opcjonalnie jako szybki wstępny przebieg lokalnie, z `eslint-plugin-oxlint` wyłączającym zdublowane reguły. Sprawdź aktualny status pluginów JS w Oxlint; jeśli są stabilne i obsługują szablony Angulara, wróć do tej decyzji.
- **Uzasadnienie:** jedna konfiguracja zamiast dwóch, stabilne API reguł, a własne reguły ESLint egzekwujące design system to jeden z wyróżników projektu.
- **Kryterium:** wszystkie trzy stacki opisują ten sam linter.

### A8. Nienaniesione zależności między dokumentami (P1)

- **Status (14 grudnia 2026):** naniesione: tabela w sekcji 1.7 PRD silnika, wszystkie ZS i ZST ze statusem „naniesione”.
- **Dokumenty:** wszystkie.
- **Problem:** PRD i stacki zapowiadają zmiany w innych dokumentach „po zatwierdzeniu”, ale ich nie naniesiono: ZS-01 do ZS-06 (strona → silnik), ZST-01 do ZST-11 (Studio → silnik), tabela 12 i 13 stacku strony, tabela 11 i 12 stacku Studia.
- **Zmiana:** nanieś wszystkie te zmiany. W PRD silnika dodaj tabelę „Zmiany zgłoszone przez stronę i Studio” ze statusem każdej pozycji. Szczególnie: `title` i metadane Studia we frontmatter (ZST-01, ZST-02) muszą trafić do przykładu formatu w 3.3 stacku silnika; Studio FR-005 (CORS) i FR-131 (generowany klient) zgodnie ze stackiem Studia.
- **Uzasadnienie:** agent implementujący silnik czyta tylko PRD silnika. Zmiany zapisane wyłącznie w PRD konsumentów nie zostaną zrealizowane.
- **Kryterium:** każda pozycja ZS i ZST ma w PRD silnika status „naniesione”.

### A9. Dokumenty planu sprzeczne z PRD (P1)

- **Status (14 grudnia 2026):** naniesione z korektą: pliki `mvp-1` do `mvp-5` nie istnieją (są `engine/engine-mvp.md`, `website/website-mvp.md`, `studio/studio-mvp.md`, `mvp-4-gra-steam.md`). Zarzuty o GitHub App, WebSocket, SHA i PDF poza MVP były błędne. Zaktualizowano `mvp.md` i pliki `*-mvp.md`; `zaleznosci.md`, `repozytoria.md` i `mvp-4-gra-steam.md` usunięte decyzją właściciela.
- **Dokumenty:** `.ai/init/mvp.md`, `mvp-1-silnik.md`, `mvp-2-strona-swiata.md`, `mvp-3-studio.md`, `mvp-5-content.md`, `zaleznosci.md`, `repozytoria.md`.
- **Problem:** dokumenty planu opisują wcześniejsze założenia, które PRD zmieniły:
  - publikacja ze Studia jako commit przez GitHub App, konflikty po SHA i status przez WebSocket; PRD: eksport do lokalnej kopii `content`, commit i push robi autor, status przez SSE,
  - eksport PDF ze Studia poza MVP; PRD: w MVP,
  - newsletter na stronie; PRD: poza MVP,
  - `AGENTS.md` i biblia świata w repo `content`; PRD: repo `content` bez `AGENTS.md` i bez dostępu AI,
  - CLI `play`; PRD: `dev` z odtwarzaczem debug,
  - CI `content` pobiera `platform` w przypiętej wersji; PRD: pobiera `world.mjs` z GitHub Release z sumą kontrolną,
  - `libs/contracts`; PRD: `packages/studio-contracts`,
  - kryteria sukcesu strony (zapis na newsletter) inne niż w PRD (test moderowany).
- **Zmiana:** PRD są nadrzędne. Zaktualizuj `mvp.md`, `zaleznosci.md` i `repozytoria.md` do stanu z PRD. Pliki `mvp-1` do `mvp-5` oznacz na początku jako „Zastąpione przez PRD, dokument historyczny” zamiast je aktualizować.
- **Uzasadnienie:** agent czytający `.ai/init/` nie może dostawać dwóch sprzecznych źródeł.
- **Kryterium:** `zaleznosci.md` opisuje przepływ publikacji zgodnie z Studio FR-098 do FR-109 i website FR-101 (po A3).

### A10. Kolejność kamieni silnika blokuje najbardziej widoczną część projektu (P1)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `engine-prd.md` 1.6; `website-prd.md` 1.6, 4.4, ZS-06; `studio-prd.md` 1.7.
- **Problem:** odtwarzacz na stronie (etap C) czeka na kamień 2 silnika, który zawiera też biblioteki, odtwarzacz debug, `simulate` i analizę stanową. PRD silnika sam wskazuje analizę stanową jako największe ryzyko harmonogramu.
- **Zmiana:** podziel kamień 2 silnika:
  - **2a:** stabilny model widoku, eksport paczki gry, `gameOver` i `description` (ZS-01 do ZS-03), `structureHash` (A6),
  - **2b:** biblioteki, odtwarzacz debug, `simulate`, analiza stanowa.

  Etap C strony zaczyna się po kamieniu 2a. Do czasu 2b build strony waliduje w trybie szybkim plus reguły statyczne trybu pełnego.
- **Uzasadnienie:** grywalna gra na stronie to najbardziej widoczny element projektu i nie powinna czekać na najbardziej ryzykowną pracę w silniku.
- **Kryterium:** w PRD silnika i strony warunek wejścia etapu C to kamień 2a.

### A11. Wersja pokazowa (P1)

- **Status (14 grudnia 2026):** naniesione z korektą: termin 17 stycznia (publiczny link od 18 stycznia) zamiast końca stycznia, wariant węższy: etap B strony do końca stycznia.
- **Dokumenty:** wszystkie trzy PRD.
- **Problem:** trzy PRD mają razem ponad 400 wymagań funkcjonalnych i nie mają dat. Nie ma zdefiniowanego stanu, w którym repo jest gotowe do pokazania publicznie.
- **Zmiana:** dodaj do `mvp.md` kamień „Wersja pokazowa” (cel: koniec stycznia) i odwołaj się do niego w każdym PRD:
  - silnik: kamień 1,
  - strona: etap A (design system, publiczny Storybook z B5) i etap B (szkielet strony w PL i EN, CSP, Lighthouse CI),
  - README po angielsku, katalog ADR (B8), opis pracy z AI (B7), zielone CI.

  Gra na stronie dochodzi po kamieniu 2a (A10), Studio po wersji pokazowej.
- **Uzasadnienie:** bez jawnego wycięcia zakresu najłatwiej skończyć z trzema niedokończonymi produktami i niczym do pokazania.
- **Kryterium:** `mvp.md` zawiera listę kontrolną wersji pokazowej.

### A12. Wielojęzyczność w zakresie MVP silnika (P3)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `engine-prd.md` 4.2; `website-prd.md` FR-056, 6.6.
- **Problem:** PRD silnika wymienia „wielojęzyczność strony świata” i tłumaczenia jako poza zakresem MVP, a strona wymaga mini gry kompletnej po polsku i angielsku do publicznego wydania.
- **Zmiana:** w 4.2 silnika zostaw tylko „tłumaczenie treści gier nie jest pracą nad silnikiem”. Usuń wzmiankę o stronie.
- **Kryterium:** brak sprzecznego zdania.

### A13. Sandbox Chromium w Dockerze i CI (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `engine-prd.md` FR-124; `engine-tech-stack.md` 6.4; `studio-tech-stack.md` 3.1, 8.
- **Problem:** wymaganie „bez `--no-sandbox`, także w CI i w kontenerze” wymaga konkretnej konfiguracji: uruchamiania jako użytkownik bez uprawnień roota i profilu seccomp dla kontenera (Playwright dostarcza taki profil), a na runnerach Ubuntu także sprawdzenia ograniczeń przestrzeni nazw użytkownika. Dokumenty tego nie opisują.
- **Zmiana:** dopisz w stacku silnika i Studia: worker działa jako `pwuser` z profilem seccomp z Playwright w `docker-compose`, a w kamieniu 1 silnika jest zadanie prototypowe „PDF z sandboxem w CI i w kontenerze”. Jeśli sandbox nie zadziała, decyzję podejmuje właściciel (nie agent).
- **Uzasadnienie:** inaczej problem wyjdzie dopiero przy kamieniu 3 i skończy się dopisaniem `--no-sandbox` pod presją czasu.
- **Kryterium:** w CI jest zielony test generujący PDF z włączonym sandboxem.

### A14. CSP z hashami per strona w nagłówkach hostingu (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `website-prd.md` FR-128; `website-tech-stack.md` 8.2, 8.4, 14.
- **Problem:** nagłówek CSP dla każdej ścieżki osobno wiąże stronę z formatem konfiguracji jednego hostingu. Plik `_headers` na Cloudflare (plan B) przyjmuje najwyżej 100 reguł, więc przy kilkudziesięciu hasłach i opowiadaniach w dwóch językach plan B przestaje działać.
- **Zmiana:** CSP z hashami skryptów wstawiaj per strona jako `<meta http-equiv="Content-Security-Policy">` w skrypcie `postbuild`. Dyrektywy, których meta nie obsługuje (`frame-ancestors`, raportowanie), oraz pozostałe nagłówki bezpieczeństwa idą jednym globalnym nagłówkiem.
- **Uzasadnienie:** ta sama ochrona, stała liczba reguł nagłówków i przenośność między hostingami.
- **Kryterium:** test nagłówków i test CSP przechodzą na obu hostingach.

### A15. Hosting strony (P3) [Decyzja]

- **Status (14 grudnia 2026):** naniesione: Cloudflare. Metryki od użytkowników przez `web-vitals` i własny endpoint (Cloudflare Web Analytics odrzucone przez skrypt z zewnętrznej domeny w CSP).
- **Dokumenty:** `website-prd.md` FR-127, FR-144; `website-tech-stack.md` 8, 14.
- **Problem:** regulamin planu Hobby Vercela nie dopuszcza użycia komercyjnego, a strona promuje płatne wydania. Decyzja jest odłożona.
- **Rekomendacja:** podjąć ją teraz. Przy eksporcie statycznym i A14 Cloudflare (Workers Static Assets) jako hosting główny: darmowe użycie komercyjne, wbudowana blokada botów AI. Metryki od użytkowników: Cloudflare Web Analytics bez ciasteczek albo `web-vitals` z własnym endpointem. Alternatywa: Vercel Pro (płatny).
- **Kryterium:** jeden hosting w PRD i stacku, bez „planu B” jako otwartej decyzji.

---

## B. Luki w widoczności i aktualności stacku

### B1. Studio bez NgRx i RxJS (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `studio-tech-stack.md` 4.1, 4.7, 4.8; `studio-prd.md` 1.2.
- **Problem:** stack odrzuca NgRx i ogranicza RxJS do minimum, bo przy jednym użytkowniku nie są potrzebne. NgRx i RxJS to standard w większych aplikacjach Angulara, a Studio jest jedyną wizytówką Angulara w repo.
- **Zmiana:**
  - Stan domenowy (projekt, paragrafy, kolejka autozapisu, zadania w tle, problemy walidacji) w NgRx Signal Store. Asynchroniczne efekty przez `rxMethod`.
  - RxJS tam, gdzie modeluje prawdziwy problem:
    - autozapis: łączenie zmian, `debounceTime`, kolejność wysyłki przez `concatMap`, ponawianie z backoffem, natychmiastowe wysłanie przy `visibilitychange` i `pagehide` przez `merge`,
    - walidacja w Workerze: `switchMap` anulujący nieaktualne wywołania, limit czasu,
    - zdarzenia SSE jako strumień,
    - szybkie wyszukiwanie.
  - Testy marble dla potoku autozapisu i walidacji.
  - Sygnały zostają dla lokalnego stanu komponentów.
- **Uzasadnienie:** autozapis z kolejką offline i konfliktami to realny problem asynchroniczny, który dobrze uzasadnia użycie RxJS i store'a. Wpisz to jako uzasadnienie zależności (zasada minimalnej liczby zależności).
- **Kryterium:** stack Studia wymienia `@ngrx/signals`, a sekcja 4.7 opisuje potok autozapisu w RxJS.

### B2. Signal Forms i Angular Aria (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `studio-tech-stack.md` 4.1, 4.3, 13 (ryzyko 5).
- **Problem:** stack odrzuca Signal Forms jako niestabilne. Od Angulara 22 (czerwiec 2026) Signal Forms i Angular Aria są oznaczone jako gotowe do produkcji.
- **Zmiana:** renderer formularzy z JSON Schema na Signal Forms. Rozważ Angular Aria dla dostępnych prymitywów (lista, zakładki, combobox) obok CDK. Usuń ryzyko 5 z sekcji 13.
- **Uzasadnienie:** wizytówka Angulara powinna używać aktualnego API frameworka.
- **Kryterium:** stack nie zawiera Reactive Forms jako wyboru dla nowych formularzy.

### B3. HTTP przez `openapi-fetch` zamiast `HttpClient` (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `studio-tech-stack.md` 4.8, 10.1; `studio-prd.md` FR-131.
- **Problem:** wywołania API omijają `HttpClient`, więc w kodzie nie ma interceptorów ani testów przez `HttpTestingController`, czyli idiomatycznego Angulara.
- **Zmiana:** typy z `openapi-typescript` zostają. Wywołania przez `HttpClient` z `withFetch()` i cienką, typowaną warstwą nad ścieżkami OpenAPI. Interceptory: 401 (sesja), 409 (przekazanie konfliktu do autozapisu), walidacja odpowiedzi schematami zod w trybie deweloperskim. Odczyty przez `httpResource` tam, gdzie pasuje. Jeśli `HttpClient` w danej wersji nie obsługuje `keepalive`, tylko wysyłka przy `pagehide` używa `fetch` bezpośrednio, z komentarzem dlaczego.
- **Kryterium:** `openapi-fetch` nie występuje w zależnościach.

### B4. Studio niewidoczne dla odwiedzających repo (P2)

- **Status (14 grudnia 2026):** naniesione: nagranie obowiązkowe, tryb demo po MVP.
- **Dokumenty:** `studio-prd.md` 1.2, 4.2; `studio-tech-stack.md` 3.
- **Problem:** Studio działa tylko lokalnie w docker-compose. Osoba przeglądająca repo go nie uruchomi, więc wizytówka Angulara jest widoczna wyłącznie jako kod.
- **Zmiana:**
  - Obowiązkowo: w README nagranie (GIF albo krótkie wideo) pokazujące graf, edytor, panel problemów, autozapis z utratą sieci i testową rozgrywkę na grze demonstracyjnej.
  - Zalecane: publiczny „tryb demo”: statyczny build `apps/studio` z atrapą API w przeglądarce (np. MSW na schematach z `packages/studio-contracts`) i grą demonstracyjną, bez trwałego zapisu i bez backendu. Atrapy mogą być tymi samymi, które PRD przewiduje dla pracy przed kamieniami silnika (1.7).
- **Uzasadnienie:** link „zobacz działające” jest wart więcej niż opis.
- **Kryterium:** README `platform` zawiera nagranie Studia; jeśli powstanie tryb demo, link do niego.

### B5. Publiczny Storybook (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `website-prd.md` FR-020, 4.2; `website-tech-stack.md` 4.
- **Problem:** Storybook nie jest wdrażany, więc design systemu nie da się obejrzeć bez uruchamiania repo.
- **Zmiana:** wdrażaj statyczny Storybook z `main` (np. GitHub Pages albo ten sam hosting co strona) z `noindex`. FR-025 już gwarantuje neutralne teksty bez treści settingu, więc nie ma ryzyka dla IP.
- **Kryterium:** link do Storybooka w README.

### B6. Visual regression obowiązkowa (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `website-prd.md` FR-024, 4.5, 6.3; `website-tech-stack.md` 4.
- **Problem:** wizualna regresja jest opcjonalna, choć to standard dojrzałego design systemu. To też główny guardrail przy zmianach UI robionych przez agenta AI.
- **Zmiana:** obowiązkowa dla `packages/ui` i `packages/player` w obu motywach i widokach telefonu oraz desktopu, zgodnie z rozwiązaniem ze stacku (Playwright w kontenerze, zrzuty w repo).
- **Kryterium:** CI blokuje merge przy różnicy zrzutów bez ich aktualizacji.

### B7. Praca z AI widoczna w repo (P2)

- **Status (14 grudnia 2026):** naniesione jako wymagania (FR-129 do FR-134 PRD silnika, FR-030 do FR-032a strony, FR-008 i FR-008a Studia). Uwzględniono Claude Code i Google Antigravity: `AGENTS.md` jedynym źródłem reguł, twarda bramka w git hooku i CI. Pliki powstaną przy konfiguracji agentowej.
- **Dokumenty:** `website-prd.md` 3.6; `studio-prd.md` FR-008; `engine-prd.md` (brak); README.
- **Problem:** praca z AI to wyróżnik procesu, a w dokumentach jest tylko `AGENTS.md` i 3 skille strony. Brakuje plików kontekstu, skilli, guardrails i opisu przeglądu kodu z AI.
- **Zmiana:**
  - Główny `AGENTS.md` (mapa repo, zakazy, komendy) i zagnieżdżone `AGENTS.md` w `packages/engine`, `apps/web`, `apps/studio`, `apps/api`.
  - Skille silnika: „nowa reguła walidatora z przypadkiem w `fixtures/` i opisem (ZST-08)”, „nowy moduł mechaniki”. Skille Studia: „nowy endpoint z kontraktem, OpenAPI i testem integracyjnym”, „nowa funkcja w Angularze ze store i testami”.
  - Guardrails jako hooki agenta: lint, typecheck i testy dotkniętych projektów (`nx affected`) muszą przejść przed zakończeniem zadania.
  - `docs/ai-workflow.md` po angielsku: przepływ `.ai/` (PRD → stack → zadania → PR), co robi agent, co weryfikuje człowiek, jak chronione są treści settingu.
  - Szablon PR z sekcją „AI usage and verification”.
  - Manifest komponentów design systemu czytelny dla agentów (np. JSON generowany z dokumentacji Storybooka albo `llms.txt`) przenieś do MVP strony; serwer MCP zostaje na później.
  - Dokumenty w `.ai/` są po polsku. Dodaj w README angielskie podsumowanie procesu i jeden przetłumaczony przykład (np. skrót PRD silnika), żeby osoba nieznająca polskiego zrozumiała ten wyróżnik.
- **Kryterium:** README ma sekcję „How this repo is built with AI agents” z odnośnikami do powyższych plików.

### B8. Decyzje architektoniczne jako ADR i pliki procesu (P2)

- **Status (14 grudnia 2026):** naniesione jako wymagania (FR-133 i FR-134 PRD silnika); minimum 8 ADR na wersję pokazową.
- **Dokumenty:** wszystkie stacki; `website-prd.md` FR-137.
- **Problem:** stacki zawierają gotowe decyzje z alternatywami („Rozważane i odrzucone”), ale nie ma katalogu ADR. Brakuje też plików, które pokazują sposób pracy lidera.
- **Zmiana:** `docs/adr/` po angielsku, jeden ADR na decyzję (10–15 na start), np.: monorepo Nx, eksport statyczny Next.js, CSS Modules zamiast Tailwinda, React Aria, Cytoscape i ELK, Drizzle, pg-boss zamiast Redis, Chromium zamiast Paged.js, własny generator liczb losowych, linter (A7), stan w Studiu (B1), brak mikrofrontendów (z uzasadnieniem, kiedy miałyby sens). Do tego `CONTRIBUTING.md`, `CODEOWNERS`, szablony PR i issue, tablica GitHub Projects z kamieniami.
- **Kryterium:** README linkuje do indeksu ADR.

### B9. Next.js tylko jako generator statyczny (P3)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `website-tech-stack.md` 6.1.
- **Problem:** eksport statyczny to dobra decyzja dla tej strony, ale nie pokazuje funkcji serwerowych Next.js (pobieranie danych w Server Components w czasie żądania, Server Actions, cache i rewalidacja, middleware), czyli dużej części możliwości Next.js.
- **Zmiana:** zostaw eksport statyczny w MVP. Dodaj ADR „static first” z warunkami przejścia na renderowanie hybrydowe (etap 2: treści dla wspierających na Patreonie wymagają serwera). Nie wiąż architektury z rozwiązaniami działającymi tylko przy eksporcie statycznym (A14 to ułatwia).
- **Kryterium:** ADR istnieje.

### B10. Repo publiczne (P2)

- **Status (14 grudnia 2026):** naniesione.
- **Dokumenty:** `engine-prd.md` 1.2.
- **Problem:** PRD dopuszcza przełączenie `platform` na prywatne.
- **Zmiana:** dopisz, że repo pozostaje publiczne, a ewentualna zmiana wymaga decyzji właściciela.

---

## C. Porządkowe (P3)

- **C1.** `engine-prd.md` FR-002 i 4.4 odwołują się do `.ai/engine/engine-tech-stack.md`, pozostałe dokumenty do `.ai/init/engine/...`. Ujednolicić ścieżki. **Status:** naniesione.
- **C2.** `website-prd.md` FR-020 i 1.2 stacku: Storybook 10 zamiast 9 (część A3/A8). **Status:** naniesione (także w `website/website-project-details.md`).
- **C3.** `website-prd.md` FR-052: przekierowanie z `/` przy każdej wizycie (część A8). **Status:** naniesione.
- **C4.** `engine-prd.md` FR-073 wymienia „analitykę `web`” jako przykład konsumenta zdarzeń, a strona nie ma analityki zachowań. Zmienić przykład na „testy E2E i Studio”. **Status:** naniesione.
- **C5.** W `engine-tech-stack.md` 13 decyzje 1–4 do potwierdzenia: jeśli właściciel je zatwierdził, oznacz jako przyjęte i przenieś do ADR (B8). **Status:** naniesione: decyzje 1–4 przyjęte, w punkcie 4 wyłącznie ilustracje rastrowe w MVP.

## Decyzje z 14 grudnia 2026

Ustalone z właścicielem w sesji przeglądu, przed naniesieniem zmian:

- Każda pozycja była weryfikowana w dokumentach przed naniesieniem.
- A7: ESLint jako jedyny linter, bez Oxlint w MVP.
- A15: Cloudflare Workers Static Assets jako jedyny hosting strony i Storybooka.
- A6: `contentHash` i `structureHash`; etykiety wyborów, treść, tytuły, opisy i ilustracje są poza `structureHash`.
- A2: wspólny tryb ścisły; brak wyciszeń; `--accept-warnings` w CLI.
- A5: `simulate` tylko ostrzega.
- A10: kamień 2 silnika podzielony na 2a i 2b.
- A11: wersja pokazowa 17 stycznia w węższym zakresie (silnik kamień 1, etap A strony, publiczny Storybook, README, ADR, praca z AI, CI); etap B strony do końca stycznia.
- A3: `repository_dispatch` przez GitHub App z krótkotrwałym tokenem.
- B1–B3: NgRx Signal Store, RxJS z testami marble, Signal Forms, `HttpClient` z interceptorami.
- B4: nagranie Studia obowiązkowe, tryb demo po MVP.
- B5, B6: publiczny Storybook i obowiązkowa wizualna regresja.
- B7: wytyczne niezależne od narzędzia AI (Claude Code i Google Antigravity).
- B10: repo publiczne; zmiana wymaga decyzji właściciela.
- Licencja kodu: MIT; gra demonstracyjna z osobną licencją w swoim katalogu.
- A15: metryki od użytkowników przez `web-vitals` z własnym endpointem (potwierdzone po porównaniu z Cloudflare Web Analytics).
- `zaleznosci.md`, `repozytoria.md` i `mvp-4-gra-steam.md` usunięte.
- C5: decyzje 1–4 stacku silnika przyjęte, ilustracje wyłącznie rastrowe w MVP.

## Do decyzji właściciela

- A13: jeśli sandbox Chromium nie zadziała w CI lub w kontenerze, sposób obejścia.

## Świadomie pominięte (bez zmian)

- Mikrofrontendy: poza zakresem; wystarczy ADR o mikrofrontendach (B8).
- Zewnętrzny monitoring błędów: zgodne z polityką prywatności strony; Studio ma lokalne logi.
- Wybory bibliotek w stackach (Next 16, React 19 z React Compiler, React Aria, Style Dictionary, CodeMirror 6, Cytoscape z ELK, NestJS 11, Drizzle, pg-boss, Vitest 4, Playwright, Testcontainers) są spójne między dokumentami i dobrze uzasadnione.

## Źródła

- [Oxlint: JS plugins alpha (marzec 2026)](https://oxc.rs/blog/2026-03-11-oxlint-js-plugins-alpha)
- [Cloudflare: limity pliku `_headers`](https://developers.cloudflare.com/workers/static-assets/headers/)
- [InfoQ: Angular 22, Signal Forms i Angular Aria gotowe do produkcji](https://infoq.com/news/2026/08/angular-v22-released)

## Rejestr zmian

- 14 grudnia 2026: statusy pozycji i decyzje po naniesieniu zmian.
- 14 grudnia 2026: porządki przed publikacją repo (usunięty kontekst osobisty, licencja MIT, potwierdzone metryki, usunięte nieaktualne dokumenty planu).
