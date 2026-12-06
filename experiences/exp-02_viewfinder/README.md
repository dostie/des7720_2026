# exp-02, viewfinder

## Intention de design
Canvas plein écran, responsive. Détection des mains. Fond noir. Quand on pose les mains pour former un carré, comme un chef opérateur qui cadre un plan, on ouvre une fenêtre sur un film qui joue en arrière. On débute avec une image.

## Mécanisme
- Chaque main fait un L (pouce + index tendus à peu près à angle droit, les autres doigts repliés). Les deux L se placent aux coins opposés d'un rectangle.
- Le cadre suit les mains: position, taille et inclinaison. Il est lissé, et la fenêtre se referme 250 ms après la perte du cadre.
- Le monde reste fixe derrière le noir: bouger le cadre révèle une autre partie de l'image, comme un viseur.
- Le fichier à afficher se règle dans `REGLAGES.media` de `sketch.js`: une image ou un film (.mp4, .webm, .mov) déposé dans ce dossier, par exemple `assets/image.jpg`. S'il n'existe pas, une image générée prend sa place.
- Sans caméra, la souris prend le relais: clic-glisser = cadre.
- Touches: `a` aides (coins et bras des L), `v` caméra en transparence, `f` plein écran.
- Seuils à ajuster selon ta main: `angleLMin`, `angleLMax`, `opposition`, `doigtsReplies`, `tailleMin`, `lissage`.

## Lancer
Depuis la racine du repo: `npm run dev`, puis http://localhost:5500/experiences/exp-02_viewfinder/ dans Chrome. Cliquer pour activer la caméra.

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v1 | Cadre formé par deux L, image générée derrière le noir | | |

## Accidents et surprises

## Prochaine piste
Remplacer l'image par un film.
