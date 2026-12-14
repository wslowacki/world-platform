# MVP: Silnik gry paragrafowej (TypeScript)

Repozytorium: `platform` (pakiet `packages/engine`), używany bezpośrednio przez inne aplikacje w monorepo, bez publikacji na npm. Nadrzędne jest PRD (`engine-prd.md`). Terminy: kamień 1 (format, parser, walidator szybki, runtime, CLI `validate`) do 17 stycznia jako część wersji pokazowej; kamień 2a (paczka gry dla strony) zaraz po niej; serializer i eksport PDF (kamień 3) do 22 lutego (potrzebne Studiu).

### Główny problem
Gra paragrafowa pisana ręcznie w edytorze tekstu szybko zbiera błędy: martwe odnośniki, nieosiągalne paragrafy i ślepe zaułki, których autor nie widzi bez przejścia wszystkich ścieżek. Każdy format wydania (PDF, gra w przeglądarce, aplikacja na Steam) wymaga dodatkowo osobnej, ręcznej pracy nad tą samą treścią.

### Najmniejszy zestaw funkcjonalności
- Format treści: paragrafy w Markdown z frontmatter (wybory, warunki, flagi, przedmioty, rzut kośćmi), opisany schematem zod z numerem wersji
- Parser, który zamienia katalog plików w graf gry, z błędami wskazującymi plik i linię
- Serializer: zapis modelu gry z powrotem do plików Markdown (potrzebny Studiu do synchronizacji z repo `content`); cykl parse → serialize → parse nie gubi żadnych danych
- Walidator grafu: martwe odnośniki, nieosiągalne paragrafy, ślepe zaułki (paragraf bez wyjścia, który nie jest zakończeniem), pętle bez wyjścia
- Maszyna stanów rozgrywki: wybór opcji, flagi, inwentarz, proste statystyki, rzut kośćmi z ziarnem (powtarzalny wynik w testach)
- Zapis i wczytanie stanu gry jako JSON
- Eksport do PDF: tasowanie i numerowanie paragrafów, jeden szablon składu (HTML → PDF)
- Eksport paczki gry (JSON) dla odtwarzacza w przeglądarce i w aplikacji desktop
- CLI: `validate`, `build pdf`, `build bundle`, `simulate`, `format`, `rename` oraz `dev` z odtwarzaczem debug w przeglądarce (rozgrywka w terminalu `play` została usunięta)
- Osobne punkty wejścia: `engine/runtime` (przeglądarka i desktop), `engine/compiler` (parser, serializer, walidator), `engine/export` (tylko Node.js), żeby przeglądarka gracza nie ładowała kodu walidatora ani PDF

### Co NIE wchodzi w zakres MVP
- Wizualny edytor treści (to zadanie Studia)
- Jakikolwiek interfejs graficzny i zależność od Reacta, Angulara czy DOM (odtwarzacz to osobny pakiet `packages/player`)
- Profil do druku (spady, CMYK, marginesy pod oprawę)
- Rozbudowany system walki i mechaniki RPG poza testami kośćmi i statystykami
- Migracje zapisów gry między wersjami formatu
- Własny język skryptowy (DSL) zamiast Markdown z frontmatter
- Tłumaczenia treści gier (format obsługuje wiele języków od MVP, ale samo tłumaczenie nie jest pracą nad silnikiem)
- Generowanie treści przez AI

### Kryteria sukcesu
- Walidator wykrywa 100% błędów z zestawu przypadków testowych (co najmniej jeden przypadek na każdy kod reguły), bez fałszywych alarmów na poprawnej grze
- Gra demonstracyjna (50+ paragrafów) przechodzi walidację i buduje się do PDF i paczki w mniej niż 10 s
- Pokrycie testami rdzenia (parser, walidator, maszyna stanów) co najmniej 90%, w tym testy property-based (np. „każdy zapisany stan da się wczytać i kontynuować”, „parse → serialize → parse daje ten sam model”)
- Pierwsza gra przeznaczona do sprzedaży jest w całości pisana w tym formacie

## Rejestr zmian

- 14 grudnia 2026: spójność z PRD po przeglądzie `.ai/init/przeglad-prd-zmiany.md` (A9, A10, A11, A12).
