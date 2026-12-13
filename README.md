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


## GhostGram V3 — fonctionnalités sociales

- Fil vidéo vertical : l'onglet Découvrir conserve le flux de vidéos et son affichage défilant.
- Filtres visuels de prévisualisation pour photos et vidéos : vif, monochrome, chaud, froid et rêve.
- Messages privés V2 conservés, avec envoi de messages vocaux (audio enregistré dans le navigateur).
- Appels audio/vidéo entre amis confirmés via WebRTC et signalisation serveur. Les appels nécessitent HTTPS, un navigateur compatible et une connexion réseau autorisant WebRTC.
- Groupes publics et privés, adhésion aux groupes publics et conversations de groupe.
- Traduction de texte via un service compatible LibreTranslate configurable par variables d'environnement.
- Les médias audio acceptés sont stockés comme les autres médias, avec contrôle d'accès privé.

### Configuration traduction

Configurer dans Render :
- `TRANSLATE_URL` : URL de base d'un service compatible LibreTranslate.
- `TRANSLATE_API_KEY` : clé facultative selon le fournisseur.

Sans cette configuration, la fonction de traduction affiche un message explicite et ne prétend pas traduire.

### Limites V3

- Les filtres appliqués dans cette version sont des filtres d'aperçu CSS ; ils ne réencodent pas les fichiers originaux.
- Les appels utilisent un serveur STUN public pour la négociation WebRTC ; selon les réseaux, un service TURN peut être nécessaire pour établir tous les appels.
- Les groupes privés sont visibles uniquement par leurs membres, mais l'invitation et l'administration avancée des groupes restent à ajouter.
- Les vidéos verticales utilisent le flux vidéo existant ; l'interface de découverte propose un défilement vertical, sans algorithme de recommandation personnalisé.
