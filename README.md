# Allocation V3 · Portfolio 2026

Outil personnel de pilotage d'allocation d'actifs : saisie des montants par compte, comparaison avec les cibles, plan de rééquilibrage et simulation Monte Carlo.

Successeur de la V2 (https://teamfive38.ovh/AllocationV2/).

## Nouveautés par rapport à la V2

- **Démarrage pas à pas** : au premier lancement, importer une sauvegarde JSON (V2 ou V3) ou créer ses comptes (nom + type), saisir les montants, puis valider les cibles.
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

### Automatique (GitHub Actions)

Chaque push sur `main` lance [.github/workflows/deploy.yml](.github/workflows/deploy.yml) : GitHub compile le site puis envoie `dist/` par FTP sur l'hébergement. On peut aussi le lancer à la main depuis l'onglet **Actions** du dépôt (« Run workflow »).

À configurer une fois dans le dépôt GitHub, **Settings → Secrets and variables → Actions** :

| Type | Nom | Valeur |
|---|---|---|
| Secret | `FTP_SERVER` | serveur FTP OVH, ex. `ftp.clusterXXX.hosting.ovh.net` |
| Secret | `FTP_USERNAME` | identifiant FTP (espace client OVH, onglet « FTP - SSH ») |
| Secret | `FTP_PASSWORD` | mot de passe FTP |
| Variable (facultative) | `FTP_SERVER_DIR` | dossier distant, défaut `www/AllocationV3/` |
| Variable (facultative) | `FTP_PROTOCOL` | `ftps` par défaut, `ftp` si la connexion chiffrée échoue |

Pousser ce fichier de workflow demande un token GitHub avec les droits `repo` **et** `workflow`.

### Manuel

1. `npm run build`
2. Copier le contenu de `dist/` dans le dossier `AllocationV3/` de l'hébergement (FTP/SFTP).

## Structure

```
src/
  lib/constants.ts     classes d'actifs, types de comptes, proxies justETF, corrélations
  lib/montecarlo.ts    moteur de simulation (identique à la V2, même graine)
  lib/storage.ts       sauvegarde locale, import/export, migration V2
  hooks/usePortfolio.ts état et calculs dérivés
  components/          un composant par onglet, plus Onboarding.tsx (assistant de démarrage)
  styles.css           tokens OKLCH (clair/sombre) et mise en page
```

Simulation indicative, non contractuelle. Ne constitue pas un conseil en investissement.
