# Cahier des Charges — Application Gestion de Stock

## 1. Présentation du projet

### 1.1 Contexte
Application mobile de **gestion de stock et d'inventaire** destinée à un usage professionnel sur un poste unique (monoposte). L'application permet de gérer les produits, enregistrer les mouvements de stock (entrées/sorties) et alerter lorsque le stock devient trop bas.

### 1.2 Objectifs
- Centraliser la gestion des produits et de leurs quantités.
- Suivre l'ensemble des mouvements de stock avec historique.
- Garantir la disponibilité des produits en signalant les stocks bas.
- Sécuriser l'accès à l'application (compte administrateur unique).

### 1.3 Acteurs
| Acteur | Rôle |
|--------|------|
| **Administrateur** | Unique utilisateur : gère les produits, les mouvements, consulte les alertes. |

## 2. Fonctionnalités

### 2.1 Fonctionnalités fonctionnelles (FR)
| ID | Description |
|----|-------------|
| **FR-01** | Authentification de l'administrateur (login + mot de passe). |
| **FR-02** | Création, modification et suppression d'un produit. |
| **FR-03** | Consultation de la liste des produits avec recherche texte. |
| **FR-04** | Consultation de la fiche détaillée d'un produit. |
| **FR-05** | Enregistrement d'un mouvement de stock (entrée ou sortie). |
| **FR-06** | Consultation de l'historique des mouvements par produit. |
| **FR-07** | Affichage des alertes de stock bas (stock ≤ seuil minimum). |
| **FR-08** | Définition d'un seuil de stock minimum par produit. |

### 2.2 Fonctionnalités d'interface (UI)
- Interface **100 % en français**.
- Navigation par onglets : Produits, Mouvements, Alertes.
- Design avec le **vert comme couleur principale**.

### 2.3 Hors périmètre (version initiale)
- Multi-utilisateurs / rôles multiples.
- Synchronisation en temps réel avec un backend (prévue en architecture, pas en V1).
- Scan de code-barres.
- Rapports et statistiques avancés.
- Gestion des fournisseurs et des commandes.

## 3. Règles de gestion

| ID | Description |
|----|-------------|
| **RG-01** | Un produit possède : `id, nom, reference, prix, stockMin, categorie, createdAt`. |
| **RG-02** | Le **stock d'un produit = somme des entrées − somme des sorties** (calculé à partir des mouvements). |
| **RG-03** | Un mouvement est de type `entree` ou `sortie` et possède : `id, produitId, type, quantite, date, note`. |
| **RG-04** | **Alerte stock bas** activée lorsque `stock ≤ stockMin`. Un produit ne peut pas être supprimé s'il possède des mouvements. |
| **RG-05** | L'accès est protégé par un **compte admin unique** vérifié localement (stockage sécurisé des identifiants). |

## 4. Besoins non fonctionnels

| Besoin | Exigence |
|--------|----------|
| **Sécurité** | Mots de passe et identifiants stockés via **SecureStore** (jamais AsyncStorage). |
| **Performance** | Consultation et saisie réactives ; listes via `FlatList`. |
| **Fiabilité** | Persistance locale des données (AsyncStorage). |
| **Évolutivité** | Couche d'accès aux données isolée (`src/services/`) pour permettre une **synchronisation future** sans réécrire les écrans. |
| **Compatibilité** | React Native / Expo, style via `StyleSheet.create`. |

## 5. Environnement technique

| Domaine | Choix |
|---------|-------|
| Framework | React Native (Expo) |
| Langage | JavaScript |
| Navigation | React Navigation (Stack + Tabs) |
| Gestion d'état | React Context |
| Stockage | AsyncStorage (données) |
| Stockage sécurisé | Expo SecureStore (compte admin) |

**Matériel cible** : appareil mobile (iOS/Android). Interface adaptée et responsive.

## 6. Écrans

| Écran | Contenu |
|-------|---------|
| **Login** | Saisie identifiant + mot de passe, vérification sécurisée. |
| **Produits** | Liste (`FlatList`), recherche texte, indication du stock. |
| **Fiche Produit** | Détails + formulaire d'ajout/édition. |
| **Mouvements** | Saisie d'une entrée/sortie + historique. |
| **Alertes** | Liste des produits sous le seuil minimum. |

## 7. Architecture applicative

```
src/
├── components/   # Composants UI réutilisables
├── screens/      # Écrans (Login, Produits, Fiche, Mouvements, Alertes)
├── services/     # Couche données isolée (store.js, auth.js) — prête pour sync future
├── theme/        # Palette (colors.js), espacements
└── utils/        # Helpers (formatage, validation)
```

### 7.1 Mécanisme de synchronisation future (prévu)
Les écrans ne connaissent que l'interface d'accès aux données (`store.js`). Une migration vers un backend distant consistera à remplacer cette unique couche, sans modification des écrans.

## 8. Livrables

- Code source de l'application (React Native/Expo).
- Documentation : `README.md`, `docs/DEVELOPMENT.md`, `docs/PLAN.md`.
- Structure de données locale (produits, mouvements) documentée.

## 9. Validation / Recette

### 9.1 Critères de validation
- Créer un produit avec un seuil minimum.
- Enregistrer une entrée puis une sortie de stock.
- Constater que le stock mis à jour correspond (entrées − sorties).
- Faire descendre le stock sous le seuil et vérifier l'apparition de l'alerte.
- Vérifier que seul le compte admin accède à l'application (login sécurisé).

### 9.2 Cas de test principaux
| ID | Scénario | Résultat attendu |
|----|----------|------------------|
| **CT-01** | Connexion avec identifiants corrects | Accès à l'application |
| **CT-02** | Connexion avec identifiants erronés | Refus, message d'erreur |
| **CT-03** | Ajout d'un produit | Produit visible dans la liste |
| **CT-04** | Saisie d'une entrée de stock | Quantité ajoutée au stock |
| **CT-05** | Saisie d'une sortie de stock | Quantité déduite du stock |
| **CT-06** | Stock <= seuil minimum | Produit listé dans les alertes |
| **CT-07** | Recherche texte | Filtrage correct de la liste |
| **CT-08** | Modification d'un produit | Mise à jour appliquée |
