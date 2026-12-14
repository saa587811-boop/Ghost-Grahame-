# GhostGram V1

GhostGram est une application sociale web installable (PWA), en français.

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


## GhostGram V3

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


## GhostGram V4 — actualités et découverte

- Navigation mobile vers l'accueil, les actualités, les tendances, la recherche, les notifications, les communautés et le profil.
- Actualités du monde, France, sport, technologie, culture et événements via des flux RSS Google Actualités, avec cache serveur de cinq minutes.
- Recherche des membres et publications visibles, en respectant les profils privés et les amitiés confirmées.
- Tendances calculées à partir des hashtags des publications visibles.
- Notifications pour les demandes d'amis reçues et les commentaires sur ses propres publications.
- Nouvelle feuille de style et nouveau script V4 ; cache PWA renouvelé.

### Limites V4

- Les articles sont des liens vers les médias d'origine ; GhostGram ne republie pas leur contenu.
- Les actualités dépendent de la disponibilité des flux RSS Google Actualités.
- Les tendances reflètent uniquement les publications GhostGram visibles par le visiteur, pas une mesure mondiale.
- Les notifications actuelles couvrent les demandes d'amis et les commentaires ; elles ne sont pas encore des notifications push.
- Les événements sont une rubrique de recherche d'articles, pas encore un calendrier d'événements vérifiés.



## Mise à jour V4.1

- Navigation mobile rendue persistante pendant le défilement et plus lisible.
- Les notifications sont automatiquement rechargées après la connexion.
- Les liens vers le profil et les communautés redirigent vers la connexion lorsqu'une session est nécessaire.
- Cache PWA renouvelé pour forcer le chargement des fichiers V4 actualisés.


## GhostGram V12 — Studio créateur

- Bibliothèque audio : ajout de fichiers WEBM, OGG ou M4A jusqu'à 30 Mo, avec confirmation obligatoire des droits d'utilisation avant publication dans le catalogue.
- Lecteur audio intégré et catalogue filtré selon les règles de confidentialité des comptes.
- Statistiques créateur : publications, commentaires reçus, stories actives, amis, vidéos et sons publiés. Les vues ne sont pas comptabilisées à ce stade.
- Appels audio/vidéo privés entre amis déjà présents dans V3. La diffusion publique en direct à plusieurs spectateurs nécessite encore un service de streaming dédié et n'est pas activée.
- Le projet contient une configuration Android/Capacitor ; la génération et la signature d'un APK restent une étape de compilation distincte.

- Messagerie privée texte entre amis confirmés, avec historique conservé sur le serveur.


## Messagerie GhostGram — intégrations temps réel

GhostGram peut utiliser trois services complémentaires :
- Socket.IO : transport temps réel pour les événements de conversation et la présence.
- Supabase : persistance serveur des messages privés dans la table `direct_messages`.
- Firebase Admin / FCM : envoi de notifications push Android lorsque le compte destinataire a enregistré un jeton FCM.

### Variables Render à configurer
- `SUPABASE_URL` : URL du projet Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` : clé service_role Supabase, uniquement côté serveur (ne jamais la mettre dans le navigateur).
- `FIREBASE_SERVICE_ACCOUNT_JSON` : contenu JSON du compte de service Firebase, à enregistrer comme secret Render.
- L'application Android doit être associée au même projet Firebase et recevoir le fichier `google-services.json` dans `android/app/`. Ne jamais committer ce fichier ni les clés privées.
- Pour les notifications web, une configuration FCM Web et une clé VAPID sont également nécessaires.

### Initialisation Supabase
Exécuter `supabase/migrations/20261214_direct_messages.sql` dans l'éditeur SQL Supabase. La table est protégée par RLS sans accès client direct : les lectures/écritures passent par le serveur GhostGram.

Sans identifiants Supabase, le serveur conserve son stockage local existant. Sans compte de service Firebase, les notifications push restent désactivées. Socket.IO nécessite le déploiement de la nouvelle version du serveur.


### Activer les notifications Firebase sur Android
1. Créer/choisir le projet Firebase et enregistrer l'application Android avec l'identifiant réel `com.saa.ghostgram` du fichier Capacitor.
2. Télécharger le fichier `google-services.json` et le placer dans `android/app/` (fichier secret/configuration à ne pas publier dans Git).
3. Dans Android Gradle, activer le plugin Google Services conformément à la documentation Capacitor Firebase Messaging, puis exécuter `npm install` et `npx cap sync android`.
4. Dans Render, renseigner `FIREBASE_SERVICE_ACCOUNT_JSON` avec le compte de service Firebase du même projet.
5. Construire et tester l'APK sur un appareil Android avec les notifications autorisées.

L'intégration Firebase est préparée côté serveur et le client tente d'enregistrer le jeton FCM lorsque le plugin natif est disponible. Les notifications ne partiront qu'après configuration des identifiants Firebase et installation du plugin dans l'application Android.


## Sécurité des comptes V12
- Alerte de sécurité en cas de connexion depuis un appareil/navigateur non reconnu (empreinte technique hachée, sans afficher l'adresse IP).
- Alerte après plusieurs mots de passe incorrects en peu de temps.
- Alertes consultables dans Studio GhostGram et envoyées en notification push si Firebase/FCM est configuré et qu'un autre appareil a enregistré un jeton.
- Bouton de fermeture des autres sessions actives (sessions actuellement conservées en mémoire du serveur).
- Les alertes ne prouvent pas qu'un compte est piraté : elles signalent une activité inhabituelle. Une alerte push nécessite les réglages Firebase décrits ci-dessus. L'alerte dans l'application est consultable après reconnexion.
- Important : les sessions étant actuellement stockées en mémoire et non persistées, leur gestion doit être migrée vers un stockage partagé avant un déploiement multi-instance.
