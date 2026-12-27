# Gra rodzinna

Telewizor pokazuje stół, telefony są padami. Bez instalowania aplikacji: skanujesz kod QR, wpisujesz imię i grasz. Brakujących graczy zastępuje komputer.

**Gry:** poker (klasyczny, pięć kart z wymianą), blackjack, statki, kalambury (rysujesz na telefonie) i quiz. Do 8 graczy.

## Uruchomienie w domu
1. Zainstaluj [Node.js](https://nodejs.org) (wersja 18 lub nowsza).
2. Windows: kliknij dwukrotnie `start.bat`. Mac i Linux: `npm install`, potem `npm start`.
3. Pokaż grę na telewizorze. Podłącz komputer kablem HDMI i otwórz `http://localhost:3000` albo w przeglądarce telewizora wpisz adres „Na telewizorze”, który wypisze program.
4. Zeskanujcie kod telefonami. Pierwsza osoba prowadzi: wybiera grę i dodaje komputerowych graczy.

Telefony i komputer muszą być w tej samej sieci Wi-Fi (nie w sieci dla gości).

## Gdy telefon nie otwiera strony
- Windows przy pierwszym uruchomieniu pyta o zaporę: zezwól na sieci prywatne.
- Na telewizorze pojawia się „Kod nie działa? Zmień adres”, gdy komputer ma kilka adresów. Wybierz inny.

## Gra przez internet
Można ją wgrać na dowolny hosting z Node.js i WebSocketami (`npm start`, port ze zmiennej `PORT`). Zwykły hosting stron, np. GitHub Pages, nie wystarczy. Jeśli kod QR pokazuje zły adres, ustaw `PUBLIC_URL`.

Pokoje są tylko w pamięci: po zatrzymaniu programu znikają razem z pucharami.

Dla programisty: budowa i dodawanie gier w `CLAUDE.md`, testy `npm test`.
