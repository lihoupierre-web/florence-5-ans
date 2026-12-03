# Florence, nos 5 ans — mini app de voyage

Ce dossier reprend la préparation d'un voyage faite avec Claude (conversation du 1er novembre 2026). Il sert à construire une petite app de voyage, utilisable hors connexion sur téléphone.

## Le contexte en bref

- Pierre et sa femme fêtent leurs 5 ans à Florence, du vendredi 18 au lundi 21 décembre 2026.
- Arrivée de Nantes le 18 à 18h05 à l'aéroport de Florence (FLR). Retour le 21 à 11h30.
- Ce qu'ils veulent : vivre Florence comme des locaux, sans pièges à touristes. Ils aiment la bonne cuisine et le vin, l'art et les musées, les balades et les points de vue.
- Logement recommandé : Hotel Horto Convento (San Frediano), via Revolut Stays avec leurs RevPoints. 15–20 min de marche du centre leur convient.
- Tout le détail est dans `docs/historique-echanges.md`. Les données sont dans `data/trip.json`.

## Règles de travail

- **Langue : français** pour l'interface, les textes et les échanges.
- **Pierre utilise surtout son téléphone.** Tout doit marcher sur un écran de 390 px de large, avec de grandes zones de tap (au moins 44 px).
- **Ne jamais inventer** un numéro de téléphone, un horaire, une adresse ou un prix. Si une donnée vaut `null` dans `trip.json`, l'app affiche simplement moins d'informations.
- **Rester « guide local ».** N'ajoutez pas d'adresses touristiques. Toute nouvelle adresse doit être vérifiée et justifiée.
- `data/trip.json` est la seule source de vérité. L'app lit ce fichier, elle ne recopie pas son contenu dans le code.
- Avant de commencer, posez à Pierre les questions de `open_questions` dans `trip.json` (ce sont des décisions en suspens).

## L'app à construire

### Objectif

Une petite app web installable sur l'écran d'accueil (PWA), **qui marche sans connexion**. Elle doit permettre, en un ou deux taps :
1. de voir le programme du jour ;
2. d'ouvrir n'importe quel lieu dans Google Maps (position ou itinéraire à pied) ;
3. de lancer une recherche Google sur le lieu (avis, photos, horaires) ;
4. de retrouver les détails d'une réservation (heure, téléphone, numéro de confirmation) et d'appeler en un tap.

### Écrans

1. **Aujourd'hui** : s'ouvre automatiquement sur le jour en cours pendant le voyage (sinon sur le vendredi 18). Frise horaire du jour, avec les moments forts mis en avant.
2. **Programme** : les 4 jours, avec des onglets Ven. / Sam. / Dim. / Lun.
3. **Lieux** : tous les lieux, filtrables par catégorie (Restaurant, Vin & apéritif, À voir, Café & douceurs, Artisans, Logement), avec une recherche texte. Les lieux au statut `retiré` sont masqués.
4. **Réservations** : la liste de `reservations`. Pour chacune, on peut cocher « fait » et saisir un numéro de confirmation et une note. Ces saisies sont gardées sur le téléphone (localStorage).
5. **Infos pratiques** : taxis (numéros cliquables, prix), transport, petit lexique italien, pièges à éviter.

### Fiche d'un lieu (le cœur de l'app)

Nom, quartier, adresse, horaires, prix, « pourquoi y aller », astuce. Puis une rangée de boutons :
- **Maps** : `https://www.google.com/maps/search/?api=1&query=<maps_query encodé>`
- **Y aller à pied** : `https://www.google.com/maps/dir/?api=1&destination=<maps_query encodé>&travelmode=walking`
- **Avis Google** : `https://www.google.com/search?q=<nom + " Firenze" encodé>`
- **Appeler** : `tel:<phone sans espaces>` (seulement si `phone` existe)
- **Site** : `website` (seulement s'il existe)
- **Copier l'adresse** : copie dans le presse-papiers

Sur iPhone, proposer aussi Apple Plans (`https://maps.apple.com/?q=...`) dans un réglage, si c'est simple.

### Hors connexion

- Service worker qui met en cache l'app et `trip.json` dès la première visite.
- Les liens Maps/Google demandent du réseau, c'est normal. Les infos de base (adresse, horaires, téléphone, réservations) restent lisibles sans réseau.
- Petit indicateur « hors ligne » discret.
- Dans l'app, un conseil : télécharger la carte de Florence dans Google Maps (cartes hors connexion) avant de partir.

### Technique

- Site statique, **sans build ni dépendance** si possible : `index.html`, `app.js`, `styles.css`, `manifest.webmanifest`, `sw.js`, `data/trip.json`, des icônes.
- Pas de backend, pas de clé d'API.
- Hébergement gratuit en HTTPS pour l'installer sur le téléphone. GitHub Pages est le plus simple ; Netlify ou Cloudflare Pages conviennent aussi.
- Thème clair et sombre.
- Test : Playwright en viewport 390×844. Vérifier le mode hors ligne (`context.setOffline(true)` après une première visite).

### Design

Reprendre l'esprit du carnet existant, `reference/carnet-v1.html` : palette tirée des trois marbres de la façade du Duomo, typographies Cormorant Garamond (titres) et Figtree (texte).

```
--paper: #F5F5F1; --surface: #FFFFFF; --ink: #1D2421; --muted: #5B6560; --line: #DFE2DC;
--verde: #2E5E4E; --verde-soft: #E4EEE9; --rosa: #A4554B; --rosa-soft: #F5E6E2;
```

Prévoir que les polices peuvent manquer hors connexion : les mettre en cache, ou prévoir des polices de secours propres.

### Fini quand

- [ ] L'app s'installe sur l'écran d'accueil d'un iPhone et d'un Android.
- [ ] En mode avion, après une première ouverture, le programme, les lieux et les réservations s'affichent.
- [ ] Chaque lieu ouvre Google Maps et une recherche Google en un tap.
- [ ] Les réservations gardent les numéros de confirmation saisis.
- [ ] Rien n'est inventé : tout vient de `trip.json`.

## Liens utiles

- Carnet en ligne (version 1, page claude.ai) : https://claude.ai/artifact/Xoc859QfmGtZBCQMmc1ZQo
- Document modifiable : https://claude.ai/artifact/TTEFMqQ4eu56EFrAi4taKb
