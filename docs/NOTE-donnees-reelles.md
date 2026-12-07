# JALON : avant de mettre de vraies données CIRCET

*Note de préparation, 07/12/2026. Rien de ceci n'est codé.*

## Aujourd'hui

Les données (adresses, digicodes, badges, photos) restent dans le navigateur de chaque appareil. On choisit son profil sans mot de passe, et les droits (technicien, chargé d'affaires) ne sont vérifiés que dans le navigateur : quelqu'un qui ouvre la console peut se donner n'importe quel rôle. Cloudflare Access ferme la porte d'entrée, mais pas les pièces à l'intérieur.

## Ce qu'il faut ajouter

| Besoin | Comment | Travail |
|---|---|---|
| **1. Vraie connexion, droits vérifiés par un serveur** | Une petite API (Cloudflare Worker) derrière le même Access. Le Worker lit l'identité signée par Access (en-tête `Cf-Access-Jwt-Assertion`, vérifié avec les clés publiques de l'équipe) : pas de mot de passe à gérer. Une table `utilisateurs` relie chaque adresse mail à un rôle et à un secteur. Chaque écriture est refusée côté serveur si le rôle ne l'autorise pas (un technicien n'édite que ses affaires, seul un chargé d'affaires valide et envoie). | 3 j |
| **2. Données sur le serveur** | Base Cloudflare D1 (SQLite, emplacement Europe de l'Ouest) avec les tables déjà prévues dans le README (`affaires`, `visites`, `versions`, `journal`). Photos et signatures dans R2 (stockage d'objets, juridiction UE). L'API ne renvoie à chacun que ce que son rôle lui permet de voir. | 4 j |
| **3. Hors ligne conservé** | Le téléphone garde sa copie locale et une file d'attente des modifications. Au retour du réseau, envoi au serveur, qui tranche les conflits : dernier enregistré par champ, alerte si deux personnes ont modifié la même section. C'est la partie la plus délicate. | 5 à 7 j |
| **4. Calculs sur le serveur** | `modeles.js` ne dépend pas de l'affichage : le Worker charge le même fichier. Le navigateur calcule toujours en direct pour l'aperçu, mais à l'édition, à la validation et à l'envoi, le serveur recalcule les contrôles, les quantités SERVAL et fige la version. Une étude trafiquée dans le navigateur ne peut plus être validée. | 2 j |
| **5. Données sensibles chiffrées** | Digicodes, codes de boîte à clés et numéros de badge chiffrés champ par champ (AES-GCM, clé stockée en secret du Worker, jamais dans le code). Ils ne sont déchiffrés que pour le technicien affecté, le jour de la visite, et chaque lecture est inscrite au journal. Sur le téléphone, effacement automatique après la clôture de la visite. | 2 j |
| **6. Sauvegarde automatique** | D1 garde un historique permettant de revenir à un instant des 30 derniers jours (Time Travel). En plus, un export complet chaque nuit dans R2, conservé 90 jours, et un test de restauration une fois par trimestre. | 1 j |
| **7. Recette et bascule** | Tests de droits (chaque rôle, chaque action interdite), tests hors ligne, reprise des études de démo, formation. | 3 j |

**Total : environ 20 à 22 jours de développement, soit 4 à 5 semaines.**

## Coût et conformité

- **Hébergement** : Workers, D1 et R2 restent dans des offres gratuites ou à quelques euros par mois pour une équipe de cette taille. Les limites et les prix sont à vérifier sur la page Tarifs de Cloudflare au moment du choix.
- **RGPD** : registre de traitement, accord de traitement des données avec Cloudflare, durée de conservation des photos et des codes d'accès, information des résidents si des visages ou plaques apparaissent sur les photos.
- **Contrat CIRCET** : préciser qui est responsable des données (CIRCET) et qui est sous-traitant (Astridsen, puis Cloudflare).

## Alternative

Supabase, déjà utilisé pour SONAR : connexion par code mail, base Postgres avec règles de sécurité par ligne (RLS), stockage des photos, région Paris. C'est le même découpage et le même ordre de travail (environ 1 jour de moins pour la connexion, 1 jour de plus pour les règles RLS). Je recommande Cloudflare : Access y est déjà, il n'y a qu'un seul fournisseur et qu'une seule identité à gérer.

## Ordre conseillé

1 et 2 ensemble, puis 4, puis 5, puis 3, puis 6 et 7. Pas de vraies données avant la fin de l'étape 5.
