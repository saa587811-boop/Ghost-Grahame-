# SB13 V1

SB13 est une application sociale web installable (PWA), en français.

## Fonctionnalités présentes

- Création de compte et connexion par pseudo/mot de passe
- Connexion Google, si les identifiants Google Cloud sont configurés
- Carte de profil personnalisable (bio, avatar emoji, profil privé)
- QR code de partage du profil
- Demandes d'amis, acceptation et liste d'amis
- Publications texte, photos et vidéos
- Stories photo/vidéo avec expiration après 24 heures
- Caméra du téléphone : prise de photo et enregistrement vidéo
- Fil d'actualité et onglet de découverte des vidéos
- Commentaires sur les publications
- Interface mobile et installation PWA

## Démarrage

Prérequis : Node.js 16 ou plus récent.

```bash
npm install
npm start
```

Ouvre ensuite l'adresse locale indiquée par le serveur.

## Configuration et sécurité

- Déployer derrière HTTPS pour activer correctement la caméra, les cookies sécurisés et l'installation PWA.
- Configurer les variables d'environnement documentées dans `server.js` avant la mise en production.
- Pour Google Sign-In, créer un client OAuth Web dans Google Cloud et renseigner le client ID attendu par le serveur.
- Utiliser un stockage persistant pour les données et médias en production. Ne pas considérer le stockage local éphémère d'un hébergeur comme une sauvegarde.
- Ne jamais publier de secrets, mots de passe ou clés API dans le dépôt GitHub.

## Améliorations V1

- Correction d'un défaut CSS qui empêchait une partie du style du logo de s'appliquer correctement.
- Meilleur indicateur de focus clavier pour rendre les commandes plus accessibles.
- Vérification de l'origine des requêtes qui modifient les données, afin de réduire le risque de CSRF.
- Renouvellement du cache du service worker pour que les appareils récupèrent la nouvelle interface.

## Vérification

Le dépôt inclut une vérification automatique de syntaxe Node.js pour le serveur et le service worker via GitHub Actions.

## État

Version de présentation : **1.0.0**. Cette documentation décrit les fonctionnalités de l'interface actuelle ; elle ne constitue pas une certification de sécurité ni une confirmation de déploiement en production.


## SB13 V3

- Fil de vidéos vertical avec défilement aimanté.
- Filtres photo/vidéo sur les aperçus et la prévisualisation caméra.
- Messages vocaux réservés aux amis confirmés.
- Appels audio/vidéo via WebRTC et signalisation serveur (un serveur TURN peut être nécessaire selon les réseaux).
- Groupes privés avec messagerie réservée aux membres.
- Traduction automatique par LibreTranslate.
- Albums privés accessibles uniquement à leur propriétaire.
- Carte de découverte géolocalisée, avec autorisation demandée au moment de l’action.
- Mode clair/sombre mémorisé localement.

### Configuration de la traduction

Définir `LIBRETRANSLATE_URL` dans les variables d’environnement Render. Si le service demande une clé, définir aussi `LIBRETRANSLATE_API_KEY`. Sans ces variables, l’interface indique clairement que la traduction n’est pas configurée.

Les publications ne sont visibles sur la carte que si elles contiennent des coordonnées valides ; la géolocalisation n’est pas collectée en arrière-plan.


### Sécurité et limites V3

- La découverte exige une session connectée et ne retourne que les publications géolocalisées situées dans un rayon de 25 km.
- Les appels entrants demandent une confirmation avant l’accès au microphone ou à la caméra.
- La signalisation d’appel valide les descriptions et candidats WebRTC, limite le volume de signaux et purge les éléments expirés.
- Les albums restent accessibles à leur propriétaire ; leurs médias ne sont pas publiés dans le fil.
- Les appels utilisent un serveur STUN public pour la connectivité de base. Selon les réseaux mobiles et pare-feu, un serveur TURN configuré et administré par le projet peut encore être nécessaire.
- Les fichiers proposés dans un album sont limités aux formats acceptés par l’API : JPG, PNG, WEBP, MP4 et WEBM.

Ces protections réduisent certains risques mais ne remplacent pas un audit de sécurité ni des essais multi-appareils avant la mise en production.


## SB13 V4 — actualités et découverte

- Navigation mobile vers l'accueil, les actualités, les tendances, la recherche, les notifications, les communautés et le profil.
- Actualités du monde, France, sport, technologie, culture et événements via des flux RSS Google Actualités, avec cache serveur de cinq minutes.
- Recherche des membres et publications visibles, en respectant les profils privés et les amitiés confirmées.
- Tendances calculées à partir des hashtags des publications visibles.
- Notifications pour les demandes d'amis reçues et les commentaires sur ses propres publications.
- Nouvelle feuille de style et nouveau script V4 ; cache PWA renouvelé.

### Limites V4

- Les articles sont des liens vers les médias d'origine ; SB13 ne republie pas leur contenu.
- Les actualités dépendent de la disponibilité des flux RSS Google Actualités.
- Les tendances reflètent uniquement les publications SB13 visibles par le visiteur, pas une mesure mondiale.
- Les notifications actuelles couvrent les demandes d'amis et les commentaires ; elles ne sont pas encore des notifications push.
- Les événements sont une rubrique de recherche d'articles, pas encore un calendrier d'événements vérifiés.



## Mise à jour V4.1

- Navigation mobile rendue persistante pendant le défilement et plus lisible.
- Les notifications sont automatiquement rechargées après la connexion.
- Les liens vers le profil et les communautés redirigent vers la connexion lorsqu'une session est nécessaire.
- Cache PWA renouvelé pour forcer le chargement des fichiers V4 actualisés.


## Stockage PostgreSQL / Supabase

Le serveur peut utiliser une base PostgreSQL Supabase pour conserver les comptes, profils, relations, publications, commentaires, stories et métadonnées des médias. Configurez la variable secrète `DATABASE_URL` dans Render avec la chaîne de connexion PostgreSQL de Supabase (idéalement le pooler en mode session). Le serveur crée automatiquement la table `sb13_app_state` et importe les données locales existantes si la table est vide. Sans `DATABASE_URL`, le mode fichier local reste disponible pour le développement et n'est pas durable sur un hébergement éphémère.

**Important :** la clé `sb_publishable_...` et l'URL Supabase ne remplacent pas la chaîne de connexion PostgreSQL. Ne mettez jamais le mot de passe de base de données dans GitHub ni dans le code source.

La persistance des fichiers photo/vidéo reste locale dans cette première étape ; elle devra être migrée séparément vers Supabase Storage avant de considérer les médias comme durables en production.
