# exp-05, Store

## Intention de design
Une variante de Voyeur: au lieu du regard, le geste. Un store vénitien plein écran, lattes horizontales fermées avec une fente de lumière entre elles et le titre STORE. Balayer devant la caméra (doigts ou bras) fait pivoter les lattes et révèle ce qu'il y a de l'autre côté: une image ou un clip d'une bibliothèque de moments anonymes (quotidien, voyages, souvenirs). Après un certain nombre de balayages, le contenu change. À un moment, le store s'ouvre sur le visage de la personne, une capture prise discrètement pendant l'expérience: le voyeur devient le regardé. Le nom joue sur store (le rideau) et storage (la capture).

Calibrage du rythme (surprise, anticipation, friction): les premiers contenus changent après peu de balayages, puis de plus en plus lentement, une fois que la personne a compris la mécanique.

## Mécanisme
- Chaque latte a un angle `a` entre -1 et 1: 1 fermée, 0 de profil (ouverte). Un ressort tire l'angle vers sa cible, avec un léger dépassement. **Les lattes sont reliées** comme par les cordons d'un vrai store (`couplage`): chacune tire ses voisines, donc le store se plie en courbe douce au lieu de faire des bandes indépendantes, et une latte seule ne s'ouvre qu'à moitié. Un doigt agit sur la latte touchée et une voisine de chaque côté (`rayonDoigt`). Les lattes se ferment toujours sur la même face.
- Au départ tout est fermé: une fente de lumière filtre entre les lattes (`plafond`) et le titre est imprimé sur la face avant. Il s'écrase quand les lattes tournent. Au premier balayage il disparaît pour toujours.
- **Doigt** (geste lent): chaque latte croisée par le pointeur bascule, l'une après l'autre. **Bras** (geste rapide): un grand trajet rapide fait basculer toute une zone (`bandeBras`) vers le même état, en vague qui part de la hauteur du bras.
- Un balayage est compté quand un trait fait basculer au moins 3 fois les lattes (doigt) ou déclenche un bras. **Le trait finit 350 ms après la dernière bascule**, pas après le dernier mouvement: la caméra voit les mains bouger sans arrêt, et un trait mesuré sur le mouvement ne finissait jamais (le store restait ouvert et le contenu ne changeait plus).
- **Séquence écrite** (`REGLAGES.sequence`): ce qu'il y a derrière le store suit une partition. Chaque étape est un aplat de couleur, un clip, une image ou le visage, avec son nombre de balayages `n` (un nombre ou une plage `[1, 3]` tirée au hasard) et un `fois` pour la répéter. Par défaut: 4 couleurs (1 balayage chacune), un clip (2), 14 images (1 à 2 balayages), puis le visage. Après la séquence, le store continue avec des images et des clips au hasard.
- **Le visage** est une capture prise discrètement pendant le jeu, en plein cadre et non miroir (comme les autres voient la personne). Toutes les 3 s (`capture.intervalle`), si le visage est bien vu (de face, assez grand, centré, yeux ouverts, immobile), l'image est gardée en mémoire. On garde les 8 meilleures et, à l'arrivée du visage, on choisit la meilleure prise il y a au moins 8 s (`ageMin`), pour que la personne l'ait oubliée. Il reste derrière le store au moins `tenueVisage` (9 s) après le moment où le store s'est ouvert dessus, même si la personne balaie. Sans capture (pas de caméra, accès refusé), l'étape est sautée. Le détecteur de visage (`face_landmarker.task`) ne sert qu'à choisir une bonne image; sans lui, on garde seulement des images où rien ne bouge.
- **Vie privée:** l'image n'existe qu'en mémoire (un canvas dans la page). Elle n'est jamais enregistrée ni envoyée, et elle est oubliée dès que le visage a été vu ou que la page est fermée. L'aide (`a`) le dit. Le dépôt est public: aucun visage ne doit toucher un fichier.
- **Caméra:** la page demande l'accès dès son ouverture. Si la personne refuse, un clic redemande et la souris suffit pour jouer.
- Le contenu derrière change quand le nombre de balayages requis est atteint (`rythme` après la séquence: de 1 à 3 selon le nombre de contenus déjà vus) et seulement quand le store est refermé. Si la personne le laisse ouvert, il se referme seul après 1,5 s (`fermetureAuto`): un seul balayage suffit donc à changer d'image.
- Les contenus viennent de `medias.json` (images et clips en boucle), dans un ordre mélangé sans répéter le dernier.
- **Caméra** (un clic l'active, `k` change de caméra, `v` affiche l'aperçu en miroir): le même geste vaut pour la souris, les doigts et le bras.
  - **Doigts:** MediaPipe HandLandmarker (`libs/mediapipe/hand_landmarker.task`, versionné). Le bout de l'index, du majeur, de l'annulaire et de l'auriculaire agissent comme la souris lente: chaque latte croisée bascule. Une latte touchée par un doigt reste verrouillée 800 ms (`verrouDoigtMs`), pour que quatre doigts qui passent l'un après l'autre ne la fassent pas rebasculer. La base du majeur représente la main entière: si elle va vite (`vitesseBrasMain`), c'est un bras.
  - **Bras:** pas de modèle. L'image de la caméra est réduite à 64 x 36 et comparée à la précédente; les pixels qui changent de plus de 26 niveaux comptent comme du mouvement. Si assez de l'image bouge (`masseMin`, 3,5 %) et que le centre du mouvement traverse 22 % de l'image en 0,5 s, c'est un balayage de bras, qui bascule la zone à la hauteur du centre. Un changement de lumière sur toute l'image (plus de 70 %) est ignoré.
- Touches: `a` aides, `f` plein écran, `v` aperçu caméra, `k` autre caméra, `n` contenu suivant, `r` recommencer.

## Lancer
Depuis la racine du repo: `npm run dev`, puis http://localhost:5500/experiences/exp-05_store/ dans Chrome. La page demande l'accès à la caméra dès l'ouverture. Les modèles `hand_landmarker.task` et `face_landmarker.task` sont dans `libs/mediapipe/`; s'ils manquent, la page les télécharge chez Google.

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v0 | Lattes à ressort, fente de lumière, titre STORE, souris (doigt et bras), rythme croissant | | |
| v1 | Caméra: le bras par le mouvement dans l'image, les doigts par MediaPipe; aperçu avec `v` | | |
| v2 | Séquence écrite: 4 couleurs, un clip, 14 images (24 placeholders; remplacés en v10 par 22 photos et 2 clips à toi), puis la place du visage | | |
| v3 | Caméra dès l'ouverture, capture discrète du visage en mémoire, moins de balayages par contenu (1 à 2), le store se referme seul après 1,5 s | | |
| v4 | Lattes reliées entre elles (couplage, un doigt agit sur 3 lattes), fin du balayage quand les lattes cessent de basculer, fermeture toujours sur la même face | | |
| v5 | Un balayage est une traversée complète du cadre (haut vers bas ou l'inverse); à l'arrivée tout le store finit de basculer; ouvrir puis fermer alternent et l'image change à la fermeture; photo du visage sans bras dans l'image, fond flouté, visage net | | |
| v6 | Le premier visage arrive après environ 8 contenus; ensuite des visages au hasard, de plus en plus souvent avec le temps de jeu (10 % à 50 %) | | |
| v7 | Avec le réseau, environ une image sur trois vient de Picsum (photos Unsplash au hasard, sans clé); sans réseau, seulement les images locales | | |
| v8 | Les photos en ligne entrent dans le tirage dès qu'elles sont chargées | | |
| v9 | Avec le réseau, toutes les images viennent de Picsum (une nouvelle photo à chaque fois, réserve de 8 chargées d'avance); sans réseau, les images locales | | |
| v10 | Écran d'entrée: un clic demande la caméra, le micro et le son; le son des clips passe à travers le store (silence fermé, plein volume ouvert). Les placeholders sont remplacés par 23 photos hétéroclites (objets étranges, bêtes, nourriture, paysages, deux gros plans recadrés) et 2 clips de 6 s (métadonnées retirées, 1920 px max, clips en webm) | | |
| v11 | Une image est préchargée derrière le store dès l'ouverture de la page; pas de vidéos pour l'instant (réglage `videos.actif`) | | |
| v12 | Le store bouge d'un seul bloc (toutes les lattes suivent le geste avec une vague douce); le visage reste aussi longtemps que les autres images; l'image change seulement une fois le store refermé et immobile | | |

## Accidents et surprises
- v3, vu sur une capture d'écran: après le rouge et le bleu, plus rien ne changeait pendant 40 s. Les mains vues par la caméra prolongeaient le balayage sans fin, donc rien n'était compté et le store ne se refermait jamais seul. Les lattes bougeaient aussi chacune pour soi, en bandes irrégulières. Corrigé en v4.
- v4, vu sur une capture: souris et bras étaient frustrants, car chaque latte devait être touchée une à une et un balayage partiel changeait quand même l'image. Le portrait contenait aussi un bras levé et la pièce en désordre derrière. Corrigé en v5: le geste se compte seulement quand il traverse le cadre, et le portrait ne se prend que sans main ni mouvement dans l'image.
- v7: les photos de Picsum n'apparaissaient jamais. La file d'images était mélangée une seule fois, avec seulement les images déjà chargées; les photos en ligne, plus lentes, n'y entraient qu'après un tour complet des 24 images locales. Corrigé en v8 par un tirage au hasard parmi les médias prêts.
- v11, vu à l'essai: chaque latte suivait le geste pour elle-même. Une partie de l'image se découvrait pendant que d'autres lattes restaient fermées, et au balayage suivant elles faisaient l'inverse. Corrigé en v12: le store est un seul objet, toutes les lattes vont du même état au même état.

## Prochaine piste
- Clips vidéo et script des médias.

## Photos en ligne
Quand le réseau répond, toutes les images viennent de [Picsum](https://picsum.photos), qui sert des photos d'Unsplash: une nouvelle photo à chaque fois, avec 8 photos chargées d'avance. Les images du dépôt servent sans réseau. Elles ne sont pas copiées dans le dépôt, juste affichées. Réglage `enLigne` dans `sketch.js` (`toujours: false` pour mêler une image locale sur trois, `actif: false` pour s'en passer).

## Son et micro
La page ne peut pas jouer de son avant un clic, donc elle commence par un écran « cliquer pour entrer »: ce clic déclenche la demande de caméra et de micro et débloque le son. Le volume d'un clip suit l'ouverture du store. Le micro ne sert encore qu'à afficher un niveau dans les aides (touche `a`); rien n'est enregistré ni envoyé.
