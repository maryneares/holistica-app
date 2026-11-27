# Holistica Club — export de la version en ligne

## Version incluse

- Site : https://app.holisticaclub.com
- Déploiement Netlify : `6b02a2e4cd89b659f27914c0`
- Export réalisé le 27 novembre 2026
- Fichiers statiques publiés : 1 076

Ce dossier est une copie des fichiers réellement servis par Netlify : pages, JavaScript, styles, images, vidéos et autres ressources publiques. Deux fichiers de configuration recensés par Netlify (`netlify.toml` et `_headers`) ne sont pas exposés au téléchargement par le site ; leur absence est indiquée dans `NETLIFY-LIVE-DEPLOYMENT.json`.

## Fonctionnalités réalisées dans l’application

### Accueil et parcours quotidien

- Tableau de bord personnalisé selon le profil et le cycle.
- Carte « Ma journée en 3 étapes » : bilan, moment recommandé, ressenti.
- Bilan quotidien avec humeur, heure de coucher, heure de lever et besoin du jour.
- Conseils adaptés à l’énergie, au cycle et à la saison.
- Rituels quotidiens cochables, journal bien-être et historique hebdomadaire / mensuel.
- Défi de 7 jours et accès à la page détaillée de progression.

### Séances et mouvement

- Studio de séances avec durées, niveaux, thèmes et filtres.
- Parcours Full Body, abdos, fessiers, haut du corps, avec / sans élastique, avec / sans impact et HIIT.
- Lecteur de mouvement plein écran : titre, chrono, commandes, pause, navigation entre exercices et temps de récupération.
- Aperçu du prochain mouvement avec vidéo et explication pendant les pauses.
- Enregistrement des séances et du temps réellement effectué dans le journal bien-être.
- Musiques d’ambiance et décompte sonore avant les exercices.

### Recettes et nutrition

- Catalogue de recettes avec recherche, images, catégories et informations nutritionnelles.
- Filtres par alimentation, moment de la journée, dosha et saison.
- Ajout de recettes au planning de repas et génération de liste de courses.
- Journal alimentaire et suivi nutritionnel.
- Fonction « frigo intelligent » : ingrédients disponibles, recettes compatibles, planning et liste de courses.

### Bien-être, soins et cycle

- Suivi du cycle et recommandations contextualisées.
- Conseils Ayurveda / dosha, soins et routines associées.
- Bilans jour, semaine et mois.
- Défis de sommeil, mobilité, relaxation, alimentation et routine matinale, sans pénalité en cas de journée manquée.

### Contenu et expérience

- Navigation basse par univers : Séances, Recettes, Naturo, Accueil, Mes soins, Diététique et Profil.
- Accès gratuit / premium et contenus verrouillés selon l’offre.
- Notifications, contenus saisonniers et recommandations personnalisées.
- Optimisations des images de recettes et des aperçus vidéo pour mobile.

## Fichiers importants

- `index.html` : interface et logique principale de l’application.
- `holistica-home-flow.js` : bilan quotidien, rituels, journal bien-être et recommandations de l’accueil.
- `holistica-useful.js` : favoris, suggestions, planning de repas et liste de courses.
- `sport-fullbody.js`, `holistica-sport-*` : parcours et lecteur des séances sportives.
- `sw.js` : cache de l’application installable.
- `assets/` : images et ressources optimisées.

## Important pour un développeur

- Cette archive correspond à la version statique servie sur Netlify à la date d’export.
- Netlify ne rend pas disponible dans le manifeste public le code source des 24 fonctions serveur déployées. Leurs noms et planifications éventuelles sont consignés dans `NETLIFY-LIVE-DEPLOYMENT.json`.
- Les clés secrètes, variables d’environnement, configuration d’authentification et paramètres Supabase ne doivent jamais être placés dans cette archive publique.
- Pour reprendre le développement, conserver cette copie comme référence visuelle et fonctionnelle, puis reconnecter le dépôt source et les services Netlify / Supabase concernés.
