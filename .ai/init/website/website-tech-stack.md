# Stack technologiczny - World Website

Dokument uzupełnia PRD (`.ai/init/website/website-prd.md`) i zamyka kwestie odłożone w sekcji 4.5 PRD: wersje Next.js, Reacta i Storybooka, rozwiązanie i18n, konfigurację Style Dictionary. Jest spójny ze stackiem silnika (`.ai/init/engine/engine-tech-stack.md`): to samo monorepo, te same zasady minimalnej liczby zależności i bezpieczeństwa łańcucha dostaw.

Wersje bibliotek podane są jako główne wersje aktualne w chwili pisania. Na starcie prac wybierana jest najnowsza stabilna wersja i przypinana w lockfile.

## 1. Ograniczenia wynikające z PRD

- Lighthouse na profilu mobilnym co najmniej 95, budżet JS 100 KB (strony treści) i 200 KB (gra) po gzip.
- Strony treści działają bez JavaScriptu i są generowane statycznie.
- Ścisła CSP bez `unsafe-inline` i `unsafe-eval`, nagłówki bezpieczeństwa, nagłówki ochrony przed AI (TDM, `X-Robots-Tag`), przekierowania 301 z `previousSlugs`.
- `packages/tokens` niezależny od frameworka (później Angular w Studiu i Electron).
- `packages/player` bez zależności od Next.js, działający offline, korzystający tylko z `engine/runtime`.
- Komponenty z pełną obsługą klawiatury i testami a11y w Storybooku.
- Własne reguły lintera pilnujące tokenów i słowników.
- Brak ciasteczek, brak analityki zachowań, brak treści i grafik tworzonych przez AI.
- Zasada ogólna (wspólna z silnikiem): minimalna liczba zależności, każda z wyraźnym uzasadnieniem.

## 2. Fundament (wspólny z silnikiem)

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Język | TypeScript 6.0 (strict), tylko ESM | Wspólny dla całego monorepo. TypeScript 7 (kompilator natywny) dopiero po wsparciu w Nx, typescript-eslint i Angularze |
| Środowisko | Node 26 LTS | Zgodnie ze stackiem silnika |
| Monorepo | Nx 24 + pnpm 12 workspaces | `nx affected`, reguły `enforce-module-boundaries`, cache zadań |
| Schematy | zod 4 | Ten sam ekosystem co silnik, schematy frontmattera w `packages/content-schema` |
| Frontmatter | `yaml` (YAML 1.2) + `remark-frontmatter` | Ta sama biblioteka i ten sam tryb co w silniku |

## 3. Design system

### 3.1. Tokeny (`packages/tokens`)

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Format źródła | JSON w formacie W3C Design Tokens (DTCG) | Standard niezależny od narzędzia, czytelny dla Angulara i przyszłych narzędzi |
| Generator | Style Dictionary 5 | Natywna obsługa DTCG, własne formaty i transformacje, dojrzałe narzędzie |
| Wyjścia | `tokens.css` (zmienne CSS obu motywów), `tokens.d.ts` / `tokens.ts` (nazwy tokenów jako typy), `tokens.json` (surowe wartości) | CSS dla każdego frameworka, typy dla komponentów i reguł lintera |
| Kolory | Wartości w OKLCH z fallbackiem sRGB generowanym przez Style Dictionary | Przewidywalne rozjaśnianie i przyciemnianie przy budowie palety i motywów |
| Motywy | Selektory `:root` (jasny) i `[data-theme="dark"]` oraz `@media (prefers-color-scheme: dark)` dla `[data-theme="system"]` | Motyw działa przed hydracją i bez JavaScriptu |
| Ruch | Tokeny czasu w `@media (prefers-reduced-motion: reduce)` nadpisane na `0ms` | Jedno miejsce obsługi ograniczenia ruchu (FR-006) |

Struktura katalogów źródła:

```
packages/tokens/src/
  palette.tokens.json          # tylko wewnątrz pakietu
  layout.light.tokens.json     # background.*, text.*, border.*
  layout.dark.tokens.json
  semantic.light.tokens.json   # success.*, warning.*, error.*, info.*
  semantic.dark.tokens.json
  interactive.light.tokens.json
  interactive.dark.tokens.json
  typography.tokens.json
  space.tokens.json
  motion.tokens.json
  breakpoints.tokens.json
```

Własny format Style Dictionary pomija paletę w wyjściu CSS dla komponentów. Paleta jest dostępna tylko jako referencja wewnątrz plików źródłowych, więc fizycznie nie da się jej użyć poza pakietem (obrona w głąb obok reguły `no-palette-token`).

### 3.2. Test kontrastu

- Vitest w `packages/tokens` czyta `tokens.json` i sprawdza zdefiniowaną listę par (tekst na tle, obramowanie interaktywne na tle, fokus na tle) w obu motywach.
- Obliczenia kontrastu: `culori` (konwersja OKLCH → sRGB i `wcagContrast`). Jedna mała zależność zamiast własnej implementacji konwersji przestrzeni barw.
- Próg: 4,5:1 dla tekstu, 3:1 dla dużego tekstu, elementów interfejsu i fokusu (WCAG 2.2 AA).

### 3.3. Fonty

- Pliki fontów (WOFF2 dla stron i odtwarzacza oraz TTF dla generatora obrazów Open Graph) leżą w `packages/tokens/fonts/`, razem z `fonts.css` zawierającym deklaracje `@font-face`.
- Strona ładuje te same pliki przez `next/font/local` (preload, `font-display: swap`, automatyczny font zastępczy z dopasowanymi metrykami przeciwdziałający CLS).
- Odtwarzacz w Electronie i Studio importują `fonts.css`.
- Podzbiory latin i latin-ext przygotowuje się raz, narzędziem `pyftsubset` (fonttools) uruchamianym ręcznie. Wynik jest commitowany, a narzędzie nie jest zależnością buildu.

### 3.4. Style komponentów

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Stylowanie | CSS Modules + zmienne CSS z tokenów | Zero JS w runtime, działa w Next.js i Vite bez konfiguracji, statyczny CSS dobry dla Lighthouse |
| Przetwarzanie CSS | Lightning CSS (wbudowany w Vite; w Next.js przez domyślny pipeline) | Nesting, `light-dark()`, prefiksy według `browserslist` bez osobnego PostCSS |
| Układ | Container queries i `clamp()` | FR-019, płynna typografia bez JS |

Odrzucone: Tailwind (utility classes utrudniają egzekwowanie warstw tokenów i własne reguły lintera), CSS-in-JS z runtime (koszt JS), vanilla-extract (dodatkowy krok buildu bez wyraźnej korzyści przy CSS Modules i typowanych tokenach).

### 3.5. Komponenty (`packages/ui`)

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Framework | React 19 | Wymóg PRD, Server Components w Next.js |
| Prymitywy dostępności | React Aria Components 1.x | Sprawdzone wzorce WAI-ARIA, klawiatura, fokus, dialogi, bez narzuconych stylów |
| Build pakietu | Bez osobnego buildu: pakiet źródłowy TS i CSS Modules konsumowany przez Next.js (`transpilePackages`) i Vite | Biblioteka w monorepo bez publikacji w npm |
| Ikony | Ręcznie napisane komponenty TSX z SVG inline | 8–12 ikon nie uzasadnia SVGR ani biblioteki. Tymczasowe ikony skopiowane z Lucide (ISC) z adnotacją licencji |
| Animacje | Wyłącznie CSS (przejścia i `@keyframes`) na tokenach ruchu | Bez Framer Motion, zero kosztu JS |

### 3.6. Prose i treść rich-text

- Prose to komponent CSS (klasa kontenera i style elementów potomnych) bez logiki.
- Renderer drzewa rich-text z paczki gry leży w `packages/player`. Mapuje węzły (akapit, pogrubienie, kursywa, cytat, ilustracja) na elementy React, bez `dangerouslySetInnerHTML` (zgodnie z sekcją 4 stacku silnika).

## 4. Storybook i testy komponentów (`apps/docs`)

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Storybook | Storybook 10, framework `@storybook/react-vite` | ESM, builder Vite wymagany przez `addon-vitest`. Storybook 11 (grudzień 2026) dopiero po wsparciu w `@nx/storybook` |
| Testy interakcji | `@storybook/addon-vitest` + Vitest 5 w trybie przeglądarki (provider Playwright, Chromium) | Stories są testami, jeden runner dla całego repo |
| Dostępność | `@storybook/addon-a11y` (axe-core) z `parameters.a11y.test = 'error'` | Błąd axe przerywa test (FR-022) |
| Dokumentacja | `@storybook/addon-docs` z MDX per komponent | Strona dokumentacji z sekcjami wymaganymi przez FR-021 |
| Motywy | Własny dekorator ustawiający `data-theme` i parametr globalny `theme` | Testy uruchamiane dla obu motywów przez dwa projekty Vitest z różnym `globals.theme` |
| Widoki | Konfiguracja `viewport` z czterema widokami z FR-023 | Testy odtwarzacza na widoku telefonu i Steam Decka |
| Wizualna regresja (obowiązkowa) | Playwright `toHaveScreenshot` na zbudowanym statycznie Storybooku, uruchamiany w kontenerze `mcr.microsoft.com/playwright`, dla `packages/ui` i `packages/player` w obu motywach i widokach telefonu oraz desktopu | Deterministyczne zrzuty bez usługi zewnętrznej, zrzuty w repo. CI blokuje merge przy różnicy zrzutów bez ich aktualizacji. Główny guardrail przy zmianach UI robionych przez agenta AI |

CI buduje Storybook statycznie (`storybook build`), uruchamia testy i wizualną regresję, a z `main` wdraża go publicznie (sekcja 8.4).

Manifest komponentów dla agentów AI (PRD FR-032a): skrypt w CI generuje JSON z indeksu Storybooka (`index.json`) i metadanych `addon-docs` (komponenty, propsy, warianty, użyte tokeny, link do dokumentacji). Serwer MCP dla design systemu jest poza MVP.

## 5. Lint i formatowanie

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Linter TS/TSX | ESLint 10 (flat config) z `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y` | Jeden linter i jedna bramka CI w całym monorepo (wspólnie z silnikiem i Studiem, gdzie dochodzi `angular-eslint`). Stabilne API reguł |
| Plugin DS | `packages/eslint-plugin-ds` z regułami `no-raw-color`, `no-palette-token`, `no-hardcoded-ui-text`, napisany w API reguł ESLint | Własne reguły egzekwujące design system |
| Testy reguł | `RuleTester` z ESLint uruchamiany w Vitest | Standardowy sposób testowania reguł |
| Granice importów | ESLint `no-restricted-imports` + Nx `enforce-module-boundaries` | Zakaz `next/*`, `engine/compiler`, `engine/export` w `packages/player` |
| Linter CSS | Stylelint 16 + `stylelint-declaration-strict-value` (wymusza `var(--…)` dla kolorów, odstępów i czasów) + mała własna reguła zakazująca zmiennych palety | FR-028 |
| Formatowanie | Prettier | Zgodnie ze stackiem silnika. oxfmt rozważyć po osiągnięciu stabilności |
| Commity | commitlint z `@commitlint/config-conventional` + Husky (hook `commit-msg`) | FR-136 |

Decyzja z 14 grudnia 2026 (do ADR): ESLint jest jedynym linterem w monorepo. Oxlint nie wchodzi do MVP. Powrót do tematu tylko wtedy, gdy pluginy JS w Oxlint będą stabilne i obsłużą szablony Angulara.

## 6. Strona (`apps/web`)

### 6.1. Framework i renderowanie

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Framework | Next.js 16, App Router | Wymóg PRD, Server Components, `next/font`, `next/og`, `generateStaticParams` |
| Tryb buildu | Eksport statyczny (`output: 'export'`) | Cała strona to pliki statyczne: najlepszy TTFB i LCP, brak kodu serwera, przenośność między hostingami |
| Trasy dynamiczne | `generateStaticParams` + `dynamicParams = false` | Nieznany `gameId` lub slug kończy się 404 (US-034) |
| Kompilator Reacta | React Compiler włączony | Mniej ręcznej memoizacji w odtwarzaczu |
| Obrazy | Brak `next/image` (brak obrazów rastrowych w MVP), SVG inline | Eksport statyczny nie ma optymalizatora obrazów, a nie jest on potrzebny |

Eksport statyczny wyłącza w Next.js przekierowania, nagłówki i middleware. Te funkcje przejmuje konfiguracja hostingu generowana po buildzie (sekcja 8.2).

Eksport statyczny to świadoma decyzja „static first” (ADR). Warunek przejścia na renderowanie hybrydowe: etap 2 (treści dla wspierających na Patreonie wymagają serwera). Architektura nie wiąże się z rozwiązaniami działającymi tylko przy eksporcie statycznym: CSP w `<meta>` i warstwa treści działają także przy renderowaniu serwerowym.

### 6.2. Wielojęzyczność

- Bez biblioteki i18n. Segment `[lang]` z `generateStaticParams` zwracającym `pl` i `en`.
- Słowniki interfejsu: `apps/web/messages/pl.ts` i `en.ts`. Wersja angielska jest typowana jako `typeof pl`, więc brakujący klucz to błąd kompilacji. Odtwarzacz dostaje własny, mniejszy słownik przez propsy.
- Tłumaczone adresy treści pochodzą z frontmattera (`slug`), a mapa `id → slug` per język jest budowana raz w warstwie treści i używana przez przełącznik języka, `hreflang` i mapę strony.
- Formatowanie dat i liczb: `Intl.DateTimeFormat` i `Intl.NumberFormat`.

Odrzucone: `next-intl` (dobra biblioteka, ale przy dwóch językach, statycznych trasach i tłumaczonych slugach z treści dodaje zależność i middleware bez realnej korzyści).

### 6.3. Warstwa treści

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Źródło | Katalog wskazany przez `CONTENT_DIR` (klon `content` w CI albo lokalna ścieżka) | FR-094, FR-103 |
| Loader | Własny moduł `apps/web/src/content/` uruchamiany tylko w czasie buildu | Mała, jawna logika zamiast frameworka treści |
| Frontmatter | `remark-frontmatter` + `yaml` + schematy zod z `packages/content-schema` | Te same narzędzia co silnik, błędy z plikiem i polem |
| MDX | `@mdx-js/mdx` (`compile` w buildzie, renderowanie w Server Component) z jawną mapą dozwolonych komponentów | Niedozwolony komponent przerywa build (FR-048) |
| Reguły a11y MDX | `remark-lint` z `remark-lint-heading-increment` i `remark-lint-first-heading-level` + własne reguły (`alt` lub oznaczenie dekoracyjne, nieopisowe teksty linków) | FR-099. Każde zgłoszenie jest błędem buildu |
| Czas czytania | Własna funkcja (liczba słów / 200) | Bez zależności dla jednej linijki logiki |
| Gry | Funkcja kontroli publikacji silnika (FR-082a silnika: walidacja w trybie pełnym dla `pl` i `en`, `simulate` z ustalonym ziarnem jako ostrzeżenia, eksport paczki) uruchamiana przez zadanie Nx przed `next build`. Build blokują wyłącznie błędy walidatora. Do kamienia 2b silnika: tryb szybki plus statyczne reguły trybu pełnego, bez `simulate`. Paczki trafiają do `public/games/[gameId]/` | FR-096, FR-097 |
| Info o buildzie | Zadanie przed buildem zapisuje `public/build-info.json` (SHA `content`, SHA `platform`, data) | FR-095 |

Komenda tworzenia pustych plików treści (FR-033) jest dodana do `apps/cli` silnika jako `world new lexicon|story --lang pl`. Dzięki temu autor używa jednego narzędzia, a CI `content` waliduje MDX tym samym CLI (FR-102).

### 6.4. SEO i obrazy Open Graph

- Metadane: Metadata API Next.js (`generateMetadata`) z adresami kanonicznymi i `alternates.languages` dla `hreflang`.
- `app/sitemap.ts` i `app/robots.ts` generowane statycznie z warstwy treści i listy botów AI.
- JSON-LD: obiekty typowane `schema-dts` (tylko typy, zero kosztu w runtime), wstawiane jako `<script type="application/ld+json">`. Skrypt JSON-LD nie jest wykonywalny, więc nie wymaga wpisu w CSP.
- Obrazy Open Graph: `next/og` (Satori) w `opengraph-image.tsx` z `generateStaticParams`, renderowane w buildzie do PNG. Fonty TTF z `packages/tokens`.

### 6.5. Motyw

- Skrypt inline w `<head>` (kilkanaście linii) czyta `localStorage` i ustawia `data-theme` przed pierwszym malowaniem strony.
- Treść skryptu jest stała, więc jego hash SHA-256 jest stały i wpisany w CSP.

### 6.6. Metryki wydajności

- Biblioteka `web-vitals` (około 2 KB) wysyła LCP, INP i CLS przez `navigator.sendBeacon` do własnego endpointu `/api/vitals` w tym samym Workerze, który zapisuje anonimowe metryki w Workers Analytics Engine. Bez ciasteczek i danych osobowych, a CSP zostaje przy `'self'`.
- Odrzucone: Cloudflare Web Analytics (skrypt z zewnętrznej domeny wymagałby wyjątku w CSP), `@vercel/speed-insights` (wymaga hostingu Vercel).

## 7. Odtwarzacz (`packages/player`)

| Obszar | Wybór | Uzasadnienie |
| --- | --- | --- |
| Stan gry | `engine/runtime` opakowany w mały magazyn (store) z `useSyncExternalStore` | Bez biblioteki stanu. Runtime jest synchroniczny i deterministyczny |
| Zapis | Interfejs `StorageAdapter` (`load`, `save`, `clear`, `subscribe`). Implementacje: `localStorageAdapter` (z obsługą zdarzenia `storage` i błędów zapisu), `memoryAdapter` (Storybook, testy) | FR-079 do FR-083, przenośność do Electrona |
| Zasoby | Interfejs `AssetResolver` (`resolve(path): string`) | FR-091, działanie offline |
| Komponenty | React Aria Components (Dialog, ChoiceList z `packages/ui`) | Spójność z design systemem |
| Ładowanie na stronie | `next/dynamic` z `ssr: false` dla odtwarzacza na trasie gry. Paczka pobierana przez `fetch` z `public/games/` | Odtwarzacz i paczka tylko na trasie gry (FR-126) |
| Walidacja paczki | Schemat `zod/mini` z `engine/runtime` | Lekki bundle zgodnie ze stackiem silnika |

Budżet 200 KB dla trasy gry obejmuje React, React Aria (tylko użyte komponenty, tree-shaking), `engine/runtime` z `zod/mini` i kod odtwarzacza. Rozmiar jest mierzony w CI od pierwszego commita odtwarzacza.

## 8. Hosting i wdrożenie

### 8.1. Wybór: Cloudflare Workers Static Assets, wdrożenie gotowego artefaktu z GitHub Actions

- Jedyny hosting strony i publicznego Storybooka. Bez planu B jako otwartej decyzji (decyzja z 14 grudnia 2026, do ADR).
- Powody: darmowe użycie komercyjne (Vercel Hobby go nie dopuszcza, a strona promuje płatne wydania), wbudowana blokada botów AI, statyczne pliki `_headers` i `_redirects`, przenośny eksport statyczny.
- Build działa w GitHub Actions, a wdrożenie to `wrangler deploy` gotowego katalogu `out/` z tokenem API Cloudflare ograniczonym do jednego konta i usługi Workers.
- Klon prywatnego `content` (`actions/checkout` z tokenem tylko do odczytu) istnieje wyłącznie w runnerze CI. Token nie trafia do Cloudflare.
- Ten sam artefakt jest testowany (Lighthouse CI, test nagłówków, test botów na wersji podglądu) i wdrażany.
- Push do `main` w `content` wysyła `repository_dispatch` do repo `platform`, co uruchamia workflow wdrożenia produkcji. CI repo `content` uwierzytelnia się przez GitHub App zainstalowaną wyłącznie na repo `platform`, z krótkotrwałym tokenem (`actions/create-github-app-token`, ważny 1 godzinę) i minimalnym uprawnieniem potrzebnym do `repository_dispatch`. Ruleset na `main` w `platform` blokuje bezpośredni push, więc wyciek tokenu nie pozwala zmienić kodu.
- Podglądy PR to wersje Workera z adresem podglądu (`wrangler versions upload`), z nagłówkiem `X-Robots-Tag: noindex`.

### 8.2. Konfiguracja generowana po buildzie

Skrypt `apps/web/scripts/postbuild.ts` czyta wynik eksportu statycznego i warstwę treści, a następnie:

- CSP z hashami per strona jako `<meta http-equiv="Content-Security-Policy">`: skrypt znajduje wszystkie skrypty inline w każdym wygenerowanym pliku HTML (skrypt motywu i skrypty danych RSC wstrzykiwane przez App Router), liczy ich hashe SHA-256 i wstawia do `<head>` danej strony meta z `script-src 'self' 'sha256-…'`. Liczba reguł nagłówków hostingu nie rośnie z liczbą stron (limit `_headers` to 100 reguł), a rozwiązanie nie zależy od formatu konfiguracji jednego hostingu.
- Jeden globalny nagłówek dla dyrektyw, których meta nie obsługuje (`frame-ancestors 'none'`, raportowanie), oraz pozostałe nagłówki dla wszystkich ścieżek: HSTS, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`, `tdm-reservation: 1`. Generowany do `_headers`.
- `X-Robots-Tag: noindex, noai, noimageai` dla `/games/*` (`_headers`).
- Przekierowania 301 z `previousSlugs` dla haseł i opowiadań (`_redirects`).
- Przekierowanie `/` według nagłówka `Accept-Language` do `/en`, w pozostałych przypadkach do `/pl`: mały Worker uruchamiany tylko dla ścieżki `/` (`run_worker_first`). Bez ciasteczek przekierowanie działa przy każdej wizycie na adresie bez prefiksu. Przełącznik języka zawsze prowadzi do adresów z prefiksem.
- Blokada botów AI: zarządzana blokada botów AI Cloudflare oraz reguła WAF z listą User-Agentów generowaną z listy botów (sekcja 8.3).

### 8.3. Lista botów AI

- Źródło: `apps/web/config/ai-bots.json` z datą ostatniej aktualizacji, zainicjowany listą z projektu `ai-robots-txt/ai.robots.txt` (skopiowaną do repo, nie pobieraną w buildzie).
- Z tego pliku powstają `robots.txt`, reguła WAF i dane testu w CI.
- Renovate nie aktualizuje listy. Aktualizacja jest ręczna, z przypomnieniem w kwartalnym zadaniu CI, które porównuje lokalną listę z najnowszą wersją źródła i otwiera issue przy różnicach.

### 8.4. Publiczny Storybook

- Statyczny build `apps/docs` z `main` jest wdrażany na Cloudflare (osobny Worker ze statycznymi zasobami, własna subdomena) z `X-Robots-Tag: noindex` i `robots.txt` blokującym indeksowanie.
- Stories zawierają wyłącznie neutralne teksty bez treści settingu (FR-025), więc publikacja nie narusza ochrony IP.
- Link do Storybooka jest w README.

## 9. Testy i CI

### 9.1. Narzędzia testowe

| Obszar | Wybór |
| --- | --- |
| Testy jednostkowe | Vitest 5 (projekty w workspace, wspólne z silnikiem) |
| Testy komponentów | Vitest 5 w trybie przeglądarki przez `addon-vitest` (sekcja 4) |
| E2E | Playwright: przejście gry demonstracyjnej w PL i EN na telefonie i desktopie, kontynuacja po odświeżeniu, zmiana języka, tryb offline (`context.setOffline(true)` po wczytaniu paczki), dwie karty |
| A11y stron | `@axe-core/playwright` na każdym typie strony i w stanach odtwarzacza |
| Lighthouse | `@lhci/cli` na profilu mobilnym, asercje kategorii ≥ 0,95 i budżety rozmiaru skryptów per strona (`resourceSizes`) |
| Nagłówki i boty | Testy Playwright (`request`) na wdrożeniu podglądu: CSP (meta per strona i globalny nagłówek), HSTS, TDM, `X-Robots-Tag`, odpowiedzi dla User-Agentów botów AI i botów podglądów |
| Wizualna regresja | Playwright `toHaveScreenshot` w kontenerze (sekcja 4), blokująca |
| Reguły lintera | Vitest + `RuleTester` |
| Kontrast tokenów | Vitest + `culori` |

Budżet JS (FR-124) jest egzekwowany przez budżety Lighthouse CI zamiast osobnego narzędzia (`size-limit`), bo mierzy rzeczywiste skrypty pobierane przez daną stronę.

### 9.2. Workflowy GitHub Actions

1. `ci.yml` (każdy PR i push do `main`):
   - `pnpm install --frozen-lockfile`,
   - `nx affected -t lint typecheck test build`, gdzie `build` obejmuje `storybook build`, testy stories, wizualną regresję (blokującą), walidację tokenów i build strony. Te same komendy uruchamia git hook `pre-push` i hooki agentów AI,
   - klon `content` tylko gdy dotknięto `apps/web` lub silnika (w PR z forków bez sekretów: build na treściach z gry demonstracyjnej).
2. `deploy.yml` (push do `main` w `platform` i `repository_dispatch` z `content`):
   - pełny build ze świeżym klonem `content`,
   - `wrangler versions upload` (wersja podglądu),
   - testy e2e, Lighthouse CI i test nagłówków na podglądzie,
   - promocja wersji na produkcję (`wrangler versions deploy`) po zielonych testach,
   - z `main` w `platform` także build i wdrożenie publicznego Storybooka.
3. `ai-bots-check.yml` (raz na kwartał): porównanie listy botów ze źródłem.

Akcje są przypięte do SHA commitów, a `pnpm` blokuje skrypty `postinstall` (zgodnie z sekcją 9.3 stacku silnika).

## 10. Bezpieczeństwo

- CSP z hashami per strona (w `<meta>`, sekcja 8.2), bez `unsafe-inline` i `unsafe-eval`, z `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, oraz `frame-ancestors 'none'` w globalnym nagłówku.
- Brak `dangerouslySetInnerHTML` w całym repo, z wyjątkiem JSON-LD i skryptu motywu. Pilnuje tego reguła ESLint `react/no-danger` z jawnymi wyjątkami w tych dwóch plikach.
- Token do `content`: fine-grained PAT albo GitHub App z uprawnieniem `contents: read` tylko do repo `content`, w sekretach środowiska `production` w GitHub Actions.
- Do Cloudflare trafia tylko gotowy artefakt. Cloudflare nie ma dostępu do `content`.
- `repository_dispatch` z `content` do `platform`: GitHub App z krótkotrwałym tokenem (sekcja 8.1), ruleset na `main` w `platform`.
- Dependabot alerts, secret scanning z push protection, Renovate z grupowaniem i automatycznym scalaniem poprawek przy zielonym CI.
- `pnpm audit --prod` w CI.

## 11. Zestawienie zależności

### 11.1. Zależności produkcyjne (trafiają do przeglądarki)

| Pakiet | Gdzie | Po co |
| --- | --- | --- |
| `react`, `react-dom` | `ui`, `player`, `web` | Framework UI |
| `next` | `web` | Framework strony |
| `react-aria-components` | `ui`, `player` | Dostępne prymitywy |
| `web-vitals` | `web` | Metryki od użytkowników (sekcja 6.6) |
| `zod` (`zod/mini` w runtime) | `engine/runtime` (przez `player`) | Walidacja paczki i zapisu |

### 11.2. Zależności czasu buildu i deweloperskie

| Pakiet | Po co |
| --- | --- |
| `style-dictionary` | Generowanie tokenów |
| `culori` | Test kontrastu |
| `@mdx-js/mdx`, `remark-frontmatter`, `remark-lint` + reguły, `yaml` | Treści MDX |
| `schema-dts` | Typy JSON-LD |
| `storybook`, `@storybook/react-vite`, `@storybook/addon-vitest`, `@storybook/addon-a11y`, `@storybook/addon-docs` | Storybook i testy |
| `vitest`, `@vitest/browser`, `playwright`, `@axe-core/playwright` | Testy |
| `@lhci/cli` | Lighthouse CI |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `stylelint`, `stylelint-declaration-strict-value`, `prettier` | Lint i formatowanie |
| `@commitlint/cli`, `@commitlint/config-conventional`, `husky` | Commity |
| `wrangler` | Wdrożenie na Cloudflare |

## 12. Wpływ na PRD

Zmiany naniesione w `website-prd.md` 14 grudnia 2026:

| # | Wymaganie | Zmiana | Status |
| --- | --- | --- | --- |
| 1 | FR-020, sekcja 1.2 | Storybook 10 zamiast 9 | naniesione |
| 2 | FR-052 | Przekierowanie z `/` przy każdej wizycie na adresie bez prefiksu (bez ciasteczek nie da się wykryć pierwszej wizyty) | naniesione |
| 3 | FR-094, FR-101, FR-144 | Build w GitHub Actions i wdrożenie gotowego artefaktu. Push do `content` wysyła `repository_dispatch` przez GitHub App zamiast wywoływać deploy hook. Token do `content` nie trafia do hostingu | naniesione |
| 4 | FR-124 | Budżet JS egzekwowany przez budżety Lighthouse CI | naniesione |
| 5 | FR-128 | Hashe CSP liczone per strona po buildzie (obejmują skrypty danych RSC App Routera) i wstawiane jako `<meta>` | naniesione |
| 6 | FR-033, FR-102 | Komenda `world new` i walidacja MDX w CLI silnika (`apps/cli`) | naniesione |
| 7 | FR-113 | Lista botów zainicjowana z `ai-robots-txt/ai.robots.txt` i sprawdzana kwartalnie | naniesione |

## 13. Wpływ na stack silnika

- Linter: ESLint w całym monorepo (decyzja z 14 grudnia 2026). Propozycja ujednolicenia na Oxlint została odrzucona.
- `apps/cli` dostaje polecenie `new` (szablony treści strony) i walidację frontmattera oraz MDX z `packages/content-schema`. Oznacza to zależność CLI od tego pakietu i od `@mdx-js/mdx` w bundlu `world.mjs`.
- Vitest 5 i Playwright wspólne dla silnika i strony (jedna wersja w monorepo).

## 14. Ryzyka i decyzje do potwierdzenia

1. CSP z hashami per strona przy App Routerze: skrypty danych RSC zmieniają się z każdą stroną i każdym buildem. Wstawianie meta po buildzie rozwiązuje to przy eksporcie statycznym, ale wymaga weryfikacji w prototypie (etap B, pierwsza strona). Alternatywą jest nonce, który wymusza renderowanie dynamiczne i pogarsza wydajność, dlatego jest odrzucony.
2. Przekierowanie `/` według `Accept-Language` przez Worker z `run_worker_first` tylko dla `/`: do potwierdzenia w prototypie, że nie wpływa na serwowanie pozostałych zasobów statycznych.
3. Eksport statyczny z `next/og` i `generateStaticParams` dla obrazów Open Graph: do potwierdzenia w prototypie. W przeciwnym razie obrazy generuje osobny skrypt buildu z `satori` i `@resvg/resvg-js`.

## Rejestr zmian

- 14 grudnia 2026: naniesiono pozycje z `.ai/init/przeglad-prd-zmiany.md`: A3, A5, A7, A10, A14, A15, B5, B6, B7, B9, C2. Hosting zmieniony z Vercel na Cloudflare, metryki od użytkowników przez `web-vitals` i własny endpoint.
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
- 14 grudnia 2026: wersje narzędzi sprawdzone przy tworzeniu szkieletu monorepo: Node 26 LTS, pnpm 12, TypeScript 6.0 (TypeScript 7 nie jest jeszcze wspierany przez Nx, typescript-eslint i Angulara), Vitest 5, ESLint 10, Storybook 10 (Nx nie wspiera jeszcze Storybooka 11).
