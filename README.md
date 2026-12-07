# Florence, nos 5 ans

Le dossier de passation pour continuer le projet dans Claude Code.

| Fichier | Contenu |
| --- | --- |
| `PREMIER-MESSAGE.md` | Le message à copier-coller pour démarrer dans Claude Code |
| `CLAUDE.md` | Le cahier des charges de l'app ; Claude Code le lit automatiquement |
| `docs/historique-echanges.md` | Le résumé des premiers échanges : décisions, hôtels, programme, questions en suspens |
| `data/trip.json` | Toutes les données : lieux, programme jour par jour, réservations, taxis, lexique |
| `reference/carnet-v1.html` | Le carnet actuel, à ouvrir dans un navigateur pour retrouver le design |

## L'app

`index.html`, `app.js`, `styles.css`, `sw.js`, `manifest.webmanifest`, `icons/`, `photos/` : une PWA sans build ni dépendance, qui lit `data/trip.json`.

- En ligne : https://lihoupierre-web.github.io/florence-5-ans/ (GitHub Pages, branche `main`)
- Essayer en local : `python3 -m http.server 8000` dans ce dossier, puis http://localhost:8000
- Après chaque modification mise en ligne, changer `VERSION` dans `sw.js` pour que le téléphone récupère la nouvelle version.
- Carte : Leaflet 1.9.4 copié dans `vendor/leaflet/` (licence BSD-2), fond OpenStreetMap (réseau seulement : les tuiles ne sont pas mises en cache, comme le demande la politique d'usage d'OSM). Coordonnées des lieux : Nominatim, voir `meta.coords_source` dans `trip.json`.
- Photos : Wikimedia Commons, crédits et licences dans `trip.json` (champ `photo`) et dans l'écran Infos.

## Pour démarrer

1. Décompressez le dossier sur votre ordinateur.
2. Ouvrez Claude Code dans ce dossier.
3. Collez le contenu de `PREMIER-MESSAGE.md`.

Si vous utilisez Claude Code sur le web ou sur mobile, il travaille à partir d'un dépôt GitHub : créez un dépôt, déposez-y ces fichiers, puis ouvrez-le dans Claude Code.
