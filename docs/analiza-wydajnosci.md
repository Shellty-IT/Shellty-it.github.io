# Płynność i niezawodność strony Shellty

## Wyniki wdrożenia

Pomiary wykonano na gałęzi `feature/social-particles`. Do `main` przeniesiono optymalizacje i ich testy, zachowując istniejący tam wariant sceny planet, treść portfolio i walidację SEO. Wyniki opisują środowisko testowe.

Punktem odniesienia była kopia katalogu z chwili rozpoczęcia prac. Dla portfolio porównałem wersje z takim samym układem kart, już po niezależnej zmianie tekstów. Porównania modułów izolują wskazane funkcje, a pomiary całej strony obejmują łącznie zmiany włączone w danej kompilacji. W żadnym z etapów nie zmniejszyłem liczby cząstek, liczby warstw, rozdzielczości, czasu animacji ani jakości filmów. Pozostawiłem istniejące progi adaptacyjne tła.

### 1. Silnik cząstek

[Silnik](../src/components/contact/profileParticles.js) oblicza różnice współrzędnych, rozmiaru i przepływu raz na zmianę modelu. Pełne obliczenia fizyki omija na dotychczasowych warunkach spoczynku. Dane wierzchołków nadal trafiają do WebGL jednym ciągłym zapisem. Eksperymenty ze zmianą formatu danych i z pomijaniem interpolacji po osiągnięciu celu nie pokazały powtarzalnej korzyści przy pracy kursora.

W izolowanym teście w Chrome przy CPU ×1 odtwarzałem 175 wywołań na fazę z tym samym zegarem i wejściem. Poniżej mediany trzech prób. Na czas tego pomiaru wyłączyłem w skrypcie pomiarowym wysyłkę bufora i wywołania rysowania. Osobno sprawdziłem obraz z aktywnym WebGL.

| Faza | Suma czasu JS przed → po | p95 wywołania przed → po |
|---|---:|---:|
| Pierwsza forma | 1301 → 902 ms | 10,9 → 8,8 ms |
| Zmiana modelu | 1019 → 880 ms | 10,8 → 9,2 ms |
| Ruch kursora i przerwanie przejścia | 1769 → 1562 ms | 13,7 → 13,9 ms |

Koszt całej sekwencji spadł w trzech przypadkach. Przy ruchu kursora p95 nie poprawiło się. Same te pomiary nie określają FPS.

### 2. Otwarcie logo

Punkty gotowego modelu powstają od razu we właściwej pozycji. Inicjalizacja pól zmiennoprzecinkowych przez `-0` ograniczyła jednorazowy koszt pierwszego zapisu wartości ułamkowych w testowanym Chrome. Dodanie `+ 0` przy zapisie do bufora przywraca dodatnie zero. Efekt wydajnościowy tej reprezentacji zależy od silnika JS. W próbie z poprzedniej tabeli mediana inicjalizacji spadła ze 156,1 do 77,8 ms, a czas przygotowania dwóch map z 37,2 do 31,8 ms. [Normalizacja wektorów](../src/components/sectionIcon/particleModel.js) korzysta z dokładnego kwadratu całkowitych różnic kanałów. Dla wszystkich 261 121 par z zakresu od −255 do 255 obie metody dały takie same zaokrąglone bajty.

#### Pomiary całej strony

Chrome 159 na Intel UHD, lokalna kompilacja produkcyjna, okno 1366 × 768, DPR 1. Rejestrację rAF zaczynałem przed kliknięciem. Okna miały 3,45 s dla otwarcia i 2,6 s dla kolejnego kliknięcia. Porównanie dotyczy rytmu wywołań głównego dokumentu. Liczba klatek faktycznie wyświetlonych przez monitor może być inna.

W każdej serii przy CPU ×4 wykonałem po pięć naprzemiennych prób obu kompilacji. Druga sesja rozpoczęła się od wersji po zmianach, przy innym obciążeniu i innym rytmie odświeżania. Tabela pokazuje mediany osobno dla każdej sesji. Pomiary CPU ×1 to pojedyncze pary.

| Scena | rAF [Hz] przed → po | p95 [ms] przed → po | Najdłuższe zadanie [ms] przed → po | Odstępy >25 ms przed → po |
|---|---:|---:|---:|---:|
| Otwarcie ×1 | 52,5 → 57,7 | 16,9 → 16,8 | 143 → 104 | 3% → 1% |
| Zmiana modelu ×1 | 59,6 → 60,0 | 16,8 → 16,8 | 0 → 0 | 1% → 0% |
| Otwarcie ×4, seria 1 | 19,4 → 26,7 | 100,2 → 66,6 | 739 → 378 | 58% → 70% |
| Zmiana modelu ×4, seria 1 | 27,9 → 23,2 | 50,1 → 66,7 | 113 → 162 | 78% → 83% |
| Otwarcie ×4, seria 2 | 11,3 → 18,2 | 406,4 → 104,0 | 1006 → 466 | 78% → 81% |
| Zmiana modelu ×4, seria 2 | 19,0 → 22,3 | 79,5 → 72,4 | 171 → 89 | 84% → 84% |

**W obu seriach skróciła się najdłuższa blokada otwarcia.** Łączny czas ponad 50 ms w długich zadaniach przy otwarciu spadł z 1179 do 342 ms oraz z 1674 do 706 ms. Zero w tabeli oznacza brak zadania trwającego co najmniej 50 ms. Udział przerw ponad 25 ms przy ×4 wzrósł. Miara ta liczy każdą przerwę raz, niezależnie od jej długości. W drugiej animacji wynik zmieniał kierunek między sesjami. Kryterium powtarzalnej poprawy p95 i udziału opóźnionych klatek dla tej animacji pozostaje niespełnione.

Czas od początku pomiaru do wykrycia gotowego canvasa w rAF wyniósł 282 → 200 ms przy ×1 oraz 750 → 769 ms i 929 → 955 ms przy ×4. Dlatego nie zakładam szybszego pojawienia się logo na każdym urządzeniu. Przy ×4 po 700 ms najechania najdłuższe zadanie skróciło się z 1078 do 582 ms, a po fokusie i Enterze z 1052 do 545 ms. W tych pojedynczych próbach gotowość canvasa była o 65 ms późniejsza. To wskaźnik pośredni, bez pomiaru czasu prezentacji na monitorze.

### 3. Odzyskiwanie logo i tła

- Po wymuszeniu utraty WebGL poprzednio znikały oba obrazy i canvas. Teraz [logo](../src/components/home/LogoHologram.js) pokazuje dotychczasową grafikę, a po odzyskaniu kontekstu odtwarza wybraną formę. Zamykana projekcja pozostaje zamknięta. Sprawdziłem utratę przy otwieraniu, zmianie modelu i zamykaniu.
- Przy wyjątku podczas transferu [tło](../src/background/CloudBackground.js) pozostawało z buforem 300 × 150. Teraz działa lokalnie przy 1366 × 768 oraz po zmianie rozmiaru do 1150 × 640. Sprawdziłem też brak workera i jego błąd po przekazaniu canvasa. Po takim błędzie działa jeden element zastępczy z tym samym silnikiem.
- W zwykłym stanie strony głównej przed i po zmianach uzyskałem 60,0 Hz i p95 16,8 ms w jednej parze prób. Korzyścią tego etapu jest odzyskanie obrazu po awarii.

### 4. Planety

[Scena](../src/components/contact/planetScene.js) sprawdza budżet pracy także przed rozpoczęciem zadania i utworzeniem bufora. Przy ograniczonym ruchu przeglądarka dostaje czas między partiami, a kompletna scena zastępuje istniejące ikony po rysowaniu. Zmiana trasy przerywa dalszą pracę. Podstawowa ścieżka używa `scheduler.yield()`. Gdy go brakuje, `MessageChannel` pozwala uniknąć zwłoki serii timerów.

| Izolowany start statycznej sceny, CPU ×4, mediany z 3 prób | Przed | Po |
|---|---:|---:|
| Najdłuższe zadanie | 1877 ms | 238 ms |
| Czas do pierwszego wywołania rysowania | 1840 ms | 1853 ms |

Wszystkie sześć odczytów obrazu po ustaleniu czasu dało tę samą sumę kontrolną. Limit 5 ms dotyczy dzielenia pracy. Pojedyncze operacje, zwłaszcza wytworzenie tekstury lądów, nadal mogą trwać dłużej. W oknie 1200 × 155 sekcja o wysokości 876,3 px wcześniej nie wychodziła z fazy pyłu. Po zmianie po 6,6 s była już uformowana. Próg jest liczony względem wysokości okna tylko wtedy, gdy dotychczasowe 30% wysokości sekcji się w nim nie mieści. Pełnoekranowy pył nadal działa przed odsłonięciem sekcji.

### 5. Portfolio

[Test regresji](../src/components/portfolio/ProjectParts.test.js) przed poprawką pokazał, że przy dostarczeniu widoczności 50% i wyjścia w jednym powiadomieniu film zaczynał się pobierać i odtwarzać. Teraz [odtwarzacz](../src/components/portfolio/ProjectParts.js) stosuje ostatnie zdarzenie rozstrzygające o starcie lub pauzie. Zachowuje wymagane 25% do startu oraz odtwarzanie przy częściowym wyjściu. W tym teście liczba zbędnych wywołań `play()` spadła z 1 do 0.

W próbach z rejestrowaniem śladu i liczników wideo nie widziałem odtwarzania poza oknem po ustabilizowaniu widoku. W Chrome i Edge w trybie headless przy dwóch widocznych filmach przed i po zmianie p95 rAF wyniosło 8,1 ms i żaden film nie zgubił klatki w badanym oknie 1,75 s. Po przewinięciu i w próbie z lokalnym filmem w drugiej karcie licznik zgubionych klatek na stronie również pozostał zerowy. W trakcie samego przewijania klatki nadal wypadały. Liczba widocznych kart i obciążenie w trakcie śledzenia zmieniały się. Te dane nie dowodzą wzrostu FPS portfolio.

W osobnym oknie Chrome przy dwóch filmach p95 rAF zmieniło się z 8,1 na 16,0 ms, a podczas przewijania ze 109,7 na 100,2 ms. Po ustawieniu tej samej pozycji przewinięcia sześć filmów dało p95 8,2 ms w obu wersjach. Z dodatkowym odtwarzaniem w innej karcie było to 8,2 → 8,1 ms. Pojedyncze próby częściowo nakładały się na testy awarii, więc traktuję te liczby jako diagnostyczne.

### Kontrola obrazu i stabilności

- Przy tym samym ziarnie losowania, zegarze i ścieżce kursora porównałem po 27 klatek hologramu, walizki i koperty. Dla tych 81 klatek zgadzały się skróty danych wierzchołków i odczytów pikseli WebGL. Zgadzały się też obie mapy. W dodatkowej próbie z modelami logo użytymi jako ikona jeden odczyt pikseli różnił się przy zgodnym buforze. Powtórzenie nie wykazało różnicy. Przyczyna pojedynczej rozbieżności pozostaje nieustalona.
- Po każdym z pięciu cykli strona główna → portfolio → projekt → kontakt → strona główna wróciły trzy elementy canvas, jedno obserwowane wywołanie rAF oczekujące na wykonanie oraz zerowy bilans nowych buforów WebGL. Po wymuszeniu odśmiecania sterta JS wynosiła około 9–10 MiB. Test nie mierzy całej pamięci GPU ani pamięci workera.
- Bez WebGL2 pozostały widoczne logo i cztery ikony kontaktowe. Sprawdziłem szybkie klikanie, zmianę języka na angielski, zmianę rozmiaru okna i powrót z ograniczonego ruchu. Przy wyłączonym `scheduler` pojedyncza próba planet dała 2506 → 253 ms najdłuższego zadania i 2453 → 2393 ms do pierwszego rysowania, z identycznym odczytem obrazu.
- Przeszło 141 testów w 20 zestawach, kompilacja produkcyjna kopii bieżącego katalogu i walidacja 23 stron SEO, map witryny oraz 404. Do walidacji SEO portfolio wprowadziłem sprawdzenie opisu oraz liczby pozycji listy projektów po niezależnym usunięciu akapitu wstępnego. Pozostałe strony zachowały poprzednią kontrolę.
- Sprawdzone sceny nie obejmują wszystkich faz, wielkości okna, innych GPU ani fizycznego słabszego komputera. Symulacja wolniejszego CPU nie pozwala obiecać stałych 60 FPS.

## Analiza sprzed wdrożenia

**Zacząłbym od pierwszego kliknięcia logo i przejść między modelami.** Przy czterokrotnym spowolnieniu CPU ponad 60% odstępów między wywołaniami animacji przekroczyło 25 ms podczas zmiany kształtu. Po ustabilizowaniu tej samej sceny rytm wracał do około 60 Hz. Dwa odtworzone błędy inicjalizacji i utraty grafiki warto naprawić osobno, żeby dało się jednoznacznie ocenić wynik każdej optymalizacji.

## Co i jak zmierzyłem

Badana wersja to katalog roboczy `feature/social-particles` przy `825ae9b`, razem z lokalnymi zmianami i nowymi materiałami. Porównałem bajtowo pliki źródłowe, skrypty i zasoby publiczne z kopią używaną do kompilacji. Analiza dotyczy klienta React i jego workera graficznego. Formularz i czat były włączone przez lokalne wartości konfiguracyjne. Żądania strony poza serwer testowy były blokowane.

Chrome 159.0.8154.113 w trybie headless na Windows, Intel UHD Graphics przez ANGLE/D3D11, 1366 × 768, DPR 1, język polski. Wariant ×4 oznacza emulację spowolnienia CPU przez Chrome DevTools Protocol. Nie odwzorowuje słabszego GPU ani współdzielenia pamięci z innymi kartami. Przechwytywanie żądań w Playwright wpływa na pamięć podręczną. Wyników startu nie należy przenosić wprost na hosting.

Mierzyłem odstępy między kolejnymi znacznikami czasu `requestAnimationFrame` głównego dokumentu. Hz to liczba odstępów podzielona przez czas próbki. p95 oznacza, że 95% odstępów nie przekroczyło podanej wartości. Przy odświeżaniu 60 Hz budżet to 16,7 ms. Osobno zbierałem długie zadania wątku głównego, próbki CPU i liczniki wywołań WebGL. **Te odczyty opisują rytm pracy strony. Faktyczną prezentację klatek, czas GPU i pracę workera trzeba sprawdzić osobno.**

### Sceny po uruchomieniu

Pojedyncze okna po 3,6 s, po minimum 3,2 s od wejścia na widok. Hologram po 3,5 s od kliknięcia, kontakt po zakończeniu formowania planet. Bez ruchu myszy.

| Widok | Hz przy CPU ×1 / ×4 | p95 w ms przy CPU ×1 / ×4 |
|---|---:|---:|
| Strona główna | 60,0 / 59,7 | 16,8 / 16,8 |
| Włączony hologram | 59,4 / 59,7 | 16,9 / 16,8 |
| Portfolio, dwie okładki wideo | 30,0 / 30,0 | 33,4 / 33,4 |
| Kontakt, `#social` | 60,0 / 59,7 | 16,8 / 16,8 |

### Interakcja z hologramem

Dwa wykonania na wariant bez profilera CPU i bez opakowywania wywołań WebGL. Po wejściu na stronę czekałem 2,7 s, klikałem przycisk logo, mierzyłem przez 3,4 s, po kolejnych 1,4 s klikałem ponownie i mierzyłem przez 2,6 s. Rejestracja rAF zaczynała się po kliknięciu, więc może pomijać początek opóźnienia obsługi zdarzenia. Wartości w każdej komórce odpowiadają kolejno obu próbom.

| Czynność | Hz | p95 [ms] | Najdłuższy odstęp [ms] | Odstępy >25 ms |
|---|---:|---:|---:|---:|
| Pierwszy klik | 50,0 / 47,9 | 33,4 / 36,1 | 100,0 / 191,6 | 13% / 12% |
| Zmiana modelu | 54,6 / 60,3 | 33,3 / 30,6 | 66,7 / 52,7 | 8% / 7% |
| Pierwszy klik, ×4 | 23,8 / 30,9 | 66,7 / 50,1 | 433,3 / 533,2 | 59% / 48% |
| Zmiana modelu, ×4 | 30,0 / 31,5 | 50,1 / 50,1 | 66,7 / 133,3 | 69% / 62% |

Podczas pierwszego otwarcia przy ×4 obserwator długich zadań odnotował zadania do 441 i 535 ms. Przy drugim kliknięciu skrypty zajmowały około 742 i 754 ms na sekundę według różnic `ScriptDuration`. W osobnym profilu CPU na pierwszym planie były funkcje `update` i `draw` silnika cząstek. Nie ma podstaw do przypisywania całego opóźnienia przesyłaniu bufora ani samemu GPU.

## Kolejność prac

### 1. Skrócić pracę przy zmianie kształtu

[profileParticles.js](../src/components/contact/profileParticles.js#L748) · [hologram.js](../src/components/home/hologram.js#L80) · [ParticleIcon.js](../src/components/sectionIcon/ParticleIcon.js#L26)

Przy ruchu kod przelicza trajektorię, fizykę, jasność i dane każdego punktu. W badanym hologramie jeden pełny zapis to 30 000 punktów × 11 liczb × 4 bajty, czyli 1,32 MB. W osobnej próbie diagnostycznej zarejestrowałem 52 zapisy, łącznie 68,64 MB danych przekazanych do API WebGL. To rozmiar argumentów wywołań, bez informacji o faktycznym ruchu przez magistralę. Po uspokojeniu cząstek kod już pomija `update`, zachowując obroty i poświatę.

1. W profilu z podziałem na linie oddzielić czas interpolacji, `simulate`, zapisu tablicy i `bufferSubData`. Porównać przejście bez ruchu myszy z szybkim przeciągnięciem kursora przez logo. Sprawdzić również ikonę portfolio i kopertę, bo korzystają z tej samej funkcji.
2. Pierwszy mały eksperyment wykonać w pętli z wierszy 864–894. Przenieść stałe danego przejścia, np. mianownik czasu i parametry wiru, poza pętlę. Dla punktu, który już w poprzedniej klatce osiągnął cel, pominąć powtarzanie obliczeń jego bazowych współrzędnych. Zachować zapisane położenie po ostatnim kroku interpolacji, nadal liczyć odchylenie, prędkość, wygaszanie i światło. Przy nowej formie lub przerwaniu animacji unieważnić ten warunek. Zachować kolejność operacji zmiennoprzecinkowych.
3. Jeżeli dominuje zapis bufora, sprawdzić pomijanie całego przesłania wyłącznie w klatkach, w których wiadomo, że dane wierzchołków się nie zmieniły. Nie dodawać osobnego porównania 30 000 punktów. Gdy większość punktów się zmienia, pozostawić jeden ciągły zapis. Zrezygnować z eksperymentu bez mierzalnej poprawy.

**Odbiór** wymaga niższego p95 i mniejszego udziału przerw >25 ms przy ×4 oraz tej samej trajektorii i jasności po przerwaniu przejścia w połowie. Utrzymać dotychczasowe warstwy strumieni, rozdzielczość i liczbę punktów.

### 2. Skrócić blokady przy pierwszym otwarciu logo

[LogoHologram.js](../src/components/home/LogoHologram.js#L61) · [particleModel.js](../src/components/sectionIcon/particleModel.js#L12) · [profileParticles.js](../src/components/contact/profileParticles.js#L483)

Wejście kursora lub fokus już rozpoczyna pobieranie. Otwarcie czeka na oba modele po 540 000 B, dwie mapy 384 × 384 i moduł. Gdy są gotowe, na głównym wątku powstają tablice obiektów punktów, bufory, tekstury i programy WebGL. Udział każdego etapu w najdłuższej przerwie pozostaje do rozdzielenia.

1. Zmierzyć osobno klik natychmiastowy, po dłuższym najechaniu i po użyciu klawiatury. Wstawić tymczasowe znaczniki przed i po `loadField`, `decodeModel`, `seed`, `setSurfaces`, tworzeniu programu i pierwszym rysowaniu. Mierzyć też od zdarzenia do pierwszej widocznej klatki.
2. Jeżeli dominuje przygotowanie map, dzielić istniejącą pętlę na partie wierszy z oddawaniem sterowania przeglądarce. Zachować ten sam odczyt kanałów i zaokrąglenia. Jeżeli dominuje dekodowanie modeli, przygotowywać punkty po ustaleniu rzeczywistej liczby próbek, partiami przed startem zegara animacji. Wdrożyć tylko potwierdzony wariant. Przerwać pracę po zmianie trasy lub preferencji ruchu.
3. Sprawdzić błyskawiczne kolejne kliknięcia i ponowne otwarcie. Zachować obecne przejście między obiema formami bez oczekiwania na pobranie drugiego modelu w trakcie animacji. Wycofać zmianę, jeśli poprawia długość zadań kosztem widocznie późniejszego pojawienia się hologramu.

### 3. Zabezpieczyć utratę grafiki i start tła

Te poprawki można wykonać niezależnie od pomiarów FPS. Obie awarie odtworzyłem przez wymuszenie błędu. Częstotliwość ich występowania u odbiorców pozostaje nieznana.

| Scenariusz i dowód | Najmniejsza zmiana | Test odbioru |
|---|---|---|
| Po otwarciu hologramu i użyciu `WEBGL_lose_context` [silnik](../src/components/contact/profileParticles.js#L1008) usuwa `data-ready`, a [klasa projekcji](../src/components/home/LogoHologram.css#L26) nadal ukrywa oba obrazy. Po 1,2 s i następnym kliknięciu wszystkie trzy elementy miały `visibility: hidden`. | Ograniczyć ukrywanie obrazów do aktywnej, gotowej projekcji. W [LogoHologram](../src/components/home/LogoHologram.js#L83) przy utracie kontekstu anulować timer, wyzerować stan projekcji i odłączyć nieaktualną instancję. Po odzyskaniu kontekstu odbudować zasoby i przywrócić wybraną formę. | Wymusić utratę podczas otwierania, przejścia i zamykania. W czasie awarii ma być widoczne istniejące logo. Po odzyskaniu ma działać pełny efekt i jedna pętla. Sprawdzić również wyjście z trasy w trakcie awarii. |
| Bez `Worker` tło działało lokalnie w rozmiarze 1366 × 768. Przy wyjątku z `transferControlToOffscreen()` pozostało 300 × 150. [CloudBackground](../src/background/CloudBackground.js#L68) ustawia `started` przed transferem i ignoruje późniejsze błędy workera. | Obsłużyć wyjątek z transferu, zakończyć worker i uruchomić istniejące `startLocal` na nadal dostępnym canvasie. Jeśli błąd wystąpi po przekazaniu kontroli, użyć nowego canvasa i jednorazowo uruchomić na nim ten sam silnik. Zachować stan pauzy i widoczności. | Osobno sprawdzić brak workera, wyjątek przed transferem i błąd po transferze. Ten ostatni wariant wynika z kodu i wymaga odtworzenia. Po zmianie rozmiaru mają działać siatka, przeciąganie, zwolnienie węzła i pauza. |

### 4. Rozłożyć start planet i obsłużyć niskie okna

[planetScene.js](../src/components/contact/planetScene.js#L370) · [planetShapes.js](../src/components/contact/planetShapes.js#L302) · [SocialPlanets.css](../src/components/contact/SocialPlanets.css#L19)

- **Budowa sceny.** W próbie diagnostycznej przy ×4 podczas wejścia na kontakt wystąpiło zadanie 599 ms. Przy przełączeniu na ograniczony ruch w oknie 390 × 844 wystąpiło zadanie 602 ms. Pojedyncze obserwacje obejmują całą stronę, w tym montowanie innych komponentów. W kodzie limit 5 ms jest sprawdzany co 64 punkty. Poza kontrolą limitu pozostają m.in. utworzenie map, inicjalizacja generatorów, budowanie ikon i wysłanie gotowej chmury. Tryb statyczny wykonuje [build(Infinity)](../src/components/contact/planetScene.js#L637).
- **Plan.** Zmierzyć każdy z tych etapów. Najpierw rozszerzyć istniejącą kontrolę czasu o granice kosztownych operacji. Jeżeli pojedyncza operacja przekracza budżet, podzielić właśnie ją. W trybie statycznym można złożyć dane partiami, bez animowania punktów. Przełączyć widok na gotowy canvas dopiero po narysowaniu kompletu. Sprawdzić pierwszy obraz, brak migotania, kolejność wyłaniania planet i anulowanie przy zmianie trasy. Nie przesuwać startu widocznych efektów.
- **Niskie okno.** W 1200 × 155 sekcja miała 876,3 px wysokości. Nawet przy pełnej widoczności w poziomie można pokazać najwyżej 17,7% jej pola. [Próg 30%](../src/components/contact/planetScene.js#L618) jest wtedy nieosiągalny. Po 6,4 s od wejścia przez `#social` nadal widoczny był tylko etap pyłu, a SVG były ukryte. Dla sytuacji, w której próg jest geometrycznie niemożliwy, liczyć go względem dostępnego obszaru, np. 30% mniejszej z wysokości sekcji i okna przy pełnej szerokości. Po zmianie wymiarów przeliczyć również próg obserwatora. Pozostawić dotychczasowe zachowanie wszędzie, gdzie 30% da się uzyskać. Sprawdzić powiększenie, orientację i zmianę wysokości po walidacji formularza.
- **Zachować pył.** W 390 × 844 przy początku formularza sekcja zaczynała się ok. 1402 px od góry okna. Pomimo tego pełnoekranowy canvas rysował po 380 punktów i 95 punktów poświaty na każdą z czterech planet. Wyłączenie tej pętli na podstawie samego położenia listy usunęłoby efekt. Dopiero po uformowaniu sceny działa już obecna pauza poza kadrem. W fazie pyłu warto sprawdzić koszt [measure](../src/components/contact/planetScene.js#L457), lecz nie stwierdziłem dużego kosztu układu w stanie ustalonym. Nie buforować położeń bez uwzględnienia przewijania i przesunięć formularza.

### 5. Sprawdzić rytm prezentacji w portfolio przed zmianą kodu

[Portfolio.js](../src/components/portfolio/Portfolio.js#L55) · [ProjectParts.js](../src/components/portfolio/ProjectParts.js#L62) · [ProjectImage.css](../src/components/portfolio/styles/ProjectImage.css#L226)

Na górze listy naprzemienne użycie istniejącego przycisku pauzy dało **30 → 60 → 30 → 60 → 30 Hz** w oknach po 2,4 s. Osobna próba po zatrzymaniu obu filmów bez usuwania elementów dała 60 Hz. Z obiema okładkami podczas ruchu myszy odnotowałem 59,4 Hz. Po przewinięciu o 760 px odtwarzało się pięć filmów. Każdy z dwóch pierwszych plików odtwarzany pojedynczo na pustej stronie pozwalał uzyskać 60 Hz.

Wyniki potwierdzają zależność od odtwarzania i interakcji. Nie rozstrzygają, czy winne są dekodowanie, kompozycja czy sposób planowania klatek przez Chrome. W jednej z prób 30 Hz żaden z dwóch filmów nie zgubił klatki według `getVideoPlaybackQuality()`.

1. Powtórzyć w zwykłym oknie Chrome i w drugiej przeglądarce. Rejestrować w śladzie Performance prezentację klatek, rasteryzację i kompozycję, a dla każdego filmu przyrost klatek zgubionych względem wszystkich. Oddzielić bezruch, przewijanie, ruch kursora i przejście do projektu. Porównać też z kartą odtwarzającą w tle lokalne wideo.
2. Jeśli film rzeczywiście odtwarza się całkowicie poza widokiem, sprawdzić ostatni wpis obserwatora przy szybkim przewijaniu. Obecny callback bierze pierwszy wpis. Oprzeć decyzję na ostatnim stanie danego filmu, zachowując start od 25% i pauzę dopiero po całkowitym wyjściu. Dodać test serii wejście–wyjście w jednej dostawie. Samo pięć aktywnych filmów nie dowodzi błędu.
3. Jeżeli ślad nie pokaże straconych klatek przy interakcji lub nadmiernego zużycia zasobów, zakończyć ten etap bez zmian. Nie ograniczać liczby widocznych filmów, nie zmieniać masek ani jakości kodowania. Produkcja już przygotowuje miniatury, a po odsłonięciu karty CSS zatrzymuje skanowanie i zwalnia `will-change`.

## Jak zatwierdzać zmiany bez utraty jakości

1. **Ta sama baza.** Porównywać pojedynczą zmianę z wersją wyjściową w kompilacjach produkcyjnych. Zachować rozmiar okna, DPR, odświeżanie, tryb zasilania i warunki obciążenia. Po rozgrzewce wykonać po pięć prób naprzemiennych. Pierwsze otwarcie mierzyć osobno ze świeżym i rozgrzanym cache. Porównać mediany p95, odsetek odstępów >25 ms, maksymalne przerwy, zadania ≥50 ms i opóźnienie do pierwszej widocznej reakcji. Na ekranie 120 Hz budżet to 8,3 ms.
2. **Porównanie obrazu i ruchu.** Tylko w teście ustalić ten sam ciąg liczb losowych przed załadowaniem modułów i osobno w workerze. Odtworzyć ten sam czas, położenie kursora i klatkę filmu. Porównać obrazy na tym samym GPU przed przejściem, w kilku fazach, po zakończeniu i przy zmianie kierunku. Sprawdzić także bufory punktów, kolejność rysowania, poświaty, rozmycia, maski i czas trwania. Najpierw porównać dwie próby bazowe. Każdą nową różnicę wyjaśnić przed akceptacją. W przypadku awarii porównywać z działającym efektem po odzyskaniu zasobów.
3. **Zachować istniejące parametry.** [Silnik tła](../src/background/meshEngine.js#L520) już może obniżyć DPR lub liczbę węzłów po przekroczeniu własnego progu. Zapisywać aktywny profil w obu próbach. Porównanie różnych profili nie potwierdza optymalizacji. Nie obniżać tych progów ani nie wymuszać ograniczonego ruchu. Nie zatrzymywać scen widocznych przez półprzezroczyste okna.
4. **Sprawdzić stabilność.** Wykonać 20 przejść między stroną główną, portfolio, projektem i kontaktem. Sprawdzić, czy liczba aktywnych pętli, kontekstów i zajętość pamięci po ustabilizowaniu nie rosną z każdym cyklem. Uwzględnić ukrycie karty, powrót, zmianę języka, szybką zmianę modelu, rozmiaru i preferencji ruchu, brak WebGL2 oraz powrót z projektu do tej samej karty portfolio.
5. **Decyzja.** Przyjąć optymalizację, jeżeli poprawa przekracza rozrzut prób bazowych, powtarza się na słabszym komputerze i nie pogarsza pozostałych scen ani obrazu. Dla poprawek niezawodności wymagać odtworzenia błędu przed zmianą i jego braku po zmianie. Jeśli eksperyment nie spełnia warunków, usunąć go.

## Wykonane kontrole i granice analizy

- `npm run build` w kopii projektu zakończyło się pomyślnie, łącznie z walidacją 23 stron SEO, map witryny i 404. Narzędzia zgłosiły ostrzeżenia dotyczące danych Browserslist i przestarzałego API Node.
- `npm test -- --watchAll=false --runInBand` w trybie CI zakończyło się powodzeniem. Przeszło 139 testów w 19 zestawach. Test okładek ostrzega o braku instancji i18next. Testy komponentów nie potwierdzają płynności renderowania WebGL.
- Pomiary objęły lokalny frontend, bez zewnętrznych usług, fizycznego telefonu, drugiej przeglądarki, rzeczywistego obciążenia wieloma kartami i testu na drugim komputerze. Widok 390 × 844 był zmianą rozmiaru okna. Najważniejsze wyniki wymagają potwierdzenia na urządzeniu docelowym.
- Powyższy plan i jego pomiary przedstawiają stan wyjściowy. [Wyniki wdrożenia](#wyniki-wdrożenia) otwierają dokument.
