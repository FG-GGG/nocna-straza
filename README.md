# Noćna straža

Co-op horde-survival na Trgu bana Jelačića (Zagreb). Statična igra + mali Node poslužitelj koji spaja igrače u sobe (WebSocket).

## Lokalno
    npm install
    npm start        # http://localhost:3000

## Render
1. Pushaj ovaj folder na GitHub.
2. Render → New → Web Service → odaberi repo (render.yaml je već podešen: build `npm install`, start `npm start`).
3. Otvori dobiveni URL; igrači na istom URL-u vide sobe jedni drugih.

Napomena: na besplatnom planu Render uspava servis nakon neaktivnosti, prvo otvaranje traje ~30 s.
Poslužitelj samo prosljeđuje poruke; igru simulira domaćin sobe u svom pregledniku.
