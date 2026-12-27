# Gra rodzinna

Gry na TV, telefony są padami. Na hostingu wystarcza PHP: grę prowadzi przeglądarka telewizora. Node.js tylko przy pracy nad kodem: `npm start` (budowanie i serwer PHP na porcie 3000), `npm run buduj`, `npm test`.

## Budowa
- `silnik/` – logika. `pokoj.js` (pokoje, gracze, boty, puchary), `base.js` (klasa gry z zegarem), `cards.js`, `games/<id>.js`, `data/` (hasła, rysunki, pytania, słowa). `npm run buduj` skleja go w `public/silnik.js`; tego pliku nie edytuj, ale zapisuj go w repozytorium.
- Zawody (`olimpiada`, `refleks`, `przetrwanie`, `strzelnica`) dziedziczą po `silnik/games/zawody.js`. Konkurencja to obiekt w `silnik/games/konkurencje/`, jej pad i widok 2D są w `public/games/konkurencje.js`, a scena 3D w `EV` (`grafika/konkurencje.js`, `grafika/stadion.js`).
- `grafika/` – sceny 3D (three.js, nowoczesny JS), sklejane do `public/grafika.js`. `swiat.js` (scena, światło), `postac.js` i `czlowiek.js` (postacie z MakeHumana, CC0; pliki tworzy `grafika/ludzie/buduj.mjs`). `?proste` wymusza widok 2D.
- `public/` – to, co wgrywa się na hosting. `index.html` + `tv.*` (telewizor), `graj.html` + `pad.*` (telefon), `common.js` (połączenie, `esc()`, karty), `grafika.js` (postacie, tła, cząsteczki), `polaczenie.js` (WebRTC i zapasowa droga przez PHP; `?przez-serwer` ją wymusza), `sygnal.php`.
- `public/games/<id>.js` – widoki: `GAMES.<id> = { icon, tv: {start, render, rt}, pad: {start, render, rt, stop} }`.

## Nowa gra
1. `silnik/games/x.js`: klasa po `Game` ze statycznym `meta {id, cat, order, name, tag, min}` oraz `begin`, `onAction(id, a)`, `onLeave(id)`, `tvView()`, `padView(id)`. Koniec: `ctx.over(ranking)`. Opcjonalnie: `onDrop(id)`, dane na żywo przez `ctx.realtime` oraz `onTv(send)`/`onPad(id, send)`, `ctx.memory`. Dopisz ją w `silnik/games/index.js`.
2. `public/games/x.js` i `<script>` w `index.html` oraz `graj.html`.
3. Test w `test/`, potem `npm run buduj`.

## Zasady
- Decyduje silnik. Ukryte informacje trafiają tylko do `padView` właściciela.
- Kod w `public/` musi działać na starszych TV: bez `?.`, `??`, modułów, `gap` we flexie. Ścieżki względne, bo gra może leżeć w podfolderze.

## Agenci (`.claude/agents`)
Małą zmianę w 1–2 plikach zrób bez agenta, bo każdy startuje bez kontekstu. Większą zleć jednemu właściwemu, podając konkretne pliki:
`koder` (zasady, silnik) · `gui` (układ ekranów) · `grafik` (ikony, animacje, dźwięk) · `teksty` (słowa) · `tester` (testy) · `recenzent` (tylko przed zapisaniem wersji) · `wersje` (numer, changelog, commit).
Nie uruchamiaj całej siódemki naraz.
