# exp-02, viewfinder

## Intention de design
Canvas plein écran, responsive. Détection des mains. Fond noir. Quand on pose les mains pour former un carré, comme un chef opérateur qui cadre un plan, on ouvre une fenêtre sur un film qui joue en arrière. On débute avec une image.

## Mécanisme
1. **Poser.** Chaque main fait un L (pouce + index tendus à peu près à angle droit, les autres doigts repliés), aux coins opposés d'un rectangle. Quand les deux L restent stables un demi-seconde, le cadre se pose et reste là, même si on baisse les mains. Pour en poser un nouveau, on défait les L puis on les refait.
2. **Déplacer.** On pince à l'intérieur du cadre, comme avec des pincettes, et on glisse.
3. **Étirer.** On pince un coin: le coin opposé reste en place. Avec deux mains sur deux coins opposés, les deux coins suivent les mains (agrandir et déplacer d'un seul geste). L'inclinaison ne change pas pendant l'étirement.
4. **Effacer.** Une main ouverte qui balaie la largeur de l'écran efface le cadre (même geste que la Harpe).
- Le monde reste fixe derrière le noir: bouger le cadre révèle une autre partie de l'image, comme un viseur.
- Retour visuel: un anneau suit chaque main et se referme quand on pince; un coin à portée ou tenu s'entoure; les repères du cadre grandissent pendant la pose.
- Souris (sans caméra ou en complément): glisser dans le vide = nouveau cadre, glisser dedans = déplacer, glisser un coin = étirer, double-clic ou `Échap` = effacer.
- Le fichier à afficher se règle dans `REGLAGES.media` de `sketch.js`: une image ou un film (.mp4, .webm, .mov) déposé dans ce dossier, par exemple `assets/image.jpg`. Pour l'instant, `assets/image.jpg` est une photo de terrasses de montagne prise au Vietnam (réduite à 2400 px de large, métadonnées retirées), en attendant un film. S'il n'existe pas, une image générée prend sa place.
- Touches: `a` aides, `v` caméra en transparence, `f` plein écran, `x` ou `Échap` effacer.
- Seuils à ajuster selon ta main: `angleLMin`, `angleLMax`, `opposition`, `doigtsReplies`, `delaiPose`, `stabilite`, `pincementOn`, `pincementOff`, `rayonCoin`, `balayageLargeur`.

## Lancer
Depuis la racine du repo: `npm run dev`, puis http://localhost:5500/experiences/exp-02_viewfinder/ dans Chrome. Cliquer pour activer la caméra.

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v1 | Cadre formé par deux L, image générée derrière le noir | | |
| v2 | Le cadre se pose et reste; pincement pour le déplacer, coins pincés pour l'étirer, balayage pour l'effacer | | |

## Accidents et surprises

## Prochaine piste
Remplacer l'image par un film.
