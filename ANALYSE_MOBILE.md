# Analyse de l'application « Gestion de Stock » contre les standards mobiles

## Vue d'ensemble

L'application est un gestionnaire de stock pour un boutiquier (vente de PC, etc.).  
Stack : Expo / React Native (Expo 57) / TypeScript.  
3 écrans principaux : Dashboard, Stock, Movements, plus Recap, Orders, Settings.

Les tests unitaires sont en place et passent : 51/51 (helpers 22, store-computed 20, store-async 9).

---

## ✅ Ce qui est bien

1. **Extraction des fonctions pures**  
   `store-computed.js` sépare la logique de calcul (stock, récap, alertes) de la couche AsyncStorage.  
   → les fonctions sont testables sans mock réseau.

2. **Tests unitaires**  
   3 fichiers de tests couvrent :
   - `utils/helpers.js` (validation, formatage)
   - `services/store-computed.js` (calculs)
   - `services/store.js` (couches async avec mock AsyncStorage)

3. **Composant `Button` riche**  
   Variants (primary, danger, outline, ghost), tailles, loading, disabled, icon, accessibilité.

4. **Navigation**  
   React Navigation (stack + tabs) avec `useFocusEffect` pour charger les données uniquement quand l'écran est visible.

5. **Mode sombre**  
   `colors.js` fournit des thèmes light/dark.

6. **Timbre de sécurité**  
   Clés API non committées, pas de secrets dans le code.

---

## ❌ Problèmes identifiés et corrections recommandées

### 1. `gap` non supporté natifement dans React Native

**Fichier** : plusieurs `StyleSheet.create()` dans screens et composants utilisent `gap: spacing.md`.

**Exemple** :
```js
content: { padding: spacing.md, gap: spacing.md },
tabs: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
```

**Problème** : `gap` est une propriété CSS, non supportée nativement par React Native (sauf pour les `Web` fragments). Cela peut casser le rendu.

**Correction** : remplacer `gap` par des `margin` ou `justifyContent`/`alignItems` :
```js
content: { padding: spacing.md },
row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingVertical: spacing.md },
tabs: { flexDirection: 'row', marginBottom: spacing.md },
```

---

### 2. `accessibilityHint` répétitif dans `Button.js`

**Fichier** : `src/components/Button.js`, ligne ~48.

**Code actuel** :
```js
accessibilityHint={isOutline ? `Outline ${title}` : `${title} button`}
```

**Problème** : l'indicatif est générique et redondant (« Ajouter un produit button »). Pour un bouton, VoiceOver/PC dit déjà « bouton ».

**Correction** : fournir un hint contextuel ou le supprimer :
```js
// Option A : supprimer (le rôle "button" est suffisant)
accessibilityHint={null}
// Option B : hint contextuel
accessibilityHint={`Ouvre la page de ${title}`}
```

---

### 3. `getDashboardStats` mélange AsyncStorage et calcul pure

**Fichier** : `src/services/store.js`.

**Problème** : la fonction fait des `await` sur `getStockForAllProducts()` et `getMovements()`, ce qui n'est pas cohérent avec les autres fonctions pures extraites dans `store-computed.js`.

**Correction** :
```js
// Dans store.js
export const getDashboardStats = async () => {
  const products = await getProducts();
  const movements = await getMovements();
  return getDashboardStatsPure(products, movements); // schéma pur
};
```
OU si `store-computed.js` exporte déjà une version pure, l'importer directement.

---

### 4. `statusBar` fixe dans `App.js`

**Fichier** : `App.js`, ligne 19.

**Code actuel** :
```js
<StatusBar style="dark" />
```

**Problème** : le style est fixe, indépendant du thème (clair/sombre).

**Correction** : utiliser `useColorScheme` :
```js
import { useColorScheme } from 'react-native';

export const AppShell = () => {
  const scheme = useColorScheme();
  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
};
```

---

### 5. `BadgedView` absent — badges non accessibles via ARIA

Les badges (nombre de commandes, alertes) dans les tabs ne sont pas lisibles par un lecteur d'écran si `accessibilityLabel` n'est pas défini.

**Correction** : ajouter `accessibilityLabel` au composant tab :
```js
accessibilityLabel={`${label} ${badge > 0 ? `, ${badge} éléments` : ''}`}
```

---

### 6. `FlatList` sans `contentContainerStyle` flex

**Fichier** : `RecapScreen.js`, `ProductsScreen.js`, `MovementsScreen.js`.

**Problème** : `FlatList` dans une `View` qui n'est pas `flex: 1` ne fait pas automatiquement défiler le contenu si l'écran est très long.

**Correction** : 
```js
<FlatList
  data={recap.details}
  contentContainerStyle={[styles.list, { flexGrow: 1 }]}
  style={styles.list}
/>
```
OU s'assurer que le parent a `flex: 1`.

---

### 7. Pas de `try/catch` autour d'AsyncStorage

**Fichier** : `store.js`, `settings.js`, `notify.js`.

**Problème** : si l'AsyncStorage échoue (stock retiré, permission refusée, etc.), l'erreur remonte et peut crash la couche supérieure de l'app.

**Correction** : encadrer les opérations critiques :
```js
export const getProducts = async () => {
  try {
    if (productsCache) return productsCache;
    const data = await AsyncStorageModule.getItem(PRODUCTS_KEY);
    productsCache = data ? JSON.parse(data) : [];
    return productsCache;
  } catch (e) {
    console.error('getProducts failed:', e);
    return productsCache || [];
  }
};
```

---

### 8. `button` icon alignment

**Fichier** : `Button.js`, ligne 66.

**Code actuel** :
```js
{icon ? <Text style={[styles.text, ...]}>{icon} </Text> : null}
```

**Problème** : l'icône est un texte, aligné en début de ligne. L'alignement vertical est incertain avec `paddingVertical`/`fontSize`.

**Correction** : utiliser un `View` avec `alignItems: 'center'` pour la rangée icon+text :
```js
<View style={[styles.content, { alignItems: 'center' }]}>
  {icon ? <Text style={styles.icon}>{icon}</Text> : null}
  <Text style={[styles.text, ...]}>{title}</Text>
</View>
```

---

### 9. Mots-clés de la navigation non traduits

**Fichier** : `AppNavigator.js`, `TAB_META`.

**Code actuel** :
```js
const TAB_META = {
  Accueil: { icon: 'home', label: 'Accueil' },
  Stock: { icon: 'box', label: 'Stock' },
};
```

**Problème** : les labels sont en français, cohérents avec l'UI, mais la variante `Accueil` (sans accent) est trompeuse vs `Accueil`.

**Correction** : uniformiser la ponctuation et l'orthographe.

---

### 10. Aucun `powerSave` / `unstable_cache` pour le JSON cache

**Fichier** : `store.js`, `settings.js`.

**Problème** : les `getItem`/`setItem` sont des opérations asynchrones concernant le stock. Si l'écran est très chargé, on peut quand même dupliquer des appels.

**Correction** : utiliser `react-native-quick-sqlite` ou `expo-file-system` pour un cache persistant dédié au JSON, ou laisser React Query/SWR pour gérer les états de chargement.

---

## 📋 Récapitulatif des actions à faire

| # | Problème | Fichier | Correction |
|---|----------|---------|------------|
| 1 | `gap` non supporté dans RN | screens, components | Remplacer `gap` par margin/justifyContent |
| 2 | `accessibilityHint` redondant | `Button.js` | Supprimer ou alerter |
| 3 | `getDashboardStats` mélange sync/async | `store.js` | Nettoyer la logique |
| 4 | `statusBar` fixe | `App.js` | `useColorScheme` |
| 5 | Badges non accessibles | `AppNavigator.js` | `accessibilityLabel` |
| 6 | `FlatList` sans flex | screens | `flex: 1` |
| 7 | Pas de `try/catch` AsyncStorage | `store.js`, `settings.js` | Ajouter try/catch |
| 8 | Alignement icon dans `Button` | `Button.js` | Wrapper `View` |
| 9 | Labels de navigation | `AppNavigator.js` | Uniformiser |
| 10 | Pas de `powerSave` | `store.js` | Cache alternative |

---

## Statut actuel

✅ **51 tests unitaires passants**  
✅ `store-computed.js` extrait dans une couche pure testable  
✅ `Button.js` riche et configrable  
✅ Navigation React Navigation avec `useFocusEffect`

⚡ **À corriger avant la v1** : les 10 points listés ci-dessus, en particulier **#1 (gap)** et **#7 (try/catch AsyncStorage)** qui affectent la robustesse de l'application.