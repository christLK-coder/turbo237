# TURBO 237 — Feuille de route vers la version finale

> **Cible : la qualité et le FUN de Beach Buggy Racing**, avec notre touche d'originalité
> (le multijoueur entre amis, en réseau local **et** à distance) et une identité camerounaise.
> Ce document est le plan maître, ordonné. Chaque phase se fait sur le **circuit pilote
> (Mvog-Ada Speedway) d'abord**, on valide avec l'utilisateur, **puis** on généralise.

---

## 0. Garde-fous NON négociables (à relire avant chaque phase)

- **Style = Beach Buggy Racing**, pas Need for Speed : arcade **stylisé, coloré, lisible, fun**.
  Jamais de photoréalisme. Textures stylisées « peintes », pas réalistes.
- **Originalité 237** : multijoueur ultra simple à rejoindre — LAN (même Wi-Fi) **et** à distance
  (internet, sans config). C'est le cœur du projet, à ne jamais casser.
- **Identité camerounaise** sans folklore lourd : taxis jaunes, benskin, quartiers, marchés,
  végétation tropicale, enseignes locales.
- **Couleurs** : identité **noir + jaune TURBO 237**. **PAS** de tricolore drapeau vert/rouge/jaune
  (préférence explicite de l'utilisateur). La foule des tribunes reste multicolore (voulu).
- **Confort** : caméra **calme** (l'utilisateur est sensible au motion sickness — pas de vibrations
  excessives, FOV doux), son **posé** façon BBR (rond, pas agressif).
- **Technique** : navigateur, Three.js r170 (embarqué), Node + ws. Modèles **GLB Blender**
  (CC0 ou maison) + **vraies textures**. **Tout doit rester jouable hors-ligne/local.**
- **Méthode** : qualité avant quantité. Circuit pilote → validation → généralisation.
  Commits réguliers (dépôt github.com/christLK-coder/turbo237). Ne jamais casser physique/réseau
  sans raison ; tester (syntaxe + rendu navigateur headless) avant de committer.
- **Pipeline Blender** : worker `claude -p '<instr>' --allowed-tools "mcp__blender__*" --model <fable>`
  (Blender doit être ouvert et connecté). Voir `docs/BLENDER_PIPELINE.md`.

---

## 1. État actuel — DÉJÀ FAIT ✅

- Jeu de base : multijoueur LAN (ws), physique arcade 2D, drift / turbo / coup de bélier /
  aspiration, objets poussables, tours, classement, championnat, clavier + tactile.
- Sensations : caméra de poursuite dynamique (adoucie), recul/FOV liés à la vitesse, lignes de
  vitesse, traces de pneus, vignette, secousses/flash d'impact.
- Son : moteur à rapports, vent, drift, impacts, turbo — ton posé façon BBR.
- Véhicules : 5 modèles **Kenney CC0** (taxi, 4x4, GT, pick-up, monster truck) teintés couleur
  joueur + 3 procéduraux détaillés (benskin, bus, buggy).
- Power-ups : caisses cadeaux (ramassage corrigé, barrent la piste), **bananes** (piège),
  **mangue-fusée** (projectile à tête chercheuse **avec ciblage d'adversaire** : auto + touche T /
  bouton CIBLE + réticule + alerte à la victime), **délestage** (ralentit tous les adversaires),
  **nitro**. Autorité serveur sur les objets.
- **Pipeline Blender ↔ Claude Code opérationnel et vérifié** (mcp-for-blender). Assets produits :
  **portique gate.glb** + **tribunes grandstand.glb** (posés au départ, recolorés noir+jaune).
- **Relief** : chaque circuit a un profil d'altitude ; piste, terrain, décor, voitures et caméra
  suivent les vallons (montées/descentes). Visuel + caméra (pas encore de saut physique).
- Jeu à distance : `JOUER-EN-LIGNE.bat` (tunnel Cloudflare, sans ouvrir de port).

---

## 2. PLAN ORDONNÉ — ce que Fable 5 exécute, dans l'ordre

### Phase A — Vraies textures & matériaux (look BBR) 🟡 FAIT SUR LE CIRCUIT PILOTE — en attente de validation
**Objectif** : passer des aplats/textures procédurales simples à un rendu « peint » riche et chaleureux.
- Textures stylisées haute qualité pour **asphalte, terre/latérite, herbe, sable** (soit procédurales
  nettement améliorées, soit images CC0 embarquées — Poly Haven/ambientCG, licences à documenter).
- Matériaux cohérents (mat/brillant) et **meilleur éclairage** (soleil + ambiance, ombres douces,
  légère saturation chaude façon fin d'après-midi tropicale).
- Appliquer d'abord sur le **circuit pilote**, comparer avant/après en rendu, valider.
**Validation** : rendu navigateur ; le sol/route ne sont plus « plats », l'ensemble est chaud et lisible.
**État (2026-12-10)** : textures peintes procédurales (asphalte, latérite, herbe, sable), lumière dorée de fin
d'après-midi + tone mapping « Neutral », bacs à sable aux virages, terrain affiné (l'herbe ne déborde plus sur
la piste), carrosseries légèrement brillantes. Captures avant/après : `docs/captures/phase-a/`
(outil : `scripts/capture.js`). Les textures sont partagées par tous les circuits ; la lumière dorée et le
sable ne concernent que Mvog-Ada → à généraliser **après validation**.

### Phase A-bis — Confort & corrections (retour de test du 2026-12-11) ⏳ PROCHAIN
**Objectif** : traiter les critiques de l'utilisateur AVANT d'ajouter quoi que ce soit.
1. **Confort visuel (« la piste bouge », mal aux yeux)** — consulter d'abord les recommandations publiques
   (accessibilité jeux / cinétose : horizon stable, pas de variation de FOV, caméra amortie, options de réduction
   de mouvement), puis : caméra qui ne tangue plus sur le relief (hauteur et visée lissées, hauteur de piste
   interpolée au lieu d'être en marches), FOV fixe par défaut, relief adouci (moins de vallons, plus longs),
   suppression des effets de bord d'écran, et un réglage « Confort » dans le menu.
2. **Son** — moteur beaucoup plus bas et rond (retirer la composante en dents de scie, filtre plus fermé),
   volume général réduit, **curseur de volume + bouton muet**.
3. **Caisses cadeaux** — hauteur corrigée (fait le 2026-12-11) ; vérifier le ramassage en jeu réel sur tout le tour.
4. **Relief vraiment perceptible** — aujourd'hui seul le ruban de piste ondule ; il faut des talus, collines
   proches et dévers visibles depuis la voiture, sans gêner le point 1.
5. **Vraies textures téléchargées (CC0)** — embarquer des textures Poly Haven / ambientCG stylisées (sol, murs,
   tôle, bois) au lieu du tout-procédural ; licences dans ASSET_LICENSES.md.
**Validation** : l'utilisateur joue 3 tours sans gêne visuelle ni sonore.
**État (2026-12-11)** : points 1, 2, 3 (hauteur) et 5 faits ; 6 premiers modèles Blender de décor intégrés
(`public/gfx/decor.js`). Restent : point 4 (talus/collines proches), vérification du ramassage des caisses,
immeubles et véhicules garés encore procéduraux. Captures : `docs/captures/phase-a-bis/`. En attente du retour de test.
**Suite (2026-12-11)** : lot 2 Blender intégré (13 modèles au total), talus et collines proches faits (point 4),
ramassage des caisses vérifié par test automatique (32/32, `scripts/test-caisses.js`) + message quand un objet est
déjà en stock, décor rapproché (marge hors-piste réduite de 100 à 60 unités — seul changement de physique).
Lot 3 Blender intégré : 24 modèles au total ; ne restent procéduraux que barrières, pneus, rochers, buissons, touffes.

### Phase B — Circuit pilote « vitrine » complet 🟡 FAIT — en attente de validation
**Objectif** : amener Mvog-Ada à un niveau fini de référence (le mètre-étalon des autres circuits).
- Relief réglé au bon dosage (vallons marqués mais agréables) ; ajouter **1-2 tremplins** →
  implique un **saut physique** (vitesse verticale + gravité + état « en l'air »), synchronisé réseau.
- **Priorité** : le décor actuel est jugé trop « formes géométriques » et pas assez varié. Décor camerounais en **GLB Blender texturés** aux abords (boutiques à enseignes, étals de marché,
  call-box, station, taxis/benskin garés) remplaçant les blocs procéduraux aux points clés.
- Sections visuellement distinctes le long du tour (stade → quartier → marché → verdure).
**Validation** : un tour complet « donne envie de jouer », relief + décor + textures cohérents.
**État (2026-12-11)** : décor Blender (24 modèles) et relief faits en phase A-bis. Ajoutés : **2 tremplins** sur Mvog-Ada
(`ramps` dans `tracks.js`) avec **saut physique** (hauteur, gravité, état en l'air : ni moteur ni frein, direction réduite,
on survole voitures et objets, bonus de jauge à l'atterrissage). Synchronisation réseau sans nouveau message : chaque
client rejoue le saut des autres à partir de leur position/vitesse. Test : `scripts/test-saut.js`. Reste à valider en
jeu réel à plusieurs, et à doser (hauteur, emplacement) selon le retour de l'utilisateur.

### Phase C — Véhicules premium 🟡 MODÈLES INTÉGRÉS — en attente de validation
**Objectif** : chaque véhicule stylisé, détaillé, avec personnalité (silhouette, jantes, vitres,
phares/feux, pare-chocs), texturé façon BBR.
- Améliorer/retexturer les 8 véhicules (Blender GLB), garder stats et équilibrage existants.
- Détails animés simples (roues, suspension, inclinaison en virage).
**Validation** : les 8 véhicules reconnaissables et « premium » dans le garage et en course.
**État (2026-12-11)** : 8 véhicules modélisés dans Blender (`public/models/vehicles/<id>.glb`, roues séparées,
matériau `paint` = couleur du joueur), chargés par `bakePremium` dans `vehicles.js` ; les anciens modèles restent en
secours si un fichier manque. Stats et rayons de collision inchangés. Planche de contrôle : `scripts/planche-vehicules.js`.
Reste : suspension/inclinaison animées, détail des jantes, validation utilisateur.

### Phase D — Pilotes / personnages 🟡 FAIT — en attente de validation
**Objectif** : donner un visage au jeu, comme les personnages de BBR.
- Avatars de pilotes stylisés (bustes/figures) à choisir, avec une pincée d'identité camerounaise
  et d'humour. Affichés au garage, en vignette HUD et sur les véhicules ouverts (benskin, buggy).
**Validation** : sélection de pilote fonctionnelle, lisible, fun.
**État (2026-12-11)** : 8 pilotes (`public/pilots.js`), choix à l'accueil et au salon, synchronisé par le serveur (`pilot`),
vignette HUD, portraits dans le salon et les résultats. Cosmétique uniquement. Modèles Blender livrés (`public/models/pilots/`) : portraits rendus depuis la 3D, tête du pilote choisie sur benskin et buggy
(nœud `pilot_head`). Planche de contrôle : `scripts/planche-pilotes.js`.

### Phase E — Son & musique 🟡 FAIT — en attente de validation à l'oreille
**Objectif** : ambiance sonore complète et agréable.
- Musique de menu et de course (boucle entraînante, libre de droits ou générée), réglage du volume.
- Sons d'objets, de foule, d'ambiance ; moteurs par catégorie de véhicule.
**Validation** : son posé, non fatigant, qui renforce le fun sans gêner.
**État (2026-12-11)** : musique synthétisée dans le navigateur (`public/music.js`, compositions du projet, aucun fichier audio) :
menu (ré majeur, 88 bpm) et course (la majeur, 120 bpm), curseur « Musique » séparé. Moteur par véhicule (`ENGINES`), rumeur de
foule près de la ligne, acclamation à chaque tour, souffle au décollage d'un saut. Niveaux mesurés par rendu hors ligne
(`scripts/test-musique.js`) : ≈ −37 dBFS moyen / −18 dBFS crête aux réglages par défaut, −6 dBFS crête tout à fond.
**Non vérifié à l'oreille** : la qualité musicale et le dosage restent à valider par l'utilisateur.

### Phase F — Variété & longueur des circuits (généralisation) 🟡 EN PARTIE — 6 circuits, pas encore de ponts/tunnels/raccourcis
**Objectif** : des circuits longs, variés, au bon rythme — pas juste longs.
- Généraliser textures + relief + décor GLB aux autres circuits (Ovale du Mfoundi, Serpent du
  Mont Fébé) avec **identités distinctes** (ville rapide ; montagne à épingles/vues).
- Ajouter des circuits (littoral/sable type Kribi, jungle, nuit) ; **ponts, tunnels, passages en
  hauteur, raccourcis équilibrés** (gestion explicite altitude/niveaux pour éviter collisions fantômes).
- Allonger et rythmer (enchaînements virages rapides / épingles / sauts).
**Validation** : chaque circuit a une identité claire et un bon rythme ; aucune régression réseau.
**État (2026-12-11)** : 6 circuits, chacun avec son thème (`THEMES` dans `environment.js`), son relief (`relief` dans `tracks.js`)
et ses tremplins : Mvog-Ada (pilote), Ovale du Mfoundi (ville, midi, plat), Mont Fébé (montagne, matin, fortes pentes),
Corniche de Kribi (sable, océan, cocotiers), Forêt de Mbalmayo (jungle), Bastos by Night (nuit, étoiles, halos de lampadaires).
Nouvelles zones `plage` et `jungle`. Vérifié : écart minimal entre portions de piste, sauts sur chaque circuit, rendu sans erreur.
**Non fait** : ponts, tunnels, passages superposés et raccourcis (demandent une physique multi-niveaux) ; essai réseau réel.

### Phase G — IA adversaires + rubber-banding 🟡 FAIT — en attente de validation
**Objectif** : jouable et fun même à peu de joueurs humains.
- IA qui suit la trajectoire, drifte, utilise les objets ; **rubber-banding** (module la vitesse IA
  selon l'écart) pour des courses serrées. S'inspirer de SuperTuxKart/Dust Racing 2D (algo, pas code).
**Validation** : course solo ou à 2 humains + IA reste disputée et amusante.
**État (2026-12-11)** : IA simulée par le serveur (`server.js`, section « ADVERSAIRES IA ») : 0 à 7 adversaires et 3 niveaux
réglés par l'hôte dans le salon. Elles suivent une file, ralentissent en virage, s'évitent, ramassent et utilisent les objets
(bananes, mangues, délestage, nitro), subissent pièges, fusées et coups de bélier. Élastique : vitesse modulée selon l'écart
avec le meilleur humain. Test sans navigateur : `scripts/test-ia.js` (niveau Normal : arrivées à ±1,5 s d'un humain rapide,
humain lent classé 4e sur 6). Corrigé au passage : la boucle serveur utilisait un pas fixe de 20 ms alors que le minuteur
Windows tombe vers 31 ms (simulation à ~65 % du temps réel, diffusion à ~10 Hz au lieu de 17).
**Non fait** : drift/turbo de jauge et bélier côté IA, IA sur les sauts (elles roulent, les clients affichent le saut) ; à valider en jeu réel.

### Phase H — Garage 3D & interfaces
**Objectif** : présentation pro, identité noir+jaune.
- Garage 3D (véhicule en rotation, éclairage studio), sélection élégante, stats visuelles.
- Polir : accueil, salon, sélection circuit, compte à rebours, HUD, classement, résultats,
  championnat. **QR code** pour rejoindre vite depuis un téléphone.
**Validation** : navigation fluide, cohérente, lisible PC + mobile.

### Phase I — Multijoueur à distance robuste
**Objectif** : jouer entre amis par internet, fluide.
- Fiabiliser le tunnel (`JOUER-EN-LIGNE.bat`) ; prédiction/réconciliation + interpolation
  (embarquer @geckos.io/snapshot-interpolation, BSD) pour lisser à distance ; gérer déconnexions/
  reconnexions sans doublon ; option P2P (Trystero) en secours.
**Validation** : partie à distance jouable et fluide, salon robuste.

### Phase J — Optimisation mobile & finition
**Objectif** : fluide sur PC et téléphones modestes.
- LOD, `InstancedMesh`, réduction des draw calls/matériaux, textures optimisées, qualité adaptative
  (profils low/medium/high), limiter les effets coûteux sur mobile.
- Tests réels sur **plusieurs appareils dont un téléphone** (le test multi-onglets ne suffit pas).
**Validation** : 30+ FPS stable sur mobile correct, multijoueur LAN + distance OK.

---

### Passe de vérification (2026-12-11)
Mesuré par tests automatiques (`scripts/test-*.js`) :
- IA : 6 circuits + 3 niveaux, toutes finissent, restent dans la zone roulable (Facile : humain 1er ; Difficile : humain 3e/6).
- Tour complet au pilote automatique sur les 6 circuits, sans erreur ; il frôle la barrière sur Kribi et Mbalmayo.
- Saut vu par un autre joueur : corrigé (vitesse de décollage calculée sur la pente, indépendante des images/seconde).
- 8 véhicules en course : roues qui tournent, posés au sol.
- Reconnexion : place gardée 15 s, reprise sans doublon, mauvais jeton refusé (Phase I, partiel).
- QR code maison (`public/qr.js`) relu par un décodeur indépendant (Phase H, partiel). Tunnels décoratifs : Mont Fébé, Bastos.
- Fluidité sur Intel UHD 620, 1280×720 : basse ≈ 47 i/s ; moyenne ≈ 26–28 i/s (après ombres 1 image sur 2 et masquage du décor
  lointain) ; haute non mesurée. **Reste Phase J** : modèles allégés à distance, test sur vrai téléphone.
**Reste à faire** : ponts/passages superposés/raccourcis (physique multi-niveaux), lissage réseau à distance + essai par internet,
polissage des écrans (résultats, championnat, compte à rebours), suspension animée, drift/bélier des IA.

### Passe finale (2026-12-11) — toutes les phases A→J sont codées
- **F** : 7e circuit « Échangeur de Mvan » en 8 avec un vrai pont (deux niveaux, collisions séparées dessus/dessous) ; raccourci en latérite bordé de murets sur la Forêt de Mbalmayo (gain ≈ 225 unités, tracé en pointillés sur la mini-carte ; les IA ne le prennent pas).
- **C** : suspension (la caisse se cabre/plonge légèrement). **G** : coup de bélier des IA (Normal et Difficile, jamais en Facile).
- **H** : podium animé aux résultats, compte à rebours animé, visages des pilotes au championnat.
- **I** : interpolation entre instantanés horodatés à la source (affichage des autres ≈ 130 ms dans le passé) : écart-type de la vitesse apparente 0,38 → 0,25, aucun recul.
- **J** : modèles de décor allégés au loin. Intel UHD 620, 1280×720 : basse ≈ 47 i/s, moyenne 37–46 i/s (était 26–28), haute ≈ 29 i/s.
- Tests : `scripts/test-raccourci.js`, `test-belier-ia.js`, `test-lissage.js`, `test-resultats.js` + toute la batterie précédente repassée sur les 7 circuits.
**Reste, côté utilisateur uniquement** : écoute du son/de la musique, confort visuel, essai sur vrai téléphone, partie par internet (tunnel playit.gg).

### Retours de jeu (2026-12-12)
- Touches : **Maj = turbo, Espace = bélier**, drift sur Ctrl/C.
- Pouvoirs tirés selon la position (`pickItem` dans server.js) : en tête → bouclier et bananes ; milieu → mélange ; en queue → super nitro, délestage (ne ralentit que ceux de devant), mangue-fusée. Nouveau pouvoir **bouclier** (8 s, absorbe un coup, bulle visible par tous ; les IA l'utilisent aussi).
- Barils et cônes posés à la hauteur réelle du sol (ils s'enfonçaient sur les pentes) et qui suivent le relief quand on les pousse.
- Bandes de bord de piste limitées côté intérieur des épingles (elles se repliaient et débordaient).
- Tests : `scripts/test-pouvoirs.js`, `test-touches-bouclier.js`.

### Décor propre à chaque circuit (2026-12-12)
Modèles procéduraux ajoutés dans `public/gfx/props.js`, déclarés par circuit dans `THEMES[n].add` (environment.js) :
- Kribi : cases de pêcheurs sur pilotis, pirogues sur le sable, voiliers qui tanguent au large, oiseaux blancs.
- Mbalmayo : cases rondes à toit de chaume, piles de grumes. Mont Fébé : gros rochers, pylônes relais sur les hauteurs.
- Bastos : enseignes néon avec halos colorés, projecteurs de stade. Mfoundi : projecteurs, panneaux de direction. Mvan : conteneurs, panneaux de direction.
- Partout (de jour) : vols d'oiseaux ; aux marchés : fumée des grillades.

### Matières, terrains et animations (2026-12-12)
- Grain de matière (textures CC0 `plaster`, `tin`, `concrete`, `wood` de public/textures) projeté sur les murs, conteneurs, barrières béton et grumes (`triMat`, désactivé en qualité basse).
- Terrain : plaques de terre nue, roche sur les pentes raides, mares (`THEMES[n].ponds` : Mvog-Ada 1, Fébé 2, Mbalmayo 4, Mvan 2) avec cuvette et eau.
- Drapeaux qui ondulent, ola dans les tribunes (mesuré : 3–5 % de pixels changent en 0,35 s, 0,1 % sur zone témoin — `scripts/test-animations.js`).

### Corrections de fond et foule vivante (2026-12-13)
Suite à une capture de jeu (Kribi : route recouverte, pirogue dans la barrière, foule en cubes).
- **Terrain replié** : sur les circuits étendus, la grille du terrain se repliait sur elle-même et une nappe de sol recouvrait la route (roues enfoncées, bitume invisible). Les axes de la grille sont désormais triés et les anneaux lointains ne sont ajoutés qu'au-delà de la grille fine.
- **Bas-côtés percés** : le sol suit maintenant la hauteur de piste interpolée (plus de marches dans les pentes) et passe 1,5 sous la route sur toute l'emprise des bandes de latérite : plus d'herbe qui perce.
- **Placement du décor par empreinte réelle** (`place` dans environment.js) : chaque objet réserve un rectangle orienté calculé sur sa géométrie (cercle pour les arbres). Aucun objet solide en deçà de `LIMIT` (face arrière des barrières) : s'il dépasse, il est reculé une fois, sinon abandonné. Plus de chevauchement entre voisins.
- **Tribunes et portique** : emplacements partagés (`STAND_SPOTS`, `STAND_OFF`, `GATE_SCALE`) et réservés avant le décor ; les piliers du portique sont maintenant derrière les barrières (ils étaient dans la zone roulable, sans collision).
- **Épingles** : les marquages qui se repliaient à l'intérieur sont supprimés à cet endroit.
- **Foule** : les cubes des tribunes sont remplacés par ~200 spectateurs par tribune (corps, tête, bras) animés par la carte graphique : sauts, bras qui s'agitent, ola. Groupes de supporters (`fan`) derrière les barrières ; passants et vendeuses se balancent.
- **Caisses d'objets** : caisses « ? » noir et jaune avec halo au sol. **Kribi** : houle et écume animées. **Départ** : confettis (sauf qualité basse).
- Outil : `scripts/audit-decor.js` vérifie sur les 7 circuits que rien ne recouvre la route et qu'aucun objet ne touche les barrières.

## 3. Barre de qualité « Beach Buggy » (références à viser)

- **Lisibilité** avant tout : on comprend la route, les adversaires, les objets en un coup d'œil.
- **Énergie arcade** : couleurs franches, effets généreux (poussière, étincelles, turbo) mais pas
  envahissants ; sensation de vitesse sans fatigue.
- **Pistes vivantes** : relief, décor animé, raccourcis, sauts — chaque circuit raconte un lieu.
- **Fun > réalisme** : physique arcade permissive, objets spectaculaires et **contrables**
  (portée, esquive, défense), rythme soutenu.
- **Accessible** : rejoindre en un lien/QR, clavier ou tactile, zéro installation pour les invités.

Licences de toute ressource ajoutée : voir `docs/ASSET_LICENSES.md` (CC0 ou maison uniquement).
## Jeu à distance : lissage réseau et reconnexion (2026-12-13)

- **Lissage adaptatif** des autres voitures (`stepOthers`) : le recul d'affichage suit l'irrégularité mesurée de la liaison (120 ms en Wi-Fi local, jusqu'à 380 ms par internet) ; tampon de 26 instantanés.
- **Anti-saut** : un bond de position (paquet en retard, reprise après un trou) est absorbé puis résorbé en ~0,3 s au lieu d'une téléportation.
- **Reconnexion automatique** : signe de vie serveur toutes les 5 s (connexion muette coupée après ~10 s), le client relance seul la connexion et reprend sa place (points, voiture, course en cours) ; place gardée 45 s. Si la course a fini pendant la coupure, retour au salon. Un hôte coupé ne bloque plus le salon. L'écran d'accueil réessaie aussi tout seul.
- **Chargement à distance** : fichiers servis en gzip (three.js 1,3 Mo → ~0,3 Mo) et réponses 304 quand le navigateur a déjà la bonne version.
- **Mesuré** (2 joueurs, relais ajoutant 40–250 ms de retard irrégulier + pointes de 350 ms) : variation moyenne de vitesse affichée 110 → 20 unités/s, à-coups 52 → 5 sur 12 s ; liaison propre inchangée. Coupure nette : reprise en moins d'1 s. Liaison figée 20 s : reprise ~5 s après le retour.
- **Non vérifié** : partie réelle entre deux box internet et sur téléphone en 4G.
## Version téléphone épurée et fluide (2026-12-13)

- **Commandes tactiles refaites** : direction en bas à gauche, actions en arc en bas à droite (DRIFT, FREIN, TURBO, BÉLIER), tailles proportionnelles à l'écran et marges des encoches respectées. Avant : boutons par-dessus le HUD, bouton OBJET hors de l'écran sur un téléphone en paysage.
- **HUD allégé sur téléphone** : le bouton OBJET affiche l'objet en stock, CIBLE n'apparaît qu'avec une mangue, mini-carte en haut à gauche, vitesse et jauges au centre en bas, portrait/son/aide masqués.
- **Menus** : le haut des écrans n'est plus coupé (défilement), aide clavier et liste d'adresses masquées, réglages du salon en grille, boutons REJOINDRE / DÉPART toujours visibles, saisie du nom possible sur iPhone.
- **Fluidité** : un pas de simulation par image affichée (fini les saccades à 90/120 Hz ou à ~50 images/s) ; décor léger par défaut sur téléphone mais image nette (définition 1,5 ajustée automatiquement, ombres coupées en dernier recours) ; écran maintenu allumé et verrouillé en paysage quand le navigateur le permet.
- **Vérifié** : captures en 780×360 et 640×320 (paysage et portrait), un tour complet sur les 7 circuits avec la nouvelle boucle, aucune erreur. **Non vérifié** : vrai téléphone (toucher, images/seconde réelles, iPhone).
## Saccades sur téléphone et direction par inclinaison (2026-12-13)

- **Cause principale trouvée au profilage** : une même matière servait à des objets instanciés avec et sans couleur d'instance (et à un objet non instancié) ; le moteur re-préparait donc son programme à chaque objet dessiné (`getParameters`/`getProgram` ≈ 15 % du temps processeur). Corrigé : couleur d'instance toujours présente (`instances()`), matière séparée pour le maillage non instancié, `forceSinglePass` sur les matières transparentes double face.
- **À-coups en course supprimés** : préchauffage (`warm()`) pendant le compte à rebours — tout le décor, les versions lointaines, la bulle du bouclier, bananes et mangues sont envoyés à la carte graphique et compilés avant le départ ; portique et tribunes préchargés dès l'ouverture de la page, et compilés en tâche de fond s'ils arrivent en pleine course.
- **Définition adaptative calmée** : chaque changement de définition était lui-même un à-coup ; plus qu'après 2 mesures lentes, puis 10 s de pause. Coupure des ombres en course retirée (elle figeait l'image plus d'une seconde).
- **Moins de travail par image** : particules sans allocation mémoire (et ignorées quand rien ne vole), HUD réécrit seulement quand une valeur change, tracé de la mini-carte dessiné une fois, voile des bords désactivé sur téléphone, décor fixe sans recalcul de matrice.
- **Direction par inclinaison** (option du salon, téléphone uniquement) : on penche le téléphone comme un volant ; les flèches disparaissent et le frein passe sous le pouce gauche. Demande un lien https (les navigateurs refusent le capteur en http).
- **Mesuré sur PC** (tour complet, 3 IA) : pire image 300–1100 ms → 106–169 ms, plus aucun à-coup de plus de 250 ms sur 6 circuits testés ; inclinaison simulée : volant +0,93 / −0,93 / 0. **Non vérifié** : vrai téléphone (les mesures d'images/seconde du PC, en surchauffe pendant les essais, ne sont pas fiables en valeur absolue).
