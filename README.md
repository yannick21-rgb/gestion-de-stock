# Gestion de Stock

Application mobile de gestion de stock et d'inventaire, développée avec **React Native** et **Expo**.

## Stack Technique

| Domaine | Technologie |
|---------|-------------|
| Framework | React Native (Expo) |
| Langage | JavaScript |
| Styling | `StyleSheet.create` |
| Listes | `FlatList` (intégré) |
| Images | `Image` (intégré) |
| Navigation | React Navigation (Stack + Tabs) |
| Gestion d'état | React Context |
| Stockage | AsyncStorage (produits/mouvements) |
| Stockage sécurisé | Expo SecureStore (compte admin) |

## Structure du Projet

```
gestion de stock/
├── src/
│   ├── components/    # Composants UI réutilisables
│   ├── screens/       # Écrans (Login, Produits, Mouvements, Alertes)
│   ├── services/      # Couche données isolée (store.js, auth.js)
│   ├── utils/         # Fonctions utilitaires
│   └── theme/         # Palette (colors.js), espacements, styles globaux
├── docs/              # Documentation (DEVELOPMENT.md, PLAN.md)
├── App.js             # Point d'entrée de l'application
└── README.md
```

## Conventions de Code

- **Composants** : composants fonctionnels uniquement avec `const` + fonctions fléchées
- **Exports** : exports nommés uniquement (pas d'export par défaut)
- **Sécurité** : utiliser un stockage sécurisé pour les tokens (éviter AsyncStorage pour les données sensibles)
- **Commits** : Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`)

## Commandes

```bash
# Installer les dépendances
npm install

# Lancer l'application
npx expo start
```

## Responsabilités des Répertoires

### `src/components/`
Composants UI réutilisables : boutons, champs de saisie, cartes produit, modales, etc.

### `src/screens/`
Écrans complets de l'application : Login, liste des produits, fiche produit, mouvements, alertes stock bas.

### `src/services/`
Couche d'accès aux données, isolée pour permettre une future synchronisation :
- `store.js` : CRUD produits/mouvements (interface propre, permutable vers un backend).
- `auth.js` : vérification du compte admin (SecureStore).

### `src/utils/`
Fonctions auxiliaires pures : formatage, validation, calculs d'inventaire.

### `src/theme/`
Constantes de style globales : palette de couleurs (`colors.js`), espacements, typographie.
