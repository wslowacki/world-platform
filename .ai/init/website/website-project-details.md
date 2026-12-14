> Podsumowanie sesji planowania PRD (dokument źródłowy). Nadrzędne są `website-prd.md` i `website-tech-stack.md`. Decyzje zmienione 14 grudnia 2026 (`.ai/init/przeglad-prd-zmiany.md`):
> - wizualna regresja jest obowiązkowa dla `packages/ui` i `packages/player` (B6), a Storybook 10 jest wdrażany publicznie z `noindex` (B5, C2),
> - hosting to Cloudflare Workers Static Assets zamiast Vercela; build i wdrożenie w GitHub Actions, push do `content` wysyła `repository_dispatch` przez GitHub App zamiast deploy hooka (A3, A15),
> - metryki od użytkowników przez `web-vitals` i własny endpoint zamiast Speed Insights (A15),
> - linter to ESLint zamiast Oxlint (A7),
> - build blokują wyłącznie błędy walidatora; `simulate` daje ostrzeżenia (A5),
> - przekierowanie z `/` przy każdej wizycie, nie tylko pierwszej (C3),
> - odtwarzacz zaczyna się po kamieniu 2a silnika (A10); zgodność zapisu sprawdza `structureHash` (A6),
> - zmiany w `engine-prd.md` (ZS-01 do ZS-06) są naniesione,
> - wersja pokazowa 17 stycznia obejmuje etap A (A11).

<conversation_summary>
<decisions>
1. Główna persona: gracz RPG, który trafia na stronę z social media.
2. Terminy nie mają znaczenia. Wizualna regresja jest obowiązkowa (zmienione 14 grudnia 2026), reszta pierwotnego zakresu zostaje.
3. Silnik (`packages/engine`) jest dopiero planowany zgodnie z `.ai/init/engine/engine-prd.md`. Strona od niego zależy.
4. Żadne treści jeszcze nie istnieją. Prace zaczynają się od 15-minutowej gry testowej.
5. Analityka wypada z MVP.
6. Newsletter wypada z MVP.
7. Odtwarzacz pokazuje jeden paragraf na ekranie.
8. Hosting na Vercelu z generowaniem statycznym. Build klonuje prywatne repo `content` tokenem tylko do odczytu, przebudowę uruchamia deploy hook, a błędy walidacji podają plik, paragraf i opis. Zmienione 14 grudnia 2026: Cloudflare, build w GitHub Actions, `repository_dispatch` przez GitHub App.
9. Strona powstaje w dwóch językach, polskim i angielskim.
10. Identyfikacja wizualna nie istnieje i powstanie od zera. Szczegóły krojów pisma zapadną na etapie designu.
11. Zero AI w grafice: na start tylko typografia i SVG, później własne ilustracje.
12. `packages/tokens` jest niezależny od frameworka. `packages/ui` na początku obsługuje tylko Reacta. Studio w Angularze (MVP 3) zbuduje własne komponenty na tych samych tokenach.
13. Kryteria newslettera i analityki zastępuje test moderowany: co najmniej 5 osób z grupy docelowej, co najmniej 3 kończą grę. Kryteria techniczne zostają.
14. Routing `/pl` i `/en`. Przekierowanie według `Accept-Language` tylko na stronie głównej bez prefiksu i tylko przy pierwszej wizycie. Do tego `hreflang` i wymagana kompletność obu języków. Treść bez tłumaczenia nie trafia do wersji, w której go brakuje.
15. Gra testowa używa wszystkich modułów mechanik: jedna statystyka, 2–3 przedmioty, 2–3 słowa kodowe, rzut kością, game over.
16. Przycisk „wstecz” w przeglądarce wychodzi z gry, stan zapisuje się automatycznie po każdym wyborze. Paragraf nie trafia do URL i nie ma cofania wyborów. Dialogi nie dodają wpisów do historii.
17. Jeden automatyczny zapis na grę, niezależny od języka. Do wyboru „kontynuuj” lub „nowa gra”. Zapis niezgodny z wersją paczki jest usuwany, a gracz dostaje komunikat.
18. Gra demonstracyjna w publicznym `platform` jest neutralna, bez treści settingu, i służy tylko do testów i developmentu. Publiczne wydanie wymaga osobnej mini gry osadzonej w świecie (około 15 minut, PL i EN), która leży w `content`.
19. Komponenty powstają na React Aria Components.
20. Tokeny w formacie W3C Design Tokens, generowane przez Style Dictionary do zmiennych CSS i typów TS. Komponenty stylowane przez CSS Modules. Pilnują tego plugin ESLint i Stylelint.
21. Struktura kolorów: paleta, kolory layoutowe (np. primary background, secondary text), semantyczne (np. success-text, warning-background) i interaktywne. Komponenty nie mogą używać palety.
22. Leksykon jest całkowicie niezależny od gry i w MVP składa się z kilku stron informacyjnych. Flaga `spoiler` wypada.
23. Motyw domyślnie podąża za systemem. Przełącznik ma trzy stany, wybór trafia do `localStorage` i jest ustawiany skryptem inline w `<head>`. Kontrast WCAG AA jest sprawdzany w obu motywach.
24. Odtwarzacz nie ma ustawień czytania. Respektuje tylko `prefers-reduced-motion`.
25. Strona główna: krótki opis świata, główna akcja „Zagraj” i karty prowadzące do sekcji.
26. Leksykon: indeks z podziałem na postacie, miejsca i frakcje oraz osobne strony haseł. Frontmatter: `type`, `title`, `summary`, `related`. Na start 6–9 haseł.
27. Opowiadania w MDX: frontmatter opisany schematem zod, ograniczony zestaw komponentów, błąd przerywa build. Na start jedno opowiadanie.
28. Storybook 10 z `addon-vitest` i `addon-a11y`, uruchamiany tylko lokalnie i w CI, bez publikacji. Do tego test e2e w Playwright przechodzący grę demonstracyjną w obu językach.
29. CI na GitHub Actions: `nx affected` oraz Lighthouse CI z progiem 95 na trzech typach stron.
30. `AGENTS.md` i skille dotyczą wyłącznie kodu (komponenty, tokeny, strony, schematy). Agent AI nie pisze, nie redaguje i nie tłumaczy treści. Repo `content` nie ma `AGENTS.md`, a agent ma zakaz otwierania go.
31. Kolejność prac: design system, potem strona, a odtwarzacz po kamieniu 2 silnika. Przed nim można go prototypować na JSON-ie zgodnym z modelem widoku.
32. Architektura obsługuje wiele gier (`/[lang]/play/[gameId]`), interfejs w MVP pokazuje jedną.
33. Tekst śmierci (game over) określa każda gra w konfiguracji (wymagane pole `gameOver` w każdym języku). Zakończenia to dedykowane paragrafy.
34. Ekran zakończenia i game over ma tylko przycisk „Zagraj ponownie”, a wyjście zapewnia nagłówek trybu skupienia. Restart w trakcie gry wymaga potwierdzenia.
35. Brak skrótów klawiszowych w odtwarzaczu.
36. Strony treści działają bez JavaScriptu. Gra pokazuje komunikat w `<noscript>`. Wspierane są ostatnie 2 wersje przeglądarek i iOS 16+.
37. Strona „O stronie i prywatności” w obu językach oraz deklaracja dostępności.
38. Obrazy Open Graph generowane w buildzie przez `next/og` z trzech szablonów.
39. Schematy treści w `packages/content-schema`. Walidację uruchamia też CLI w CI repo `content`.
40. Kod, dokumentacja, `AGENTS.md`, skille i README po angielsku. Dokumenty w `.ai/` po polsku. Teksty interfejsu w słownikach.
41. Licencje: kod MIT (rozstrzygnięte 14 grudnia 2026), gra demonstracyjna osobno, treści w `content` z zastrzeżeniem wszystkich praw.
42. Rzut kością uruchamia gracz przyciskiem. Wynik jest ogłaszany przez `aria-live`.
43. Wybory niedostępne są widoczne z tekstem warunku i oznaczone `aria-disabled`.
44. W grze nie ma numerów paragrafów.
45. Zmiana języka w trakcie gry zachowuje postęp (test e2e).
46. Gra działa w trybie skupienia. Karta postaci jest dialogiem i pokazuje statystyki, przedmioty i słowa kodowe.
47. Przy braku `localStorage` gra działa bez zapisu i wyświetla komunikat. Przy dwóch kartach zmiany są synchronizowane przez zdarzenie `storage`.
48. Komponenty ogólne trafiają do `packages/ui`. Komponenty znające model widoku (karta postaci, rzut kością, panel zakończenia, renderer rich-text) do `packages/player`.
49. Strona 404 w obu językach i stan błędu w odtwarzaczu.
50. Budżet JS: ≤ 100 KB gzip dla stron treści i ≤ 200 KB dla gry bez paczki. Paczka gry ≤ 150 KB gzip jako ostrzeżenie.
51. Gra zaczyna się od strony tytułowej i wstępu. Zasady są w dialogu, a „kontynuuj” pomija te ekrany.
52. Postać jest gotowa z konfiguracji, bez kreatora.
53. Tokeny ruchu mają wartość 0 ms przy `prefers-reduced-motion`.
54. Dokumentacja każdego komponentu w Storybooku. Testy a11y w obu motywach.
55. Projektowanie od telefonu (mobile-first), ale z pełnym wsparciem desktopu pod Electron i Steam: zakres 360–2560 px, widok Steam Decka, strzałki na liście wyborów. Obsługa pada w MVP 4.
56. SEO: adresy kanoniczne, `hreflang`, mapa strony w obu językach, `robots.txt`, JSON-LD. Treść gry nie trafia do HTML.
57. Własna domena od pierwszego wdrożenia. Podglądy PR mają `noindex`.
58. Pełna blokada AI, bo autor nie chce, żeby AI przetwarzało jego twórczość. Obejmuje:
    - wszystkie boty AI, treningowe i wyszukiwawcze, w `robots.txt` i zaporze,
    - zastrzeżenie TDM,
    - `data-nosnippet` i `max-snippet:0` na stronach z treścią twórczą,
    - `X-Robots-Tag` na paczce gry,
    - listę dozwolonych botów podglądów social media,
    - test w CI.
59. `packages/player` przyjmuje z zewnątrz język, motyw, adapter zapisu, resolver zasobów, `onExit` i sloty. Fonty leżą w `packages/tokens`. Odtwarzacz działa w pełni offline.
60. Cztery widoki testowe: telefon, tablet, Steam Deck, desktop.
61. Wspólny komponent Prose do długiego tekstu w grze, opowiadaniach i leksykonie.
62. Aplikacja desktop pokaże tylko grę. Do `packages/ui` trafiają komponenty potrzebne co najmniej dwóm aplikacjom.
63. Konkretne biblioteki i wersje zostaną opisane w osobnym `website-tech-stack.md`.
64. Własne ikony SVG (8–12), tymczasowo z licencją ISC lub MIT.
65. Cel dostępności: WCAG 2.2 AA plus ręczna lista kontrolna (klawiatura, VoiceOver, NVDA, powiększenie 200%).
66. Opowiadanie to jedna strona z czasem czytania i nawigacją „poprzednie” i „następne”.
67. Tłumaczenia wykonuje człowiek. Językiem domyślnym jest polski.
68. Dane od użytkowników (LCP, INP, CLS) zbiera Vercel Speed Insights. Zmienione 14 grudnia 2026: `web-vitals` z własnym endpointem.
69. Kryterium publicznego linku zastępuje gotowość portfolio: publiczne repo z README i zielone CI.
70. Build uruchamia pełną walidację i `simulate` każdej gry z `content`.
71. Ścisła CSP z hashem skryptu motywu i nagłówki bezpieczeństwa sprawdzane w CI.
72. Plugin ESLint ma reguły `no-raw-color`, `no-palette-token` i `no-hardcoded-ui-text`.
73. Brak podglądów strony dla gałęzi `content`. Podgląd treści robi się lokalnie przez zmienną środowiskową.
74. PRD strony dostaje sekcję „Zależności od silnika”. Zmiany zostaną naniesione w `engine-prd.md`.
75. Przyjęta lista kontrolna wydania (szczegóły w podsumowaniu).
76. Brak zewnętrznego monitoringu błędów w MVP.
77. Renovate, `pnpm audit`, Dependabot alerts i secret scanning.
78. Praca przez PR, ochrona `main`, Conventional Commits, squash merge.
79. Reguły remark (nagłówki, `alt`, teksty linków) tylko dla MDX. Paragrafy gry sprawdza walidator silnika i nie mają nagłówków.
80. Bez PWA. Tylko ikony i `manifest.webmanifest`.
81. Język gry pochodzi z adresu URL.
82. README po angielsku, o ustalonej strukturze.
83. Po wyborze fokus trafia na `<article tabindex="-1">` z ukrytą etykietą.
84. Linki do social media są odłożone.
85. Opcjonalne pole `description` w konfiguracji gry, dla SEO i Open Graph.
86. Tłumaczone adresy z wspólnym identyfikatorem i przekierowaniami 301 z `previousSlugs`.
87. Przełącznik języka na stronie bez tłumaczenia prowadzi do indeksu sekcji.
88. Bez wyszukiwania w leksykonie w MVP.
89. Każdy build zapisuje SHA commita `content`.
90. Typografia, nawigacja główna i sygnalizacja efektów w grze zostają do etapu designu.
</decisions>

<matched_recommendations>
1. Ścieżka główna: wejście z social media → strona główna → „Zagraj” → gra w trybie skupienia → zakończenie z „Zagraj ponownie”.
2. Kontrakt z silnikiem: `packages/player` korzysta tylko z `engine/runtime` i modelu widoku. Zmiany w silniku: wymagane pole `gameOver` i opcjonalne `description` w konfiguracji gry (FR-015).
3. Dostępność odtwarzacza:
   - po wyborze fokus na kontener paragrafu, a przewinięcie na górę,
   - wybory jako lista przycisków z `aria-disabled` i tekstem warunku,
   - rzut kością ogłaszany przez `aria-live`,
   - efekty wyświetlane w treści paragrafu,
   - ręczne testy z VoiceOver i NVDA.
4. Zapis: jeden automatyczny, niezależny od języka. Zgodność z paczką sprawdza skrót, a niezgodny zapis jest odrzucany z komunikatem. Jest obsługa braku `localStorage` i kilku kart.
5. Tokeny: dwa poziomy (paleta → layoutowe, semantyczne i interaktywne), zmienne CSS niezależne od frameworka, tokeny ruchu respektujące `prefers-reduced-motion`. Fonty i `@font-face` w `packages/tokens`.
6. Egzekwowanie design systemu: trzy reguły ESLint z testami, Stylelint dla CSS, reguły granic w Nx.
7. Jakość: każdy komponent (`ui` i `player`) ma story, dokumentację, test interakcji i test a11y w obu motywach. Działa w CI bez publikacji Storybooka.
8. Treści:
   - schematy zod w `packages/content-schema`, wspólne dla buildu strony i CI repo `content`,
   - walidacja w trybie pełnym i `simulate` przerywają build,
   - reguły remark dla MDX.
9. Wielojęzyczność: prefiksy w adresach, tłumaczone adresy powiązane wspólnym identyfikatorem, `hreflang`, wymagana kompletność, tłumaczenia wykonuje człowiek.
10. Ochrona przed AI: blokada wszystkich botów AI (`robots.txt` i zapora), TDM, `data-nosnippet` i `max-snippet:0`, `X-Robots-Tag` na paczce gry, lista dozwolonych botów podglądów, test w CI, neutralna gra demonstracyjna, agent AI bez dostępu do treści.
11. Wydajność: statyczne generowanie i Server Components, budżety JS, odtwarzacz ładowany dopiero na trasie gry, `next/font/local` z fontem zastępczym, Lighthouse CI ≥ 95 na profilu mobilnym, Speed Insights dla danych od użytkowników.
12. Przenośność odtwarzacza do Electrona: wszystko wstrzykiwane przez propsy i adaptery, działanie offline, testy na rozdzielczości Steam Decka, strzałki na liście wyborów.
13. Bezpieczeństwo: ścisła CSP z hashem, nagłówki bezpieczeństwa, token tylko do odczytu, Renovate, audyt zależności, secret scanning.
14. SEO: adresy kanoniczne, mapa strony w obu językach, JSON-LD, obrazy Open Graph z `next/og`, własna domena, `noindex` na podglądach.
15. Dokumentacja i portfolio: README po angielsku z diagramem pakietów i ADR, osobny `website-tech-stack.md`, sekcja „Zależności od silnika” w PRD.
</matched_recommendations>

<prd_planning_summary>
**Produkt i problem**

Strona świata to publiczna witryna settingu RPG w dwóch językach (PL i EN). Gracz RPG trafiający z social media może na niej poznać świat (leksykon, opowiadania) i za darmo zagrać w około 15-minutową mini grę paragrafową w przeglądarce. Strona buduje odbiorców przyszłych wydań (PDF na DriveThruRPG, Patreon, gra na Steamie). Równolegle repo `platform` pełni funkcję portfolio: design system, testy, CI i praca z agentami AI przy kodzie.

**a. Główne wymagania funkcjonalne**

1. Design system:
   - `packages/tokens` niezależny od frameworka: W3C Design Tokens → Style Dictionary → zmienne CSS, typy TS, `@font-face`. Paleta, kolory layoutowe, semantyczne i interaktywne, typografia, odstępy, ruch, punkty przełamania. Motyw jasny i ciemny z kontrastem WCAG AA.
   - `packages/ui` na React Aria Components: Button, Link, Heading/Text, Card, Dialog, Disclosure, Tabs, ChoiceList, ThemeToggle, LanguageSwitcher, Prose i własne ikony SVG.
   - Storybook 10 lokalnie i w CI, z dokumentacją, testami interakcji i a11y w obu motywach i 4 widokach. Wizualna regresja obowiązkowa, Storybook publiczny (zmienione 14 grudnia 2026).
   - Plugin ESLint (`no-raw-color`, `no-palette-token`, `no-hardcoded-ui-text`) i Stylelint.
   - `AGENTS.md` i skille tylko dla kodu.
2. Strona (`apps/web`, Next.js, generowanie statyczne):
   - strona główna z akcją „Zagraj”,
   - leksykon (indeks i 6–9 haseł),
   - opowiadania w MDX (na start 1),
   - strona „O stronie i prywatności”, deklaracja dostępności, 404,
   - nawigacja z linkiem pomijającym i `aria-current`,
   - routing `/pl` i `/en` z tłumaczonymi adresami.
3. Odtwarzacz (`packages/player`):
   - jeden paragraf na ekranie w trybie skupienia,
   - strona tytułowa, wstęp i dialog z zasadami,
   - karta postaci w dialogu,
   - rzut kością przyciskiem,
   - niedostępne wybory widoczne z warunkiem,
   - tekst game over z konfiguracji gry i przycisk „Zagraj ponownie”,
   - automatyczny zapis,
   - zmiana języka bez utraty postępu,
   - działanie offline,
   - wszystkie zależności zewnętrzne wstrzykiwane (pod Electrona w MVP 4).
4. Pipeline treści: build pobiera `content` (SHA zapisywany w buildzie) i uruchamia pełną walidację silnika, `simulate` oraz walidację frontmattera i MDX. Każdy błąd przerywa build. Deploy hook po pushu do `content`. Zmienione 14 grudnia 2026: build przerywają tylko błędy walidatora (`simulate` ostrzega), wdrożenie przez `repository_dispatch`.
5. SEO i social media: tytuły, opisy, adresy kanoniczne, `hreflang`, mapa strony, `robots.txt`, JSON-LD, obrazy Open Graph.
6. Ochrona przed AI: blokada botów, TDM, ograniczenie fragmentów w wynikach wyszukiwania, lista dozwolonych botów podglądów, test w CI.
7. Bezpieczeństwo i utrzymanie: CSP z hashem, nagłówki bezpieczeństwa, Renovate, audyt, ochrona `main`, Conventional Commits.

**b. Kluczowe historie i ścieżki użytkownika**

- Gracz klika link w social media, ląduje na stronie w języku posta, widzi opis świata i akcję „Zagraj”.
- Gracz rozpoczyna grę, czyta wstęp, podejmuje decyzje, rzuca kością, sprawdza kartę postaci i dochodzi do zakończenia lub śmierci, a potem gra ponownie.
- Gracz wraca później i klika „Kontynuuj”. Jeśli gra została zaktualizowana, dostaje komunikat i zaczyna od nowa.
- Gracz zmienia język w trakcie gry, a postęp zostaje.
- Gracz korzystający z czytnika ekranu lub tylko z klawiatury przechodzi całą grę.
- Czytelnik przegląda leksykon i czyta opowiadanie, które kończy się zachętą do gry.
- Autor pushuje treści do `content`. CI waliduje je, a strona się przebudowuje albo build kończy się czytelnym błędem.
- Deweloper lub agent AI tworzy komponent według skilla. Linter wymusza tokeny, a CI testy.

**c. Kryteria sukcesu i pomiar**

- Lighthouse ≥ 95 w każdej kategorii na profilu mobilnym (Lighthouse CI na stronie głównej, w grze i na stronie hasła).
- Dane od użytkowników (zmienione 14 grudnia 2026: `web-vitals` zamiast Speed Insights): LCP < 2,5 s, INP < 200 ms, CLS < 0,1.
- Test moderowany: co najmniej 5 osób z grupy docelowej, co najmniej 3 kończą grę.
- Każdy komponent ma story, test a11y bez błędów w obu motywach i opcjonalnie zrzut w wizualnej regresji, sprawdzane w CI.
- Gotowość portfolio: publiczne repo z README i zielone CI na `main`.
- Lista kontrolna wydania:
  - domena i HTTPS,
  - mini gra osadzona w świecie, w PL i EN, przechodzi walidację i `simulate`,
  - 6–9 haseł i 1 opowiadanie w obu językach,
  - Lighthouse ≥ 95,
  - ręczna lista kontrolna a11y,
  - test blokady botów AI i podglądów w social media,
  - strona prywatności i deklaracja dostępności,
  - komplet stories i testów.

**Ograniczenia i zależności**

- Strona zależy od niezrealizowanego jeszcze silnika. Odtwarzacz powstaje po kamieniu 2 silnika.
- Silnik wymaga zmian: `gameOver` (wymagane) i `description` (opcjonalne) w konfiguracji gry. Gra demonstracyjna musi być neutralna.
- Poza zakresem: konta, Patreon, płatności, CMS, komentarze, MCP, analityka, newsletter, monitoring błędów, PWA, wyszukiwanie, linki do social media, obsługa pada, powiązanie leksykonu z grą.
</prd_planning_summary>

<unresolved_issues>
1. Typografia: konkretne kroje (OFL, z polskimi znakami) do ustalenia na etapie designu.
2. Nawigacja główna (desktop i telefon) wstępnie zaakceptowana, ostatecznie do ustalenia na etapie designu.
3. Sygnalizacja efektów w grze (zdobyte przedmioty, utrata zdrowia, wskaźnik zmian karty postaci) do ustalenia na etapie designu.
4. Social media: wybór platform i miejsca na linki odłożone. Do doprecyzowania, jakie karty ma strona główna bez linków do social media.
5. Konkretne biblioteki i wersje (Next.js, React, Storybook, Style Dictionary, rozwiązanie i18n) do opisania w `website-tech-stack.md`.
6. Rozstrzygnięte 14 grudnia 2026: zmiany w `engine-prd.md` (`gameOver`, `description`, neutralna gra demonstracyjna) są naniesione.
7. Mini gra osadzona w świecie oraz treści leksykonu i opowiadania jeszcze nie istnieją. Autor (bez AI) i tłumacz-człowiek dla wersji angielskiej nie są wskazani.
8. Rozstrzygnięte 14 grudnia 2026: wizualna regresja obowiązkowa (Playwright ze zrzutami w repo).
9. Nazwa settingu i domeny nie są ustalone.
10. Ostateczny twardy limit rozmiaru paczki gry zapadnie po zbudowaniu pierwszej prawdziwej gry.
</unresolved_issues>
</conversation_summary>

## Rejestr zmian

- 14 grudnia 2026: nota o zmienionych decyzjach oraz poprawki C2, A7, B6 po przeglądzie `.ai/init/przeglad-prd-zmiany.md`.
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
