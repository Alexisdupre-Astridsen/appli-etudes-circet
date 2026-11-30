# SONDE by Astridsen

Outil d'études terrain conçu par Astridsen pour les équipes CIRCET : agenda des visites, saisie sur site, édition des études, validation, envoi à Enedis et pilotage.

Application en ligne : https://alexisdupre-astridsen.github.io/appli-etudes-circet/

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

### Études prises en charge

- **Étude REA** (réseau électrique auto, IRVE en copropriété) : places à desservir et préfinancement (70 %), tronçons communs, travées et REMBT, intensités et sections proposées, équilibrage des phases, liste de matériel.
- **Étude colonne** : bilan de puissance avec foisonnement (NF C 14-100), intensité en pied de colonne, état de la colonne existante, préconisation et quantitatif estimatif.

Les règles de calcul sont dans `assets/js/modeles.js`. Les sections proposées restent à valider par le référent.

## Données

Version actuelle : les données sont enregistrées **dans le navigateur de l'appareil** (localStorage), photos comprises, compressées à 1280 px. Le profil permet d'exporter et d'importer une sauvegarde JSON.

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
assets/js/modeles.js  modèles d'étude REA et colonne (calculs, contrôles, document)
assets/js/app.js      interface : navigation, vues, actions
```

Aucune étape de compilation : les fichiers sont servis tels quels par GitHub Pages.

### Changer les couleurs

Les couleurs sont des variables en tête de `assets/css/app.css` (`--nuit`, `--signal`…). Pour appliquer la charte exacte de CIRCET, remplacez leurs valeurs.

### Publier une nouvelle version

Après une modification de `app.css` ou des fichiers JavaScript, augmentez le numéro `?v=` dans `index.html` et `CACHE` dans `sw.js`, pour que les téléphones récupèrent la nouvelle version.
