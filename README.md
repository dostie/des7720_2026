# DES7720 - Atelier de design d'expériences interactives 1 (partie 2)

Ce repo documente les expérimentations dans le cadre du cours DES7720 - Atelier de design d'expériences interactives 1 donné par le professeur Junior Vigneault à l'automne 2026.

Thème de la partie 2: **le code comme matière**. Le code (p5.js) sert à fabriquer, observer et réfléchir. Chaque version est une hypothèse de design, chaque commit en explique l'intention.

## Structure

| Dossier | Contenu |
|---|---|
| `journal/` | Un fichier par séance de cours, par expérimentation personnelle et par semaine (synthèse) (intention, changements, effets, accidents, prochaine piste), liste de tous les journaux dans `journal.html` |
| `experiences/` | Les expérimentations p5.js: un dossier par expérience (`exp-XX_nom/`, avec son README) et un dossier par cours (`cours_N/`) pour les exercices donnés par Junior, gardés tels que fournis puis travaillés avec des commits |
| `projet/01_video/` | Prototype vidéo (10 %) |
| `projet/02_interactif/` | Prototype interactif final (20 %) |
| `projet/03_tests/` | Observations et réactions lors des tests |
| `processus/` | Matériau du document de processus et bilan réflexif (20 %) |
| `docs/` | Plan de cours résumé, calendrier, évaluation, conventions |

## Index des expérimentations

<!-- INDEX:DEBUT (généré par `npm run timeline`, ne pas modifier à la main) -->
| Date | Cours | Nom | Intention |
|---|---|---|---|
| 2026-11-16 | cours 1 | [exercice 1, intro p5.js](experiences/cours_1/exercice_1.html) |  |
| 2026-11-16 | cours 1 | [exercice 2, dessiner avec une photo](experiences/cours_1/exercice_2.html) |  |
| 2026-11-16 | cours 1 | [exp-00 prise en main](experiences/exp-00_prise-en-main/) | Test d'installation. Si on voit un cercle blanc qui suit la souris, un point orange qui traverse l'écran et une ligne de texte avec la ve... |
| 2026-11-23 | cours 2 | [exercice 3, conditions, animations et sons](experiences/cours_2/exercice_3.html) |  |
| 2026-11-30 | cours 3 | [exercice 4, délais et boucles](experiences/cours_3/) |  |
| 2026-11-30 | cours 3 | [exp-01 friction](experiences/exp-01_friction/) |  |
| 2026-11-30 | cours 3 | [exp-02 viewfinder](experiences/exp-02_viewfinder/) | Canvas plein écran, responsive. Détection des mains. Fond noir. Quand on pose les mains pour former un carré, comme un chef opérateur qui... |
| 2026-11-30 | cours 3 | [exp-03 harpe](experiences/exp-03_harpe/) | Tu pinces pouce + index des deux mains: une corde se tend entre tes deux pincements. Quand tu relâches l'un des deux, la corde est fixée ... |
| 2026-11-30 | cours 3 | [exp-04 voyeur](experiences/exp-04_voyeur/) | Canvas plein écran, responsive, découpé en tuiles comme un flipboard. Regarder révèle l'envers du décor: là où le regard passe, les tuile... |
| 2026-12-07 | cours 4 | [exercice 4 complété, délais et boucles](experiences/cours_3_complete/) |  |
| 2026-12-07 | cours 4 | [exercice 5, une fonction par état](experiences/cours_4/) |  |
| 2026-12-07 | cours 4 | [exp-05 store](experiences/exp-05_store/) | Une variante de Voyeur: au lieu du regard, le geste. Un store vénitien plein écran, lattes horizontales fermées avec une fente de lumière... |
| 2026-12-07 | cours 4 | [exp-06 store vertical](experiences/exp-06_store-vertical/) | Variante de [Store](../exp-05_store/README.md). Né d'une observation du 2026-12-13: le mouvement bas/haut du store vénitien est fatigant ... |
| 2026-12-07 | cours 4 | [exp-07 decape](experiences/exp-07_decape/) | On gratte avec la souris, les mains ou l'orientation de la tête pour retirer des couches d'image, comme on décape une peinture. Sept couc... |
| 2026-12-14 | cours 5 | [exp-08 tout va bien](experiences/exp-08_tout-va-bien/) | Reprise de Store, avec une autre entrée: l'approche au lieu du balayage. Une fenêtre plein pied, stores fermés. En s'approchant, les latt... |
| 2026-12-21 | Dépôt projet final | [l'expérimentation p5.js, exp-08 tout va bien](experiences/exp-08_tout-va-bien/) | Reprise de Store, avec une autre entrée: l'approche au lieu du balayage. Une fenêtre plein pied, stores fermés. En s'approchant, les latt... |
| 2026-12-21 | Dépôt projet final | maquette situationnelle (photomontage, peut-être une vidéo): une personne devant la grande fenêtre |  |
<!-- INDEX:FIN -->

## Jalons

Voir `docs/calendrier.md`. Les jalons sont marqués par des tags Git (`video-v1`, `final-v1`).
