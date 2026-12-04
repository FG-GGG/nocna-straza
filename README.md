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

## Karta (OpenStreetMap)
Geometrija grada dolazi iz OpenStreetMapa i živi u zasebnoj datoteci `geo-zagreb-centar.js` (zgrade, ulice, pješačke zone, parkovi, trgovi, voda, tramvajske tračnice, stajališta, orijentiri). `index.html` te podatke samo tumači: boje, širine ulica, sudari i pravila igre.
Ishodište karte je kip bana Jelačića, 10 jedinica = 1 m (kao i prije). Svi igrači moraju imati istu datoteku jer igru simulira domaćin; ako se razlikuje, igra upozori (`GEO_HASH`).

### Osvježavanje ili dodavanje novog kvarta
1. Na https://overpass-turbo.eu pokreni upit iz `tools/build-geo.js` (komentar `QUERY`), s `out geom;`, i spremi JSON u `tools/osm/`.
2. U `tools/build-geo.js` podesi `id`, `bbox`, ishodište i sidra (`anchors`) za novi kvart.
3. `npm run build-geo` stvara novi `geo-<id>.js`; dodaj ga u `server.js` (popis dopuštenih datoteka) i uključi u `index.html`.

Podaci: © OpenStreetMap contributors, licenca ODbL (https://www.openstreetmap.org/copyright). Kip bana Jelačića nije u OSM-u pa je ishodište postavljeno prema geooznaci na Wikimedia Commons (točnost oko ±10 m).

### Teksture
Površine su procedurne (bez slika), prema opisima stvarnih materijala u središtu Zagreba: granitne ploče s tamnim gabro umecima na trgovima, granitne kocke na Kaptolu i Gornjem gradu, asfalt s oznakama, betonski pločnici, pješčane staze u parkovima, trava i krošnje, te krovovi po tipu (crijep, lim, ravni, bakar) uz šareni krov crkve sv. Marka. Boje su procjene i mogu se podešavati u `PATS()` i `roofInfo()` u `index.html`.

## Satelitske snimke (DGU ortofoto)

`imagery-zagreb-centar.js` sadrži vrijednosti **izmjerene** na službenom ortofotu Državne geodetske uprave (DOF, WMS na geoportal.dgu.hr): medijan boje svakog krova (3210 zgrada), položaje i veličine krošanja (3630) i grubu kartu boje golog tla. Sama fotografija nije ugrađena.

- Sama fotografija (`imagery-zagreb-centar.jpg`, 0,5 m/piksel, preuzorkovana u koordinate igre) koristi se kao sloj sjene i istrošenosti preko oštre grafike, pa tlo i krovovi imaju stvarno sjenčanje; noćni ton daje 'night grade' na kraju `drawMap`.
- Igra ovisi samo o tome da datoteka postoji; bez nje koristi proceduralne boje i drveće iz OSM zelenih površina.
- Ponovno generiranje: `pip install numpy pillow opencv-python scikit-image scipy pyproj`, zatim `python3 tools/build-imagery.py` (treba pristup do geoportal.dgu.hr; preuzete pločice idu u `tools/imagery-cache/`).
- Ortofoto © Državna geodetska uprava (DGU), geoportal.dgu.hr.
