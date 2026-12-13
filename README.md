# 🏎️ TURBO 237 — course entre amis en réseau local

Jeu de course multijoueur (jusqu'à 8 pilotes) qui tourne dans le navigateur.
Un seul PC lance le serveur, les autres rejoignent avec un lien, sur PC ou téléphone,
tous connectés au **même Wi-Fi** (ou au partage de connexion d'un téléphone).

## Lancer une partie

1. Installe **Node.js** (https://nodejs.org) sur le PC qui servira d'hôte — une seule fois.
2. Double-clique sur **DEMARRER.bat** (Windows) ou lance `./demarrer.sh` (Mac/Linux).
   Équivalent : `node server.js`
3. La fenêtre affiche l'adresse à donner aux amis, par ex. `http://192.168.1.12:3000`.
   Chacun l'ouvre dans son navigateur (Chrome recommandé), choisit son nom et son véhicule.
4. Le premier arrivé est l'hôte : il choisit le circuit, le nombre de tours et appuie sur **DÉPART**.
5. À la fin, les résultats s'affichent et les points du championnat s'accumulent course après course.

Si les amis n'arrivent pas à se connecter : vérifie que tout le monde est sur le même réseau,
et autorise Node.js dans le pare-feu Windows (la première fois, Windows pose la question —
réponds « Autoriser » pour les réseaux privés). Un autre port : `node server.js 4000`.

## Jouer par internet (amis à distance)

Double-clique sur **JOUER-EN-LIGNE.bat** : le script télécharge une seule fois le tunnel
Cloudflare (gratuit), lance le serveur et affiche une adresse publique du type
`https://xxxx.trycloudflare.com` à envoyer à tes amis — ils peuvent jouer depuis n'importe où.
Aucun port à ouvrir, aucune configuration de box : le tunnel est une connexion sortante,
ta machine n'est pas exposée. L'adresse change à chaque lancement.

## Lien fixe (serveur hébergé en ligne)

Pour une adresse permanente, sans laisser ton PC allumé : le dépôt contient `render.yaml`, prêt pour
l'offre gratuite de [Render](https://render.com). Ouvre
<https://render.com/deploy?repo=https://github.com/christLK-coder/turbo237>, connecte-toi avec GitHub et
valide : le jeu est en ligne sur une adresse du type `https://turbo237.onrender.com`. Chaque `git push`
met le site à jour. Offre gratuite : le serveur s'endort après ~15 minutes sans visite et met environ
une minute à se réveiller à la visite suivante.

## Objets et pièges

Roule sur une **caisse cadeau** pour recevoir un objet, puis utilise-le avec **↑ / W**
(bouton **OBJET** sur téléphone) :
- 🍌 **Bananes** : lâchées derrière toi, font partir en tête-à-queue celui qui roule dessus.
- 🥭 **Mangue-fusée** : file le long de la piste et explose sur le premier touché.
- ⚡ **Délestage** : coupure de courant générale — tous les adversaires roulent au ralenti 3 s.
- 🔥 **Nitro** : remplit un segment de jauge immédiatement.
Les caisses réapparaissent au bout de 10 secondes.

## Comment on joue

L'accélération est automatique : tout passe par le pilotage.

| Action | Clavier | Téléphone |
|---|---|---|
| Tourner | ← → ou A / D | ◀ ▶ |
| Freiner / reculer | ↓ ou S | FREIN |
| Drift | Espace | DRIFT |
| Turbo | Maj ou X | TURBO |
| Coup de bélier | Ctrl ou C | BÉLIER |

- **Drift** dans les virages pour remplir la jauge (2 segments). Un segment = un **turbo** (1,6 s à fond)
  ou un **coup de bélier** (une poussée latérale dans la direction où tu tournes, qui éjecte le voisin).
- **Aspiration** : reste collé derrière un adversaire, tu gagnes de la vitesse.
- **Les chocs comptent** : le poids des véhicules joue. Un bus qui te tasse dans un virage, ça fait mal.
- **Fûts et cônes** sont poussables : envoie-les sur la trajectoire des autres.
- Hors piste, on ralentit — plus ou moins selon le véhicule (le buggy et le monster truck s'en moquent, la GT déteste).

## Les véhicules

Aucun n'est meilleur que les autres : chacun a ses forces.
Taxi jaune (équilibré), Benskin (nerveuse, légère), Bus de voyage (lourd, pousse tout),
4x4 Prestige (stable, tout-terrain), Buggy (agile, adore l'herbe), Sportive GT (la plus rapide sur asphalte),
Pick-up (solide), Monster Truck (écrase tout, ignore la piste).

## Circuits

Mvog-Ada Speedway · Ovale du Mfoundi · Serpent du Mont Fébé

## Technique

- `server.js` : serveur HTTP + WebSocket (Node.js, lib `ws`). Salon, départ, diffusion des positions ~17 Hz,
  simulation des objets poussables, classement, points.
- `public/game.js` : physique arcade 2D (60 Hz) côté client, rendu 3D low-poly avec Three.js (embarqué,
  aucune connexion internet nécessaire), HUD, mini-carte, contrôles clavier et tactiles, sons WebAudio.
- `public/vehicles.js` : stats et modèles 3D des véhicules. `public/tracks.js` : circuits.
- `public/gfx/` : moteur de décor. `kit.js` (modèles low-poly fusionnés, instanciation, textures procédurales, qualité adaptative),
  `props.js` (bibliothèque de modèles : végétation, bâtiments, mobilier, véhicules garés), `environment.js` (ciel, lumière, piste, décor par zones).
  Tout est procédural : aucun fichier externe, le jeu reste jouable sans internet. Qualité forçable : `?q=low`, `?q=medium` ou `?q=high` dans l'adresse.
- Pour ajouter un circuit : ajoute une entrée dans `TRACKS` (`public/tracks.js`) avec des points de contrôle ; la piste
  est lissée automatiquement.
