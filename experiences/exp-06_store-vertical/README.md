# exp-06, Store vertical

Variante de [Store](../exp-05_store/README.md). Né d'une observation du 2026-12-13: le mouvement bas/haut du store vénitien est fatigant pour l'usager. Ici les lattes sont **verticales** et le balayage se fait **de gauche à droite** (ou l'inverse), avec la souris, la main ou le bras devant la caméra.

## Mécanisme
- Même moteur que Store v10: balayage compté seulement quand il traverse le cadre, ouvrir puis fermer en alternance, l'image change quand le store se referme, visages de plus en plus fréquents, son du clip lié à l'ouverture, écran d'entrée pour la caméra, le micro et le son.
- Les lattes sont placées le long de la largeur. La position des mains, du mouvement et de la souris est lue sur l'axe horizontal (l'image de la caméra est en miroir, comme à l'écran).
- Les images et les clips sont ceux de Store (`../exp-05_store/medias.json`): rien n'est dupliqué.

## Vie privée
Comme Store: l'image du visage reste en mémoire pendant l'expérience, jamais enregistrée ni envoyée; le micro ne sert qu'à lire un niveau.

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v0 | Lattes verticales, balayage latéral; le reste vient de Store v10 | | |
| v1 | Une image est préchargée derrière le store dès l'ouverture; pas de vidéos pour l'instant | | |
| v2 | Le store bouge d'un seul bloc; le visage reste aussi longtemps que les autres images; l'image change seulement une fois le store refermé et immobile | | |

## Accidents et surprises

## Prochaine piste
- Régler la distance du balayage (`balayage.souris`, `main`, `mouvement`) selon ce que le bras fait vraiment de gauche à droite.
