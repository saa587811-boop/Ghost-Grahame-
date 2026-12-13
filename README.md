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

## État

Version de présentation : **1.0.0**. Cette documentation décrit les fonctionnalités de l'interface actuelle ; elle ne constitue pas une certification de sécurité ni une confirmation de déploiement en production.


## GhostGram V2 — première étape

- Messagerie privée entre amis confirmés, avec conversations chargées à la demande.
- Option de suppression automatique des messages après 24 heures ou 7 jours, ou conservation sans expiration.
- Notifications internes lors de la réception d'un nouveau message.
- Blocage d'un membre et signalement avec motif.
- Vérification de l'origine des requêtes API qui modifient les données.
- Caméra intégrée déjà disponible dans l'interface : prise de photo et enregistrement vidéo depuis un navigateur compatible et sécurisé (HTTPS).
- Cache du service worker incrémenté pour forcer le chargement de la nouvelle interface.

**Limites de cette première version :** les notifications sont consultables dans l'application (pas encore des notifications push système). Les signalements sont enregistrés pour modération, mais aucun tableau de bord de modération n'est encore fourni. La suppression automatique est appliquée lors de la lecture des conversations.
