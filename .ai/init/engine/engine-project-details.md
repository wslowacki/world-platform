> Podsumowanie sesji planowania PRD (dokument źródłowy). Nadrzędne jest `engine-prd.md`. Punkty zmienione później są oznaczone dopiskiem „Zmienione 14 grudnia 2026”.

<conversation_summary>

<decisions>
1. Jedynym użytkownikiem silnika w MVP jest autor (Ty). Publiczne API silnika jest oddzielone od CLI, żeby Studio i inne aplikacje mogły korzystać z tego samego rdzenia.
2. Repozytoria: monorepo `platform` (Nx + pnpm workspaces) jest publiczne; zmiana wymaga decyzji właściciela. Bez publikacji w npm, z importem przez `workspace:*`. Treści gier leżą w prywatnym repo `content`, którego CI pobiera `world.mjs` z GitHub Release przypiętego tagu `platform`, weryfikuje sumę kontrolną i uruchamia CLI.
3. Silnik dzieli się na trzy punkty wejścia: `engine/runtime` (bez DOM i Node API, czysty TS), `engine/compiler` (parse, serialize, validate, diff; działa także w Web Workerze) i `engine/export` (paczka i PDF, tylko Node.js). Silnik nie zależy od niczego w repo i nie ma żadnego UI.
4. Rdzeń działa na modelu gry w pamięci. `parse({ścieżka: tekst}) → model`, `serialize(model) → pliki`. Dostęp do dysku to adapter w CLI, a API ma własny adapter model ↔ baza.
5. Źródło prawdy: baza Studia to kopia robocza, repo `content` to wersje wydane. Zmienione 14 grudnia 2026 (zgodnie z PRD Studia): Studio eksportuje grę do lokalnej kopii repo `content`, a commit i push robi autor. Import z repo jest osobną operacją, a przy konflikcie Studio pokazuje różnice per paragraf. Nic nie jest nadpisywane po cichu.
6. Każdy paragraf ma obowiązkowy, stały ID we frontmatter: czytelny slug, niezmienny po publikacji. Zmiana ID to jawna operacja `rename`, która aktualizuje odwołania i plik blokady. Nazwa pliku jest dowolna, a walidator ostrzega przy rozbieżności. Stałe ID mają też statystyki, przedmioty, słowa kodowe, zakończenia i ilustracje, oddzielone od nazw wyświetlanych.
7. Jeden plik na paragraf. Zmienione 14 grudnia 2026 (ZST-03): bez rozdziałów, katalog paragrafów jest płaski, a podkatalog jest błędem walidacji. Walidator wykrywa duplikaty ID.
8. Wybory są wyłącznie w strukturze paragrafu (przejście plus opcjonalny warunek), a treść Markdown to sama narracja. Warunki to zamknięta, deklaratywna struktura zod (`all`/`any`/`not` plus predykaty modułów). To nie jest DSL.
9. Efekty występują wyłącznie przy wejściu do paragrafu (`onEnter`), bez efektów przy wyborze, bo w druku zdradzałyby wynik wyboru. Efekty jednorazowe realizuje jawny warunek na słowie kodowym (rekomendacja przyjęta).
10. Tekst efektów i warunków w druku i odtwarzaczu generują szablony modułów mechaniki w danym języku. Autor może je nadpisać.
11. Mechaniki to moduły kodu w silniku z jednym kontraktem: fragment schematu zod, wykonanie w runtime, reguły walidacji, szablony tekstu oraz metadane pól (JSON Schema) dla formularzy Studia. W MVP są cztery moduły: statystyki, kości, słowa kodowe (flagi), przedmioty. Gra deklaruje w konfiguracji, których używa. Nowa mechanika oznacza nowy moduł i nową wersję formatu. Logika nie jest definiowana w treściach.
12. Statystyki definiuje się w konfiguracji gry razem z wybraną mechaniką: wartość lub formuła startowa, min, max, `onZero` (ID zakończenia albo game over). Każda statystyka, która może spaść, musi mieć `onZero`.
13. Zakończenia: `ending` z dowolnym identyfikatorem typu (`type: string`). Reguła walidacji: każde zakończenie musi być osiągalne ze startu. Game over to stan terminalny poza grafem, nie podlega regule osiągalności, a symulator raportuje jego częstość.
14. Ślepy zaułek (paragraf bez dostępnego wyjścia, który nie jest zakończeniem) jest błędem, także gdy wszystkie wyjścia są warunkowe i w danym stanie żadne nie jest dostępne. Wymagane jest wyjście `otherwise`. Zmienione 14 grudnia 2026 (ZST-04): bez wyciszeń reguł.
15. Kości: oba warianty, czyli tabela przedziałów wyniku → paragraf oraz test statystyki (sukces/porażka). Walidator sprawdza pełne i rozłączne pokrycie przedziałów.
16. Inwentarz: dodawanie, usuwanie i warunek „posiada”, opcjonalnie ilości. Bez limitu pojemności. Walidator ostrzega, gdy warunek sprawdza przedmiot, którego żaden paragraf nie dodaje.
17. Flagi to w druku słowa kodowe zapisywane na karcie postaci. Każda ma nazwę wyświetlaną. Brak ukrytych flag.
18. Paragraf startowy jest wskazany w konfiguracji i zawsze ma numer 1. Statystyki startowe są losowane w odtwarzaczu z widocznym ziarnem. Karta postaci w PDF zawiera instrukcję rzutu.
19. Walidator ma dwa poziomy: statyczny (błędy) i stanowy z limitami (stany, głębokość, czas). Przekroczenie limitu daje ostrzeżenie „analiza niepełna”, nigdy fałszywy błąd.
20. Profile walidacji: autozapis w trybie szybkim, który tylko raportuje; „Opublikuj”, CI `content` i build `web` w trybie pełnym (blokują błędy); eksport PDF do sprzedaży w trybie `--strict`. Zmienione 14 grudnia 2026 (ZST-04): tryb ścisły blokuje błędy i ilustracje planowane, a ostrzeżenia autor zatwierdza (w CLI `--accept-warnings`, w Studiu pojedynczo). Bez wyciszeń.
21. Raport walidacji jest wersjonowanym kontraktem (schemat zod): kod reguły, poziom, ID paragrafu, ścieżka w modelu, język oraz opcjonalnie plik:linia:kolumna.
22. Wielojęzyczność w formacie od MVP: jeden plik na paragraf, wspólna struktura i osobne bloki tekstu per język. Tłumaczeniu podlega wszystko, co widzi gracz (treść, etykiety wyborów, nazwy statystyk, przedmiotów, słów kodowych i zakończeń, tytuł), z wyjątkiem opisów ilustracji. Język domyślny jest ustawiany w konfiguracji projektu i można go zmienić. `validate` bez `--lang` sprawdza język domyślny, `--lang X` traktuje braki jako błędy, a dla pozostałych języków raportowany jest procent kompletności. Odtwarzacz pokazuje „[brak tłumaczenia]” z tekstem w języku domyślnym. Wykluczenie „wiele wersji językowych” z pliku MVP 1 zostaje zastąpione wykluczeniem samych tłumaczeń treści i wielojęzyczności strony.
23. Stan gry jest niezależny od języka, który jest ustawieniem odtwarzacza.
24. Ilustracje: najwyżej jedna na paragraf, oznaczana standardowym znacznikiem Markdown `![opis](ścieżka)` w dowolnym miejscu treści, nigdy przed numerem. Pusta ścieżka oznacza ilustrację planowaną i daje ostrzeżenie. Opis pochodzi z języka domyślnego, a w innych językach alt może być pusty. Ścieżki muszą być zgodne między językami. Odtwarzacz renderuje obrazy i opisy.
25. Dozwolony podzbiór Markdown: akapity, pogrubienie, kursywa, cytat, dialogi i jeden znacznik ilustracji. Linki, nagłówki i surowy HTML są błędami.
26. PDF: deterministyczne tasowanie ze stałym ziarnem, przypinanie numerów oraz plik blokady numeracji (oparty na ID, wspólny dla wszystkich języków). Osobny PDF dla każdego języka. Automatycznie generowane są karta postaci i sekcja zasad z modułów. Stronę tytułową, wstęp i dodatkowe zasady autor pisze jako pliki poza numeracją. Kolejność: tytuł, wstęp, zasady, karta, paragrafy. To PDF cyfrowy (osadzone fonty, zakładki, klikalne odnośniki, metadane) zgodny z DriveThruRPG dla produktów cyfrowych. Bardziej zaawansowane narzędzie do publikacji powstanie później.
27. Paczka gry: jedna, zawierająca wszystkie kompletne języki (opcjonalnie `--lang`). Jest samowystarczalna, z rozwiązanymi bibliotekami.
28. Runtime: jeden model widoku (stan + język → struktura do wyświetlenia), z którego korzystają odtwarzacz debug, `packages/player` (React) i panel testowy Studia (Angular). Runtime emituje zdarzenia (start, wejście do paragrafu, rzut, zakończenie, game over), tworzy stan z częściowej specyfikacji i przechowuje w stanie ziarno oraz stan generatora (brak ponownego rzutu po wczytaniu). Zapis zawiera wersję formatu i skrót paczki, a niezgodny zapis jest jasno odrzucany, bez migracji. Zmienione 14 grudnia 2026 (A6): porównywany jest `structureHash` (bez tekstów), więc poprawki tekstów nie unieważniają zapisów.
29. Odtwarzacz debug: najprostsza, czytelna strona HTML bez frameworka, w `apps/cli`, uruchamiana przez `dev` z `--watch`. Zawiera panel stanu, historię ścieżki, skok do paragrafu, edycję flag i statystyk, ustawianie ziarna, eksport i import JSON, automatyczny zapis w przeglądarce, przełącznik języka oraz przełącznik wyboru niedostępnych opcji. Wybory z niespełnionym warunkiem są wyróżnione i pokazują treść warunku. `play` w terminalu zostaje usunięty.
30. CLI jako osobna aplikacja `apps/cli`. Must have: `validate`, `build pdf`, `build bundle`, `dev`, `simulate`, `--format json`, kody wyjścia dla CI, błędy w formacie `plik:linia:kolumna`. Should have: `graph` (DOT lub Mermaid). Dochodzą `format` (kanoniczne formatowanie, uzupełnianie brakujących ID) oraz `rename`.
31. `simulate --runs N`: paragrafy nieosiągnięte, rozkład zakończeń i game over, najczęstsze ścieżki, rozkład rzutów i ścieżki ze spadkiem statystyk do 0. Służy do balansowania gry.
32. `serialize` jest kanoniczny i wchodzi do MVP. Gwarancja: `parse(serialize(m)) = m` (test property-based). Zachowuje podział na bibliotekę i elementy lokalne. `diff(modelA, modelB)` zwraca zmiany per byt według ID z rozróżnieniem biblioteka/gra. Oba są potrzebne na etap Studia.
33. Repo `content`: wiele gier, każda w osobnym katalogu z konfiguracją (wersja formatu, język domyślny, start, mechaniki, statystyki, przedmioty, słowa kodowe, ziarno tasowania) i plikiem blokady. Wspólny katalog bibliotek z jawnymi importami. Gra może nadpisać lokalnie tylko wartości, nie strukturę. Biblioteki mają przestrzenie nazw ID (np. `podstawy/miecz`), a kolizje są błędem. CI waliduje wszystkie gry korzystające ze zmienionej biblioteki. Bez wersjonowania bibliotek. Edycja bibliotek w Studiu jest poza zakresem MVP 3.
34. Wersja formatu jest zapisana w konfiguracji projektu. Silnik obsługuje jedną bieżącą wersję, a przy niezgodności zwraca czytelny błąd z odesłaniem do notatki o zmianach.
35. Gra demonstracyjna: jedna, 50+ paragrafów, w publicznym `platform`. Używa wszystkich mechanik, obu wariantów kości, zakończeń, game over, ilustracji gotowych i planowanych, obu języków (choćby częściowo) oraz małej biblioteki. Przypadki brzegowe pokrywa zestaw testowy.
36. Harmonogram jest względny: kamienie milowe z kryterium ukończenia i szacunkiem S/M/L. Daty w dokumentach (17 stycznia, 22 lutego) są umowne. Gra sprzedażowa powstaje w formacie od ukończenia kamienia 2. Zmienione 14 grudnia 2026 (A10, A11): kamień 2 podzielony na 2a i 2b, kamień 1 ma termin wersji pokazowej 17 stycznia.
37. Stack technologiczny (narzędzie HTML → PDF, format pliku konfiguracji, składnia bloków językowych) zostaje na osobną sesję.
</decisions>

<matched_recommendations>
1. Granica: rdzeń operuje na modelu w pamięci, a pliki i baza to adaptery. Trzy punkty wejścia z wymuszeniem przez Nx i `no-restricted-imports`.
2. Wybory i warunki deklaratywnie w zod, bez DSL. Efekty tylko `onEnter`, z tekstem generowanym przez moduły.
3. Kontrakt modułu mechaniki: schemat, runtime, walidacja, szablony tekstu i metadane pól dla Studia.
4. Dwupoziomowa walidacja (statyczna i stanowa z limitami) oraz profile walidacji dla autozapisu, publikacji i druku.
5. Raport walidacji z ID i ścieżką w modelu, niezależny od plików.
6. Deterministyczne tasowanie, przypinanie numerów i plik blokady oparty na ID.
7. Wspólny model widoku w runtime dla wszystkich odtwarzaczy, zdarzenia runtime, deterministyczny RNG w stanie gry.
8. Kanoniczny serializer z testem round-trip, `diff` per byt, stałe ID wszystkich bytów, `rename` i `format`.
9. Wielojęzyczna struktura od początku, z konfigurowalnym językiem domyślnym i walidacją kompletności per język.
10. Symulator jako narzędzie balansowania i źródło testów property-based.
11. Biblioteki współdzielone przez jawne importy z przestrzeniami nazw, rozwiązywane do samowystarczalnego modelu.
12. Odtwarzacz debug jako narzędzie autora w `apps/cli`, oddzielony od produkcyjnego `packages/player`.
</matched_recommendations>

<prd_planning_summary>
**Produkt:** silnik gier paragrafowych w TypeScript (`packages/engine`) z CLI (`apps/cli`), w publicznym monorepo `platform`, bez publikacji w npm. Jest centrum platformy: z runtime korzystają `player` (web, desktop) i Studio, z compilera `web` (build), Studio i API, z exportu API i CLI.

Problem: ręcznie pisane gry paragrafowe zbierają błędy strukturalne (martwe odnośniki, nieosiągalne paragrafy, ślepe zaułki, niespójna mechanika), a każdy format wydania wymaga osobnej, ręcznej pracy. Silnik daje jedno źródło treści, automatyczną walidację i deterministyczne buildy do PDF i paczki gry.

Użytkownik i ścieżki:
- Autor pisze paragrafy w Markdown (lub w Studiu) → validate z błędami plik:linia:kolumna → dev (podgląd na żywo w odtwarzaczu debug, z przełączaniem języka i manipulacją stanem) → simulate (balans, pokrycie, rozkład zakończeń) → build bundle / build pdf --lang X --strict.
- CI content: pełna walidacja wszystkich gier i bibliotek, błąd blokuje merge.
- Studio i API: model z bazy → walidacja szybka na żywo i pełna przy publikacji → serialize i commit, a diff przy konfliktach.
- Strona i desktop: paczka gry → player przez model widoku runtime, zapisy z deterministycznym RNG.

Kluczowe funkcje MVP: wersjonowany format (zod) z obowiązkowymi stałymi ID, wielojęzycznymi blokami tekstu, ilustracjami i ograniczonym Markdown; parser z mapy plików; kanoniczny serializer i diff; biblioteki współdzielone; walidator statyczny i stanowy z profilami i wersjonowanym raportem; moduły mechanik (statystyki, kości w dwóch wariantach, słowa kodowe, przedmioty); runtime z modelem widoku, zdarzeniami, zapisem i wczytaniem JSON oraz game over; eksport paczki (wszystkie języki) i PDF cyfrowego (tasowanie, blokada numeracji, karta postaci, zasady, klikalne odnośniki); CLI (validate, build pdf, build bundle, dev, simulate, format, rename, --format json; should have: graph); odtwarzacz debug HTML.

Poza zakresem: UI w silniku, wizualny edytor, profil do druku i POD, rozbudowana walka i RPG, DSL, logika mechanik w treściach, migracje zapisów, wersjonowanie bibliotek, tłumaczenia treści, edycja bibliotek w Studiu, generowanie treści przez AI, publikacja w npm, play w terminalu.

Kryteria sukcesu:
- Walidator wykrywa 100% przypadków z zestawu testowego (co najmniej jeden przypadek na każdy kod błędu i ostrzeżenia, realnie 30–40), zero fałszywych alarmów na grze demonstracyjnej.
- Gra demonstracyjna 50+ paragrafów: walidacja i build jednego formatu w jednym języku w mniej niż 10 s.
- Walidacja szybka gry z 500 paragrafami w mniej niż 500 ms (wymaganie Studia).
- simulate: 10 000 przebiegów gry demonstracyjnej w mniej niż 30 s.
- Pokrycie rdzenia (parser, serializer, walidator, runtime) co najmniej 90%, z testami property-based: round-trip zapisu stanu, parse(serialize(m)) = m, poprawność tasowania i blokady numeracji, deterministyczna kontynuacja po wczytaniu.
- Eksport PDF testowany przez snapshoty HTML przed konwersją oraz ręczną kontrolę przy kamieniu PDF.
- Kryterium pośrednie: od kamienia 2 gra sprzedażowa jest pisana w docelowym formacie. Kryterium końcowe: cała pierwsza gra sprzedażowa powstaje w tym formacie.

Kamienie milowe (względne):
1. Format, parser, walidator szybki, runtime, model widoku, zapis i wczytanie.
2. Paczka gry, odtwarzacz debug (dev), simulate, analiza stanowa, biblioteki. Od tego kamienia piszesz grę sprzedażową, a powstaje też player z MVP 2.
3. serialize, diff, format, rename, eksport PDF (potrzebne Studiu).

Ryzyka harmonogramu leżą głównie w analizie stanowej i PDF. Ich ograniczenie nie blokuje MVP 2.
</prd_planning_summary>

<unresolved_issues>
1. Stack technologiczny: narzędzie HTML → PDF (i czy Chromium jest dopuszczalną zależnością `engine/export`), format pliku konfiguracji projektu, konkretna składnia bloków językowych i znaczników w Markdown. Do ustalenia na osobnej sesji.
2. Licencja publicznego repo `platform` oraz to, co dokładnie może się w nim znaleźć z settingu (gra demonstracyjna, ilustracje).
3. Brak realnej liczby godzin tygodniowo na projekt. Szacunki S/M/L i ewentualne terminy zostaną ustalone po kamieniu 1.
4. Domyślne wartości limitów analizy stanowej (liczba stanów, głębokość, czas) do dobrania empirycznie na grze demonstracyjnej.
5. Rozstrzygnięte 14 grudnia 2026 (`engine-mvp.md` zaktualizowany, wcześniejsze dokumenty planu usunięte). Pierwotnie: dokumenty planu wymagały aktualizacji zgodnie z decyzjami: `play` → `dev` w `apps/cli`, usunięcie wykluczenia wielojęzyczności, nowe kryteria sukcesu, `diff`, `format`, `rename`, biblioteki.
6. Szczegóły walidacji przyrostowej (pojedynczy zmieniony paragraf) dla Studia, oznaczonej jako should have.
</unresolved_issues>

</conversation_summary>

## Rejestr zmian

- 14 grudnia 2026: oznaczenie punktów zmienionych po przeglądzie `.ai/init/przeglad-prd-zmiany.md` (A1, A2, A6, A9, A10, A11, B10).
- 14 grudnia 2026: porządki przed publikacją repo (kontekst osobisty, licencja MIT, odwołania do usuniętych dokumentów planu).
