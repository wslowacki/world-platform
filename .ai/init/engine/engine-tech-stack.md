# Stack technologiczny - World Engine

Dokument uzupełnia PRD (`.ai/init/engine/engine-prd.md`) i zamyka otwarte kwestie z sekcji 4.4: format pliku konfiguracji, składnię bloków językowych i narzędzie HTML → PDF. Wersja po krytycznej analizie: usunięto zbędne zależności (Paged.js, tsdown, chokidar, `pure-rand`), dodano wymagania dotyczące lekkiego runtime, wiarygodności analizy stanowej i bezpieczeństwa.

## 1. Ograniczenia wynikające z PRD

- `engine/runtime` i `engine/compiler` działają bez Node API i bez DOM (przeglądarka, Electron, Web Worker).
- `engine/export` działa tylko w Node.js i może mieć cięższe zależności.
- Parser musi zwracać pozycje plik:linia:kolumna, a serializer ma być kanoniczny (`parse(serialize(m)) = m`).
- Silnik nie wykonuje kodu z treści gry.
- Walidator nie może zgłaszać fałszywych alarmów (M-002).
- Runtime trafia do przeglądarki gracza, a strona ma osiągnąć Lighthouse 95 (MVP 2), więc musi być lekki.
- Wszystko poza PDF ma być lekkie i deterministyczne.
- Zasada ogólna: minimalna liczba zależności, każda musi mieć wyraźne uzasadnienie.

## 2. Fundament

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Język | TypeScript 6.0 (strict), tylko ESM | Wspólny dla całego monorepo. TypeScript 7 (kompilator natywny) dopiero po wsparciu w Nx, typescript-eslint i Angularze |
| Środowisko | Node 26 LTS | Aktywny LTS od października 2026. Web Crypto, rekursywne `fs.watch`, stabilne ESM |
| Monorepo | Nx + pnpm workspaces | Reguły granic modułów, `nx affected` |
| Build pakietu | `tsc` przez `@nx/js:tsc`: ESM + `.d.ts`, trzy punkty wejścia w mapie `exports` | Bez publikacji w npm biblioteka nie wymaga bundlowania ani dodatkowego narzędzia |
| Schematy (compiler, export) | zod 4 | Natywne `z.toJSONSchema()` i `.meta()`: metadane pól dla Studia (FR-027) |
| Schematy (runtime) | `zod/mini` | Mniejszy bundle gracza, ten sam ekosystem |

### 2.1. Egzekwowanie granic warstw

- Osobny `tsconfig` dla każdego punktu wejścia:
  - `runtime` i `compiler`: `lib: ["ES2023"]`, `types: []` (bez `DOM` i `@types/node`),
  - `export`: typy Node.
- Użycie `document` lub `fs` w runtime nie kompiluje się.
- Dodatkowo ESLint `no-restricted-imports` (zakaz `node:*` w runtime i compiler, zakaz `engine/compiler` i `engine/export` w `packages/player`, zakaz importu pełnego `zod` w runtime) oraz Nx `enforce-module-boundaries`.

### 2.2. Lekki runtime

- Runtime zawiera wyłącznie schematy stanu gry i paczki gry (`zod/mini`). Schemat formatu treści nie trafia do bundla gracza.
- Paczka gry zawiera gotowe drzewo rich-text (patrz sekcja 4), a nie Markdown. Runtime i `packages/player` nie ładują remark ani `yaml`.
- Skróty paczki (`contentHash` i `structureHash`, FR-080a) liczy wyłącznie `engine/export` (Node) i zapisuje je w paczce. Runtime tylko porównuje `structureHash` z paczki z wartością w zapisie gry, więc poprawka samych tekstów nie unieważnia zapisów. API runtime pozostaje synchroniczne i nie zależy od `crypto.subtle`.
- Cel: rozmiar `engine/runtime` mierzony w CI (rozmiar po minifikacji i gzip), z progiem ustalonym po kamieniu 1.

## 3. Format treści

### 3.1. Frontmatter i konfiguracja gry: YAML

- Biblioteka: `yaml` (eemeli), w trybie YAML 1.2 (domyślnym), więc `no` nie zamienia się w `false`.
- Dokładne pozycje (linia, kolumna) dla każdego węzła przez `LineCounter`. Pozycje frontmatter są przesuwane o offset w pliku.
- API dokumentu pozwala na kanoniczną serializację z ustaloną kolejnością kluczy.
- Domyślny limit aliasów (`maxAliasCount`) chroni przed atakiem „billion laughs”.
- Działa w przeglądarce i w Web Workerze.
- Schemat zod wymaga stringów dla wszystkich ID, żeby wartości typu `1e3` czy `true` nie zmieniały typu po cichu.
- Konfiguracja nie jest zapisywana w TS ani JS: to byłoby wykonywanie kodu z treści i uniemożliwiłoby serializację z API Studia.

### 3.2. Treść Markdown: unified/remark

- `remark-parse`, `remark-frontmatter`, `remark-directive`.
- Drzewo mdast z pozycjami: walidacja dozwolonego podzbioru (FR-012) to przejście po drzewie i odrzucenie niedozwolonych węzłów.
- `remark-stringify` z ustalonymi opcjami daje kanoniczny `serialize`.
- Bez `remark-gfm` (tabele, listy zadań i autolinki są poza dozwolonym podzbiorem).
- `remark-directive` parsuje także dyrektywy tekstowe (`:nazwa`) i liniowe (`::nazwa`). W prozie zapis typu „Uwaga:to” bez spacji zostałby odczytany jako dyrektywa. Walidator traktuje dyrektywy tekstowe i liniowe jako niedozwolony element z czytelnym komunikatem („dodaj spację po dwukropku albo użyj `\:`”), żeby tekst nie znikał po cichu.

### 3.3. Bloki językowe: dyrektywy kontenerowe

- Każdy język to blok `:::kod-języka ... :::`.
- Krótkie teksty (etykiety wyborów, nadpisane teksty efektów) trzymane są we frontmatter jako mapa `{pl, en}`.
- Długie teksty (treść paragrafu) trzymane są w blokach.

Przykład paragrafu:

```markdown
---
id: jaskinia-wejscie
title: Wejście do jaskini
studio:
  status: szkic
  note: Sprawdzić balans obrażeń
onEnter:
  - stat: { id: podstawy/zdrowie, add: -2 }
choices:
  - to: jaskinia-tunel
    label: { pl: Wejdź do tunelu, en: Enter the tunnel }
  - to: jaskinia-krata
    when: { has: podstawy/klucz }
    label: { pl: Otwórz kratę, en: Open the grate }
otherwise: las-polana
---

:::pl
Z wnętrza jaskini bije chłód. ![Wejście do jaskini, nad nim czaszka niedźwiedzia]()

*Ktoś tu był przed tobą.*
:::

:::en
Cold air flows from the cave. ![]()
:::
```

Dokładne nazwy pól (`when`, `has`, `add` itd.) ustala schemat zod w kamieniu 1. Przykład pokazuje tylko kształt formatu.

- `title` to wymagany tytuł roboczy (FR-003a): widoczny w Studiu i raportach, pomijany przez model widoku, paczkę i PDF.
- `studio` to przestrzeń nazw metadanych Studia (FR-003b): ignorowana przez walidator, runtime i eksport, zachowywana przez `serialize` i `format`.
- Katalog paragrafów jest płaski (FR-005): podkatalog jest błędem walidacji.

Fragment konfiguracji gry z polami dodanymi przez stronę i Studio (ZS-01, ZS-02, ZST-07):

```yaml
gameOver:
  text: { pl: Twoja wędrówka dobiegła końca., en: Your journey ends here. }
description: { pl: Krótki opis bez spoilerów., en: A short, spoiler-free description. }
release:
  author: Autor
  version: 1.0.0
  year: 2027
  copyright: © 2027 Autor
  cover: okladka.png
```

## 4. Model widoku, paczka i HTML

- Compiler zamienia mdast na własne drzewo rich-text: akapit, pogrubienie, kursywa, cytat, ilustracja. Ten format jest częścią kontraktu paczki gry.
- Model widoku (FR-072) zwraca to drzewo, a nie gotowy HTML.
- React (`packages/player`) i Angular (Studio) renderują drzewo bez `dangerouslySetInnerHTML` i `innerHTML`. To eliminuje XSS w odtwarzaczach i jest lepsze dla dostępności.
- HTML do PDF i do odtwarzacza debug powstaje z tego samego drzewa przez mały, własny renderer, który escapuje cały tekst.

## 5. Runtime i analiza

| Obszar | Wybór |
| --- | --- |
| Generator liczb losowych | Własna implementacja xoshiro128** (około 30 linii) z wektorami testowymi zamrożonymi w testach. Stan generatora serializowalny w stanie gry |
| Losowanie | Liczby całkowite z zakresu bez obciążenia modulo (metoda odrzucania), tasowanie Fisher–Yates. Ten sam generator do rzutów, symulacji i tasowania PDF |
| Skrót paczki | SHA-256 liczony w `engine/export` (`node:crypto`), zapisany w paczce |
| Algorytmy grafowe | Własna implementacja BFS i algorytmu Tarjana (SCC), bez biblioteki grafowej |
| Analiza stanowa | BFS po kanonicznym kluczu stanu, z limitami stanów, głębokości i czasu |

Własny generator zamiast biblioteki: aktualizacja zależności nie może zmienić sekwencji liczb, bo zmieniłoby to wyniki zapisanych gier, ziarna testów i raporty symulacji. Zmiana algorytmu jest możliwa tylko razem z nową wersją formatu stanu.

### 5.1. Abstrakcja stanu w analizie stanowej

Optymalizacje zmniejszające przestrzeń stanów:

- statystyki sprowadzone do przedziałów istotnych dla warunków i progów występujących w grze,
- historia odwiedzin pominięta w kluczu stanu,
- słowa kodowe i przedmioty uwzględniane tylko, jeśli występują w jakimkolwiek warunku,
- rzuty kośćmi rozgałęziają analizę po wszystkich możliwych wynikach zamiast losowania.

### 5.2. Wiarygodność wyników (brak fałszywych alarmów)

Abstrakcja stanu to nadaproksymacja: może tworzyć stany, które w prawdziwej grze nie istnieją. Dlatego:

- wynik „paragraf lub zakończenie nieosiągalne w żadnym stanie” jest pewny przy nadaproksymacji i może być błędem,
- wyniki „stanowy ślepy zaułek” i „stan bez drogi do zakończenia” są zgłaszane jako błąd tylko wtedy, gdy walidator znajdzie konkretną ścieżkę świadka (sekwencję wyborów i wyników rzutów) i odtworzy ją w prawdziwym runtime,
- jeśli odtworzenie się nie powiedzie, wynik spada do ostrzeżenia „możliwy problem, nie potwierdzony”,
- ścieżka świadka jest częścią raportu walidacji, a odtwarzacz debug może ją wczytać i odtworzyć krok po kroku.

## 6. Eksport PDF

### 6.1. Wybór: Playwright (Chromium) z natywnym CSS Paged Media

- Chromium (od wersji 131) natywnie obsługuje pola marginesów `@page`: numery stron, paginy, marginesy.
- `break-inside: avoid` dla krótkich paragrafów i `break-before` dla sekcji.
- `page.pdf({ outline: true, tagged: true })` w Playwright: zakładki i tagowany PDF.
- Kotwice (np. `#p-112`) dają klikalne odnośniki do paragrafów.
- Bez Paged.js: wolno rozwijana biblioteka, wolna na dokumentach rzędu 150–250 stron, a potrzebne funkcje są dostępne natywnie.
- Instalowana jest tylko przeglądarka Chromium (`playwright install chromium`). Playwright i tak jest w monorepo do testów E2E i regresji wizualnej.
- Przeglądarka uruchamiana raz na build. Start trwa około 1 s, więc limit 10 s (M-003) jest realny, a czas rośnie liniowo z liczbą stron.
- Chromium to ciężka zależność, ale tylko w `engine/export` i tylko w Node.

Ograniczenie świadomie akceptowane: brak żywych pagin z zakresem paragrafów na stronie (np. „112–115” u góry strony), bo Chromium nie obsługuje `string-set`. PRD tego nie wymaga. Jeśli będzie potrzebne, rozwiązaniem jest plan B (Typst).

### 6.2. Typografia przed składem

Obróbka tekstu odbywa się przed składem, a nie przez `hyphens: auto`, bo słowniki dzielenia w headless Chromium są zawodne:

- pakiet `hyphen` (wzorce pl i en) wstawia miękkie łączniki,
- twarda spacja po jednoliterowych wyrazach usuwa sieroty,
- cudzysłowy są dobierane według języka.

Wynik jest deterministyczny, więc snapshoty HTML (FR-116) obejmują też typografię.

### 6.3. Fonty

Otwarte kroje z pełnym zestawem polskich znaków, osadzane przez `@font-face`. Jedynym źródłem fontów jest `packages/tokens/fonts`. `engine/export` nie importuje `packages/tokens`: motyw składu (ścieżka do CSS z tokenami i lista plików fontów) jest parametrem wejściowym eksportu, który przekazuje wywołujący (`apps/cli`, worker w `apps/api`). Reguła Nx: `packages/engine` nie zależy od żadnego pakietu w repo, `apps/cli` i `apps/api` mogą zależeć od `packages/tokens`. Kryterium: `nx graph` nie pokazuje krawędzi z `packages/engine` do żadnego pakietu.

### 6.4. Izolacja renderowania

- Wszystkie żądania sieciowe przechwycone przez `page.route('**', …)`. Dozwolone są tylko lokalne zasoby buildu (HTML, fonty, ilustracje z katalogu gry), pozostałe są blokowane.
- JavaScript na stronie wyłączony (`javaScriptEnabled: false`), bo skład nie wymaga skryptów.
- Bez `--no-sandbox`, także w CI i w kontenerze. Konfiguracja:
  - Chromium działa jako użytkownik bez uprawnień roota (`pwuser` z obrazu Playwright),
  - kontener (worker w `docker-compose` Studia) używa profilu seccomp dostarczanego przez Playwright,
  - na runnerach Ubuntu sprawdzamy ograniczenia przestrzeni nazw użytkownika (AppArmor `unprivileged_userns`) i w razie potrzeby ustawiamy je w kroku CI.
- Zadanie prototypowe w kamieniu 1: zielony test w CI generujący PDF z włączonym sandboxem. Jeśli sandbox nie zadziała, decyzję podejmuje właściciel, nie agent.
- Efekt: bezpieczeństwo oraz determinizm buildu (brak zależności od sieci).

### 6.5. Plan B: Typst

- Pakiet: `@myriaddreamin/typst-ts-node-compiler`.
- Zalety: lepsza typografia od ręki, natywne dzielenie wyrazów po polsku, żywe paginy, brak Chromium, bardzo szybka kompilacja.
- Wady: drugi renderer zamiast HTML, style niewspólne z tokenami design systemu, brak snapshotów HTML.
- Kiedy po niego sięgnąć: gdy natywny skład Chromium zawiedzie przy jakości lub gdy żywe paginy staną się wymaganiem.

## 7. CLI i odtwarzacz debug

| Obszar | Wybór |
| --- | --- |
| Parser argumentów | `commander` |
| Kolory w terminalu | `picocolors` |
| Obserwowanie plików | `fs.watch` z `recursive: true` (Node 26, macOS i Linux) z krótkim debounce |
| Serwer `dev` | `node:http` + Server-Sent Events do przeładowania (bez Vite) |
| Odtwarzacz debug | Vanilla TS zbudowany esbuildem do jednego pliku podczas buildu CLI |
| Dystrybucja CLI | Jeden plik `world.mjs` zbundlowany esbuildem (wszystkie zależności poza Playwright), dołączany do GitHub Release dla każdego tagu `platform`. To nie jest publikacja w npm |

Odtwarzacz debug nie potrzebuje frameworka ani bundlera w czasie działania. Model widoku wykonuje całą pracę, a strona tylko renderuje drzewo.

Polecenie `build pdf` wymaga Playwright i Chromium. Zbundlowane CLI ładuje je dynamicznie i przy ich braku wypisuje instrukcję instalacji. `validate`, `simulate`, `build bundle`, `format`, `rename` i `dev` działają bez nich. `build pdf --strict` blokuje się na błędach, ilustracjach planowanych i niezatwierdzonych ostrzeżeniach; `--accept-warnings` zatwierdza wszystkie ostrzeżenia z raportu i wypisuje ich listę.

### 7.1. Bezpieczeństwo CLI i serwera `dev`

- Adapter systemu plików czyta i kopiuje wyłącznie pliki wewnątrz katalogu gry i zadeklarowanych katalogów bibliotek. Ścieżki są normalizowane, a wyjście poza katalog (np. przez `..` albo dowiązanie symboliczne) jest błędem.
- Serwer `dev` nasłuchuje wyłącznie na `127.0.0.1` i serwuje tylko odtwarzacz oraz zasoby z katalogu gry, z tą samą normalizacją ścieżek.

## 8. Testy i jakość

| Obszar | Wybór |
| --- | --- |
| Testy jednostkowe i integracyjne | Vitest (projekty w workspace) |
| Pokrycie | `@vitest/coverage-v8`, próg 90% dla rdzenia (M-006) |
| Testy property-based | `fast-check` (round-trip stanu, `parse(serialize(m))`, tasowanie, determinizm generatora); generatory modeli gry użyte też w benchmarku 500 paragrafów |
| Generator liczb losowych | Zamrożone wektory testowe: znane ziarno → znana sekwencja |
| Analiza stanowa | Test, że każdy błąd stanowy ma ścieżkę świadka odtwarzalną w runtime |
| Benchmarki | `vitest bench` jako osobne zadanie CI, nieblokujące merge. Progi z zapasem (2× wartość docelowa) jako blokada, wartości docelowe M-003…M-005 raportowane jako trend |
| Rozmiar runtime | Pomiar rozmiaru `engine/runtime` po minifikacji i gzip w CI |
| Snapshoty | HTML przed PDF dla gry demonstracyjnej w obu językach |
| Zestaw przypadków walidatora | Katalogi `fixtures/<kod-reguły>/` z `expected.json`, porównywane jednym testem |
| Lint i formatowanie | ESLint (flat config, typescript-eslint) jako jedyny linter i bramka CI w całym monorepo, Prettier. Bez Oxlint w MVP |

## 9. Bezpieczeństwo

### 9.1. Dane wejściowe

- Wszystkie schematy zod dla danych z zewnątrz (zapis gry, paczka, stan z częściowej specyfikacji, konfiguracja) używają `strictObject`: nieznane klucze, w tym `__proto__`, są błędem, a nie są cicho pomijane.
- Silnik nie wykonuje kodu z treści: brak `eval`, `new Function` i dynamicznych importów ścieżek z treści.
- Limity rozmiaru: maksymalny rozmiar pliku treści, zapisu gry i paczki, sprawdzany przed parsowaniem.

### 9.2. Ścieżki zasobów (nowa reguła walidatora)

Ścieżka ilustracji musi:

- być względna i wskazywać plik wewnątrz katalogu gry lub biblioteki,
- nie zawierać segmentów `..` po normalizacji,
- nie mieć protokołu (`http:`, `https:`, `javascript:`, `data:`, `file:`),
- mieć dozwolone rozszerzenie (np. `.png`, `.jpg`, `.webp`, `.avif`, `.svg` po sanityzacji albo bez SVG w MVP).

Naruszenie jest błędem walidacji. Adapter plików w CLI sprawdza to niezależnie od walidatora (obrona w głąb).

### 9.3. Łańcuch dostaw

- pnpm 12 domyślnie blokuje skrypty instalacyjne. Wyjątki wpisane jawnie w `allowBuilds` w `pnpm-workspace.yaml`. Domyślny `minimumReleaseAge` odrzuca wydania młodsze niż doba, a wersje zależności są przypięte dokładnie.
- `pnpm install --frozen-lockfile` w każdym CI.
- Akcje GitHub przypięte do SHA commita.
- Renovate albo Dependabot dla aktualizacji zależności, z grupowaniem i ręcznym zatwierdzaniem.
- Minimalna liczba zależności (zasada z sekcji 1).
- Publiczne repo `platform`: włączone secret scanning i push protection w GitHub.

### 9.4. CI repo `content`

- Token do checkoutu prywatnego repo `content` z uprawnieniem tylko do odczytu.
- Pobranie CLI z publicznego wydania `platform` nie wymaga sekretów.
- Wersja CLI przypięta do tagu, z weryfikacją sumy kontrolnej pobranego pliku.

## 10. CI

### 10.1. Repo `platform`

- GitHub Actions: `nx affected -t lint typecheck test build` (blokujące). Te same komendy uruchamia git hook `pre-push` oraz hooki agentów AI (PRD FR-130).
- Benchmarki i pomiar rozmiaru runtime jako osobne, nieblokujące zadanie raportujące trend (z blokadą tylko przy przekroczeniu progów z zapasem).
- Przy tagu: build `world.mjs`, wyliczenie sumy kontrolnej SHA-256, dołączenie obu do GitHub Release.

### 10.2. Repo `content`

1. Pobranie `world.mjs` i sumy kontrolnej dla przypiętego tagu `platform` z GitHub Release.
2. Weryfikacja sumy kontrolnej.
3. `node world.mjs validate --format json` w korzeniu repo `content`.

Bez `pnpm install` całego monorepo: walidacja trwa sekundy zamiast minut. Build PDF w CI `content` (jeśli będzie potrzebny) dodatkowo instaluje Playwright z Chromium.

## 11. Zmiany względem poprzedniej wersji

| # | Zmiana | Powód |
| --- | --- | --- |
| 1 | Paged.js → natywne CSS Paged Media w Chromium | Mniej zależności, liniowe skalowanie, aktywnie utrzymywane rozwiązanie |
| 2 | tsdown → `tsc` przez Nx | Biblioteka bez publikacji nie wymaga bundlera |
| 3 | `pure-rand` → własny xoshiro128** z zamrożonymi wektorami | Stabilność zapisów, ziaren i symulacji |
| 4 | chokidar → `fs.watch` z `recursive: true` | Prostota |
| 5 | CLI jako jeden plik w GitHub Release | Szybkie CI `content` bez instalacji monorepo |
| 6 | `zod/mini` w runtime, paczka z drzewem rich-text, skrót liczony w export | Lekki player (Lighthouse 95), synchroniczne API runtime |
| 7 | Błędy stanowe tylko z odtworzoną ścieżką świadka | Zero fałszywych alarmów (M-002) |
| 8 | Reguły bezpieczeństwa: ścieżki zasobów, serwer `dev`, izolacja Chromium, `strictObject`, łańcuch dostaw | Bezpieczeństwo |
| 9 | Benchmarki z zapasem i poza blokującym CI | Stabilność CI |
| 10 | Dyrektywy tekstowe i liniowe jako niedozwolony element | Brak cichej utraty tekstu w prozie |

## 12. Wpływ na PRD

Zmiany z punktów 6, 7, 8 i 10 zostały naniesione na PRD (FR-012, FR-045a, FR-058, FR-061a, FR-071, FR-075, FR-080, FR-102, FR-121–FR-128, US-028, US-031, US-036, US-037, US-069, US-081, US-087–US-092, M-013–M-016):

- nowa reguła walidatora dla ścieżek zasobów (FR-058, US-028, US-030),
- ścieżka świadka dla błędów stanowych i ostrzeżenie „możliwy problem, nie potwierdzony” (FR-061, FR-062, US-036, US-037),
- paczka gry z drzewem rich-text zamiast Markdown (FR-080),
- dyrektywy tekstowe i liniowe jako niedozwolony element (FR-012, US-031),
- serwer `dev` tylko na `127.0.0.1` (FR-102),
- dystrybucja CLI przez GitHub Release (US-081),
- pomiar rozmiaru runtime (sekcja 6 PRD).

## 13. Decyzje przyjęte (14 grudnia 2026)

Do przeniesienia do `docs/adr/` (PRD FR-133).

1. YAML dla frontmatter i konfiguracji gry (zmiana wcześniejszego założenia „nie zakładaj YAML”): przyjęte.
2. Dyrektywy `:::kod-języka` dla bloków językowych: przyjęte.
3. Natywny skład Chromium dla PDF, z Typst jako planem B: przyjęte.
4. W MVP wyłącznie rastrowe formaty ilustracji. SVG z sanityzacją jest poza MVP: przyjęte.
5. ESLint jako jedyny linter w monorepo, bez Oxlint w MVP: przyjęte.

## Rejestr zmian

- 14 grudnia 2026: naniesiono pozycje z `.ai/init/przeglad-prd-zmiany.md`: A4, A6, A7, A8 (ZST-01, ZST-02, ZS-01, ZS-02, ZST-07 w przykładzie formatu), A2, A13, B7, C5.
- 14 grudnia 2026: wersje narzędzi sprawdzone przy tworzeniu szkieletu monorepo: Node 26 LTS, pnpm 12, TypeScript 6.0 (TypeScript 7 nie jest jeszcze wspierany przez Nx, typescript-eslint i Angulara), Vitest 5, ESLint 10, Storybook 10 (Nx nie wspiera jeszcze Storybooka 11).
