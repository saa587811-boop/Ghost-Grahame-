# SB13 ÉDITION MONDIALE V12 — Programme fonctionnel et feuille de route

> Document de cadrage du projet. Les modules listés ci-dessous sont des objectifs de développement ; leur présence dans cette feuille de route ne signifie pas qu'ils sont déjà implémentés, connectés ou testés.

## Identité et règles du projet

- Nom : **SB13 ÉDITION MONDIALE** / **GhostGram**.
- Identité visuelle : rouge, noir et argent, avec le fantôme SB13.
- Conserver les fonctions sociales existantes et leur compatibilité mobile/PWA.
- Un compte SB13 unique doit, à terme, donner accès aux différents espaces.
- **Ne pas ajouter de messages éphémères** : cette fonction a été explicitement exclue.
- Ne jamais placer de secrets, mots de passe, clés privées ou clés serveur dans le dépôt ou le code client.

## Espaces et programmes demandés

### 1. Réseau social GhostGram
- Comptes, connexion, profils publics ou privés, avatars et QR de profil.
- Amis, demandes d'amis, communautés et groupes.
- Publications texte, photos et vidéos, fil d'actualité, commentaires et hashtags.
- Stories, albums privés, vidéos verticales/Reels et filtres créatifs.
- Notifications, recherche de membres et de publications, tendances.
- Messages vocaux et appels audio/vidéo.

### 2. Communication et sécurité
- SB13 Mail : interface de messagerie électronique et intégration à un fournisseur mail.
- Chiffrement des échanges et stockage sécurisé des secrets côté serveur ; gestion prudente des clés.
- CryptoVault : coffre chiffré pour les données/fichiers de l'utilisateur.
- Protection anti-spam pour messages et appels, signalement, blocage et listes de confiance.
- Analyse de numéros à partir de sources publiques et de signalements, avec indication de provenance et niveau de confiance.
- Ne pas prétendre identifier avec certitude le propriétaire d'un numéro, reconnaître le visage d'une personne à partir d'un numéro, ni effectuer une recherche biométrique mondiale. Pas de divulgation de données privées.

### 3. SB13 Restaurants
- Découverte de restaurants par pays, région, ville et proximité.
- Fiches établissements, menus, plats, desserts, prix, photos et informations pratiques.
- Réservation de tables et, selon partenaires disponibles, commande à emporter/livraison.
- Avis et notes avec modération et mécanismes anti-fraude.
- Espace restaurateur : profil professionnel, gestion des menus, horaires, réservations et commandes.
- Traduction des menus et recherche sur carte.

### 4. SB13 World Pâtisserie — France et monde
- Catalogue aussi complet que possible des gâteaux, pâtisseries et desserts de France métropolitaine, Corse et territoires ultramarins, puis des pays du monde.
- Classement par pays, région, origine, type de dessert, ingrédient, saison et difficulté.
- Spécialités régionales françaises, desserts traditionnels, recettes familiales, anciennes et contemporaines.
- Recettes attribuées et sourcées de chefs et pâtissiers ; ne pas présenter une recette comme celle d'un chef sans source fiable ni reproduire des contenus protégés sans autorisation.
- Chaque fiche : photo, ingrédients, quantités, portions, étapes, temps, températures, matériel, difficulté, allergènes, conservation, variantes et source.
- Vidéos de démonstration autorisées ou intégrées depuis leurs sources.
- Calculateur de portions, conversions d'unités, minuteurs, liste de courses et coût de revient indicatif.
- Carnet de recettes, favoris, planification et fiches imprimables.
- Assistant IA pour rechercher une recette par ingrédients, adapter les quantités et expliquer les techniques ; les résultats générés doivent être clairement signalés et vérifiés.
- Formation du niveau débutant au niveau professionnel, exercices et quiz ; ne pas promettre de diplôme officiel sans organisme habilité.

### 5. Autres espaces envisagés
- Assistant IA et traduction multilingue.
- Actualités internationales avec liens vers les médias sources.
- Marketplace pour petites annonces et commerces, avec protections contre fraude.
- Jeux et divertissements.
- Carte mondiale et découverte géographique, avec géolocalisation uniquement après autorisation.
- Stockage personnel sécurisé.
- Portefeuille numérique uniquement après choix d'un prestataire réglementé et vérification des obligations légales.
- Espace d'information sur les innovations et matériaux, dont le graphène ; le graphène est un sujet de contenu/recherche, pas une fonction logicielle magique.

## Exigences transversales
- Interface mobile accessible, responsive, et navigation cohérente.
- Authentification robuste, mots de passe hachés, cookies sécurisés, HTTPS, limitation de débit et protections CSRF.
- Autorisations vérifiées côté serveur pour chaque donnée privée.
- Chiffrement en transit et au repos, sauvegardes, journalisation prudente et procédure de récupération.
- Consentement explicite pour caméra, microphone, contacts et localisation.
- Respect du RGPD : minimisation, finalités claires, export et suppression des données, durées de conservation.
- Modération, signalement, blocage, prévention des abus et protection des mineurs selon les fonctionnalités.
- Tests automatisés, tests multi-appareils, audit sécurité et vérification de chaque intégration avant annonce de disponibilité.

## Phasage conseillé

1. Stabiliser et tester les fonctions sociales déjà présentes.
2. Finaliser les comptes, profils, permissions, notifications et stockage persistant.
3. Sécuriser et tester vocaux/appels, puis anti-spam.
4. Construire SB13 Restaurants et l'espace restaurateur.
5. Construire le catalogue World Pâtisserie et ses outils de recettes.
6. Ajouter mail et CryptoVault via des services adaptés et audités.
7. Ajouter les autres espaces progressivement, avec tests, conformité et partenaires nécessaires.

## État
Ce document rassemble les demandes et fixe une feuille de route. Il ne constitue pas une preuve d'implémentation, de déploiement, de disponibilité des fournisseurs, de réservation, de certification ou de test sur téléphone.
