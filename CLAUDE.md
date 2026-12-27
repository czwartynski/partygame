# Gra rodzinna

Gry na TV, telefony są padami. Node.js, bez kroku budowania. `npm start` (port 3000), `npm test`.

## Budowa
- `server/index.js` – HTTP, WebSocket, adresy do kodu QR. `server/lobby.js` – pokoje, gracze, boty, prowadzący, puchary.
- `server/base.js` – klasa bazowa gry z zegarem. `server/cards.js` – talia i układy.
- `server/games/<id>.js` – zasady. Pliki wykrywają się same.
- `public/tv.*` i `public/pad.*` – powłoka TV i telefonu. `public/common.js` – połączenie, `esc()`, karty.
- `public/games/<id>.js` – widoki gry: `GAMES.<id> = { icon, tv: {start, render, rt}, pad: {start, render, rt} }`.
- `server/data/` – hasła, rysunki botów i pytania do quizu. Nowe pytania i hasła dopisuj tutaj.

## Nowa gra
1. `server/games/x.js`: klasa po `Game` ze statycznym `meta {id, order, name, tag, min}` oraz `begin`, `onAction(id, a)`, `onLeave(id)`, `tvView()`, `padView(id)`. Koniec: `ctx.over(ranking)`. Opcjonalnie: `onDrop(id)`, dane na żywo przez `ctx.realtime` oraz `onTv(send)`/`onPad(id, send)` dla powracających ekranów, `ctx.memory` na to, co już było w pokoju.
2. `public/games/x.js` z widokami i `<script>` w `tv.html` oraz `pad.html`.
3. Test w `test/`.

## Zasady
- Decyduje serwer. Ukryte informacje trafiają tylko do `padView` właściciela.
- Kod w `public/` musi działać na starszych TV: bez `?.`, `??`, modułów, `gap` we flexie.

## Agenci (`.claude/agents`)
Małą zmianę w 1–2 plikach zrób bez agenta, bo każdy startuje bez kontekstu. Większą zleć jednemu właściwemu, podając konkretne pliki:
`koder` (zasady, serwer) · `gui` (układ ekranów) · `grafik` (ikony, animacje, dźwięk) · `teksty` (słowa) · `tester` (testy) · `recenzent` (tylko przed zapisaniem wersji) · `wersje` (numer, changelog, commit).
Nie uruchamiaj całej siódemki naraz.
