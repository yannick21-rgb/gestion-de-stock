# Plan — Application Gestion de Stock

## Besoins validés

| Sujet | Décision |
|-------|----------|
| **Fonctionnalités** | Gestion des produits, mouvements de stock, alertes stock bas |
| **Accès** | Connexion avec compte admin unique, login local protégé |
| **Données** | Persistance locale, architecture prête pour sync future |
| **Langue** | 100 % français |
| **Palette** | Vert (principal) + neutres + sémantiques vert/rouge/orange |

## 1. Architecture

### Dépendances
- **Navigation** : React Navigation (Stack + Tabs)
- **Stockage local** : AsyncStorage (données produits/mouvements)
- **Stockage sécurisé** : Expo SecureStore (identifiants admin)
- **Gestion d'état** : React Context

### Structure `src/`
```
src/
├── components/        # Composants UI réutilisables
├── screens/           # Écrans (Login, Produits, Fiche, Mouvements, Alertes)
├── services/          # Couche données isolée (store.js, auth.js)
├── theme/             # colors.js, spacing, styles partagés
└── utils/             # Helpers (formatage, validation)
```

### Design data / sync future
`services/store.js` expose une interface CRUD propre. Les écrans **ne connaissent que cette API**, pas le backend. La permutation vers un serveur distant se fera sans toucher aux écrans.

## 2. Modèle de données

**Produit** : `id, nom, reference, prix, stockMin, categorie, createdAt, stock` (stock = somme des `Mouvement`)

**Mouvement** : `id, produitId, type ('entree'|'sortie'), quantite, date, note`

**Règle** : stock d'un produit = entrées − sorties. **Alerte** quand `stock ≤ stockMin`.

**Comptes** : `admin` (identifiant + hash du mot de passe), protégé par SecureStore.

## 3. Écrans

1. **Login** — connexion admin (SecureStore).
2. **Tabs principal** :
   - **Produits** — liste `FlatList` + recherche texte + seuil minimal
   - **Fiche Produit** — vue + formulaire ajout/édition
   - **Mouvements** — saisie entrée/sortie + historique
   - **Alertes** — produits sous le stock minimum
3. **Paramètres** — écran de la stack (engrenage dans l'en-tête des onglets) : changement d'identifiant/mot de passe, déconnexion, réinitialisation des données, à propos.
4. **Navigation** : Stack (Login → Tabs principal → Paramètres).

## 4. Palette (`src/theme/colors.js`)

### Couleurs de base — Vert principal
| Rôle | Nom | Code |
|------|-----|------|
| Principale | `primary` | `#2E7D32` |
| Foncée | `primaryDark` | `#1B5E20` |
| Claire | `primaryLight` | `#4CAF50` |

### Neutres
| Rôle | Nom | Code |
|------|-----|------|
| Fond écran | `background` | `#F5F5F5` |
| Cartes/listes | `surface` | `#FFFFFF` |
| Texte principal | `text` | `#212121` |
| Texte secondaire | `textMuted` | `#757575` |
| Bordures | `border` | `#E0E0E0` |

### Sémantiques
| Rôle | Nom | Code |
|------|-----|------|
| Entrée de stock | `success` | `#2E7D32` |
| Sortie de stock | `danger` | `#D32F2F` |
| Alerte stock bas | `warning` | `#F57C00` |

## 5. Étapes d'implémentation

1. **Init projet** — `package.json`, `App.js`, dépendances (Expo, React Navigation, AsyncStorage, SecureStore).
2. **Thème** — `colors.js`, espacements, styles partagés.
3. **Services** — `store.js` (CRUD produits/mouvements), `auth.js` (login SecureStore).
4. **Navigation** — Stack + Tabs (Login → Produits, Fiche, Mouvements, Alertes).
5. **Écrans Produits** — liste + recherche + fiche (ajout/édition).
6. **Écran Mouvements** — saisie entrée/sortie + historique.
7. **Écran Alertes** — produits sous seuil.
8. **Écran Login** — connexion sécurisée.
9. **Vérification** — parcours complet : connexion → ajout produit → entrée/sortie → alerte.

## Conventions (rappel)
- Composants fonctionnels `const` + flèches ; exports nommés uniquement.
- Tokens/mots de passe via SecureStore (jamais AsyncStorage).
- Conventional Commits (`feat:` `fix:` etc.).
- Interface en français.
