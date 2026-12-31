# PAJEK GAMER – FAN UNIVERSE 🐾

Fanowska strona poświęcona polskiemu YouTuberowi **Pajek Gamer** ([@pajekgamer](https://www.youtube.com/@pajekgamer)).

Zawiera: filmy z kanału (osadzony odtwarzacz YouTube), Pajkową Encyklopedię powiedzonek (Sucie, 34, Zasada, Słodki Lis), poradniki „Jak nagrywać jak Pajek?”, demonstracyjny sklep merch, galerię, sekcję społeczności (głosowania, propozycje, fanarty) oraz quiz.

Strona nieoficjalna, fanowska. Czysty HTML/CSS/JS, publikowana przez GitHub Pages.

## 🎨 Edytor graficzny (`editor.html`)

Pełnoprawny przeglądarkowy edytor rasteryczny zintegrowany z nawigacją strony (`index.html`, `hub.html`, `game-center.html`). Moduły znajdują się w `assets/editor/`:

- **Canvas Engine** (`engine.js`) — renderowanie, powiększanie/panorama, siatka, linijki, prowadnice, operacje na dokumencie.
- **Drawing Tools** (`tools.js`) — 25 narzędzi: pędzle, kształty, wiaderko, pipeta, tekst, retusz, zaznaczenia, przesuwanie, przycinanie.
- **Brush Engine** (`brush.js`) — 8 presetów, kształty końcówek, nacisk pióra, stabilizacja, odstępy, rozrzut.
- **Layer Manager** (`layers.js`) — niezależne warstwy i grupy, scalanie, blokada, krycie, tryby mieszania.
- **Selection System** (`selection.js`) — maska zaznaczenia (prostokąt, elipsa, lasso), tryby dodawania/odejmowania, przesuwanie.
- **Image Processing / Filters** (`filters.js`) — 13 filtrów z intensywnością i podglądem na żywo oraz lokalne efekty pędzla.
- **Color Manager** (`color.js`) — koło kolorów, RGB/HSV/HSL, HEX, alpha, historia i ulubione.
- **History Manager** (`history.js`) — cofanie i ponawianie operacji.
- **Import/Export + Project Manager** (`io.js`) — PNG/JPG/WEBP, własny format JSON z warstwami, zapis projektów w IndexedDB i auto-zapis.
- **Interface** (`ui.js`) — menu, pasek narzędzi, opcje narzędzia, panele kolorów/warstw, dialogi, skróty klawiszowe, tryb jasny/ciemny.

Testy: `npm test` (w tym testy jednostkowe i integracyjne edytora w `tests/editor/`).

## 🦇 Gotham City (`gotham.html`)

Nowy projekt Game Center: interaktywny, fanowski model miasta inspirowany **Batman: Arkham Knight**. Model jest generowany proceduralnie w Canvasie i nie korzysta z oryginalnych zasobów gry.

- `assets/gotham/model.js` — geometria miasta, projekcja 3D, lokalizacje i renderer Canvas.
- `assets/gotham.js` — sterowanie myszą, klawiaturą, lokalizacjami i eksportem PNG.
- `assets/gotham.css` — responsywny interfejs projektu.
- Sześć lokalizacji: City Hall, Wayne Enterprises, Gotham Museum, Wayne Manor, Arkham Asylum i Gotham Bridge.
- Tryby dzień/noc, deszcz, etykiety, obrót, zoom i zapis aktualnego widoku jako PNG.

Otwórz stronę przez `gotham.html` lub kartę **Gotham City** w sekcji Projekty na `index.html`. Projekt jest niezależny od podglądu The Invasion 2.

