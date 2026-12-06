# Harpe (prototype interactif)

Tu pinces pouce + index des deux mains: une corde se tend entre tes deux pincements. Quand tu relâches l'un des deux, la corde est fixée et reçoit une note. Ensuite tu la joues en passant un doigt à travers, ou d'une seule main en la pinçant, en la tirant puis en la relâchant.

## Lancer

1. Depuis la racine du repo: `npm run dev`
2. Ouvrir http://localhost:5500/projet/02_interactif/ dans Chrome
3. Cliquer pour activer le son et la caméra, autoriser la caméra
4. Optionnel, pour travailler hors ligne: `sh telecharger-modele.sh` (une fois, depuis ce dossier). Sans ce fichier, le modèle de main est téléchargé depuis Google au chargement.

Sans caméra ou sans main visible, la souris prend le relais: clic-glisser = tendre une corde, clic près d'une corde = la tirer, déplacement sans clic = doigt qui pince la corde. Pratique pour développer sans lever le bras.

Touches: `c` efface, Retour arrière annule la dernière corde, `v` cache la caméra.

## Pile technique (volontairement minimale)

| Besoin | Outil | Où |
|---|---|---|
| Dessin, boucle, canevas | p5.js 1.11.13 | `../../libs/` (déjà là) |
| Détection des mains (21 points par main) | MediaPipe Tasks Vision 1.3.0 (HandLandmarker) | `../../libs/mediapipe/` |
| Son | Web Audio, synthèse de corde Karplus-Strong dans `sketch.js`; p5.sound seulement pour charger des échantillons | rien à installer |

Pourquoi pas ml5.js (handPose)? C'est plus simple à écrire, mais ça charge ses propres dépendances par CDN et c'est moins stable. MediaPipe local = fonctionne sans réseau le jour de la démo.

## Comment ça marche (pour pouvoir l'expliquer)

- **Pincement**: distance pouce-index divisée par la taille de la paume. Deux seuils (0,30 pour pincer, 0,45 pour relâcher) évitent que le trait clignote à la limite.
- **Tendre**: deux mains qui pincent en même temps donnent une ligne provisoire entre les deux pincements. Si l'un des deux est relâché après au moins 150 ms (`tensionMin`), la ligne devient une corde. Un seul pincement dans le vide ne fait rien.
- **Tirer**: un pincement d'une seule main à moins de 40 px d'une corde (`distanceSaisie`) la saisit. Elle suit la main, puis vibre au relâchement. Plus on la tire, plus elle sonne fort.
- **Effacer**: une main ouverte (les quatre doigts tendus) qui traverse au moins 55 % de la largeur de l'écran en moins de 600 ms efface toutes les cordes. Elles glissent dans le sens du balayage en s'estompant. Un poing, un geste lent, court ou en diagonale ne déclenche rien. Les réglages sont `balayageLargeur`, `balayageDuree` et `balayageDelai`. La touche `c` efface aussi, sans animation.
- **Corde**: la hauteur de la note dépend de la longueur (longue = grave), sur une gamme pentatonique pour que tout sonne bien.
- **Pincer**: on teste si le déplacement d'un bout de doigt entre deux images croise le segment de la corde. La vitesse du doigt donne le volume.
- **Réglages**: tout est dans l'objet `REGLAGES` en haut de `sketch.js`.

## Plan jusqu'à lundi

| Jour | Objectif | Fini quand |
|---|---|---|
| 1 | Faire tourner la v0, tester caméra, lumière, distance | Une corde se trace et sonne |
| 2 | Régler les seuils de pincement et le lissage avec ta main réelle | Le trait ne scintille plus, pas de cordes fantômes |
| 3 | Choisir le son (voir décisions) | Le son a une intention |
| 4 | Choisir la friction (voir décisions) | Une règle rend l'expérience moins évidente |
| 5 | Visuel: fond, couleurs, état vide, premières secondes | Quelqu'un comprend sans explication |
| 6 | Test avec 2 ou 3 personnes, noter ce qu'elles font | Notes dans `../03_tests/` |
| 7 | Corriger les 2 ou 3 plus gros irritants, geler le code | Tag `final-v1` |
| 8 (veille) | Répéter la démo, plan B souris, mettre en place la caméra et l'éclairage | Démo répétée deux fois |

## Décisions qui t'appartiennent

Le cours évalue le processus. Voici les choix de design que j'ai laissés ouverts ou réglés par défaut. À toi de les trancher et de les noter dans le journal.

1. **La chanson**: ta description dit "une chanson est attachée à la corde". Deux lectures possibles.
   - A. Chaque corde joue une note synthétisée (ce qui est en place).
   - B. Chaque corde est un morceau d'une vraie chanson (une piste, une phrase, une boucle). La harpe est alors la chanson déconstruite que le public reconstruit. Pour l'essayer: déposer des fichiers dans `assets/sons/` et remplir `REGLAGES.sons`.
2. **Hauteur de la note**: longueur (en place), ou position à l'écran, ou ordre de création.
3. **Friction** (le cœur du cours): ce qui rend l'expérience résistante, hésitante ou ambiguë. Pistes:
   - les cordes se détendent et disparaissent après 20 secondes, il faut les retracer
   - un nombre limité de cordes, la plus ancienne tombe quand on en trace une nouvelle
   - une corde trop courte ou trop tendue casse
   - un délai entre le geste et le son
4. **Forme**: corde droite (en place) ou ligne libre qui garde sa courbe et sonne différemment.

## Améliorations proposées (de la plus rentable à la plus ambitieuse)

1. **Détente et usure**: chaque corde perd de l'opacité et de la hauteur avec le temps. Peu de code, très fort conceptuellement.
2. **Accorder en tirant**: pincer une corde existante et la déplacer change sa tension, donc sa note.
3. **Réverbération**: un `ConvolverNode` ou un simple délai avec rétroaction donne de l'espace au son pour très peu de code.
4. **Deux mains, deux rôles**: main gauche trace, main droite joue. Évite les pincements accidentels.
5. **Harmonie avec la chanson**: les cordes se calent sur la tonalité de la chanson choisie, ou la chanson joue en fond et les cordes la complètent.
6. **Mémoire**: l'installation enregistre les cordes laissées par la personne précédente et les rejoue doucement.

## Risques à connaître

- **Lumière**: une caméra qui voit mal la main perd le suivi. Éviter le contre-jour, tester dans la salle de démo.
- **Premier son**: le navigateur bloque l'audio avant un clic, d'où l'écran d'accueil.
- **Poids du repo**: `libs/mediapipe/wasm/` (à la racine du repo) pèse environ 15 Mo. Le repo est public, ça passe, mais un commit séparé est préférable.
- **Plan B**: le mode souris est la sauvegarde si la caméra lâche pendant la démo.

## Avant de commiter

`npm run verifier` depuis la racine. Un commit par variante, message Intention / Effet (voir `docs/conventions.md`).
