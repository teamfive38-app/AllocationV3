# Allocation V3 · Portfolio 2026

Outil personnel de pilotage d'allocation d'actifs : saisie des montants par compte, comparaison avec les cibles, plan de rééquilibrage et simulation Monte Carlo.

Successeur de la V2 (https://teamfive38.ovh/AllocationV2/).

## Nouveautés par rapport à la V2

- **Sauvegarde automatique** dans le navigateur (localStorage, clé `allocation-v3:state`). Les montants ne sont plus perdus au rechargement.
- **Refonte visuelle** : barres de composition réel / cible, graphe divergent dans le plan d'action, mode sombre automatique, affichage mobile.
- **Simulation recalculée à la volée** (plus de bouton « Relancer »), infobulle par année sur le graphique.
- **Import compatible V2** : un export `portfolio-2026-export.json` de la V2 s'importe directement.
- Suppression d'un compte annulable, réinitialisation protégée par confirmation.
- L'onglet actif est dans l'URL (`#portfolio`, `#simulation`…).

## Développement

```bash
npm install
npm run dev        # http://localhost:5173/AllocationV3/
npm run build      # génère dist/
```

## Déploiement OVH

Le site est construit pour être servi sous `/AllocationV3/` (voir `base` dans `vite.config.ts`).

1. `npm run build`
2. Copier le contenu de `dist/` dans le dossier `AllocationV3/` de l'hébergement (FTP/SFTP).

## Structure

```
src/
  lib/constants.ts     classes d'actifs, comptes par défaut, proxies justETF, corrélations
  lib/montecarlo.ts    moteur de simulation (identique à la V2, même graine)
  lib/storage.ts       sauvegarde locale, import/export, migration V2
  hooks/usePortfolio.ts état et calculs dérivés
  components/          un composant par onglet
  styles.css           tokens OKLCH (clair/sombre) et mise en page
```

Simulation indicative, non contractuelle. Ne constitue pas un conseil en investissement.
