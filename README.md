# Noćna straža

Co-op horde-survival igra na Trgu bana Jelačića u Zagrebu. Jedna HTML datoteka (`index.html`), bez build koraka.

## Pokretanje lokalno
Otvori `index.html` u pregledniku ili `python3 -m http.server`.

## Render (Static Site)
New → Static Site → poveži GitHub repo. Build command: prazno. Publish directory: `.`
(ili koristi priloženi `render.yaml`).

## Napomena o multiplayeru
Online sobe koriste Claude "room" mogućnost (`window.claude.use('room')`) koja postoji samo unutar Claudea.
Izvan njega igra radi u solo načinu; za multiplayer na Renderu treba dodati vlastiti WebSocket server.
