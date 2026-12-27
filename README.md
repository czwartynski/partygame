# Gra rodzinna

Telewizor pokazuje grę, telefony są padami. Bez instalowania aplikacji: skanujesz kod QR, wpisujesz imię i grasz. Brakujących graczy zastępuje komputer. Do 8 graczy.

- **Familijne:** kalambury, czółko, Bitwa na wiedzę (dwie rodziny), quiz, wykreślanka, państwa-miasta, refleks, przetrwanie
- **Sport:** olimpiada (17 konkurencji, m.in. sumo, podnoszenie ciężarów, żonglowanie, curling, człowiek z armaty, bitwa na poduszki), piłka podwórkowa, skok na byle czym, slalom na gratach, kosmiczna koszykówka, tenis z drabinką, minigolf w 3D, strzelnica, gokarty, siłowanie na rękę
- **Karciane:** poker (klasyczny, pięć kart z wymianą), blackjack
- **Planszowe:** statki, Słowotwory (układanie słów), szachy, warcaby, chińczyk

## Jakość grafiki
W ustawieniach na telewizorze: **Wysoka** na mocny komputer, **Lekka** na telewizor, **Prosta** (2D), gdy telewizor nie radzi sobie z 3D.

Obok jest przycisk **Motyw**: kolorowy albo ciemny na wieczór. Telefony przejmują motyw z telewizora.

## Wgranie na hosting
Wystarczy zwykły hosting z PHP. Node.js nie jest potrzebny.
1. Wgraj **zawartość** folderu `public/` do katalogu na swojej stronie, np. `gra/`.
2. Włącz https (certyfikat SSL). Bez niego nie zadziała kamera ani sterowanie przechylaniem telefonu.
3. Otwórz adres `https://twoja-strona.pl/gra/` w przeglądarce telewizora i zeskanujcie kod.

Gra sama tworzy folder `dane/` na krótkie notatki o pokojach. Jeśli pokaże błąd zapisu, nadaj katalogowi gry prawo do zapisu (755, a gdy to nie pomoże, 775).

## Jak to działa
Grę prowadzi przeglądarka telewizora. Telefony łączą się z nią bezpośrednio, a `sygnal.php` tylko je ze sobą poznaje. Gdy sieć nie pozwala na bezpośrednie połączenie, ruchy idą przez hosting: gry karciane i słowne działają wtedy dobrze, zręcznościowe mają opóźnienie. Najlepiej, gdy telewizor i telefony są w tym samym Wi-Fi.

Po odświeżeniu strony na telewizorze pokój i puchary zostają, ale trwająca gra przepada. Obraz z kamery (bieg w olimpiadzie) nie opuszcza telefonu.

Słownik w grze Słowotwory: SJP.PL (sjp.pl), licencja CC BY 4.0, przetworzony do pliku `public/slowa.bin` przez `narzedzia/slownik.mjs`. Bryły liter powstały z czcionki Baloo 2 (licencja OFL).

Dla programisty: budowa i dodawanie gier w `CLAUDE.md`.
