# exp-07, Décape

On gratte avec la souris pour retirer des couches d'image, comme on décape une peinture. Sept couches: six images au hasard, et tout au fond le visage de la personne, pris au départ. Gratter longtemps au même endroit creuse couche après couche jusqu'au visage, sans toucher au reste.

Né d'un constat sur [Store](../exp-05_store/README.md): à force d'insister sur l'idée du store vénitien, l'effet imaginé ne venait pas. Ici le geste est libre (gratter, frotter) et n'impose aucune distance à parcourir.

## Mécanisme
- Une carte de profondeur (une valeur par petite cellule de l'écran) mémorise jusqu'où on a gratté. Le pinceau suit la souris et ajoute de la profondeur là où il passe.
- Ce qui se voit à chaque endroit est la couche qui correspond à sa profondeur. Les couches profondes résistent un peu plus (`effort`), et plus on bouge vite, plus on gratte (`vitesse`).
- Le bord de chaque couche est déchiré (bruit), avec un liseré de papier clair et une ombre portée sur la couche dessous.
- Au départ, après le clic, la caméra attend une image où le visage est net, centré, les yeux ouverts, sans main ni bras dans l'image. Le fond est flouté, le visage reste net.
- Quand le visage couvre 40 % de l'écran pendant 10 s, on recommence avec de nouvelles images et un nouveau visage (touche `r` pour recommencer tout de suite).
- Les images sont celles de Store (`../exp-05_store/medias.json`) et, avec le réseau, des photos de Picsum.

## Vie privée
L'image du visage reste en mémoire pendant l'expérience, jamais enregistrée ni envoyée.

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v0 | Sept couches, souris, bord déchiré, visage pris au départ | | |
| v1 | Grattage plus sensible (0,6 s, vitesse 3), la couche s'amincit avant de se déchirer, plus d'avertissement sur la photo du visage | Rien n'apparaissait derrière la première image | La personne ne sait pas qu'on prend son visage |
| v2 | Décapant plus puissant: pinceau plus large (0,11), 0,3 s pour traverser une couche, couches profondes moins dures (0,1), vitesse 2 | Plus de puissance demandée | |

## Accidents et surprises

## Prochaine piste
- Brancher la caméra comme pinceau (le mouvement du corps gratte).
- En réserve: des morceaux d'image qui tombent avec la gravité quand ils sont déchirés.
