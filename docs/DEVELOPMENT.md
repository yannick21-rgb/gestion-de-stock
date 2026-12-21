# Guide de Développement

Documentation complémentaire pour le développement de l'application **Gestion de Stock**.

## Décisions actées

| Sujet | Décision |
|-------|----------|
| Navigation | React Navigation (Stack + Tabs) |
| Gestion d'état | React Context |
| Persistance | AsyncStorage (produits/mouvements) |
| Compte admin | Login local protégé via SecureStore |
| Langue | Français |
| Palette | Vert principal + neutres + sémantiques (vert/rouge/orange) |

> Le détail complet (architecture, écrans, palette, étapes) est dans [`PLAN.md`](./PLAN.md).

## Règles

- Composants fonctionnels uniquement (`const` + flèche).
- Exports nommés uniquement.
- Tokens et secrets via stockage sécurisé (SecureStore, jamais AsyncStorage).
- `src/services/` isolé pour permettre la future synchronisation backend sans réécrire les écrans.
- Conventional Commits : `feat:` `fix:` `refactor:` `test:` `docs:` `chore:`.
