# 🎮 Game Center

Proste menu wyboru gier z sześcioma grywalnymi grami.

## ▶️ Zagraj tutaj

👉 **https://starghostek.github.io/Game-Center/**

## Gry

- ⭕ **Kółko i krzyżyk** — dla dwóch graczy
- ✌️ **Kamień, papier, nożyce** — gra z komputerem
- 🃏 **Memory** — znajdź pary
- 🐍 **Wąż** — strzałki / swipe
- ⛏️ **Minecraft: Legacy Edition** — konsolowe menu, ekwipunek/craftowanie i budowanie w pierwszej osobie
- 🍄 **Super SMB3 — Fan Remake** — platformówka w stylu NES: 3 światy, bieg z paskiem P i lot ogonem, bloki `?`, cegły do rozbijania, grzyb / liść szopa / kwiat ognia / gwiazda, żółwie ze skorupą do kopnięcia, rośliny na rurach, sprężyny, platformy ruchome i słup z flagą na końcu. Sterowanie: ← → / A D — ruch, Spacja — skok, Shift/X — bieg i ogień, ↓ — kucanie, P — pauza (na telefonie przyciski A/B na ekranie)

### Uwaga o materiałach „SMB3” z Dysku Google
Folder `SMB3` na Dysku zawierał wyłącznie pliki motywu iGoogle (`smb3_r5.xml` … `smb3_r12.xml` — konfiguracje kolorów) oraz pasek graficzny `head_tiles.jpg` (900×175). Nie było tam kodu źródłowego, ROM-a ani danych poziomów oryginalnej gry, więc nie da się z tych plików zrobić wiernego portu SMB3. Gra **Super SMB3 — Fan Remake** (`assets/games/smb3.js`) została napisana od zera w JavaScript jako inspirowana SMB3 platformówka; wykorzystuje `head_tiles.jpg` (kopię w `assets/games/smb3/head_tiles.jpg`) jako warstwę tła oraz kolory z plików XML. Fragmenty objęte prawami autorskimi Nintendo (grafiki, muzyka, kod, poziomy z oryginału) nie zostały użyte.

## Uruchomienie lokalnie

Otwórz plik `index.html` w przeglądarce albo uruchom prosty serwer:

```bash
python3 -m http.server 8000
```

Potem wejdź na http://localhost:8000
