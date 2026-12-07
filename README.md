# JALON by Astridsen

Outil d'études terrain conçu par Astridsen pour les équipes CIRCET : agenda des visites, saisie sur site, édition des études, validation, envoi à Enedis et pilotage.

Logiciel confidentiel © 2026 Astridsen, tous droits réservés (voir `LICENSE`). Accès réservé à Astridsen et aux personnes CIRCET autorisées : l'application est servie par Cloudflare Pages derrière Cloudflare Access (code reçu par mail).

## Ce que fait l'application

| Onglet | Pour qui | Contenu |
| --- | --- | --- |
| **Agenda** | Tous | Visites par jour ou par semaine, par technicien. Planification avec date, heure, durée et technicien, alerte en cas de chevauchement ou de week-end. Visites à clôturer et affaires à planifier. |
| **Affaires** | Tous | Toutes les affaires avec recherche, filtres par étape, type et technicien. Fiche affaire : « le fil » d'avancement (planification, visite, étude, validation, envoi), visites, études éditées et historique « qui a fait quoi ». |
| **Saisie** | Technicien affecté, chargé d'affaires | Démarrage et clôture de la visite (compte rendu horodaté), saisie par sections, photos par repère, contrôles et calculs en direct, aperçu du document, édition de l'indice. |
| **Études** | Tous | Études éditées (indice, rédacteur, validation, envoi) et rapports de visite (qui, quand, durée, réserves). |
| **Pilotage** | Chargé d'affaires, responsable (vue « Mon activité » pour un technicien) | Indicateurs, études envoyées par semaine, répartition des affaires, activité par technicien, points d'attention. |

### Profils

- **Technicien** : voit son agenda, saisit ses visites, édite ses études. Lecture seule sur les affaires des autres.
- **Chargé d'affaires** : crée les affaires, planifie les visites, valide ou demande une reprise, envoie à Enedis.
- **Responsable d'agence** : mêmes droits, pilotage de toute l'agence.

Chaque action est tracée avec son auteur et son horodatage : planification, démarrage et clôture de visite, édition, validation, reprise, envoi.

### Jeu de démonstration

Au premier lancement, JALON charge un jeu de démonstration daté par rapport au jour même : 29 affaires et leurs visites. Chaque étude dont la visite est faite est complète à 100 %, tous contrôles au vert. C'est le cas de 11 études REA, 3 études colonne et 1 étude raccordement : photos sur chaque repère, dossier amiante reçu, et pour le raccordement, photos annotées, synoptiques et signatures. Les visites à venir restent à saisir.

Les photos de démonstration sont des illustrations dessinées (`assets/demo/`, mention « Illustration de démonstration »), jamais des photos de site. Elles sont chargées en arrière-plan au premier lancement, puis gardées sur l'appareil comme les autres photos. Pour les régénérer : `node scripts/illustrations-demo.cjs assets/demo` (nécessite Playwright). Sur un appareil qui a déjà des données, **Profil › Remettre la démo à zéro** recharge le jeu complet.

### Études prises en charge

- **Étude REA** (réseau électrique auto, IRVE en copropriété) : places à desservir et préfinancement (70 %), tronçons communs, travées et REMBT, intensités et sections proposées, équilibrage des phases, liste de matériel.
- **Étude colonne** : bilan de puissance avec foisonnement (NF C 14-100), intensité en pied de colonne, état de la colonne existante, préconisation et quantitatif estimatif.

- **Étude raccordement** (augmentation de puissance, format « Visio » Enedis) :
  - **Photos existant**, autant que nécessaire : la première porte automatiquement le numéro d'affaire, l'adresse du projet et la demande client (couverture) ; chaque photo se commente avec des légendes fléchées pour identifier l'existant.
  - **Photos projeté** : même principe, avec en plus le tracé des câbles, les coffrets à poser (ECP 3D Réseau, ECP 2D, C4…), les repères numérotés, les croix de dépose et un bandeau d'alerte (ex. « Consignation au poste »). Une photo de l'existant se reprend en projeté d'un geste.
  - **Case libre du technicien** : informations complémentaires imprimées sur la page des travaux.
  - **Synoptiques** existant et projeté dessinés avec des symboles (S35, SPCM, CCPC, Linky, C4, ECP…) et des câbles typés avec leur longueur.
  - **Sortie matériel (DMR) automatique** : les équipements et câbles « à poser » du synoptique projeté remplissent la liste avec leurs codes SERVAL ; des quantités manuelles peuvent s'y ajouter.
  - Document A4 portrait et paysage identique au modèle : page de garde, pages EXISTANT puis PROJETÉ (deux photos par page), travaux, synoptiques, « L. Sortie Matériel ».

Les règles de calcul sont dans `assets/js/modeles.js`. Les sections proposées restent à valider par le référent.

### Annoter les photos, dessiner les schémas, signer

Depuis le téléphone ou l'ordinateur (`assets/js/annot.js`) : trait libre, ligne, flèche, bulle de texte, repère numéroté, croix, cadre, et pour les schémas des symboles (S35, SPCM, CCPC, Linky, ECP, C4…). Les annotations restent modifiables : sélection, déplacement, modification du texte, suppression, retour arrière. Les signatures se font au doigt sur l'écran.

### Passer une étude du téléphone au PC

Sur la fiche affaire, **Partager l'étude** crée un fichier qui contient l'étude, ses photos, ses visites et son historique. Sur téléphone, il s'envoie directement par mail, Teams ou WhatsApp. Sur le PC, **Affaires > Importer une étude** le récupère. On peut alors tout modifier et repartager dans l'autre sens.

## Visites guidées

- **Visite guidée** (accueil, écran de connexion, profil) : tour de l'outil en 10 étapes pour une présentation, qui change d'écran et de profil tout seul (chargée d'affaires puis technicien) sans rien modifier.
- **Ma première étude** : guide pas à pas d'un technicien sur sa propre étude raccordement (démarrer la visite, photos au trombone, écrire et dessiner, projeté, synoptique, sortie matériel, signature, édition). Chaque étape avance quand le geste est fait ; « Passer » permet d'avancer sans le faire.

## Présenter depuis un PC : format PC ou téléphone

Sur ordinateur, le bouton **PC / Téléphone** de la barre du haut (et de l'écran de connexion) affiche l'application dans un cadre de téléphone (390 × 844), avec les mêmes données. Les boutons « Visite guidée » et « Ma première étude » au-dessus du téléphone lancent les visites dans le cadre. Le lien `?format=telephone` ouvre directement ce format, pratique pour un partage d'écran Teams.

## Sécurité

- **Fichiers reçus** : une sauvegarde ou une étude partagée est contrôlée avant import (`store.controler`) : identifiants, couleurs, types d'étude, statuts, dates, nombres, cases à cocher, listes de choix, images et taille (300 Mo pour une sauvegarde, 150 Mo pour une étude). Un fichier non conforme est refusé avec la raison. Tout le texte libre est échappé à l'affichage (`esc`).
- **Aucune ressource extérieure** : polices, scripts et images sont servis par l'application.
- **En-têtes** (`cloudflare/_headers`, copié dans `dist/`) : Content-Security-Policy stricte, X-Content-Type-Options, Referrer-Policy, X-Robots-Tag noindex. `frame-ancestors 'self'` et `X-Frame-Options: SAMEORIGIN` laissent le bouton « PC / Téléphone » afficher JALON dans un cadre de JALON, et interdisent tout autre site de l'encadrer.
- **Hors ligne** : `sw.js` ne met jamais en cache une redirection (session Cloudflare Access expirée) ni une page d'un autre site.

## Données

Version actuelle : les données sont enregistrées **dans le navigateur de l'appareil** : les fiches dans localStorage, les photos (compressées à 1600 px), signatures et logos dans IndexedDB, qui accepte plusieurs centaines de Mo. Le profil permet d'exporter et d'importer une sauvegarde JSON.

L'application fonctionne **hors ligne** après une première visite, ce qui est utile en sous-sol ou dans un parking sans réseau (service worker `sw.js`).

Pour partager les données entre plusieurs appareils et utilisateurs, la prochaine étape est une base en ligne avec comptes, par exemple Supabase. Le modèle de données est déjà structuré pour cela :

```
users     : profils (technicien, chargé d'affaires, responsable)
affaires  : identification + données d'étude (data)
visites   : date, heure, technicien, statut, début/fin, compte rendu, auteurs
versions  : indices d'étude, copie figée des données, auteurs et dates (édition, validation, envoi), historique
journal   : qui a fait quoi, sur quelle affaire, quand
photos    : images référencées par les études
```

## Structure

```
index.html            page d'entrée
manifest.webmanifest  installation sur l'écran d'accueil
sw.js                 fonctionnement hors ligne
assets/css/app.css    styles (identité visuelle en tête de fichier)
assets/js/store.js    données, persistance, jeu de démonstration
assets/js/modeles.js  modèles d'étude REA, colonne et raccordement (calculs, contrôles, document)
assets/js/annot.js    annotation des photos, dessin des schémas, signature
assets/js/app.js      interface : navigation, vues, actions
assets/js/guide.js    visites guidées
assets/fonts/         polices Barlow (licence SIL OFL, voir OFL.txt)
assets/demo/          illustrations et signatures du jeu de démonstration
cloudflare/_headers   en-têtes de sécurité de la version en ligne
scripts/build.mjs     construction de dist/ (code brouillé)
scripts/illustrations-demo.cjs  fabrication des illustrations de démonstration
LICENSE               licence propriétaire Astridsen
```

Le code reste lisible dans le dépôt. La version mise en ligne est construite par `npm run build` (`scripts/build.mjs`) : le site est copié dans `dist/` et `assets/js/*.js` est brouillé avec javascript-obfuscator (noms globaux conservés, chaînes encodées en base64). Cloudflare Pages lance cette commande à chaque envoi sur `main` et publie `dist/`.

```
npm install        # une fois
npm run build      # crée dist/
```

### Changer les couleurs

Les couleurs sont des variables en tête de `assets/css/app.css` (`--nuit`, `--signal`…). Pour appliquer la charte exacte de CIRCET, remplacez leurs valeurs.

### Publier une nouvelle version

Après une modification de `app.css` ou des fichiers JavaScript, augmentez le numéro `?v=` dans `index.html` et `VERSION` dans `sw.js` (et `version` dans `package.json`), pour que les téléphones récupèrent la nouvelle version.
