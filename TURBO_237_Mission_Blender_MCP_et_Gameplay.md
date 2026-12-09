# TURBO 237 — Mission complémentaire : Blender, pipeline 3D, objets de jeu et multijoueur

> **Document complémentaire au prompt principal de TURBO 237.**  
> Ce fichier ne remplace pas le prompt principal et ne demande pas de recommencer le projet depuis zéro. Il précise les exigences techniques et visuelles qui doivent être ajoutées au travail existant.

---

## 1. Mission générale

Tu travailles sur le projet existant **TURBO 237**, un jeu de course arcade multijoueur jouable dans un navigateur.

Ta mission est de :

1. examiner l'ordinateur Windows et le dépôt actuel ;
2. vérifier les outils déjà installés avant d'en installer de nouveaux ;
3. installer et configurer Blender si nécessaire, à partir de sources officielles ;
4. mettre en place un connecteur MCP Blender compatible avec Claude Code ;
5. vérifier réellement que Claude Code communique avec Blender ;
6. utiliser Blender pour produire des modèles et environnements 3D adaptés au jeu ;
7. intégrer les ressources exportées dans le jeu ;
8. poursuivre le développement de TURBO 237 sans casser les fonctionnalités existantes ;
9. ajouter un système d'objets, de bonus, de pièges et d'attaques inspiré des jeux de course arcade comme Beach Buggy Racing 2, sans copier leurs ressources ou leur identité visuelle ;
10. conserver un multijoueur local extrêmement simple à rejoindre depuis un PC ou un téléphone connecté au même Wi-Fi.

**Ne prétends jamais qu'une installation, une connexion MCP, un export ou un test a réussi sans l'avoir effectivement vérifié.**

---

## 2. État du projet à préserver

Le projet existe déjà. Commence par l'inspecter et comprendre son architecture avant toute modification.

Éléments connus du projet :

- serveur Node.js ;
- WebSocket avec `ws` ;
- client JavaScript utilisant des modules ES ;
- Three.js r170 installé localement dans `public/vendor/` ;
- fichiers actuellement présents ou déjà utilisés :
  - `server.js`
  - `public/index.html`
  - `public/game.js`
  - `public/vehicles.js`
  - `public/tracks.js`
  - `DEMARRER.bat`
  - `demarrer.sh`

Le jeu est prévu pour accueillir jusqu'à **5 joueurs**. Un ordinateur héberge le serveur Node.js et les autres joueurs rejoignent la partie depuis leur navigateur en utilisant le réseau Wi-Fi local.

La physique de la voiture du joueur est principalement calculée côté client à environ 60 Hz. Le client envoie son état environ 20 fois par seconde et le serveur relaie les états des joueurs à une fréquence proche de 17 Hz. Le serveur gère notamment le salon, la course, les classements, les points et les objets de jeu.

Le projet comprend déjà plusieurs mécaniques à préserver autant que possible :

- jauge de drift ;
- turbo ;
- attaque par percussion ;
- aspiration derrière un autre véhicule ;
- collisions entre véhicules ;
- objets poussables ;
- comportement hors piste ;
- points et classement de championnat.

Véhicules déjà prévus ou présents :

- Taxi jaune ;
- Benskin ;
- Bus ;
- 4x4 Prestige ;
- Buggy ;
- Sportive GT ;
- Pick-up ;
- Monster Truck.

Circuits déjà prévus ou présents :

- Mvog-Ada Speedway ;
- Ovale du Mfoundi ;
- Serpent du Mont Fébé.

Cette liste est un état de référence, pas une autorisation de supprimer ou de remplacer ces éléments.

### Règle de préservation

Avant de modifier :

1. inspecte les fichiers et les dépendances ;
2. identifie les fonctionnalités réellement présentes ;
3. repère les parties fragiles ou incomplètes ;
4. crée un point de restauration Git ou une sauvegarde exploitable ;
5. explique brièvement le plan de modification.

Ne réécris pas tout le projet si une évolution ciblée suffit. Ne supprime aucune fonctionnalité existante sans expliquer pourquoi et obtenir une validation lorsque la suppression est importante.

---

## 3. Vérification de l'environnement Windows

Commence par dresser un état des lieux :

- version de Windows ;
- architecture système ;
- disponibilité de PowerShell ;
- présence de Git ;
- présence de Node.js et de npm ;
- présence de Blender ;
- présence de Python si nécessaire ;
- présence de `uv` ou d'un autre gestionnaire nécessaire au serveur MCP ;
- version de Claude Code et possibilités de configuration MCP ;
- espace disque disponible ;
- emplacement du dépôt TURBO 237.

Utilise des commandes de diagnostic non destructives. Présente les résultats utiles avant de procéder aux installations.

### Installation de Blender

Si Blender est absent :

1. consulte le site officiel : https://www.blender.org/download/ ;
2. vérifie la méthode d'installation Windows actuellement recommandée ;
3. privilégie le téléchargement officiel ou un gestionnaire de paquets fiable dont la source et le paquet ont été vérifiés ;
4. vérifie l'éditeur, la provenance et la version avant l'installation ;
5. respecte les demandes UAC et les autorisations administrateur ;
6. ne contourne jamais les protections de Windows ;
7. vérifie ensuite que Blender démarre et que sa version est accessible en ligne de commande.

Si Blender est déjà installé, ne le réinstalle pas automatiquement. Vérifie sa version et son fonctionnement.

N'invente pas une version minimale : vérifie la compatibilité réelle entre la version de Blender, le connecteur MCP et les dépendances retenues.

---

## 4. Installer et connecter Blender MCP à Claude Code

Le but est de permettre à Claude Code de piloter Blender à travers un serveur MCP local.

### Recherche et vérification du connecteur

Un connecteur communautaire connu est :

- https://github.com/ahujasid/blender-mcp

Vérifie avant de l'utiliser :

- que le dépôt est toujours disponible ;
- qu'il est suffisamment maintenu pour être utilisé ;
- les instructions d'installation actuelles ;
- les versions de Blender et de Python compatibles ;
- les dépendances nécessaires ;
- les permissions demandées ;
- la licence du projet ;
- la configuration MCP réellement prise en charge par la version installée de Claude Code.

Ce connecteur est communautaire : ne le présente pas comme un produit officiel d'Anthropic ou de Blender. Si ce dépôt n'est plus adapté, recherche une alternative fiable et explique le choix avant installation.

### Installation

- Utilise les instructions officielles et à jour du dépôt choisi.
- Si `uv` ou `uvx` est nécessaire, installe-les depuis leur source officielle après vérification.
- Ne copie pas aveuglément une ancienne commande trouvée dans un tutoriel.
- Utilise la syntaxe MCP actuellement documentée pour la version de Claude Code installée.
- Privilégie une configuration locale au projet lorsque cela est adapté.
- Ne publie pas le serveur MCP sur Internet et ne l'expose pas au réseau local sans nécessité explicite.

### Vérification réelle de la connexion

Une configuration écrite dans un fichier ne prouve pas que la connexion fonctionne.

Tu dois effectuer une vérification observable :

1. démarrer Blender ;
2. démarrer le connecteur MCP ;
3. vérifier que Claude Code détecte le serveur et ses outils ;
4. demander à Blender la liste des objets de la scène active ;
5. créer un objet de test inoffensif, par exemple un cube nommé `TURBO237_MCP_TEST` ;
6. vérifier que l'objet apparaît réellement dans la scène ;
7. supprimer uniquement cet objet de test ;
8. confirmer que la scène est revenue à son état initial.

En cas d'échec, donne le message d'erreur exact, identifie la cause probable et corrige étape par étape. Ne déclare pas la connexion opérationnelle tant que ce test n'a pas réussi.

### Sécurité et contrôle

Le contrôle de Blender par MCP peut exécuter des opérations puissantes, notamment du Python dans Blender.

Par conséquent :

- conserve une sauvegarde ou un commit avant les opérations importantes ;
- inspecte les scripts avant leur exécution ;
- ne lance pas de scripts récupérés depuis une source non fiable ;
- ne supprime pas de fichiers ou d'objets sans raison claire ;
- ne demande pas de privilèges administrateur si ce n'est pas nécessaire ;
- ne désactive pas l'antivirus ou les protections Windows pour contourner un problème ;
- garde le serveur MCP local et sous le contrôle de l'utilisateur.

---

## 5. Direction artistique de TURBO 237

### Référence visuelle principale

La direction artistique recherchée est celle d'un jeu de course **arcade 3D stylisé, coloré, expressif et soigné**, dans l'esprit général de :

- Beach Buggy Racing 2 ;
- Disney Speedstorm ;
- Crash Team Racing Nitro-Fueled.

Ces jeux servent de références de qualité, de lisibilité et d'énergie arcade. Il ne faut pas reproduire leurs circuits, personnages, véhicules, logos, textures ou éléments reconnaissables.

### Ce qu'il faut rechercher

- véhicules stylisés avec des formes lisibles et une vraie personnalité ;
- couleurs franches et harmonieuses ;
- volumes 3D bien définis ;
- environnements vivants et variés ;
- éclairage agréable ;
- effets de poussière, fumée, étincelles et turbo ;
- animations simples mais expressives ;
- circuits immédiatement compréhensibles en course ;
- éléments de décor qui donnent une identité à chaque lieu.

### Ce qu'il faut éviter

- rendu photoréaliste ;
- esthétique de simulation automobile réaliste ;
- direction artistique sombre et générique ;
- véhicules réduits à de simples boîtes sans personnalité ;
- décor répétitif composé uniquement d'arbres copiés-collés ;
- détails visuels qui gênent la lecture de la route ou la visibilité des adversaires.

Le résultat doit être amusant, accessible et reconnaissable comme un jeu de course arcade.

---

## 6. Création des véhicules dans Blender

Améliore progressivement les véhicules existants. Ne remplace pas leur identité ni leurs statistiques sans raison.

Chaque véhicule doit avoir :

- une silhouette reconnaissable ;
- une carrosserie avec des volumes travaillés ;
- des roues correctement positionnées ;
- des vitres ;
- des phares et feux arrière ;
- des pare-chocs ;
- des détails distinctifs ;
- des matériaux cohérents ;
- un centre de masse et un point de référence clairement documentés pour l'intégration dans le jeu.

Les véhicules peuvent être stylisés, exagérés et légèrement caricaturaux, tout en restant lisibles en vue de course.

### Équilibrage

Conserve les statistiques de base existantes si elles sont déjà définies. Si un rééquilibrage est nécessaire, documente les changements et vérifie qu'aucun véhicule ne devient systématiquement supérieur aux autres.

Les paramètres à considérer comprennent :

- vitesse maximale ;
- accélération ;
- maniabilité ;
- adhérence ;
- masse ;
- puissance de percussion ;
- capacité de drift ;
- comportement hors piste.

Ne confonds pas amélioration graphique et modification de la physique.

---

## 7. Circuits 3D : relief, variété et conception de course

Les circuits doivent devenir de véritables environnements 3D, et pas seulement des routes plates posées sur un sol.

### Reliefs et formes de terrain souhaités

Prévois progressivement :

- montées ;
- descentes ;
- virages serrés ;
- épingles ;
- virages rapides ;
- bosses ;
- petits sauts lorsque la physique le permet ;
- ponts ;
- tunnels ;
- passages en hauteur ;
- passages sous des structures ;
- zones proches de l'eau ;
- terrains sablonneux ;
- zones de jungle ;
- reliefs de montagnes tropicales ;
- routes urbaines ;
- raccourcis éventuels, s'ils restent équilibrés.

Les circuits doivent être suffisamment longs et intéressants pour éviter la monotonie. La longueur seule ne suffit pas : il faut un bon rythme, des choix de trajectoire et des sections visuellement différentes.

### Identité des circuits

Chaque circuit doit avoir une identité propre. Par exemple :

- **Mvog-Ada Speedway** : environnement urbain vivant, ambiance locale, routes et bâtiments variés ;
- **Ovale du Mfoundi** : circuit plus rapide, sections fluides, reliefs et virages de rythme ;
- **Serpent du Mont Fébé** : parcours de montagne, montées, descentes, épingles et vues dégagées.

Ces descriptions sont des orientations, à adapter à la conception existante et à la jouabilité.

### Concevoir le circuit comme deux systèmes liés

Il faut séparer clairement :

1. **la géométrie visuelle 3D** : route, terrain, bâtiments, végétation, ponts, tunnels, décor ;
2. **les données de gameplay** : trajectoire de référence, largeur de route, checkpoints, surfaces, limites, zones de collision et règles de course.

Les deux systèmes doivent partager un repère de coordonnées cohérent.

Ne fais pas dépendre la logique de course de la seule apparence du modèle Blender.

### Ponts, tunnels et niveaux superposés

Les circuits peuvent contenir des routes qui se croisent visuellement à des altitudes différentes.

Il faut donc éviter que deux portions de route superposées soient considérées comme une seule route ou comme une collision incorrecte.

Prévois une gestion explicite :

- de l'altitude ;
- des niveaux de route ;
- des segments de circuit ;
- des zones de collision ;
- des entrées et sorties de tunnel ;
- des ponts et passages inférieurs.

Si de vrais sauts sont ajoutés, la hauteur et la vitesse verticale doivent être intégrées à la physique et synchronisées en multijoueur. Ne simule pas un saut uniquement avec une animation visuelle si cela provoque des incohérences de collision.

### Priorité de production

Ne construis pas tous les circuits en même temps.

Commence par un **circuit pilote** particulièrement soigné, jouable et optimisé. Valide son intégration dans le navigateur avant de généraliser le pipeline aux autres circuits.

---

## 8. Pipeline Blender vers Three.js

Le pipeline doit être reproductible et documenté.

### Organisation cible indicative

Adapte cette structure à l'organisation existante sans déplacer inutilement les fichiers :

```text
TURBO-237/
├── server.js
├── public/
│   ├── index.html
│   ├── game.js
│   ├── vehicles.js
│   ├── tracks.js
│   ├── vendor/
│   └── assets/
│       ├── models/
│       │   ├── vehicles/
│       │   ├── tracks/
│       │   └── environment/
│       ├── textures/
│       └── audio/
├── assets-source/
│   └── blender/
│       ├── vehicles/
│       ├── tracks/
│       └── environment/
├── tools/
│   ├── blender/
│   └── track-pipeline/
├── docs/
│   ├── BLENDER_PIPELINE.md
│   ├── TRACK_CREATION.md
│   ├── GAMEPLAY_ITEMS.md
│   ├── MULTIPLAYER.md
│   └── ASSET_LICENSES.md
├── tests/
├── DEMARRER.bat
└── demarrer.sh
```

### Export

- Privilégie le format GLB/glTF pour les modèles 3D destinés à Three.js.
- Vérifie les matériaux, textures, échelles, orientations et pivots.
- Vérifie que les modèles se chargent réellement dans le navigateur.
- Évite les textures inutilement lourdes.
- Documente le nom des fichiers, les conventions de nommage et les étapes d'export.
- Ne conserve pas dans le jeu les fichiers de travail Blender inutiles.

### Performances

Le jeu doit fonctionner sur des PC modestes et des téléphones raisonnablement récents.

Prévois :

- niveaux de détail (LOD) si utiles ;
- instanciation des éléments répétés avec `InstancedMesh` lorsque pertinent ;
- réduction du nombre de matériaux et de draw calls ;
- textures et modèles optimisés ;
- chargement progressif ;
- limitation des effets coûteux sur mobile ;
- profils graphiques adaptés ;
- surveillance de la mémoire GPU et des temps de rendu.

Ne sacrifie pas la jouabilité pour des détails décoratifs.

---

## 9. Nouveau système de bonus, cadeaux, pièges et attaques

Le jeu doit intégrer un système d'objets de course arcade inspiré dans son esprit des jeux comme Beach Buggy Racing 2.

Il s'agit d'une extension du gameplay existant. Le système doit être amusant, stratégique, lisible et équilibré.

### Caisses et collecte

Place des caisses ou points de collecte à des endroits réfléchis du circuit.

Le joueur doit pouvoir :

- voir clairement les objets à collecter ;
- comprendre qu'il peut les récupérer ;
- obtenir un bonus lorsqu'il traverse la zone de collecte ;
- voir quel objet il a reçu ;
- utiliser cet objet à un moment stratégique.

Les caisses doivent être réparties de manière équilibrée. Leur position ne doit pas favoriser toujours le même joueur.

### Familles d'objets à envisager

Commence par un petit ensemble d'objets bien réalisés. N'implémente pas tout en une seule fois.

| Famille | Exemples de mécanique | Rôle |
|---|---|---|
| Attaque à distance | projectile ou boule d'énergie stylisée | gêner un adversaire |
| Piège au sol | mine ou zone glissante | ralentir un adversaire qui passe dessus |
| Onde de choc | impulsion autour du véhicule | repousser les véhicules proches |
| Défense | bouclier temporaire | bloquer ou réduire une attaque |
| Mobilité | mini-turbo ou impulsion | gagner temporairement de la vitesse |
| Évasion | saut ou esquive, si la physique le permet | éviter une attaque ou un piège |
| Protection | neutralisation d'un piège | sécuriser temporairement le véhicule |

Les noms, effets visuels et comportements doivent être originaux.

### Sélection de la cible

Une exigence importante est de permettre au joueur de choisir l'adversaire qu'il souhaite viser lorsque l'objet utilisé nécessite une cible.

Prévois :

- une sélection manuelle parmi les adversaires ;
- un indicateur visuel clair de la cible sélectionnée ;
- une option de ciblage automatique ;
- la possibilité de changer de cible ;
- une interface utilisable à la souris et au tactile ;
- un état clair lorsqu'aucune cible valide n'est disponible.

Le système doit gérer les cas suivants :

- adversaire trop éloigné ;
- adversaire déconnecté ;
- adversaire éliminé ou hors course ;
- cible devenue invalide ;
- absence d'adversaire disponible ;
- changement de cible pendant la course.

Ne force pas une sélection manuelle pour les objets qui n'ont pas besoin de cible. Une mine posée au sol, par exemple, doit fonctionner selon sa zone de déclenchement et non comme un projectile à verrouillage.

### Équité et contre-jeu

Une attaque ne doit pas être inévitable.

Pour les attaques à ciblage ou à poursuite, prévois selon le type d'objet :

- portée maximale ;
- délai de verrouillage ;
- avertissement visuel et/ou sonore pour le joueur visé ;
- possibilité d'esquive ;
- possibilité de défense ;
- durée d'effet limitée ;
- quantité d'objets limitée ;
- temps de recharge lorsque nécessaire.

Évite :

- les attaques répétées sans limite ;
- les immobilisations trop longues ;
- les enchaînements qui empêchent un joueur de reprendre le contrôle ;
- les pièges impossibles à voir ;
- les objets qui rendent une course gagnée ou perdue de manière arbitraire.

Le joueur doit avoir le sentiment qu'il peut réagir et améliorer ses chances par son pilotage.

---

## 10. Autorité serveur et synchronisation des objets

Le système multijoueur ne doit pas laisser chaque client décider librement du résultat d'une attaque.

Le serveur doit être l'autorité pour les événements importants :

- apparition des caisses ;
- collecte d'une caisse ;
- attribution de l'objet ;
- utilisation de l'objet ;
- création d'un piège ;
- déclenchement d'un piège ;
- collision ou impact d'une attaque ;
- dégâts, ralentissements ou poussées ;
- boucliers et protections ;
- temps de recharge ;
- expiration et suppression des objets.

Chaque objet ou événement important doit avoir un identifiant unique.

Les clients peuvent afficher des effets prédictifs pour donner une sensation de réactivité, mais le résultat confirmé doit venir du serveur.

Documente le protocole réseau : messages, champs, validation, fréquence, identifiants, erreurs et cas limites.

Teste notamment les collectes simultanées, les attaques simultanées et les déconnexions au moment d'une action.

---

## 11. Multijoueur : rejoindre une partie sans complication

Le multijoueur local doit rester l'un des points forts du projet.

### Expérience souhaitée

1. L'hôte lance le jeu sur son ordinateur.
2. Le serveur Node.js démarre.
3. Le jeu affiche une adresse locale à partager.
4. Si possible, le jeu affiche également un QR code permettant de rejoindre rapidement depuis un téléphone.
5. Les autres joueurs ouvrent simplement le lien dans leur navigateur.
6. Ils choisissent un pseudo et un véhicule.
7. Ils rejoignent le salon.
8. L'hôte lance la course lorsque les joueurs sont prêts.

### Contraintes

- maximum 5 joueurs ;
- PC et téléphones compatibles dans la même partie ;
- même réseau Wi-Fi local ;
- aucun compte obligatoire ;
- aucune installation obligatoire chez les invités ;
- aucun service cloud obligatoire ;
- pas besoin d'installer le jeu sur le téléphone ;
- interface tactile utilisable ;
- état du salon visible ;
- messages clairs en cas de problème de connexion.

Le QR code est une amélioration pratique, pas une condition qui doit empêcher le lancement du jeu si elle n'est pas disponible.

### Réseau local

Vérifie que le serveur écoute sur une interface réseau adaptée au partage local, et pas uniquement sur `localhost`, si l'architecture le nécessite.

Affiche l'adresse IP locale et le port réellement utilisés. N'invente jamais l'adresse IP.

Explique clairement les éventuels problèmes de pare-feu Windows. Ne désactive pas le pare-feu globalement : propose uniquement une règle ciblée et justifiée si nécessaire.

### Déconnexions

Améliore progressivement la gestion des déconnexions :

- afficher lorsqu'un joueur perd la connexion ;
- éviter qu'un joueur déconnecté bloque le salon ou la course ;
- définir ce qui arrive à son véhicule ;
- gérer une reconnexion si elle est réalisable sans fragiliser le protocole ;
- éviter les doublons de joueurs après une reconnexion.

Ne promets pas une reconnexion transparente tant qu'elle n'est pas implémentée et testée.

---

## 12. Interface et contrôles PC/mobile

Les commandes doivent être adaptées aux deux types d'appareils.

### PC

- clavier ;
- éventuellement manette si elle est déjà prise en charge ou si son ajout est justifié ;
- sélection de cible claire ;
- affichage lisible de l'objet détenu et de son utilisation.

### Téléphone

- commandes tactiles suffisamment grandes ;
- accélération, freinage et direction faciles à utiliser ;
- bouton d'utilisation de l'objet ;
- sélection de cible accessible sans masquer la route ;
- interface adaptée aux écrans étroits ;
- prise en compte de l'orientation et de la taille de l'écran.

Les boutons d'attaque ne doivent pas provoquer des erreurs de manipulation fréquentes. L'interface ne doit pas recouvrir les informations essentielles de conduite.

---

## 13. Tests obligatoires

Ne te contente pas de vérifier que le serveur démarre ou que la scène Blender est jolie.

### Tests Blender et pipeline

- Blender démarre ;
- le MCP est détecté par Claude Code ;
- la scène peut être lue ;
- un objet de test peut être créé puis supprimé ;
- un modèle peut être exporté en GLB ;
- le GLB est valide et se charge dans Three.js.

### Tests visuels et gameplay

- le véhicule est correctement orienté et positionné ;
- les roues touchent visuellement la route ;
- les collisions sont cohérentes ;
- les checkpoints fonctionnent ;
- les ponts et tunnels ne provoquent pas de collisions fantômes ;
- les changements d'altitude restent cohérents ;
- les effets visuels ne gênent pas la conduite.

### Tests du système d'objets

- collecte d'une caisse ;
- collecte simultanée par plusieurs joueurs ;
- attribution correcte de l'objet ;
- utilisation de l'objet ;
- sélection et changement de cible ;
- cible hors portée ;
- cible déconnectée ;
- esquive ;
- bouclier ;
- déclenchement d'un piège ;
- expiration d'un piège ;
- synchronisation de l'état chez tous les joueurs.

### Tests multijoueur

Teste avec plusieurs navigateurs ou appareils, jusqu'à 5 joueurs :

- au moins deux PC ;
- au moins un téléphone réel ;
- appareils sur le même Wi-Fi ;
- entrée dans le salon ;
- sélection de véhicule ;
- lancement de course ;
- synchronisation des positions ;
- collisions ;
- objets et attaques ;
- fin de course et classement ;
- déconnexion d'un joueur.

Un test avec plusieurs onglets sur un seul ordinateur ne remplace pas un test réel avec téléphone et Wi-Fi.

Pour chaque test, indique : procédure, résultat attendu, résultat observé et statut. Ne marque pas un test comme réussi s'il n'a pas été exécuté.

---

## 14. Licences et propriété des ressources

Les modèles, textures, sons, polices et autres ressources téléchargés doivent avoir une licence compatible avec l'utilisation prévue, y compris une éventuelle commercialisation.

Privilégie les ressources :

- créées pour le projet ;
- CC0 ;
- ou sous une licence autorisant explicitement l'utilisation commerciale et les modifications nécessaires.

Pour chaque ressource externe, conserve :

- nom de la ressource ;
- auteur ;
- source ou URL ;
- licence exacte ;
- attribution requise ;
- date de récupération.

Ajoute ces informations dans `docs/ASSET_LICENSES.md`.

N'utilise pas de modèles extraits de jeux commerciaux ni de ressources dont les droits sont incertains.

---

## 15. Méthode de travail imposée

Travaille par phases courtes et vérifiables. Le projet doit rester lançable après chaque phase importante.

### Phase 1 — Audit

- examiner le dépôt ;
- identifier les fonctionnalités existantes ;
- vérifier l'environnement Windows ;
- identifier les versions et dépendances ;
- créer un point de restauration ;
- présenter le plan.

### Phase 2 — Blender et MCP

- vérifier ou installer Blender ;
- installer le connecteur MCP vérifié ;
- configurer Claude Code ;
- effectuer le test réel de connexion ;
- documenter la procédure.

### Phase 3 — Pipeline 3D

- définir les conventions de modélisation ;
- définir les échelles et axes ;
- tester un export GLB ;
- charger le modèle dans Three.js ;
- documenter le pipeline.

### Phase 4 — Circuit pilote

- choisir un circuit existant ;
- créer ou améliorer son environnement ;
- intégrer les reliefs utiles ;
- séparer données visuelles et données de gameplay ;
- tester la course dans le navigateur ;
- optimiser.

### Phase 5 — Véhicules

- améliorer progressivement les modèles ;
- vérifier les pivots, dimensions et matériaux ;
- intégrer les modèles dans le jeu ;
- vérifier les performances.

### Phase 6 — Objets de course

- définir un petit ensemble d'objets ;
- définir les règles et les limites ;
- implémenter l'autorité serveur ;
- ajouter la sélection de cible ;
- ajouter les contrôles tactiles ;
- tester le contre-jeu et l'équilibrage.

### Phase 7 — Multijoueur et finition

- simplifier le partage de partie ;
- afficher l'adresse locale ;
- ajouter un QR code si possible ;
- tester jusqu'à 5 joueurs ;
- tester sur téléphone réel ;
- corriger les problèmes de synchronisation ;
- finaliser la documentation.

Ne passe pas automatiquement à une phase majeure si la précédente n'est pas validée. Présente les résultats et les éventuels choix à confirmer.

---

## 16. Livrables attendus

À la fin du travail, le dépôt doit contenir, selon les éléments réellement réalisés :

- le jeu existant amélioré, sans régression volontaire ;
- les fichiers sources Blender ;
- les modèles exportés en GLB ;
- les scripts et outils du pipeline ;
- les données de circuits nécessaires au gameplay ;
- le système d'objets documenté ;
- le protocole multijoueur documenté ;
- les instructions d'installation et de lancement ;
- les informations de licences ;
- les tests exécutés et leurs résultats.

Les documents doivent expliquer comment :

- installer les dépendances ;
- démarrer le serveur ;
- rejoindre une partie depuis un autre appareil ;
- ouvrir et modifier les sources Blender ;
- exporter un modèle ;
- intégrer un nouveau circuit ;
- ajouter un nouvel objet de jeu.

---

## 17. Règles finales à respecter

1. **Ne recommence pas TURBO 237 depuis zéro.**
2. **Ne casse pas les fonctionnalités existantes pour ajouter les nouvelles.**
3. **Ne prétends pas avoir testé ce qui ne l'a pas été.**
4. **N'installe aucun outil sans vérifier sa source et sa compatibilité.**


7. **Privilégie un circuit pilote parfaitement intégré plutôt que plusieurs circuits inachevés.**
8. **Le résultat doit rester un jeu arcade stylisé comme dans beach buggy racing 1, et non une simulation automobile photoréaliste.**
9. **Le multijoueur doit rester simple : l'hôte lance, partage un lien ou QR code, les invités jouent dans leur navigateur.**
10. **Les attaques et pièges doivent être amusants, lisibles et contrables.**
11. **Le serveur doit valider les événements importants du système d'objets.**
12. **Le jeu doit être testé sur de vrais appareils, notamment un téléphone, avant de déclarer la compatibilité mobile validée.**

Commence par la phase 1 : audit du dépôt et de l'environnement. Donne-moi les constats, les risques et le plan avant d'effectuer les installations ou les modifications importantes.
