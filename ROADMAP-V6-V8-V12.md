# Feuille de route GhostGram V6 / V8 / V12

GhostGram reste une seule application et un seul dépôt. V6, V8 et V12 sont des étapes de produit, pas des moteurs logiciels distincts.

## État de départ constaté dans le dépôt
- La documentation décrit GhostGram V1 et les évolutions V3, V4 et V4.1.
- Le serveur Node.js contient déjà les comptes, profils privés, amis, publications, médias, stories, groupes, messages vocaux, appels WebRTC, albums et découverte.
- L'interface comprend déjà des vidéos verticales, filtres, traduction (si LibreTranslate est configuré), albums, carte de découverte, mode clair/sombre, actualités RSS, tendances, recherche et notifications dans l'application.
- Les limites et dépendances externes sont documentées : stockage persistant, configuration de traduction, serveur TURN pour certains appels et tests multi-appareils.
- Cette feuille de route ne signifie pas que chaque fonction est déjà validée en production.

## GhostGram V6 — performance et fiabilité
Objectif : rendre les fonctions existantes cohérentes, rapides, accessibles et robustes.
- Auditer les routes API, les autorisations et la confidentialité des médias.
- Vérifier les limites de taille, types MIME, validations et erreurs.
- Mesurer et améliorer les chargements du fil, des vidéos, des actualités et des notifications.
- Vérifier le cache PWA et le mode hors connexion sans mettre en cache les données privées.
- Ajouter des tests automatisés serveur et navigateur pour les parcours essentiels.
- Corriger les défauts constatés avant d'ajouter de nouvelles fonctions.
- Documenter les variables Render et les procédures de sauvegarde/restauration.

Critère de sortie : tests automatisés réussis, aucune régression des fonctions existantes et déploiement contrôlé vérifié.

## GhostGram V8 — expérience sociale complète
Objectif : compléter les usages sociaux et les rendre fiables sur mobile.
- Finaliser la messagerie privée en temps réel et les pièces jointes.
- Fiabiliser les appels audio/vidéo, avec configuration TURN lorsque nécessaire.
- Améliorer les communautés : adhésion, rôles, modération et signalements.
- Finaliser les filtres photo/vidéo et l'expérience de publication verticale.
- Ajouter des notifications push avec consentement.
- Rendre la traduction configurable et signaler clairement son indisponibilité.
- Ajouter blocage, signalement, contrôle des commentaires et outils de modération.
- Tester les flux Android, iPhone et navigateurs courants.

Critère de sortie : parcours sociaux testés entre plusieurs comptes et appareils, contrôles de confidentialité vérifiés.

## GhostGram V12 — édition mondiale
Objectif : préparer une plateforme plus complète et évolutive.
- Remplacer le stockage JSON local par une base de données gérée et durable.
- Utiliser un stockage objet privé pour les photos et vidéos, avec accès autorisé et liens temporaires.
- Mettre en place sauvegardes, restauration testée, journalisation et surveillance.
- Préparer internationalisation, langues, fuseaux horaires et accessibilité.
- Améliorer la recherche, la découverte et les outils de sécurité à grande échelle.
- Réaliser un audit de sécurité et des tests de charge avant toute montée en capacité.
- Publier une politique de confidentialité, des conditions d'utilisation et un processus de suppression/export des données.

Critère de sortie : architecture documentée, sauvegardes restaurables, audit et tests de charge satisfaisants.

## Règles de réalisation
1. Conserver les fonctions déjà présentes et éviter les réécritures inutiles.
2. Travailler sur une branche dédiée et proposer les changements par pull request.
3. Ne jamais intégrer de secrets dans GitHub.
4. Ne pas annoncer une fonction comme opérationnelle avant tests et vérification sur le site déployé.
5. Ne pas déployer de migration destructive ni modifier les données de production sans sauvegarde et validation.
