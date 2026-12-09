# Pipeline Blender → Three.js (TURBO 237)

Objectif : produire des modèles 3D (véhicules, décor, pistes) dans Blender, les exporter
en GLB et les intégrer dans le jeu, en pilotant Blender depuis Claude Code via un serveur MCP.

## Composants installés (2026-12-09, vérifiés)

| Outil | Version | Source | Rôle |
|---|---|---|---|
| Blender | 4.5.10 LTS | winget `BlenderFoundation.Blender.LTS.4.5` | modélisation + export GLB |
| uv / uvx | winget `astral-sh.uv` | — | lance le serveur MCP de façon isolée |
| mcp-for-blender | — | `uvx mcp-for-blender` (PyPI) | serveur MCP (anciennement `blender-mcp`) |
| add-on Blender | GPL-3.0 | `tools/blender-mcp/addon.py` (dépôt ahujasid/mcp-for-blender) | expose Blender au serveur MCP |

**Licence du connecteur : GPL-3.0.** Il est utilisé comme *outil externe* pour piloter Blender ;
il n'est ni modifié ni redistribué dans le jeu. Les modèles que nous produisons sont nos créations
et ne sont pas affectés par cette licence. Chemin de uvx (si absent du PATH d'un terminal) :
`C:\Users\USER\AppData\Local\Microsoft\WinGet\Packages\astral-sh.uv_Microsoft.Winget.Source_8wekyb3d8bbwe\uvx.exe`

## Mise en route (à faire par l'utilisateur — contrôle des exécutions MCP)

Dans Claude Code, préfixe chaque commande par `!` pour l'exécuter dans la session (la sortie
revient ici et je peux la vérifier) :

1. **Installer l'add-on dans Blender** :
   `! uvx mcp-for-blender install-addon`
2. **Enregistrer le serveur MCP auprès de Claude Code** :
   `! claude mcp add blender -- uvx mcp-for-blender`
3. **Dans Blender** : ouvrir le panneau latéral (touche `N`) → onglet **BlenderMCP** →
   bouton **Connect to MCP server**. (Blender doit rester ouvert pendant le travail.)

Si `uvx` n'est pas reconnu, remplace-le par le chemin absolu ci-dessus.

## Vérification de la connexion (test imposé par la mission)

Une fois l'étape 3 faite, un « worker » Claude Code headless pilote Blender :

```
claude -p --allowed-tools "mcp__blender__*" "Liste les objets de la scène active."
claude -p --allowed-tools "mcp__blender__*" "Crée un cube nommé TURBO237_MCP_TEST, confirme sa présence, puis supprime-le."
```

La connexion n'est déclarée opérationnelle que si le cube apparaît puis disparaît réellement.

## Conventions de modélisation (repère du jeu)

Le jeu utilise le repère : **+X = avant du véhicule, +Y = haut, +Z = côté (droite)**.
À l'export GLB (Blender est en Z-up, +Y-forward), cocher *+Y up* ; le chargeur du jeu
réoriente ensuite (voir `public/vehicles.js`, les voitures Kenney tournent de 90° autour de Y).

- **Échelle** : une voiture ≈ 26 unités de long, une personne ≈ 12 unités de haut.
- **Pivot** : au centre, au niveau du sol (y = 0 à la base des roues).
- **Matériaux** : peu de matériaux, couleurs franches ; le jeu convertit en couleurs par sommet
  (style low-poly partagé avec le décor). Éviter les textures lourdes.
- **Export** : GLB binaire, dans `public/models/` (modèles de jeu) ; fichiers `.blend` sources
  dans `assets-source/blender/`.

## Deux systèmes distincts pour les circuits

1. **Géométrie visuelle** (route, terrain, bâtiments) — modèle Blender / décor procédural.
2. **Données de gameplay** (trajectoire, largeur, checkpoints, surfaces) — `public/tracks.js`.
Les deux partagent le même repère de coordonnées. La logique de course ne dépend jamais
du seul modèle visuel.
