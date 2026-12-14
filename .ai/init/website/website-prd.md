# Dokument wymagań produktu (PRD) - World Website

## 1. Przegląd produktu

### 1.1. Opis

World Website to publiczna, dwujęzyczna (polski i angielski) strona settingu RPG razem z design systemem, który tworzy jego identyfikację wizualną. Gracz RPG, który trafia na stronę z social media, może:

- poznać świat przez leksykon (postacie, miejsca, frakcje) i opowiadania,
- za darmo zagrać w około 15-minutową mini grę paragrafową w przeglądarce, odtwarzaną przez silnik World Engine.

Strona buduje odbiorców przyszłych wydań: PDF na DriveThruRPG, Patreona i gry na Steamie. Równolegle publiczne repozytorium `platform` pełni funkcję portfolio: design system, testy, CI i praca z agentami AI przy kodzie.

### 1.2. Umiejscowienie w repozytorium

Wszystko powstaje w publicznym monorepo `platform` (Nx i pnpm workspaces):

- `packages/tokens`: tokeny design systemu, niezależne od frameworka (zmienne CSS, typy TS, surowy JSON, `@font-face`, pliki fontów, style bazowe).
- `packages/ui`: komponenty React oparte na React Aria Components.
- `packages/eslint-plugin-ds`: własny plugin reguł ESLint pilnujący używania tokenów i słowników tekstów. ESLint jest jedynym linterem w monorepo.
- `packages/player`: odtwarzacz gry w React, korzysta wyłącznie z `engine/runtime`.
- `packages/content-schema`: schematy zod frontmattera leksykonu i opowiadań, wspólne dla buildu strony i CLI.
- `apps/docs`: Storybook 10, uruchamiany lokalnie i w CI oraz wdrażany publicznie z `main` (z `noindex`).
- `apps/web`: strona w Next.js (App Router, generowanie statyczne). W czasie buildu korzysta z `engine/compiler` i `engine/export`.

Treści settingu (mini gra, leksykon, opowiadania) leżą w prywatnym repozytorium `content`. W `platform` jest tylko neutralna gra demonstracyjna bez treści settingu.

Konkretne biblioteki i wersje opisuje osobny dokument `.ai/init/website/website-tech-stack.md`.

### 1.3. Architektura na poziomie produktu

- `packages/tokens` nie zależy od żadnego frameworka. Korzysta z niego `packages/ui`, a w przyszłości Studio w Angularze (MVP 3) i aplikacja desktop (MVP 4).
- `packages/ui` zawiera tylko komponenty ogólne, potrzebne co najmniej dwóm aplikacjom. Nie zna modelu gry.
- `packages/player` zawiera komponenty znające model widoku silnika: renderer rich-text, kartę postaci, rzut kością, panel zakończenia i ekran game over. Nie importuje niczego z Next.js ani z `apps/web`. Wszystkie zależności od środowiska dostaje z zewnątrz, żeby działał bez zmian w Electronie:
  - język,
  - motyw,
  - adapter zapisu,
  - resolver zasobów,
  - `onExit`,
  - sloty na treść nagłówka i panelu końcowego.
- `apps/web` generuje strony statycznie. Strony treści to Server Components z minimalnym JavaScriptem po stronie klienta. Odtwarzacz ładuje się tylko na trasie gry.
- Granice importów wymuszają reguły Nx `enforce-module-boundaries`. Przykład: `packages/player` nie może importować `engine/compiler`, `engine/export` ani `next/*`.

### 1.4. Użytkownicy

- Gracz RPG (persona główna): trafia z linku w social media, najczęściej na telefonie. Chce szybko zrozumieć, o czym jest świat, i spróbować gry bez rejestracji.
- Czytelnik: przegląda leksykon i czyta opowiadania.
- Gracz korzystający z technologii asystujących: czytnik ekranu (VoiceOver, NVDA), wyłącznie klawiatura albo powiększenie tekstu.
- Autor treści (właściciel projektu): pisze i tłumaczy treści w repo `content` bez udziału AI i publikuje je przez push.
- Twórca platformy (ta sama osoba w innej roli): rozwija design system, stronę i odtwarzacz, także z pomocą agenta AI przy kodzie.

### 1.5. Zależności od silnika

Strona zależy od World Engine (`.ai/init/engine/engine-prd.md`), który nie jest jeszcze zrealizowany. Wymagane zmiany i uzgodnienia w PRD silnika:

- ZS-01: Konfiguracja gry (FR-015 silnika) dostaje wymagane pole `gameOver` z tekstem śmierci w każdym języku i opcjonalnym miejscem na ilustrację. Brak tekstu w walidowanym języku to błąd walidacji.
- ZS-02: Konfiguracja gry dostaje opcjonalne pole `description` w każdym języku: krótki opis bez spoilerów dla SEO i Open Graph.
- ZS-03: Model widoku (FR-072 silnika) zwraca tekst `gameOver` przy game over.
- ZS-04: Gra demonstracyjna w `platform` jest neutralna, bez postaci, miejsc i frakcji settingu. Używa każdego modułu mechanik co najmniej raz.
- ZS-05: Odtwarzacz korzysta z zapisu i wczytania stanu z `engine/runtime` (FR-067 i FR-075 silnika). Zapis jest niezależny od języka. Niezgodny `structureHash` paczki oznacza odrzucenie zapisu, a zmiana wyłącznie tekstów zapisów nie unieważnia (FR-080a silnika).
- ZS-06: Build strony korzysta z funkcji kontroli publikacji silnika (FR-082a): walidacja w trybie pełnym, `simulate` jako ostrzeżenia i eksport paczki (FR-080 silnika). Build blokują wyłącznie błędy walidatora.

Zmiany ZS-01 do ZS-06 są naniesione w `engine-prd.md` (sekcja 1.7, status „naniesione”).

### 1.6. Kolejność realizacji

1. Etap A, design system:
   - tokeny i motywy,
   - komponenty `packages/ui`,
   - Storybook z testami i wizualną regresją, wdrożony publicznie,
   - plugin ESLint i Stylelint,
   - `AGENTS.md` i skille.
2. Etap B, strona:
   - routing PL i EN, nawigacja,
   - strona główna, leksykon, opowiadania, strony informacyjne,
   - SEO, ochrona przed AI, nagłówki bezpieczeństwa,
   - pipeline treści dla MDX.
3. Etap C, odtwarzacz: zaczyna się po kamieniu 2a silnika (eksport paczki, stabilny model widoku, `gameOver`, `structureHash`). Wcześniej dozwolony jest prototyp na ręcznie przygotowanym JSON-ie zgodnym ze schematem modelu widoku. Do kamienia 2b silnika build strony waliduje gry w trybie szybkim plus statycznymi regułami trybu pełnego, bez `simulate`.
4. Etap D, wydanie: mini gra osadzona w świecie, komplet treści w obu językach, lista kontrolna wydania (sekcja 6.6).

Wersja pokazowa (`.ai/init/mvp.md`, 17 stycznia) obejmuje etap A z publicznym Storybookiem. Etap B kończy się do końca stycznia. Pozostałe terminy nie są wiążące.

## 2. Problem użytkownika

### 2.1. Główny problem

Setting nie ma miejsca, w którym gracz RPG może poznać świat i za darmo spróbować gry. Bez tego nie ma z czego budować odbiorców dla PDF na DriveThruRPG, Patreona i gry na Steamie.

### 2.2. Problemy szczegółowe

- Gracz trafiający z social media ocenia projekt w kilka sekund, najczęściej na telefonie. Wolna strona, przesunięcia układu albo brak jasnej akcji kończą wizytę.
- Gry paragrafowe w przeglądarce rzadko są dostępne dla czytników ekranu i klawiatury. Zmiana treści po wyborze często nie jest ogłaszana, a fokus ginie.
- Treści settingu są twórczością autora. Autor nie chce, żeby modele AI trenowały na nich ani je przetwarzały.
- Ta sama gra ma trafić na stronę, a później do aplikacji desktop na Steamie. Odtwarzacz związany z frameworkiem strony wymagałby przepisania.
- Identyfikacja wizualna nie istnieje. Bez spójnego systemu tokenów i komponentów każda nowa strona i każda aplikacja platformy (Studio, desktop) wyglądałaby inaczej.
- Błędna treść (zepsuta gra, brak tłumaczenia, niepoprawny frontmatter) nie może trafić na produkcję.

### 2.3. Wartość dla użytkownika

- Gracz: darmowa, krótka gra bez rejestracji, działająca na telefonie i desktopie, w jego języku, z zapamiętanym postępem.
- Gracz korzystający z technologii asystujących: pełne przejście gry i przeglądanie treści z czytnikiem ekranu lub tylko klawiaturą.
- Czytelnik: szybkie, czytelne strony o świecie w jasnym i ciemnym motywie.
- Autor: publikacja treści przez push do repo, z automatyczną walidacją i ochroną twórczości przed AI.
- Twórca platformy: design system wielokrotnego użytku dla strony, Studia i aplikacji desktop. Spójność wymuszają linter i testy.

## 3. Wymagania funkcjonalne

### 3.1. Tokeny

- FR-001: Źródłem tokenów jest JSON w formacie W3C Design Tokens w `packages/tokens`. Style Dictionary generuje z niego zmienne CSS, typy TypeScript i surowy JSON.
- FR-002: Kategorie tokenów: kolory, typografia, odstępy, promienie, cienie, ruch (czasy i krzywe), punkty przełamania, rozmiary celów dotyku, szerokość kolumny tekstu.
- FR-003: Kolory mają cztery grupy:
  - paleta: surowe wartości, używane tylko wewnątrz `packages/tokens`,
  - kolory layoutowe: powierzchnie i struktura, np. `background.primary`, `text.secondary`, obramowania, separatory, nakładki,
  - kolory semantyczne: znaczenie, np. `success.text`, `warning.background`, `error.border`,
  - kolory interaktywne: przyciski, linki, fokus i ich stany, np. `interactive.primary.bg-hover`, `interactive.focus-ring`.
- FR-004: Komponenty używają wyłącznie kolorów layoutowych, semantycznych i interaktywnych. Motyw podmienia tylko te trzy grupy.
- FR-005: Konwencja nazw tokenów to `kategoria.rola.właściwość-stan`. Opisuje ją dokumentacja tokenów i skill „nowy token”.
- FR-006: Tokeny ruchu mają wartość 0 ms w `@media (prefers-reduced-motion: reduce)`.
- FR-007: `packages/tokens` dostarcza pliki fontów, deklaracje `@font-face` i style bazowe (reset, typografia). Pakiet nie zależy od żadnego frameworka.
- FR-008: Typografia używa co najmniej jednej i co najwyżej dwóch rodzin fontów z licencją OFL, z polskimi znakami, w podzbiorach latin i latin-ext. Skala typograficzna jest płynna (`clamp()`). Konkretne kroje wybiera etap designu.

### 3.2. Motywy

- FR-009: Design system ma motyw jasny i ciemny, przełączane atrybutem `data-theme` na elemencie `html`.
- FR-010: Domyślnie motyw podąża za `prefers-color-scheme`. Przełącznik ma trzy stany: systemowy, jasny, ciemny.
- FR-011: Wybór motywu jest zapisywany w `localStorage`. Mały skrypt inline w `<head>` ustawia go przed pierwszym malowaniem strony, bez mignięcia motywu i bez przesunięć układu.
- FR-012: Wszystkie pary tekst i tło oraz obramowania komponentów interaktywnych w obu motywach spełniają kontrast WCAG 2.2 AA. Sprawdza to automatyczny test tokenów.

### 3.3. Komponenty

- FR-013: `packages/ui` zawiera 8–10 komponentów opartych na React Aria Components: Button, Link, Heading/Text, Card, Dialog, Disclosure, Tabs, ChoiceList, ThemeToggle, LanguageSwitcher, a także Prose i zestaw ikon.
- FR-014: Każdy komponent interaktywny ma pełną obsługę klawiatury zgodną z wzorcami WAI-ARIA i widoczny fokus zgodny z WCAG 2.4.11.
- FR-015: ChoiceList to lista przycisków nawigowana Tabem oraz strzałkami w górę i w dół. Pozycje mogą być oznaczone jako niedostępne (`aria-disabled`) z tekstem powodu. Komponent nie zna modelu gry.
- FR-016: Prose to komponent długiego tekstu z tokenami do czytania (interlinia, odstępy między akapitami, cytaty, dialogi, maksymalna szerokość kolumny około 65 znaków). Używają go odtwarzacz, opowiadania i leksykon.
- FR-017: Ikony to własny zestaw SVG (8–12 ikon) w stylu ornamentów settingu, z `currentColor` i tokenem rozmiaru. Do czasu narysowania własnych można używać ikon z licencją ISC lub MIT, oznaczonych do wymiany. Ikona obok tekstu ma `aria-hidden`. Ikona bez tekstu wymaga `aria-label`, co wymuszają typy propsów.
- FR-018: Cele dotyku elementów interaktywnych mają co najmniej 44×44 px.
- FR-019: Komponenty projektowane są od telefonu (mobile-first), z container queries tam, gdzie układ zależy od miejsca. Działają poprawnie w zakresie szerokości 360–2560 px.

### 3.4. Storybook i testy komponentów

- FR-020: `apps/docs` to Storybook 10, uruchamiany lokalnie i budowany oraz testowany w CI. Statyczny build z `main` jest wdrażany publicznie na tym samym hostingu co strona, z `noindex`. Link do Storybooka jest w README.
- FR-021: Każdy komponent z `packages/ui` i `packages/player` ma:
  - stories wszystkich wariantów i stanów,
  - stronę dokumentacji: zastosowanie, kiedy go nie używać, warianty, obsługa klawiatury, uwagi o czytnikach ekranu, użyte tokeny,
  - test interakcji,
  - test dostępności axe bez błędów.
- FR-022: Testy interakcji i dostępności działają przez `addon-vitest` i `addon-a11y`, w obu motywach (parametr globalny). Błąd axe przerywa test.
- FR-023: Storybook definiuje cztery widoki: telefon (390×844), tablet (820×1180), Steam Deck (1280×800) i desktop (1920×1080). Komponenty odtwarzacza są testowane co najmniej na widoku telefonu i Steam Decka.
- FR-024: Wizualna regresja jest obowiązkowa dla `packages/ui` i `packages/player`: zrzuty w obu motywach, na widoku telefonu i desktopu, przez Playwright w kontenerze, trzymane w repo. CI blokuje merge przy różnicy zrzutów bez ich aktualizacji.
- FR-025: Stories i przykłady w dokumentacji używają wyłącznie neutralnych tekstów, bez treści settingu.

### 3.5. Egzekwowanie design systemu

- FR-026: `packages/eslint-plugin-ds` zawiera reguły ESLint:
  - `no-raw-color`: zakaz literałów kolorów w plikach TS i TSX,
  - `no-palette-token`: zakaz użycia tokenów palety poza `packages/tokens`,
  - `no-hardcoded-ui-text`: zakaz napisów w JSX w `apps/web` i `packages/player`, z pominięciem testów i stories.
- FR-027: Każda reguła ma testy jednostkowe i opis z przykładami poprawnego i błędnego kodu.
- FR-028: Stylelint w plikach CSS zabrania literałów kolorów, wartości odstępów i czasów animacji spoza tokenów oraz odwołań do tokenów palety.
- FR-029: Lint uruchamia się lokalnie i w CI. Naruszenie reguły przerywa CI.

### 3.6. AGENTS.md i skille

- FR-030: Główny `AGENTS.md` repo `platform` i zagnieżdżony `apps/web/AGENTS.md` (wymagania wspólne: FR-129 do FR-134 PRD silnika) po angielsku zawierają:
  - mapę pakietów i granice importów,
  - komendy Nx,
  - odnośniki do reguł lintera,
  - zakaz otwierania repo `content` oraz tworzenia, redagowania i tłumaczenia treści settingu.
- FR-031: Skille dotyczą wyłącznie kodu:
  - „nowy komponent”: React Aria, tokeny, story, dokumentacja, test interakcji i a11y, eksport,
  - „nowy token”: źródło, generowanie, kontrast w obu motywach, konwencja nazw,
  - „nowa strona”: routing PL i EN, słowniki, SEO, testy.
- FR-032: Każdy skill kończy się listą komend, które agent musi uruchomić i które muszą przejść, zanim uzna zadanie za skończone. Te same komendy egzekwuje git hook `pre-push` i CI, niezależnie od narzędzia AI (Claude Code, Google Antigravity).
- FR-032a: Manifest komponentów design systemu czytelny dla agentów (JSON generowany z dokumentacji Storybooka albo `llms.txt`): lista komponentów, propsy, warianty, użyte tokeny i link do dokumentacji. Generowany w CI, więc nie rozjeżdża się z kodem.
- FR-033: Repo `content` nie ma `AGENTS.md` ani skilli. Puste pliki treści z poprawnym frontmatterem autor tworzy komendą CLI silnika z szablonu (`world new lexicon|story --lang pl` w `apps/cli`).

### 3.7. Struktura strony i nawigacja

- FR-034: Strona ma sekcje:
  - strona główna,
  - gra (`/[lang]/play/[gameId]`),
  - leksykon (indeks i strony haseł),
  - opowiadania (lista i strony opowiadań),
  - „O stronie i prywatności”,
  - deklaracja dostępności,
  - 404.
- FR-035: Nawigacja główna na desktopie to poziome menu z przełącznikami motywu i języka. Na telefonie to przycisk menu otwierający dialog z pełną listą i przełącznikami. Link „Zagraj” jest wyróżniony wizualnie. Ostateczny układ ustala etap designu.
- FR-036: Pierwszy element fokusu to link „Przejdź do treści”. Bieżąca strona w nawigacji ma `aria-current="page"`.
- FR-037: Stopka zawiera nawigację, informację o prawach autorskich i linki do strony „O stronie i prywatności”, deklaracji dostępności i repozytorium.
- FR-038: Strony treści (główna, leksykon, opowiadania, informacyjne, 404) działają w pełni bez JavaScriptu.
- FR-039: Strona 404 istnieje w obu językach i zawiera linki do strony głównej, leksykonu i gry.

### 3.8. Strona główna

- FR-040: Strona główna zawiera krótki opis świata (2–3 zdania), główną akcję „Zagraj” z informacją o czasie gry (około 15 minut, bez rejestracji) oraz karty prowadzące do leksykonu i opowiadań.
- FR-041: Pierwszy widok strony głównej nie wymaga JavaScriptu i nie zawiera dużych obrazów rastrowych. Identyfikację budują typografia i ornamenty SVG.

### 3.9. Leksykon

- FR-042: Leksykon jest niezależny od gry: nie czyta stanu gry ani zapisu.
- FR-043: Indeks leksykonu grupuje hasła według typu (postacie, miejsca, frakcje).
- FR-044: Każde hasło ma osobną stronę. Frontmatter zawiera `id` (wspólny dla wersji językowych), `type`, `title`, `summary`, `slug`, opcjonalnie `related` (lista identyfikatorów haseł) i `previousSlugs`.
- FR-045: Strona hasła pokazuje powiązane hasła wygenerowane z `related`.
- FR-046: W MVP nie ma wyszukiwania ani filtrowania.

### 3.10. Opowiadania

- FR-047: Opowiadania to pliki MDX w repo `content`. Frontmatter zawiera `id` (wspólny dla wersji językowych), `title`, `summary`, `date`, `slug`, opcjonalnie `previousSlugs`. Czas czytania liczy build.
- FR-048: W MDX dozwolony jest tylko ograniczony zestaw komponentów design systemu (cytat, przypis, separator). Niedozwolony komponent przerywa build.
- FR-049: Opowiadanie to jedna strona w komponencie Prose. Ma czas czytania w nagłówku, nawigację „poprzednie” i „następne” na dole oraz odnośnik do gry jako główną akcję na końcu.
- FR-050: Lista opowiadań jest posortowana od najnowszego.

### 3.11. Wielojęzyczność

- FR-051: Strona istnieje w wersji polskiej i angielskiej, pod prefiksami `/pl` i `/en`. Językiem domyślnym jest polski.
- FR-052: Wejście na adres bez prefiksu przekierowuje według `Accept-Language` przy każdej wizycie (bez ciasteczek nie da się wykryć pierwszej wizyty; przełącznik języka zawsze prowadzi do adresów z prefiksem). Przy braku dopasowania prowadzi do `/pl`.
- FR-053: Adresy haseł i opowiadań są tłumaczone. Wersje językowe łączy wspólny `id`. Zmiana adresu po publikacji generuje przekierowanie 301 z `previousSlugs`.
- FR-054: Przełącznik języka przenosi do odpowiednika bieżącej strony w drugim języku. Gdy odpowiednika brak, przenosi do indeksu tej samej sekcji i pokazuje informację, że strona nie jest dostępna w tym języku.
- FR-055: Hasło lub opowiadanie bez tłumaczenia nie jest publikowane w języku, którego brakuje, i nie ma `hreflang` do brakującej wersji.
- FR-056: Gra jest publikowana tylko w językach, w których jest kompletna (walidacja silnika z `--lang`). Mini gra w publicznym wydaniu musi być kompletna w obu językach.
- FR-057: Wszystkie teksty interfejsu (strona i odtwarzacz) pochodzą ze słowników PL i EN. Nie są wpisane na sztywno w komponentach.
- FR-058: Tłumaczenia treści wykonuje człowiek, bez użycia AI.

### 3.12. Odtwarzacz: przebieg gry

- FR-059: Trasa gry to `/[lang]/play/[gameId]`. Język gry pochodzi z adresu URL. Architektura obsługuje wiele gier, a interfejs MVP pokazuje jedną.
- FR-060: Gra działa w trybie skupienia. Uproszczony nagłówek zawiera nazwę settingu jako link wyjścia z gry, przycisk karty postaci, przycisk zasad, przełącznik motywu i przełącznik języka. Nie ma stopki ani pełnego menu.
- FR-061: Nowa gra zaczyna się od strony tytułowej i wstępu (strony poza numeracją z paczki gry) z przyciskiem „Rozpocznij”. Zasady są dostępne w dialogu z nagłówka.
- FR-062: Przy istniejącym zapisie ekran startowy oferuje „Kontynuuj” i „Nowa gra”. „Kontynuuj” pomija stronę tytułową i wstęp.
- FR-063: Na ekranie jest jeden paragraf: tekst w komponencie Prose, teksty efektów z modelu widoku i lista wyborów. W grze nie ma numerów paragrafów.
- FR-064: Teksty efektów (np. zdobyty przedmiot, utrata statystyki) są wyświetlane jako część treści paragrafu. Sposób ich wyróżnienia ustala etap designu. Nie mogą być rozróżniane wyłącznie kolorem.
- FR-065: Wybory niedostępne są widoczne, oznaczone `aria-disabled` i opisane tekstem warunku z modelu widoku (np. „Jeśli masz Klucz”).
- FR-066: Rzut kością uruchamia gracz przyciskiem „Rzuć kością”. Wynik jest pokazany jako tekst (np. „Wyrzucono 4”) i ogłoszony przez `aria-live="polite"`. Wybory zależne od rzutu odblokowują się po rzucie. Animacja rzutu jest pomijana przy `prefers-reduced-motion`. Ponieważ generator liczb jest deterministyczny i zapisany w stanie, odświeżenie strony nie zmienia wyniku.
- FR-067: Karta postaci to dialog dostępny na każdej szerokości ekranu. Pokazuje statystyki (wartość bieżąca), przedmioty z ilościami i słowa kodowe, każdą grupę z nagłówkiem i pustym stanem (np. „Brak przedmiotów”). Zamyka się Escape, przyciskiem zamknięcia i kliknięciem w tło.
- FR-068: Postać jest gotowa, z wartościami początkowymi z konfiguracji gry. Nie ma kreatora postaci.
- FR-069: Zakończenia to dedykowane paragrafy. Paragraf zakończenia pokazuje swój tekst i panel końcowy z jednym przyciskiem „Zagraj ponownie”. Panel ma slot na przyszłe linki, domyślnie pusty.
- FR-070: Game over (śmierć) pokazuje ekran z tekstem `gameOver` z konfiguracji gry w bieżącym języku i przyciskiem „Zagraj ponownie”.
- FR-071: Na ekranie zakończenia i game over fokus trafia na przycisk „Zagraj ponownie”, a zapis gry jest usuwany.
- FR-072: „Zacznij od nowa” w trakcie gry (dostępne w nagłówku) otwiera dialog potwierdzenia z informacją o utracie postępu. Domyślny fokus jest na „Anuluj”. Na ekranie zakończenia i game over restart nie wymaga potwierdzenia.
- FR-073: Paragraf nie jest zapisywany w adresie URL. Nie ma cofania wyborów. Przycisk „wstecz” w przeglądarce wychodzi z gry. Dialogi nie dodają wpisów do historii przeglądarki.
- FR-074: Odtwarzacz nie ma skrótów klawiszowych ani ustawień czytania. Respektuje `prefers-reduced-motion` i ustawienia powiększenia przeglądarki.
- FR-075: Zmiana języka w trakcie gry przenosi do tej samej gry w drugim języku z zachowaniem postępu.
- FR-076: Gdy paczka gry nie wczyta się lub jest uszkodzona, odtwarzacz pokazuje stan błędu z przyciskiem „Spróbuj ponownie”. Błędy renderowania przechwytuje granica błędów (error boundary).
- FR-077: Podczas wczytywania paczki widoczny jest stan ładowania, który nie powoduje przesunięć układu.
- FR-078: Bez JavaScriptu trasa gry pokazuje w `<noscript>` komunikat w języku strony, że gra wymaga JavaScriptu.

### 3.13. Odtwarzacz: zapis postępu

- FR-079: Stan gry jest zapisywany automatycznie po każdym wyborze i rzucie przez adapter zapisu. Na stronie adapter korzysta z `localStorage`.
- FR-080: Na każdą grę przypada jeden zapis, pod kluczem zależnym od `gameId`, a nie od języka.
- FR-081: Wczytanie zapisu korzysta z `engine/runtime`. Zapis niezgodny ze `structureHash` bieżącej paczki, z wersją formatu albo uszkodzony jest odrzucany i usuwany. Poprawka wyłącznie tekstów gry (np. literówki) nie unieważnia zapisów. Gracz widzi komunikat, że gra została zaktualizowana i trzeba zacząć od nowa.
- FR-082: Gdy `localStorage` jest niedostępny lub pełny, gra działa normalnie i pokazuje jednorazowy, nieblokujący komunikat, że postęp nie zostanie zachowany.
- FR-083: Gdy gra jest otwarta w dwóch kartach i jedna zapisze nowszy stan, druga (przez zdarzenie `storage`) pokazuje komunikat z przyciskiem „Wczytaj aktualny postęp”. Nie nadpisuje zapisu bez wiedzy gracza.
- FR-084: Zapis gry i wybrany motyw to jedyne dane, które strona przechowuje w przeglądarce.

### 3.14. Odtwarzacz: dostępność

- FR-085: Po wyborze widok przewija się na górę, a fokus trafia na kontener paragrafu (`<article tabindex="-1">`) z ukrytą etykietą ze słownika (np. „Nowy fragment historii”). Kontener nie ma widocznej obwódki fokusu.
- FR-086: Teksty efektów są częścią treści paragrafu i nie mają osobnego `aria-live`, żeby czytnik ich nie dublował.
- FR-087: Po otwarciu dialogu fokus trafia do dialogu, a po zamknięciu wraca na element, który go otworzył.
- FR-088: Całą grę da się przejść wyłącznie klawiaturą: Tab i Shift+Tab, Enter i spacja na wyborach, strzałki w liście wyborów, Escape zamykający dialogi.
- FR-089: Odtwarzacz poprawnie działa z VoiceOver (iOS, macOS) i NVDA (Windows) oraz przy powiększeniu tekstu do 200%. Weryfikuje to ręczna lista kontrolna przed wydaniem.

### 3.15. Odtwarzacz: przenośność

- FR-090: `packages/player` przyjmuje przez propsy: `language`, `theme`, adapter zapisu, resolver zasobów, `onExit` oraz sloty nagłówka i panelu końcowego.
- FR-091: Odtwarzacz nie pobiera nic z adresów absolutnych ani z CDN. Paczka gry, ilustracje i fonty przychodzą przez resolver zasobów. Po wczytaniu paczki gra działa w pełni offline.
- FR-092: Układ odtwarzacza działa w zakresie 360–2560 px, w tym w rozdzielczości Steam Decka (1280×800). Kolumna tekstu ma maksymalną szerokość, a typografia skaluje się płynnie na dużych ekranach.
- FR-093: Obsługa pada i Steam Input są poza MVP. Nawigacja strzałkami w liście wyborów przygotowuje odtwarzacz na ich dodanie w MVP 4.

### 3.16. Pipeline treści i build

- FR-094: Build strony działa w GitHub Actions i klonuje prywatne repo `content` tokenem tylko do odczytu, przechowywanym wyłącznie w sekretach GitHub Actions. Hosting dostaje tylko gotowy artefakt i nie ma dostępu do `content`. Domyślnie pobiera najnowszy commit `main`, a zmienna środowiskowa pozwala wskazać konkretny SHA.
- FR-095: Każdy build zapisuje SHA commita `content`, z którego powstał, w logach i w `/build-info.json`.
- FR-096: Dla każdej gry w `content` build uruchamia funkcję kontroli publikacji silnika (FR-082a): walidację w trybie pełnym dla obu języków, symulator (`simulate`) z ustalonym ziarnem i eksport paczki. Do kamienia 2b silnika walidacja działa w trybie szybkim plus statycznymi regułami trybu pełnego, bez `simulate`.
- FR-097: Build kończy się błędem wyłącznie przy:
  - błędzie walidatora silnika (w tym brak osiągalnego zakończenia, ślepy zaułek, pętla bez wyjścia),
  - niekompletnym języku wymaganym do publikacji gry.

  Wyniki `simulate` (np. możliwa nieskończona pętla u losowego gracza) są ostrzeżeniami w raporcie kontroli publikacji i nie przerywają buildu.
- FR-098: Build waliduje frontmatter leksykonu i opowiadań schematami z `packages/content-schema`. Błąd przerywa build.
- FR-099: Reguły remark w buildzie sprawdzają MDX:
  - treść zaczyna się od nagłówka poziomu 2,
  - poziomy nagłówków nie są pomijane,
  - każda grafika ma `alt` albo jest oznaczona jako dekoracyjna,
  - linki nie mają tekstów nieopisowych (np. „tutaj”).

  Naruszenie przerywa build. Paragrafy gry sprawdza wyłącznie walidator silnika.
- FR-100: Komunikat błędu buildu zawiera plik, identyfikator paragrafu lub hasła, regułę i opis, czytelne dla autora treści bez znajomości kodu.
- FR-101: Push do `main` w repo `content` wysyła `repository_dispatch` do repo `platform`, co uruchamia workflow budowy i wdrożenia produkcji w GitHub Actions. CI repo `content` uwierzytelnia się przez GitHub App zainstalowaną tylko na repo `platform`, z krótkotrwałym tokenem (`actions/create-github-app-token`). Ruleset na `main` w `platform` blokuje bezpośredni push, więc wyciek tokenu nie pozwala zmienić kodu.
- FR-102: CI repo `content` uruchamia walidację gier oraz frontmattera i MDX przez CLI pobrane z GitHub Release `platform`, z tymi samymi schematami co build strony.
- FR-103: Brak podglądów strony dla gałęzi `content`. Lokalny podgląd treści działa przez `apps/web` ze zmienną środowiskową wskazującą lokalną ścieżkę do `content`.
- FR-104: Rozmiar paczki gry powyżej 150 KB po gzip daje ostrzeżenie w buildzie, a nie błąd.

### 3.17. SEO i udostępnianie

- FR-105: Każda strona ma unikalny tytuł, opis, adres kanoniczny i `hreflang` dla dostępnych wersji językowych.
- FR-106: Mapa strony zawiera obie wersje językowe wszystkich publicznych stron. `robots.txt` wskazuje mapę strony.
- FR-107: Dane strukturalne JSON-LD: `WebSite` na stronie głównej, `Article` dla opowiadań, `CreativeWork` (lub `Game`) dla gry.
- FR-108: Obrazy Open Graph są generowane w buildzie przez `next/og` z trzech szablonów (hasło leksykonu, opowiadanie, gra), w języku strony, z krojami i ornamentami design systemu. Opis gry pochodzi z pola `description` konfiguracji gry. Strony mają `twitter:card` typu `summary_large_image`.
- FR-109: Treść paragrafów gry nie jest renderowana w HTML strony.
- FR-110: Strona działa pod własną domeną od pierwszego wdrożenia. Podglądy PR mają `noindex`.

### 3.18. Ochrona treści przed AI

- FR-111: `robots.txt` blokuje wszystkie znane boty AI, treningowe i wyszukiwawcze (m.in. `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `CCBot`, `Google-Extended`, `Applebot-Extended`, `PerplexityBot`, `Perplexity-User`, `Meta-ExternalAgent`, `Bytespider`). `Googlebot` i `Bingbot` mają dostęp dla zwykłego SEO.
- FR-112: Te same boty są blokowane regułą zapory po stronie hostingu.
- FR-113: Lista botów AI jest trzymana w jednym pliku konfiguracji z datą ostatniej aktualizacji, zainicjowanym listą z projektu `ai-robots-txt/ai.robots.txt` i sprawdzanym kwartalnie przez zadanie CI. Z niego generowane są `robots.txt` i reguły zapory.
- FR-114: Strona zastrzega prawa TDM zgodnie z art. 4 dyrektywy DSM: nagłówek `tdm-reservation: 1`, plik `/.well-known/tdmrep.json` oraz zapis na stronie „O stronie i prywatności”.
- FR-115: Strony z treścią twórczą (opowiadania, hasła leksykonu) mają meta `max-snippet:0`, a tekst twórczy ma atrybut `data-nosnippet`.
- FR-116: Paczka gry jest serwowana z nagłówkiem `X-Robots-Tag: noindex, noai, noimageai` i nie trafia do mapy strony.
- FR-117: Lista dozwolonych botów podglądów social media ma zawsze dostęp: `facebookexternalhit`, `Twitterbot`, `Discordbot`, `Slackbot`, `LinkedInBot`, `TelegramBot`, `WhatsApp`, `redditbot`.
- FR-118: Test w CI wysyła żądania z User-Agentami botów podglądów (oczekuje 200 i obecności metadanych Open Graph) oraz botów AI (oczekuje blokady).
- FR-119: Grafiki, ikony i treści nie są tworzone przez AI. Agent AI nie ma dostępu do repo `content`.

### 3.19. Prywatność i strony informacyjne

- FR-120: Strona „O stronie i prywatności” w obu językach informuje, że:
  - strona zapisuje w `localStorage` tylko postęp gry i wybrany motyw,
  - nie używa ciasteczek ani narzędzi śledzących,
  - anonimowe metryki wydajności (LCP, INP, CLS) trafiają do własnego endpointu bez ciasteczek i danych osobowych,
  - hosting zbiera logi serwera.

  Zawiera też zastrzeżenie TDM, informację o prawach autorskich do settingu, informację o licencjach i link do repozytorium.
- FR-121: Deklaracja dostępności w obu językach opisuje cel (WCAG 2.2 AA), sposób weryfikacji i znane ograniczenia.
- FR-122: Strona nie używa ciasteczek i nie wyświetla banera zgody.

### 3.20. Wydajność

- FR-123: Strony treści są generowane statycznie jako Server Components. JavaScript po stronie klienta obsługuje tylko przełączniki i menu.
- FR-124: Budżet JavaScriptu: do 100 KB po gzip dla stron treści i do 200 KB dla trasy gry bez paczki JSON. Sprawdzany jest w CI przez budżety rozmiaru skryptów w Lighthouse CI.
- FR-125: Fonty są ładowane przez `next/font/local` z tych samych plików co w `packages/tokens`, z `font-display: swap` i dopasowanym fontem zastępczym.
- FR-126: Odtwarzacz i paczka gry są ładowane wyłącznie na trasie gry.
- FR-127: Metryki od użytkowników (LCP, INP, CLS) zbiera biblioteka `web-vitals` i wysyła do własnego endpointu na hostingu, bez ciasteczek, danych osobowych i skryptów z zewnętrznych domen.

### 3.21. Bezpieczeństwo

- FR-128: Strona ma ścisłą Content Security Policy bez `unsafe-inline` i `unsafe-eval`, z `default-src 'self'`. Hashe skryptów inline (skrypt motywu i skrypty danych RSC App Routera) są liczone per strona po buildzie i wstawiane jako `<meta http-equiv="Content-Security-Policy">`. Dyrektywy nieobsługiwane przez meta (`frame-ancestors 'none'`, raportowanie) idą jednym globalnym nagłówkiem. Liczba reguł nagłówków hostingu nie zależy od liczby stron.
- FR-129: Strona wysyła nagłówki `Strict-Transport-Security`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff` i `Permissions-Policy` wyłączające nieużywane API.
- FR-130: Test w CI sprawdza obecność i wartości nagłówków bezpieczeństwa.
- FR-131: Token do repo `content` ma uprawnienia tylko do odczytu, jest przechowywany wyłącznie w sekretach GitHub Actions i nigdy nie trafia do hostingu, kodu ani artefaktów buildu.
- FR-132: Repozytorium ma włączone Dependabot alerts i secret scanning. CI uruchamia `pnpm audit`. Renovate aktualizuje zależności w grupach i scala poprawki automatycznie przy zielonym CI.

### 3.22. Jakość, CI i sposób pracy

- FR-133: CI na GitHub Actions uruchamia na każdym PR przez `nx affected`: lint (ESLint z pluginem DS, Stylelint), typy, testy jednostkowe, budowę Storybooka, testy stories, wizualną regresję oraz build strony. Te same komendy uruchamia git hook `pre-push`.
- FR-134: Test e2e w Playwright przechodzi grę demonstracyjną od początku do zakończenia po polsku i po angielsku, na widoku telefonu i desktopu. Sprawdza też zmianę języka w połowie gry bez utraty postępu oraz przejście z zablokowaną siecią po wczytaniu paczki.
- FR-135: Lighthouse CI na profilu mobilnym sprawdza stronę główną, trasę gry i stronę hasła leksykonu z progiem 95 w każdej kategorii.
- FR-136: Gałąź `main` jest chroniona: wymagane zielone CI, praca przez PR, Conventional Commits sprawdzane przez commitlint, squash merge.
- FR-137: README repo `platform` po angielsku zawiera:
  - opis projektu i link do strony,
  - diagram pakietów i zależności,
  - najważniejsze decyzje architektoniczne z odnośnikiem do indeksu ADR (`docs/adr/`, FR-133 PRD silnika), w tym ADR „static first” z warunkami przejścia na renderowanie hybrydowe,
  - link do publicznego Storybooka,
  - sekcję „How this repo is built with AI agents” (FR-132 PRD silnika),
  - komendy uruchomienia i testów,
  - podejście do dostępności i pracy z agentami AI,
  - informację o licencjach,
  - zrzuty komponentów w obu motywach z neutralną treścią.
- FR-138: Kod, komentarze, stories, dokumentacja komponentów, `AGENTS.md`, skille i README są po angielsku. Dokumenty planistyczne w `.ai/` są po polsku.
- FR-139: Licencje: kod na MIT. Gra demonstracyjna ma osobną licencję zapisaną w pliku `LICENSE` w jej katalogu. Treści w `content` mają zastrzeżone wszystkie prawa.
- FR-140: Nie ma zewnętrznego monitoringu błędów. Błędy serwera są widoczne w logach hostingu.

### 3.23. Wymagania niefunkcjonalne

- FR-141: Wspierane przeglądarki: ostatnie 2 wersje głównych przeglądarek oraz Safari na iOS 16 i nowszych, zapisane w `browserslist` monorepo.
- FR-142: Cel dostępności to WCAG 2.2 AA dla całej strony i odtwarzacza.
- FR-143: Strona nie jest PWA. Ma favicon w SVG z wariantem dla ciemnego motywu, `apple-touch-icon` i `manifest.webmanifest` z nazwą i kolorami z tokenów.
- FR-144: Hosting to Cloudflare (Workers Static Assets) z eksportem statycznym. Wdrożenie produkcyjne gotowego artefaktu następuje z GitHub Actions po pushu do `main` repo `platform` albo po `repository_dispatch` z repo `content` (FR-101).

## 4. Granice produktu

### 4.1. W zakresie MVP

- Design system: tokeny, motyw jasny i ciemny, 8–10 komponentów React z pełną obsługą klawiatury, Prose, ikony.
- Storybook z dokumentacją, testami interakcji i dostępności w obu motywach oraz wizualną regresją, uruchamiany lokalnie i w CI, wdrożony publicznie.
- Plugin ESLint z trzema regułami, Stylelint, `AGENTS.md`, skille dla kodu i manifest komponentów dla agentów.
- Strona w PL i EN: strona główna, leksykon (6–9 haseł), opowiadania (na start 1), strony informacyjne, 404.
- Odtwarzacz mini gry na silniku: tryb skupienia, karta postaci, rzut kością, zakończenia i game over, automatyczny zapis w przeglądarce, obsługa czytników ekranu, przenośność do Electrona.
- Build pobierający `content`, walidujący gry, leksykon i opowiadania oraz budujący paczki gier. Błąd walidatora przerywa build, a wyniki `simulate` są ostrzeżeniami.
- SEO: tytuły, opisy, adresy kanoniczne, `hreflang`, mapa strony, JSON-LD, obrazy Open Graph.
- Ochrona treści przed AI.
- Nagłówki bezpieczeństwa, CI, Lighthouse CI, test e2e.

### 4.2. Poza zakresem MVP

- Konta użytkowników i logowanie przez Patreon (etap 2).
- Treści płatne i sklep.
- CMS (treści leżą w MDX w repo `content`).
- Komentarze i funkcje społecznościowe.
- Serwer MCP dla design systemu (etap 2).
- Newsletter.
- Analityka zachowań użytkowników (poza anonimowymi metrykami wydajności).
- Zewnętrzny monitoring błędów.
- PWA i działanie offline w przeglądarce.
- Wyszukiwanie i filtrowanie w leksykonie.
- Linki do social media (odłożone).
- Powiązanie leksykonu z grą i odblokowywanie haseł.
- Ustawienia czytania w odtwarzaczu, skróty klawiszowe, obsługa pada.
- Wiele zapisów na grę, synchronizacja zapisów między urządzeniami.
- Cofanie wyborów w grze.
- Podglądy strony dla gałęzi repo `content`.
- Komponenty Angulara (MVP 3) i aplikacja desktop (MVP 4).
- Ilustracje rastrowe (później własne ilustracje autora) i jakiekolwiek treści lub grafiki tworzone przez AI.
- Języki inne niż polski i angielski.

### 4.3. Uwierzytelnianie i autoryzacja

- Strona nie ma kont ani logowania. Wszystkie publiczne treści i gra są dostępne anonimowo, bez rejestracji.
- Jedynym zasobem chronionym jest prywatne repo `content`. Dostęp do niego ma build w GitHub Actions przez token tylko do odczytu, przechowywany wyłącznie w sekretach GitHub Actions (FR-131). CI repo `content` wyzwala wdrożenie przez GitHub App z krótkotrwałym tokenem (FR-101).
- Dostęp botów AI jest ograniczony przez `robots.txt`, zaporę i zastrzeżenie TDM (sekcja 3.18).
- Agent AI pracujący nad kodem nie ma dostępu do repo `content` (FR-030).

### 4.4. Ograniczenia i założenia

- Silnik nie jest jeszcze zrealizowany. Odtwarzacz zależy od kamienia 2a silnika i zmian ZS-01 do ZS-06.
- Treści (mini gra osadzona w świecie, leksykon, opowiadanie) jeszcze nie istnieją. Pisze je i tłumaczy człowiek.
- Identyfikacja wizualna powstaje od zera, wyłącznie z typografii i SVG.
- Projekt realizuje jedna osoba. Jedynym terminem jest wersja pokazowa (17 stycznia, `.ai/init/mvp.md`).
- Blokada AI ma głównie znaczenie prawne. Zdeterminowanego scrapera nie da się powstrzymać, a paczka gry pobierana przez przeglądarkę jest technicznie publiczna.
- Google AI Overviews nie da się zablokować bez wyłączenia indeksowania. Ograniczenie fragmentów (`max-snippet:0`, `data-nosnippet`) jest akceptowanym kompromisem.

### 4.5. Decyzje odłożone

- Etap designu: konkretne kroje pisma, układ nawigacji głównej, sposób wyróżnienia tekstów efektów w grze i wskaźnika zmian karty postaci.
- `website-tech-stack.md`: wersje Next.js, Reacta i Storybooka, rozwiązanie i18n, konfiguracja Style Dictionary.
- Twardy limit rozmiaru paczki gry: po zbudowaniu pierwszej prawdziwej gry.
- Wybór platform social media.
- Nazwa settingu i domena.

## 5. Historyjki użytkowników

### 5.1. Wejście na stronę i nawigacja

- ID: US-001
- Tytuł: Wejście z linku w social media
- Opis: Jako gracz RPG klikający link w social media chcę od razu zobaczyć, o czym jest świat i jak zagrać, żeby w kilka sekund zdecydować, czy zostaję.
- Kryteria akceptacji:
  - Link do `/pl/...` lub `/en/...` otwiera stronę w języku z adresu, bez przekierowań.
  - Strona główna pokazuje opis świata w 2–3 zdaniach i przycisk „Zagraj” z informacją o czasie gry i braku rejestracji, widoczne bez przewijania na widoku 390×844.
  - Pierwszy widok renderuje się bez JavaScriptu.
  - Lighthouse na profilu mobilnym daje co najmniej 95 w każdej kategorii.

- ID: US-002
- Tytuł: Wejście na adres bez prefiksu języka
- Opis: Jako nowy odwiedzający chcę trafić na stronę w moim języku, żeby nie szukać przełącznika.
- Kryteria akceptacji:
  - Pierwsza wizyta na `/` z `Accept-Language` preferującym angielski przekierowuje do `/en`, a z polskim do `/pl`.
  - Przy braku dopasowania przekierowanie prowadzi do `/pl`.
  - Przekierowanie działa tylko dla adresu bez prefiksu. Adresy z prefiksem nigdy nie są przekierowywane według języka przeglądarki.

- ID: US-003
- Tytuł: Nawigacja główna na desktopie
- Opis: Jako czytelnik na desktopie chcę widzieć wszystkie sekcje strony, żeby łatwo się między nimi przemieszczać.
- Kryteria akceptacji:
  - Menu zawiera linki do strony głównej, gry, leksykonu i opowiadań oraz przełączniki motywu i języka.
  - Link „Zagraj” jest wyróżniony wizualnie.
  - Link bieżącej sekcji ma `aria-current="page"`.

- ID: US-004
- Tytuł: Nawigacja na telefonie
- Opis: Jako gracz na telefonie chcę otworzyć menu, żeby przejść do innej sekcji.
- Kryteria akceptacji:
  - Przycisk menu ma dostępną nazwę i otwiera dialog z pełną listą linków i przełącznikami.
  - Fokus trafia do dialogu i nie wychodzi z niego Tabem, dopóki dialog jest otwarty.
  - Escape i przycisk zamknięcia zamykają dialog, a fokus wraca na przycisk menu.
  - Bez JavaScriptu nawigacja jest nadal dostępna (np. jako lista linków w stopce).

- ID: US-005
- Tytuł: Pominięcie nawigacji
- Opis: Jako użytkownik klawiatury lub czytnika ekranu chcę od razu przejść do treści, żeby nie przechodzić przez menu na każdej stronie.
- Kryteria akceptacji:
  - Pierwszy Tab na każdej stronie pokazuje link „Przejdź do treści”.
  - Aktywacja linku przenosi fokus na początek głównej treści.

- ID: US-006
- Tytuł: Strona 404
- Opis: Jako odwiedzający, który trafił na nieistniejący adres, chcę wiedzieć, co się stało, i móc wrócić do treści.
- Kryteria akceptacji:
  - Nieistniejący adres zwraca kod 404 i stronę w języku z prefiksu adresu (lub po polsku bez prefiksu).
  - Strona zawiera linki do strony głównej, leksykonu i gry.
  - Strona przechodzi test axe bez błędów.

- ID: US-007
- Tytuł: Stopka
- Opis: Jako odwiedzający chcę znaleźć informacje o stronie, prywatności i dostępności.
- Kryteria akceptacji:
  - Stopka na stronach treści zawiera nawigację, informację o prawach autorskich i linki do strony „O stronie i prywatności”, deklaracji dostępności i repozytorium.
  - Stopka nie jest wyświetlana w trybie skupienia gry.

### 5.2. Język i motyw

- ID: US-008
- Tytuł: Zmiana języka na stronie z tłumaczeniem
- Opis: Jako czytelnik chcę przełączyć język na bieżącej stronie, żeby czytać ją w drugim języku.
- Kryteria akceptacji:
  - Przełącznik na stronie hasła prowadzi do tego samego hasła w drugim języku, pod tłumaczonym adresem.
  - Przełącznik ma dostępną nazwę i informuje o bieżącym języku.
  - Wszystkie teksty interfejsu na nowej stronie są w wybranym języku.

- ID: US-009
- Tytuł: Zmiana języka na stronie bez tłumaczenia
- Opis: Jako czytelnik chcę wiedzieć, że strona nie istnieje w drugim języku, zamiast trafić na błąd.
- Kryteria akceptacji:
  - Przełącznik na stronie bez odpowiednika prowadzi do indeksu tej samej sekcji w drugim języku.
  - Na stronie docelowej widać informację, że poprzednia strona nie jest dostępna w tym języku.
  - Strona bez odpowiednika nie ma `hreflang` do drugiego języka.

- ID: US-010
- Tytuł: Motyw zgodny z systemem
- Opis: Jako odwiedzający z ciemnym motywem systemu chcę od razu zobaczyć stronę w ciemnym motywie.
- Kryteria akceptacji:
  - Przy braku zapisanego wyboru strona używa motywu zgodnego z `prefers-color-scheme`.
  - Nie ma mignięcia jasnego motywu przy ładowaniu, a CLS wynosi 0 z powodu motywu.

- ID: US-011
- Tytuł: Ręczny wybór motywu
- Opis: Jako czytelnik chcę wybrać jasny, ciemny lub systemowy motyw i żeby strona go zapamiętała.
- Kryteria akceptacji:
  - Przełącznik oferuje trzy stany: systemowy, jasny, ciemny. Jest obsługiwany klawiaturą i ogłasza bieżący stan.
  - Wybór działa natychmiast na całej stronie i jest zapisany w `localStorage`.
  - Po odświeżeniu i na innych stronach motyw jest zgodny z wyborem, bez mignięcia.
  - Gdy `localStorage` jest niedostępny, przełącznik działa w ramach bieżącej strony bez błędów.

- ID: US-012
- Tytuł: Ograniczenie ruchu
- Opis: Jako osoba wrażliwa na ruch chcę, żeby strona i gra nie animowały elementów, gdy mam włączone ograniczenie ruchu w systemie.
- Kryteria akceptacji:
  - Przy `prefers-reduced-motion: reduce` tokeny czasu ruchu mają 0 ms.
  - Animacja rzutu kością jest pomijana, a wynik pojawia się od razu.

### 5.3. Leksykon

- ID: US-013
- Tytuł: Przeglądanie indeksu leksykonu
- Opis: Jako czytelnik chcę zobaczyć hasła leksykonu pogrupowane według typu, żeby wybrać, o czym czytać.
- Kryteria akceptacji:
  - Indeks pokazuje trzy sekcje z nagłówkami: postacie, miejsca, frakcje.
  - Każde hasło ma tytuł i streszczenie z frontmattera oraz link do strony hasła.
  - Pusta sekcja nie jest wyświetlana.
  - Indeks pokazuje tylko hasła dostępne w bieżącym języku.

- ID: US-014
- Tytuł: Czytanie hasła leksykonu
- Opis: Jako czytelnik chcę przeczytać hasło i przejść do powiązanych haseł.
- Kryteria akceptacji:
  - Strona hasła pokazuje tytuł, typ i treść w komponencie Prose.
  - Sekcja „Powiązane” zawiera linki do haseł z `related` dostępnych w bieżącym języku. Gdy takich nie ma, sekcja nie jest wyświetlana.
  - Strona działa bez JavaScriptu.
  - Tekst hasła ma `data-nosnippet`, a strona meta `max-snippet:0`.

- ID: US-015
- Tytuł: Zmieniony adres hasła
- Opis: Jako odwiedzający ze starym linkiem do hasła chcę trafić na jego aktualny adres.
- Kryteria akceptacji:
  - Adres z `previousSlugs` zwraca przekierowanie 301 na aktualny adres w tym samym języku.

### 5.4. Opowiadania

- ID: US-016
- Tytuł: Lista opowiadań
- Opis: Jako czytelnik chcę zobaczyć dostępne opowiadania.
- Kryteria akceptacji:
  - Lista pokazuje opowiadania dostępne w bieżącym języku, od najnowszego, z tytułem, streszczeniem, datą i czasem czytania.

- ID: US-017
- Tytuł: Czytanie opowiadania
- Opis: Jako czytelnik chcę wygodnie przeczytać opowiadanie i po lekturze przejść do gry.
- Kryteria akceptacji:
  - Strona pokazuje tytuł, czas czytania i treść w komponencie Prose z maksymalną szerokością kolumny.
  - Na dole są linki „poprzednie” i „następne” (o ile istnieją) i główna akcja prowadząca do gry.
  - Strona działa bez JavaScriptu.
  - Tekst opowiadania ma `data-nosnippet`, a strona meta `max-snippet:0`.

### 5.5. Gra: start i przebieg

- ID: US-018
- Tytuł: Rozpoczęcie nowej gry
- Opis: Jako gracz chcę zacząć grę bez rejestracji i poznać jej wstęp.
- Kryteria akceptacji:
  - „Zagraj” na stronie głównej prowadzi do `/[lang]/play/[gameId]`.
  - Bez zapisu odtwarzacz pokazuje stronę tytułową i wstęp z paczki gry oraz przycisk „Rozpocznij”.
  - „Rozpocznij” pokazuje pierwszy paragraf z postacią o wartościach początkowych z konfiguracji gry.
  - Gra jest w języku z adresu.

- ID: US-019
- Tytuł: Ładowanie gry
- Opis: Jako gracz na wolnym łączu chcę wiedzieć, że gra się ładuje.
- Kryteria akceptacji:
  - Podczas pobierania paczki widoczny jest stan ładowania z dostępną nazwą.
  - Pojawienie się gry nie przesuwa układu (CLS < 0,1 na trasie gry).

- ID: US-020
- Tytuł: Tryb skupienia
- Opis: Jako gracz chcę, żeby podczas gry nic nie odciągało uwagi od tekstu.
- Kryteria akceptacji:
  - Na trasie gry nie ma pełnego menu ani stopki.
  - Nagłówek zawiera nazwę settingu (link wyjścia), przycisk karty postaci, przycisk zasad, przełącznik motywu i przełącznik języka.

- ID: US-021
- Tytuł: Czytanie paragrafu i wybór
- Opis: Jako gracz chcę przeczytać paragraf i wybrać, co dalej.
- Kryteria akceptacji:
  - Na ekranie jest dokładnie jeden paragraf: tekst, teksty efektów i lista wyborów. Numer paragrafu nie jest wyświetlany.
  - Wybór przycisku wyświetla paragraf docelowy zgodnie z modelem widoku silnika.
  - Po wyborze widok jest przewinięty na górę.
  - Adres URL nie zmienia się po wyborze.

- ID: US-022
- Tytuł: Teksty efektów
- Opis: Jako gracz chcę zauważyć, że zdobyłem przedmiot albo straciłem punkty statystyki.
- Kryteria akceptacji:
  - Teksty efektów z modelu widoku są wyświetlane jako część treści paragrafu w bieżącym języku.
  - Efekty nie są rozróżniane wyłącznie kolorem.
  - Czytnik ekranu czyta efekty raz, razem z paragrafem, bez osobnego ogłoszenia.

- ID: US-023
- Tytuł: Wybór niedostępny
- Opis: Jako gracz chcę wiedzieć, że istnieje opcja, której nie mogę wybrać, i dlaczego.
- Kryteria akceptacji:
  - Wybór z niespełnionym warunkiem jest widoczny, ma `aria-disabled="true"` i tekst warunku z modelu widoku.
  - Wybór jest osiągalny klawiaturą i czytany przez czytnik ekranu razem z powodem niedostępności.
  - Aktywacja takiego wyboru nie zmienia stanu gry.

- ID: US-024
- Tytuł: Rzut kością
- Opis: Jako gracz chcę świadomie rzucić kością i poznać wynik.
- Kryteria akceptacji:
  - Paragraf z rzutem pokazuje przycisk „Rzuć kością”, a wybory zależne od rzutu są niedostępne do czasu rzutu.
  - Po rzucie wynik jest widoczny jako tekst i ogłoszony przez `aria-live="polite"`, a wybory odblokowują się zgodnie z modelem widoku.
  - Stan po rzucie jest zapisany. Odświeżenie strony pokazuje ten sam wynik.
  - Przy ograniczeniu ruchu animacja jest pomijana.

- ID: US-025
- Tytuł: Karta postaci
- Opis: Jako gracz chcę sprawdzić statystyki, przedmioty i słowa kodowe.
- Kryteria akceptacji:
  - Przycisk w nagłówku otwiera dialog ze statystykami (wartości bieżące), przedmiotami z ilościami i słowami kodowymi, każda grupa z nagłówkiem.
  - Pusta grupa pokazuje pusty stan (np. „Brak przedmiotów”).
  - Dialog zamyka Escape, przycisk zamknięcia i kliknięcie w tło, a fokus wraca na przycisk karty.
  - Dialog działa tak samo na telefonie i desktopie.

- ID: US-026
- Tytuł: Zasady gry
- Opis: Jako gracz chcę w każdej chwili sprawdzić zasady.
- Kryteria akceptacji:
  - Przycisk zasad w nagłówku otwiera dialog z treścią zasad z paczki gry w bieżącym języku.
  - Otwarcie i zamknięcie dialogu nie zmienia stanu gry ani historii przeglądarki.

- ID: US-027
- Tytuł: Zakończenie gry
- Opis: Jako gracz chcę dotrzeć do zakończenia historii i móc zagrać jeszcze raz.
- Kryteria akceptacji:
  - Paragraf zakończenia pokazuje swój tekst i panel końcowy z jednym przyciskiem „Zagraj ponownie”.
  - Fokus trafia na przycisk „Zagraj ponownie”.
  - Zapis gry zostaje usunięty. Ponowne wejście na trasę gry pokazuje stronę tytułową bez opcji „Kontynuuj”.
  - „Zagraj ponownie” rozpoczyna nową grę bez potwierdzenia.

- ID: US-028
- Tytuł: Śmierć postaci (game over)
- Opis: Jako gracz, którego postać zginęła, chcę zobaczyć tekst śmierci właściwy dla tej historii i zacząć od nowa.
- Kryteria akceptacji:
  - Przy game over odtwarzacz pokazuje tekst `gameOver` z konfiguracji gry w bieżącym języku i przycisk „Zagraj ponownie”.
  - Fokus trafia na przycisk „Zagraj ponownie”.
  - Zapis gry zostaje usunięty.
  - „Zagraj ponownie” rozpoczyna nową grę bez potwierdzenia.

- ID: US-029
- Tytuł: Rozpoczęcie od nowa w trakcie gry
- Opis: Jako gracz chcę zacząć od nowa w trakcie gry, ale nie stracić postępu przez przypadek.
- Kryteria akceptacji:
  - „Zacznij od nowa” otwiera dialog potwierdzenia z informacją o utracie postępu, z domyślnym fokusem na „Anuluj”.
  - „Anuluj” i Escape zamykają dialog bez zmian w grze.
  - Potwierdzenie usuwa zapis i pokazuje stronę tytułową nowej gry.

- ID: US-030
- Tytuł: Wyjście z gry
- Opis: Jako gracz chcę wyjść z gry na stronę i wrócić później.
- Kryteria akceptacji:
  - Kliknięcie nazwy settingu w nagłówku prowadzi na stronę główną w bieżącym języku.
  - Przycisk „wstecz” w przeglądarce opuszcza trasę gry, a nie cofa do poprzedniego paragrafu.
  - Przy otwartym dialogu „wstecz” również opuszcza grę. Dialogi nie tworzą wpisów w historii.
  - Stan gry jest zapisany przed wyjściem.

- ID: US-031
- Tytuł: Zmiana języka w trakcie gry
- Opis: Jako gracz chcę zmienić język w trakcie gry, nie tracąc postępu.
- Kryteria akceptacji:
  - Przełącznik języka w nagłówku prowadzi do tej samej gry w drugim języku.
  - Gra kontynuuje się od tego samego paragrafu z tym samym stanem postaci, a cała treść i interfejs są w nowym języku.
  - Przełącznik jest dostępny tylko wtedy, gdy gra istnieje w drugim języku.

- ID: US-032
- Tytuł: Gra bez JavaScriptu
- Opis: Jako odwiedzający z wyłączonym JavaScriptem chcę wiedzieć, dlaczego gra się nie uruchamia.
- Kryteria akceptacji:
  - Trasa gry bez JavaScriptu pokazuje komunikat w `<noscript>` w języku strony, że gra wymaga JavaScriptu, oraz link do strony głównej.

- ID: US-033
- Tytuł: Błąd wczytania gry
- Opis: Jako gracz, któremu nie wczytała się gra, chcę spróbować ponownie.
- Kryteria akceptacji:
  - Błąd sieci lub uszkodzona paczka pokazuje stan błędu z opisem i przyciskiem „Spróbuj ponownie”.
  - „Spróbuj ponownie” ponawia pobranie paczki.
  - Błąd renderowania odtwarzacza jest przechwycony przez granicę błędów, a strona nie zostaje pusta.

- ID: US-034
- Tytuł: Nieistniejąca gra
- Opis: Jako odwiedzający z błędnym linkiem do gry chcę trafić na zrozumiałą stronę.
- Kryteria akceptacji:
  - Adres `/[lang]/play/[gameId]` z nieznanym `gameId` zwraca stronę 404.

### 5.6. Gra: zapis postępu

- ID: US-035
- Tytuł: Automatyczny zapis
- Opis: Jako gracz chcę, żeby postęp zapisywał się sam.
- Kryteria akceptacji:
  - Po każdym wyborze i rzucie stan jest zapisany w `localStorage` pod kluczem zależnym od `gameId`.
  - Gracz nie musi wykonywać żadnej akcji, żeby zapisać grę.

- ID: US-036
- Tytuł: Kontynuacja gry
- Opis: Jako powracający gracz chcę kontynuować od miejsca, w którym skończyłem.
- Kryteria akceptacji:
  - Przy istniejącym, poprawnym zapisie trasa gry pokazuje „Kontynuuj” i „Nowa gra”.
  - „Kontynuuj” pomija stronę tytułową i wstęp i pokazuje zapisany paragraf z zapisanym stanem.
  - „Nowa gra” prosi o potwierdzenie, a po nim usuwa zapis i rozpoczyna grę od strony tytułowej.
  - Zapis działa niezależnie od języka: zapis z wersji polskiej da się kontynuować w angielskiej.

- ID: US-037
- Tytuł: Zapis niezgodny z aktualną wersją gry
- Opis: Jako gracz wracający po aktualizacji gry chcę zrozumieć, dlaczego nie mogę kontynuować.
- Kryteria akceptacji:
  - Zapis ze `structureHash` innym niż bieżący, z inną wersją formatu stanu albo uszkodzony jest odrzucany przez `engine/runtime`.
  - Zapis z poprzedniej wersji gry, w której poprawiono wyłącznie teksty, wczytuje się bez utraty postępu.
  - Gracz widzi komunikat, że gra została zaktualizowana i trzeba zacząć od nowa, oraz przycisk rozpoczęcia nowej gry.
  - Odrzucony zapis jest usuwany z `localStorage`.
  - Odtwarzacz nie wczytuje zapisu częściowo i nie zgłasza nieobsłużonego wyjątku.

- ID: US-038
- Tytuł: Brak dostępu do pamięci przeglądarki
- Opis: Jako gracz w trybie prywatnym lub z zablokowanym zapisem chcę grać mimo to.
- Kryteria akceptacji:
  - Gdy zapis do `localStorage` się nie udaje, gra działa normalnie.
  - Gracz widzi jednorazowy, nieblokujący komunikat, że postęp nie zostanie zachowany.
  - Komunikat jest ogłaszany przez czytnik ekranu i nie przenosi fokusu.

- ID: US-039
- Tytuł: Gra otwarta w dwóch kartach
- Opis: Jako gracz z grą otwartą w dwóch kartach nie chcę przypadkiem nadpisać nowszego postępu.
- Kryteria akceptacji:
  - Gdy druga karta zapisze nowszy stan, pierwsza pokazuje komunikat z przyciskiem „Wczytaj aktualny postęp”.
  - Kliknięcie przycisku wczytuje nowszy stan.
  - Pierwsza karta nie nadpisuje nowszego zapisu bez akcji gracza.

### 5.7. Gra: dostępność

- ID: US-040
- Tytuł: Gra z czytnikiem ekranu
- Opis: Jako niewidomy gracz chcę usłyszeć nowy paragraf po każdym wyborze.
- Kryteria akceptacji:
  - Po wyborze fokus trafia na kontener paragrafu z ukrytą etykietą ze słownika, a czytnik czyta etykietę i tekst paragrafu.
  - Kolejny Tab prowadzi do pierwszego wyboru.
  - Całą grę demonstracyjną da się ukończyć z VoiceOver na iOS i macOS oraz z NVDA na Windows (ręczna lista kontrolna).

- ID: US-041
- Tytuł: Gra wyłącznie klawiaturą
- Opis: Jako gracz korzystający tylko z klawiatury chcę przejść całą grę bez myszy.
- Kryteria akceptacji:
  - Wszystkie akcje (rozpoczęcie, wybory, rzut, karta postaci, zasady, restart, wyjście) są osiągalne Tabem i aktywowane Enterem lub spacją.
  - W liście wyborów działają strzałki w górę i w dół.
  - Fokus jest zawsze widoczny i zgodny z WCAG 2.4.11.
  - Po zamknięciu dialogu fokus wraca na element, który go otworzył.

- ID: US-042
- Tytuł: Gra przy powiększeniu tekstu
- Opis: Jako słabowidzący gracz chcę grać przy powiększeniu 200%.
- Kryteria akceptacji:
  - Przy powiększeniu przeglądarki do 200% tekst, wybory i dialogi są w pełni widoczne, bez przewijania w poziomie na szerokości 1280 px.
  - Żadna funkcja nie znika ani nie jest zasłonięta.

### 5.8. Gra: urządzenia i przenośność

- ID: US-043
- Tytuł: Gra na telefonie
- Opis: Jako gracz na telefonie chcę wygodnie czytać i wybierać.
- Kryteria akceptacji:
  - Na widoku 390×844 tekst mieści się bez przewijania w poziomie.
  - Cele dotyku wyborów i przycisków mają co najmniej 44×44 px.

- ID: US-044
- Tytuł: Gra na dużym ekranie i Steam Decku
- Opis: Jako gracz na desktopie lub Steam Decku chcę czytelnego układu, który później zadziała w aplikacji desktop.
- Kryteria akceptacji:
  - Na widokach 1280×800 i 1920×1080 kolumna tekstu ma ograniczoną szerokość, a typografia jest proporcjonalnie większa niż na telefonie.
  - Układ działa poprawnie w zakresie 360–2560 px (testy na czterech widokach w Storybooku).

- ID: US-045
- Tytuł: Działanie offline po wczytaniu
- Opis: Jako gracz, który stracił połączenie w trakcie gry, chcę grać dalej.
- Kryteria akceptacji:
  - Po wczytaniu paczki gra działa bez sieci od początku do zakończenia (test e2e z zablokowaną siecią).
  - Odtwarzacz nie wykonuje żadnych żądań do adresów absolutnych ani CDN.

- ID: US-046
- Tytuł: Osadzenie odtwarzacza w innym środowisku
- Opis: Jako twórca platformy chcę użyć tego samego odtwarzacza w aplikacji desktop bez zmian w jego kodzie.
- Kryteria akceptacji:
  - `packages/player` przyjmuje przez propsy język, motyw, adapter zapisu, resolver zasobów, `onExit` i sloty.
  - `packages/player` nie importuje `next/*`, `apps/web`, `engine/compiler` ani `engine/export`. Narusza to regułę Nx, która przerywa CI.
  - Story w Storybooku uruchamia odtwarzacz z adapterem zapisu w pamięci i resolverem zasobów z plików lokalnych.

### 5.9. Design system

- ID: US-047
- Tytuł: Dodanie tokenu
- Opis: Jako twórca platformy chcę dodać token w jednym miejscu i mieć go we wszystkich formatach.
- Kryteria akceptacji:
  - Dodanie tokenu w źródłowym JSON i uruchomienie generowania tworzy zmienną CSS, typ TS i wpis w surowym JSON.
  - Token koloru layoutowego, semantycznego lub interaktywnego ma wartość w obu motywach. Brak wartości przerywa generowanie.
  - Test kontrastu sprawdza nowe pary tekst i tło w obu motywach i kończy się błędem poniżej progu WCAG AA.

- ID: US-048
- Tytuł: Użycie tokenów poza Reactem
- Opis: Jako twórca Studia w Angularze chcę użyć tych samych tokenów bez zależności od Reacta.
- Kryteria akceptacji:
  - `packages/tokens` nie ma zależności od Reacta ani innego frameworka.
  - Import pliku CSS z pakietu daje zmienne obu motywów, `@font-face` i style bazowe.

- ID: US-049
- Tytuł: Tworzenie komponentu
- Opis: Jako twórca platformy chcę dodać komponent zgodny z design systemem.
- Kryteria akceptacji:
  - Komponent ma stories wszystkich wariantów, stronę dokumentacji, test interakcji i test a11y bez błędów w obu motywach.
  - Komponent używa wyłącznie tokenów layoutowych, semantycznych i interaktywnych. Lint przechodzi.
  - Komponent interaktywny jest w pełni obsługiwany klawiaturą.

- ID: US-050
- Tytuł: Blokada surowych wartości
- Opis: Jako twórca platformy chcę, żeby linter odrzucał kod łamiący zasady design systemu.
- Kryteria akceptacji:
  - Literał koloru w TSX daje błąd `no-raw-color`.
  - Odwołanie do tokenu palety poza `packages/tokens` daje błąd `no-palette-token`.
  - Napis w JSX w `apps/web` lub `packages/player` (poza testami i stories) daje błąd `no-hardcoded-ui-text`.
  - Literał koloru, odstępu lub czasu animacji w CSS daje błąd Stylelint.
  - Każdy z tych błędów przerywa CI.

- ID: US-051
- Tytuł: Przeglądanie dokumentacji komponentów
- Opis: Jako twórca platformy chcę lokalnie przejrzeć komponenty i ich dokumentację.
- Kryteria akceptacji:
  - Lokalne uruchomienie Storybooka pokazuje wszystkie komponenty `ui` i `player` z dokumentacją.
  - Przełączniki w Storybooku zmieniają motyw i widok (telefon, tablet, Steam Deck, desktop).
  - Stories zawierają wyłącznie neutralną treść.

### 5.10. Praca z agentem AI

- ID: US-052
- Tytuł: Agent tworzy komponent według skilla
- Opis: Jako twórca platformy chcę, żeby agent AI tworzył komponenty zgodnie z zasadami repo.
- Kryteria akceptacji:
  - Skill „nowy komponent” opisuje kroki: React Aria, tokeny, story, dokumentacja, testy, eksport.
  - Skill kończy się listą komend (lint, typy, testy stories), które muszą przejść.
  - Komponent utworzony przez agenta według skilla przechodzi CI bez poprawek wymaganych przez linter.
  - Skill działa tak samo w Claude Code i w Google Antigravity, bo oba narzędzia czytają ten sam `AGENTS.md`, a bramką jest git hook `pre-push` i CI.
  - Zmiana wyglądu komponentu bez aktualizacji zrzutów wizualnej regresji blokuje merge.

- ID: US-053
- Tytuł: Agent nie dotyka treści
- Opis: Jako autor nie chcę, żeby agent AI czytał lub tworzył treści settingu.
- Kryteria akceptacji:
  - `AGENTS.md` zawiera zakaz otwierania repo `content` oraz tworzenia, redagowania i tłumaczenia treści settingu.
  - Żaden skill nie dotyczy pisania treści.
  - Repo `content` nie zawiera `AGENTS.md` ani skilli.

- ID: US-053a
- Tytuł: Agent korzysta z manifestu komponentów
- Opis: Jako twórca platformy chcę, żeby agent AI znał dostępne komponenty design systemu, aby nie tworzył duplikatów.
- Kryteria akceptacji:
  - CI generuje manifest komponentów (lista, propsy, warianty, tokeny, link do dokumentacji) z dokumentacji Storybooka.
  - `AGENTS.md` wskazuje manifest jako pierwsze źródło przy pracy nad UI.
  - Manifest jest aktualny względem kodu na `main`.

### 5.11. Treści i build

- ID: US-054
- Tytuł: Publikacja treści przez push
- Opis: Jako autor chcę opublikować nową treść przez push do repo `content`.
- Kryteria akceptacji:
  - Push do `main` w `content` wysyła `repository_dispatch` (GitHub App z krótkotrwałym tokenem) i uruchamia w `platform` budowę i wdrożenie produkcji.
  - Po udanym buildzie nowa treść jest widoczna na stronie.
  - `/build-info.json` zawiera SHA commita `content`, z którego powstał build.

- ID: US-055
- Tytuł: Walidacja treści w CI repo content
- Opis: Jako autor chcę dowiedzieć się o błędzie w treści przy pushu, a nie dopiero przy buildzie strony.
- Kryteria akceptacji:
  - CI repo `content` uruchamia walidację gier oraz frontmattera i MDX przez CLI z GitHub Release `platform`.
  - Błąd walidacji kończy CI błędem z plikiem, identyfikatorem, regułą i opisem.
  - Schematy są te same co w buildzie strony (`packages/content-schema`).

- ID: US-056
- Tytuł: Build przerwany przez błędną grę
- Opis: Jako autor chcę, żeby zepsuta gra nigdy nie trafiła na stronę.
- Kryteria akceptacji:
  - Błąd walidacji silnika w którymkolwiek z wymaganych języków przerywa build.
  - Brak osiągalnego zakończenia, ślepy zaułek lub pętla bez wyjścia wykryte przez walidator przerywają build.
  - Wyniki `simulate` trafiają do raportu kontroli publikacji jako ostrzeżenia i nie przerywają buildu.
  - Brak tekstu `gameOver` w języku publikacji przerywa build.
  - Poprzednia wersja produkcji pozostaje dostępna.

- ID: US-057
- Tytuł: Build przerwany przez błędną treść MDX
- Opis: Jako autor chcę, żeby błędny frontmatter lub niedostępna treść MDX nie trafiły na stronę.
- Kryteria akceptacji:
  - Frontmatter niezgodny ze schematem przerywa build z nazwą pliku i pola.
  - Niedozwolony komponent w MDX przerywa build.
  - Pominięty poziom nagłówka, grafika bez `alt` lub nieopisowy tekst linku przerywa build.

- ID: US-058
- Tytuł: Treść bez tłumaczenia
- Opis: Jako autor chcę opublikować hasło, zanim powstanie jego tłumaczenie.
- Kryteria akceptacji:
  - Hasło istniejące tylko po polsku jest publikowane tylko pod `/pl`, bez `hreflang` do `/en`.
  - Indeks i mapa strony w wersji angielskiej nie zawierają tego hasła.

- ID: US-059
- Tytuł: Lokalny podgląd treści
- Opis: Jako autor chcę zobaczyć nową treść lokalnie przed pushem.
- Kryteria akceptacji:
  - Uruchomienie `apps/web` ze zmienną środowiskową wskazującą lokalny katalog `content` pokazuje treści z tego katalogu.
  - Lokalny podgląd uruchamia te same walidacje co build.

- ID: US-060
- Tytuł: Utworzenie pustego pliku treści
- Opis: Jako autor chcę szybko utworzyć nowe hasło lub opowiadanie z poprawnym frontmatterem.
- Kryteria akceptacji:
  - Komenda CLI tworzy plik z szablonu z wymaganymi polami frontmattera dla wskazanego typu i języka.
  - Utworzony plik po uzupełnieniu treści przechodzi walidację.

- ID: US-061
- Tytuł: Duża paczka gry
- Opis: Jako autor chcę wiedzieć, że gra robi się zbyt duża dla telefonów.
- Kryteria akceptacji:
  - Paczka gry powyżej 150 KB po gzip daje w buildzie ostrzeżenie z rozmiarem, bez przerywania buildu.

### 5.12. SEO i udostępnianie

- ID: US-062
- Tytuł: Podgląd linku w social media
- Opis: Jako osoba udostępniająca link chcę, żeby podgląd dobrze wyglądał i zachęcał do kliknięcia.
- Kryteria akceptacji:
  - Strona hasła, opowiadania i gry ma obraz Open Graph z odpowiedniego szablonu, w języku strony.
  - Podgląd gry używa opisu z pola `description` bez spoilerów.
  - Każda strona ma `og:title`, `og:description`, `og:image` i `twitter:card` typu `summary_large_image`.
  - Podglądy są sprawdzone ręcznie na co najmniej 4 platformach (np. Facebook, X, Discord, Reddit).

- ID: US-063
- Tytuł: Indeksowanie w wyszukiwarkach
- Opis: Jako właściciel projektu chcę, żeby strona była poprawnie indeksowana w obu językach.
- Kryteria akceptacji:
  - Każda strona ma unikalny tytuł, opis, adres kanoniczny i poprawne `hreflang`.
  - Mapa strony zawiera wszystkie publiczne strony w dostępnych językach.
  - JSON-LD przechodzi walidację (`WebSite`, `Article`, `CreativeWork` lub `Game`).
  - Treść paragrafów gry nie występuje w HTML.
  - Podglądy PR mają `noindex`.

### 5.13. Ochrona przed AI, bezpieczeństwo i prywatność

- ID: US-064
- Tytuł: Blokada botów AI
- Opis: Jako autor nie chcę, żeby boty AI pobierały moją twórczość.
- Kryteria akceptacji:
  - `robots.txt` zawiera reguły `Disallow` dla wszystkich botów z listy konfiguracyjnej.
  - Żądanie z User-Agentem bota AI z listy jest blokowane przez zaporę hostingu.
  - Odpowiedzi zawierają nagłówek `tdm-reservation: 1`, a `/.well-known/tdmrep.json` istnieje.
  - Strony opowiadań i haseł mają `max-snippet:0` i `data-nosnippet` na tekście twórczym.
  - Paczka gry ma nagłówek `X-Robots-Tag: noindex, noai, noimageai`.
  - Test w CI potwierdza blokadę dla każdego bota z listy.

- ID: US-065
- Tytuł: Dostęp botów podglądów
- Opis: Jako właściciel projektu chcę, żeby blokada AI nie psuła podglądów linków w social media.
- Kryteria akceptacji:
  - Żądania z User-Agentami z listy dozwolonych botów podglądów dostają odpowiedź 200 z metadanymi Open Graph.
  - Test w CI to sprawdza.

- ID: US-066
- Tytuł: Ochrona dostępu do prywatnego repo treści
- Opis: Jako autor chcę, żeby prywatne treści były dostępne tylko dla buildu.
- Kryteria akceptacji:
  - Build w GitHub Actions pobiera `content` tokenem tylko do odczytu z sekretów GitHub Actions. Hosting nie dostaje tokenu.
  - Token nie występuje w kodzie, logach ani artefaktach buildu (sprawdza to secret scanning).
  - Brak lub nieważność tokenu kończy build czytelnym błędem bez ujawniania tokenu.
  - Repozytorium publiczne zawiera tylko neutralną grę demonstracyjną, bez treści settingu.

- ID: US-067
- Tytuł: Nagłówki bezpieczeństwa
- Opis: Jako odwiedzający chcę korzystać ze strony odpornej na wstrzyknięcie skryptów i osadzanie w obcych ramkach.
- Kryteria akceptacji:
  - Każda strona ma CSP w `<meta>` bez `unsafe-inline` i `unsafe-eval`, z `default-src 'self'`, a skrypty inline (motyw, dane RSC) działają dzięki hashom liczonym per strona po buildzie.
  - Globalny nagłówek zawiera `frame-ancestors 'none'`.
  - Odpowiedzi mają HSTS, `Referrer-Policy`, `X-Content-Type-Options` i `Permissions-Policy`.
  - Konsola przeglądarki nie pokazuje naruszeń CSP na żadnym typie strony.
  - Test w CI sprawdza nagłówki.

- ID: US-068
- Tytuł: Informacja o prywatności
- Opis: Jako odwiedzający chcę wiedzieć, jakie dane strona przechowuje.
- Kryteria akceptacji:
  - Strona „O stronie i prywatności” w obu językach opisuje przechowywane dane (postęp gry, motyw), brak ciasteczek i śledzenia, anonimowe metryki wydajności, logi hostingu i zastrzeżenie TDM.
  - Strona nie ustawia żadnych ciasteczek i nie wyświetla banera zgody.

- ID: US-069
- Tytuł: Deklaracja dostępności
- Opis: Jako użytkownik technologii asystujących chcę wiedzieć, jaki poziom dostępności zapewnia strona.
- Kryteria akceptacji:
  - Deklaracja dostępności w obu językach podaje cel WCAG 2.2 AA, sposób weryfikacji i znane ograniczenia.

### 5.14. Jakość i proces

- ID: US-070
- Tytuł: CI na pull requeście
- Opis: Jako twórca platformy chcę, żeby każdy PR był automatycznie sprawdzony.
- Kryteria akceptacji:
  - CI uruchamia przez `nx affected` lint, typy, testy jednostkowe, testy stories, wizualną regresję, build strony, test e2e, Lighthouse CI, test nagłówków i test botów.
  - Scalenie do `main` jest zablokowane przy czerwonym CI.
  - Commity niezgodne z Conventional Commits są odrzucane przez commitlint.

- ID: US-071
- Tytuł: Pełne przejście gry demonstracyjnej w e2e
- Opis: Jako twórca platformy chcę mieć pewność, że odtwarzacz działa od początku do końca.
- Kryteria akceptacji:
  - Test e2e przechodzi grę demonstracyjną do zakończenia po polsku i po angielsku, na widoku telefonu i desktopu.
  - Test obejmuje rzut kością, kartę postaci, wybór niedostępny, game over, kontynuację po odświeżeniu i zmianę języka w połowie gry.

- ID: US-072
- Tytuł: Budżet wydajności
- Opis: Jako twórca platformy chcę, żeby CI wyłapało pogorszenie wydajności.
- Kryteria akceptacji:
  - CI kończy się błędem, gdy JS strony treści przekroczy 100 KB po gzip albo JS trasy gry przekroczy 200 KB bez paczki.
  - CI kończy się błędem, gdy Lighthouse na profilu mobilnym spadnie poniżej 95 w którejkolwiek kategorii na stronie głównej, w grze lub na stronie hasła.

- ID: US-073
- Tytuł: Aktualizacje zależności
- Opis: Jako twórca platformy chcę bezpiecznie aktualizować zależności.
- Kryteria akceptacji:
  - Renovate otwiera PR z grupami aktualizacji, a poprawki są scalane automatycznie przy zielonym CI.
  - `pnpm audit` w CI zgłasza podatności.
  - Dependabot alerts i secret scanning są włączone.

## 6. Metryki sukcesu

### 6.1. Wydajność

- Lighthouse na profilu mobilnym: co najmniej 95 w każdej kategorii (wydajność, dostępność, dobre praktyki, SEO) na stronie głównej, trasie gry i stronie hasła leksykonu. Mierzy to Lighthouse CI na każdym PR.
- Dane od użytkowników (`web-vitals` z własnym endpointem, 75. percentyl): LCP poniżej 2,5 s, INP poniżej 200 ms, CLS poniżej 0,1.
- Budżet JS: do 100 KB po gzip dla stron treści i do 200 KB dla trasy gry bez paczki, sprawdzany w CI.

### 6.2. Zaangażowanie graczy

- Test moderowany z co najmniej 5 osobami z grupy docelowej (gracze RPG): co najmniej 3 z nich kończą mini grę (zakończenie lub game over) bez pomocy prowadzącego.
- Uczestnicy testu znajdują i rozpoczynają grę ze strony głównej bez pomocy.

### 6.3. Jakość design systemu

- Każdy komponent `packages/ui` i `packages/player` ma story, dokumentację, test interakcji i test axe bez błędów w obu motywach. Sprawdza to CI.
- Każdy komponent `packages/ui` i `packages/player` ma zrzuty wizualnej regresji w obu motywach na widoku telefonu i desktopu.
- Zero naruszeń reguł `no-raw-color`, `no-palette-token`, `no-hardcoded-ui-text` i Stylelint na `main`.
- Wszystkie pary kolorów w obu motywach spełniają kontrast WCAG 2.2 AA.

### 6.4. Dostępność

- Zero błędów axe na wszystkich typach stron i w stanach odtwarzacza.
- Ręczna lista kontrolna przed wydaniem w całości zaliczona:
  - przejście gry wyłącznie klawiaturą,
  - przejście gry z VoiceOver (iOS, macOS) i NVDA (Windows),
  - przeglądanie leksykonu i opowiadania z czytnikiem ekranu,
  - powiększenie 200% bez utraty treści i funkcji.

### 6.5. Jakość treści i buildu

- Żaden build produkcyjny nie zawiera gry, która nie przeszła walidacji w trybie pełnym. Ostrzeżenia `simulate` są widoczne w raporcie kontroli publikacji.
- Każdy build ma zapisany SHA commita `content`.

### 6.6. Gotowość portfolio i lista kontrolna wydania

- Publiczne repo `platform` z README opisującym architekturę, decyzje (indeks ADR) i podejście do dostępności oraz pracy z AI. Publiczny Storybook. Zielone CI na `main`.
- Wersja pokazowa (17 stycznia, `.ai/init/mvp.md`): etap A z publicznym Storybookiem i wizualną regresją, README po angielsku, ADR, opis pracy z AI.
- Lista kontrolna publicznego wydania:
  - własna domena z HTTPS,
  - mini gra osadzona w świecie (około 15 minut) w PL i EN przechodzi walidację w trybie pełnym, a ostrzeżenia `simulate` są przejrzane,
  - 6–9 haseł leksykonu i 1 opowiadanie w obu językach,
  - Lighthouse co najmniej 95 na trzech typach stron,
  - ręczna lista kontrolna dostępności zaliczona,
  - test blokady botów AI i dostępu botów podglądów przechodzi, a podglądy sprawdzone ręcznie na 4 platformach,
  - strona „O stronie i prywatności” i deklaracja dostępności opublikowane w obu językach,
  - komplet stories i testów w CI,
  - zmiany ZS-01 do ZS-06 zrealizowane w silniku (naniesione w PRD silnika 14 grudnia 2026).

## Rejestr zmian

- 14 grudnia 2026: naniesiono pozycje z `.ai/init/przeglad-prd-zmiany.md`: A3 (7 pozycji z sekcji 12 stacku), A5, A6, A7, A8, A10, A11, A14, A15, B5, B6, B7, B8, B9, C2, C3.
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
