# MVP: Platforma do pisania i wydawania gier paragrafowych w moim settingu

Jedno MVP dla całości. Szczegóły części opisują PRD i stacki w `engine/`, `website/` i `studio/`; są nadrzędne wobec plików `*-mvp.md` w tych katalogach.

Termin: wersja pokazowa 17 stycznia (publiczny link od 18 stycznia), MVP orientacyjnie 22 lutego. Patrz „Etapy”.

### Główny problem
Jako jedyny autor settingu nie mam narzędzi, żeby pisać grę paragrafową bez błędów i wydać tę samą treść jednocześnie jako PDF i jako grę w przeglądarce. Nie mam też miejsca, w którym czytelnicy mogą poznać świat i za darmo spróbować gry, więc nie mam od czego zacząć sprzedaży.

### Najmniejszy zestaw funkcjonalności
- Piszę grę w plikach Markdown w Studiu w przeglądarce; każdy paragraf ma stały identyfikator
- Walidacja wykrywa martwe odnośniki, nieosiągalne paragrafy i ślepe zaułki:
- Mogę przejść grę testowo w Studiu, zaczynając od dowolnego paragrafu
- Studio (Angular + NestJS): edytor paragrafu z autozapisem, widok grafu z zaznaczonymi błędami, „Opublikuj” z tymi samymi kontrolami co build strony i eksportem do lokalnej kopii repo `content`
- Po pushu do `main` repo `content` (commit i push robi autor) strona świata przebudowuje się sama w GitHub Actions i w ciągu kilku minut pokazuje nową wersję
- Strona świata (React + Next.js): leksykon, opowiadania i darmowa mini gra do przejścia w przeglądarce, z zapisem postępu i obsługą czytników ekranu
- Eksport gry do PDF z potasowanymi i ponumerowanymi paragrafami, gotowego do wgrania na DriveThruRPG
- Wspólny design system (tokeny, komponenty, Storybook) jako identyfikacja wizualna settingu, używany przez stronę i Studio

### Co NIE wchodzi w zakres MVP
- Gra na Steamie i aplikacja desktop
- Konta czytelników, Patreon, treści płatne, sklep i płatności
- Wersja książkowa (profil do druku)
- Współpraca wielu autorów i Studio jako usługa dla innych
- Tłumaczenia treści gier poza polskim i angielskim (format silnika obsługuje wiele języków; strona i mini gra są w PL i EN)
- Newsletter
- Generowanie treści przez AI (nigdy nie będzie wykorzystania generatywnej AI)

### Kryteria sukcesu
- Pierwsza gra jest wydana jako PDF na DriveThruRPG
- Ta sama gra (albo jej darmowy fragment) jest grywalna na stronie, bez ręcznej pracy poza publikacją
- Żadna publikacja nie wprowadza na stronę zepsutej gry ani zepsutego buildu
- Od pushu do `main` repo `content` do zmiany na stronie mija mniej niż 10 minut
- Strona ma Lighthouse co najmniej 95 na mobile we wszystkich kategoriach
- Publiczny link do repo `platform` i Storybooka od 18 stycznia (wersja pokazowa)

## Etapy

1. **Wersja pokazowa (17 stycznia)**: lista kontrolna niżej.
2. **Etap B strony (do końca stycznia)**: szkielet strony w PL i EN, nawigacja, strony informacyjne, SEO, ochrona przed AI, CSP w `<meta>`, nagłówki bezpieczeństwa, Lighthouse CI, wdrożenie na Cloudflare.
3. **Kamień 2a silnika → gra na stronie**: model widoku, paczka gry, `gameOver`, `description`, `structureHash`; potem etap C strony (odtwarzacz).
4. **Kamień 2b silnika**: biblioteki, odtwarzacz debug, `simulate`, analiza stanowa.
5. **Kamień 3 silnika i Studio (S1–S3)**: `serialize`, `diff`, `format`, `rename`, eksport PDF; Studio powstaje po wersji pokazowej.
6. **MVP (orientacyjnie 22 lutego)**: kryteria sukcesu wyżej.

### Wersja pokazowa: lista kontrolna

Cel: repo gotowe do pokazania publicznie od 18 stycznia. Gra na stronie i Studio nie są jej częścią.

- [ ] Silnik, kamień 1: format treści, konfiguracja gry, parser, walidator w trybie szybkim, runtime, model widoku, zapis i wczytanie stanu, CLI `validate`; testy property-based i zestaw przypadków walidatora zielone.
- [x] Prototyp PDF z włączonym sandboxem Chromium zielony w CI (zadanie z kamienia 1, decyzja o obejściu należy do właściciela).
- [ ] Strona, etap A: tokeny i motywy, komponenty `packages/ui`, Storybook 10 z testami interakcji i a11y, obowiązkowa wizualna regresja, plugin ESLint `eslint-plugin-ds` i Stylelint.
- [ ] Publiczny Storybook na Cloudflare (`noindex`), link w README.
- [x] README po angielsku: opis, diagram pakietów, komendy, indeks ADR, sekcja „How this repo is built with AI agents”, angielskie podsumowanie procesu z przetłumaczonym przykładem.
- [x] `docs/adr/`: co najmniej 8 ADR po angielsku (m.in. monorepo Nx, ESLint, własny generator liczb losowych, Chromium i Typst jako plan B, YAML i dyrektywy językowe, ilustracje rastrowe, „static first”, brak mikrofrontendów).
- [ ] Praca z AI: główny `AGENTS.md` i zagnieżdżone `AGENTS.md`, `CLAUDE.md` i reguły Google Antigravity odsyłające do `AGENTS.md`, skille silnika i design systemu, `docs/ai-workflow.md`, szablon PR z sekcją „AI usage and verification”.
- [ ] Guardrails: git hook `pre-push` i CI uruchamiają `nx affected` (lint, typecheck, test); hooki agentów wywołują te same komendy.
- [x] Proces: `CONTRIBUTING.md`, `CODEOWNERS`, szablony PR i issue, ruleset na `main`, commitlint, tablica GitHub Projects z kamieniami.
- [ ] Zielone CI na `main`.

## Po MVP

W tej kolejności: Patreon i treści płatne, gra na Steamie, wersja książkowa, własny sklep.

## Rejestr zmian

- 14 grudnia 2026: aktualizacja do stanu PRD po przeglądzie `.ai/init/przeglad-prd-zmiany.md` (A9, A11, A12, B5, B7, B8).
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
- 16 grudnia 2026: lista kontrolna wersji pokazowej przeniesiona do issues i kamieni w GitHubie (tablica GitHub Projects „Platform”); odhaczone README, ADR i proces.
- 18 grudnia 2026: prototyp PDF z włączonym sandboxem Chromium zielony w CI (runner Ubuntu z profilem AppArmor, kontener Playwright z seccomp); odhaczony.
