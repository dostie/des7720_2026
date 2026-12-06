# exp-04, Voyeur

## Intention de design
Canvas plein écran, responsive, découpé en tuiles comme un flipboard. Regarder révèle l'envers du décor: là où le regard passe, les tuiles basculent et montrent l'image cachée derrière. Elles se referment ensuite en laissant une traîne, jusqu'à ce que l'espace redevienne opaque. Le nom vient de l'ironie du dispositif: la caméra te regarde regarder.

## Mécanisme
- La grille remplit l'écran avec des tuiles carrées d'environ `tuile` px et se recalcule au redimensionnement.
- Le regard ouvre les tuiles dans un rayon (`rayon`, en tuiles), à condition de s'y attarder: une tuile s'ouvre après `delaiOuverture` ms de regard soutenu, plus vite au centre qu'au bord. Un regard qui ne fait que passer n'ouvre rien, ce qui évite le scintillement. Le bord est irrégulier (`rayonFlou`).
- Une tuile qui n'est plus regardée se referme après `traine` ms (avec une variation `alea`): c'est la traîne.
- **Deux états selon le capteur** (bloc `MODES` de `sketch.js`). La souris est précise et sans effort: balayer ne coûte rien. Le regard est imprécis et fatigue l'œil: un coup d'œil doit suffire et l'image révélée doit rester. Mode regard (caméra calibrée): ouverture après 250 ms, traîne de 20 s (variation 6 s). Mode souris: ouverture après 450 ms, traîne de 10,5 s (variation 4,5 s). Le mode actif et ses valeurs s'affichent dans l'aide.
- **L'image révélée** n'a pas de joints: les tuiles ouvertes se rejoignent en un seul morceau d'image, comme un trou dans un mur. Les joints noirs ne restent que sur les tuiles fermées. Un flou de périphérie existe (`flou`, rayon en px, avec `netRayon` et `netTransition` pour la zone nette) mais il est désactivé pour l'instant (`flou: 0`): il était désagréable. Ce qui est révélé reste révélé longtemps avant que les tuiles se referment (voir les deux états ci-dessous).
- Le basculement est un demi-tour autour de l'axe horizontal de la tuile (`dureeBascule`, lent au début et à la fin), avec une ombre quand elle est de profil. Le point de regard glisse au lieu de sauter (`vitesseMax`).
- **Le regard** vient de la caméra. MediaPipe repère le visage et les iris. Quatre mesures en sortent: la position de l'iris dans l'œil (horizontale et verticale) et l'orientation de la tête (nez par rapport au milieu des yeux). Une calibration de 5 points relie ces mesures à l'écran (régression linéaire: x selon l'iris horizontal et le lacet, y selon l'iris vertical et le tangage). Le regard est ensuite lissé: très lissé quand il est immobile, rapide quand il saute. Les clignements sont ignorés.
- **Calibration:** un clic active la caméra. Quand ton visage est vu, 5 points apparaissent un par un (centre, puis les quatre coins); pose les yeux sur chaque point sans bouger la tête. Un clic pendant que tu regardes la souris ajoute un point et affine l'ajustement.
- **Repli:** la souris joue le regard tant que la caméra n'est pas calibrée, ou avec la touche `m`.
- Le fichier à afficher se règle dans `REGLAGES.media`: une image ou un film (.mp4, .webm, .mov) dans ce dossier. Pour l'instant `assets/image.jpg` est une photo prise au Vietnam (2400 px de large, métadonnées retirées).
- **Choix de la caméra:** `k` ouvre la liste des caméras (clic ou chiffre pour choisir). Le choix est mémorisé sur cet appareil et lance une nouvelle calibration.
- Les consignes de mise en route (visage, calibration) s'affichent au centre de l'écran.
- **Version et build:** l'aide (touche `a`) affiche en bas à gauche le numéro de version, le build (date et heure de modification de `sketch.js`, lue automatiquement) et les modifications de cette version. Le numéro et la liste sont dans `VERSION`, au début de `sketch.js`.
- Touches: `a` aides, `f` plein écran, `v` aperçu de la caméra, `k` choisir la caméra, `c` recalibrer, `m` souris.
- Réglages du rythme: `dureeBascule` et `vitesseMax` (communs), `delaiOuverture`, `traine` et `alea` (dans `MODES`, un bloc par capteur).
- Réglages de l'image révélée: `flou`, `netRayon`, `netTransition`, `vitesseNet`.
- Réglages du regard: `pointsCalibration`, `dureePoint`, `attentePoint`, `ridge`, `ecartMin`, `lissageRegardMin`, `lissageRegardMax`, `vitesseRapide`, `clignement`.

## Lancer
Depuis la racine du repo: `npm run dev`, puis http://localhost:5500/experiences/exp-04_voyeur/ dans Chrome. Cliquer pour activer la caméra. Optionnel, pour travailler hors ligne: `sh telecharger-modele.sh` (une fois, depuis ce dossier). Sans ce fichier, le modèle est téléchargé depuis Google au chargement.

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v0 | Tuiles flipboard, la souris joue le regard, traîne avant que l'espace redevienne opaque | | |
| v1 | Le regard vient de la caméra (iris + tête), calibration sur 5 points, la souris reste en repli | | |
| v2 | Image révélée sans joints, floue à la périphérie et nette autour du regard | | |
| v3 | Flou portable (Safari), choix de la caméra, consignes au centre, rythme ralenti: ouverture après un regard soutenu, basculement adouci, regard qui glisse | | |
| v3.1 | Version et build affichés dans l'aide | | |
| v3.2 | Flou désactivé, ce qui est révélé reste révélé 3 fois plus longtemps | | |
| v4 | Deux états selon le capteur: regard (ouverture 250 ms, traîne 20 s) et souris (450 ms, 10,5 s) | | |

## Accidents et surprises

## Prochaine piste
Juger la précision du regard et ajuster la calibration (plus de points, ou une calibration continue).
