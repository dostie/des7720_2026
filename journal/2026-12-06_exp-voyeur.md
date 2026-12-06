# Journal, 2026-12-06, expérimentation: Voyeur

Dossier: `experiences/exp-04_voyeur/`

## Intention
Mosaïque flipboard. Un canvas plein écran responsive, divisé en tuiles. Selon l'endroit où les yeux regardent, les tuiles flippent pour révéler l'envers du décor. Les tuiles disparaissent en suivant le regard, puis derrière on laisse une traînée avant que l'espace redevienne opaque. Nom potentiel: Voyeur.

## Ce que j'ai changé
- `bc7c7fc`, v0: grille de tuiles, la souris joue le regard. Les tuiles basculent sous le regard, puis se referment après une traîne.
- `bc7c7fc`, v1: le regard vient de la caméra (iris et orientation de la tête), calibration sur 5 points. La souris reste le repli.
- `bc7c7fc`, v2: l'image révélée n'a plus de joints entre les tuiles. Elle est nette près du regard et floue à la périphérie.
- `bc7c7fc`, v3: flou qui fonctionne aussi dans Safari, choix de la caméra, consignes de calibration au centre de l'écran. Suite aux observations ci-dessous: une tuile s'ouvre après un regard soutenu (`delaiOuverture`, 450 ms), basculement de 950 ms adouci, point de regard qui glisse (`vitesseMax`), traîne plus longue (`traine`).
- `99caeb6`, v3.1: numéro de version, build et modifications affichés dans l'aide (touche a). Le build est la date de modification de `sketch.js`.
- `99caeb6`, v3.2: flou désactivé (`flou: 0`). La traîne passe de 3,5 s à 10,5 s (+200 %), la variation de fermeture de 1,5 s à 4,5 s.
- `a6c1a01`, v4: deux états selon le capteur (bloc `MODES`). Regard: ouverture après 250 ms, traîne de 20 s. Souris: ouverture après 450 ms, traîne de 10,5 s. Le mode actif est affiché dans l'aide.

## Effet observé
- Ça marche avec la souris. C'est le repli si les yeux ne marchent pas.
- Le regard par la caméra fonctionne.
- Dans Safari, le flou ne fonctionnait pas du tout.

## Observations et notes
### 2026-12-06
- Mes yeux se fatiguent.
- Les tuiles flippent trop vite et trop souvent.
- Le regard est nerveux.
- Il faut ajouter un délai intentionnel pour inviter le voyeur à se concentrer sur les zones qu'il révèle avec son regard.
- Le flou est désagréable. On le désactive pour l'instant.
- Ce qui est révélé doit rester révélé. Le délai avant que ça s'obscurcisse à nouveau doit être augmenté de 200 %.
- La traînée, restant affichée trop brièvement, force l'utilisateur à constamment balayer le canvas pour révéler l'image. Avec le regard, c'est fatigant. Avec la souris, le balayage est possible sans grand effort. Je pense qu'il faudrait deux états selon le mode utilisé: souris vs gaze.
- Calibrer l'expérience selon le mode de capture est à prendre en considération quand on conçoit une expérience.

## Accident
Erreur, surprise, comportement inattendu. Qu'est-ce qu'il ouvre?

## Prochaine piste
Ce que je veux essayer ensuite.
