# Licences des ressources — TURBO 237

Toutes les ressources embarquées sont CC0 ou créées pour le projet, compatibles avec une
utilisation commerciale. Les outils externes (non redistribués dans le jeu) sont listés à part.

## Ressources embarquées dans le jeu (`public/`)

| Ressource | Auteur | Source | Licence | Attribution | Récupéré le |
|---|---|---|---|---|---|
| Car Kit (taxi, suv-luxury, race, truck, roue tracteur) → `public/models/*.glb` | Kenney | https://kenney.nl/assets/car-kit | CC0 1.0 | Aucune requise | 2026-12-08 |
| `public/models/Textures/colormap.png` | Kenney (Car Kit) | idem | CC0 1.0 | Aucune | 2026-12-08 |
| Modèles procéduraux (benskin, bus, buggy, décor, pistes) | Projet TURBO 237 | — | Propriété du projet | — | — |
| Textures « peintes » asphalte / latérite / herbe / sable (générées à l'exécution sur canvas, `public/gfx/kit.js`) — aucun fichier image externe | Projet TURBO 237 | — | Propriété du projet | — | 2026-12-10 |
| `public/models/gate.glb` (portique départ/arrivée) | Projet TURBO 237 (modélisé dans Blender via le pipeline MCP) | — | Propriété du projet | — | 2026-12-09 |
| `public/models/grandstand.glb` (tribune spectateurs) | Projet TURBO 237 (modélisé dans Blender via le pipeline MCP) | — | Propriété du projet | — | 2026-12-09 |
| Three.js r170 (`public/vendor/three.module.js`, GLTFLoader, BufferGeometryUtils) | three.js | https://threejs.org | MIT | Voir en-têtes | 2026-12-08 |

## Outils externes (NON redistribués dans le jeu)

| Outil | Source | Licence | Usage |
|---|---|---|---|
| mcp-for-blender (ex blender-mcp) + add-on | https://github.com/ahujasid/mcp-for-blender | GPL-3.0 | Piloter Blender pour **produire** des modèles. Outil de production, non inclus dans le jeu → la GPL n'affecte pas les modèles créés ni le code du jeu. Add-on dans `tools/blender-mcp/` (non versionné). |
| cloudflared | https://github.com/cloudflare/cloudflared | Apache-2.0 | Tunnel pour jouer à distance (`JOUER-EN-LIGNE.bat`). Téléchargé dans `tools/` (non versionné). |
| uv / uvx | https://github.com/astral-sh/uv | MIT/Apache-2.0 | Lance le serveur MCP. |

## Règle

N'embarquer dans `public/` que des ressources CC0, créées pour le projet, ou sous licence
autorisant explicitement l'usage commercial et la modification. Jamais de modèles extraits de
jeux commerciaux. Documenter chaque ajout ici.
