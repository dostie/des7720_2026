# Cheminement, d'une expérimentation à l'autre

Un fil qui traverse mes expérimentations, en classe et en autonomie. Chaque étape renvoie à son journal. Les phrases entre guillemets ou reprises telles quelles viennent de mes notes (orthographe corrigée).

## Ce qui revient (à confirmer)
- Une idée de départ: une fenêtre qui s'ouvre sur un autre monde, avec la caméra comme capteur (cours 1).
- Le capteur change le corps de l'usager: yeux, bras, mouvement circulaire. À chaque essai, la fatigue est la première chose que je note (Voyeur, Store, Décape).
- Calibrer l'expérience selon le mode de capture (souris, regard, main) fait partie du design.
- Les itérations se font avec un agent conversationnel, pour travailler les idées sans me préoccuper de la syntaxe de p5.js.

## 1. Cours 1, 16 novembre (en classe)
Journal: [cours 1](2026-11-16_cours-01.md)
- L'idée de départ: dessiner avec les doigts, devant la caméra, une fenêtre qui s'ouvre sur un autre monde (image ou vidéo). En pointant la fenêtre, on y entre, et dans cet autre monde on peut dessiner une autre fenêtre. Et ainsi de suite.
- Premier essai avec p5.js: un rectangle avec contour qui suit la souris et laisse une trace.
- Piste: utiliser la caméra pour révéler une image, puis une vidéo.

## 2. Cours 2, 23 novembre (en classe)
Journal: [cours 2](2026-11-23_cours-02.md)
- Thème: friction et résistance. Exercice 3 (conditions, animations et sons).
- Inspiration: James Murphy (LCD Soundsystem), le son désagréable des tourniquets du métro de New York, transformé en ensemble harmonique et mélodie.

## 3. Cours 3, 30 novembre (en classe)
Journal: [cours 3](2026-11-30_cours-03.md)
- Thème: friction en contexte. Les cinq principes (inconfort, délai, engagement du corps, non-positif, imprévisibilité) et quatre questions pour évaluer la friction (intention, proportion, autonomie, accessibilité).
- Activités d'équipe (échange d'un objet avec contrainte, app de rencontre, app de musique). Observation: la contrainte prenait parfois le dessus sur le décompte, ou ralentissait les échanges.
- Référence: Built for Mars.
- Exercice 4 (délais et boucles) et exp-01 (friction).

## 4. Semaine 3, 6 décembre (autonome)
Journaux: [synthèse de la semaine 3](2026-11-30_semaine-03.md), [Harpe](2026-12-06_exp-harpe.md), [Voyeur](2026-12-06_exp-voyeur.md)
- Décision: utiliser un agent conversationnel pour itérer sur des idées générales, sans me préoccuper de la syntaxe de p5.js, après quatre semaines de cours, trop peu pour vraiment entrer dans la zone créative.
- exp-02, [Viewfinder](../experiences/exp-02_viewfinder/): deux mains en L forment un cadre qui ouvre une fenêtre dans le noir. C'est l'idée du cours 1, avec la caméra.
- exp-03, Harpe: une corde tendue entre deux pincements. Test filmé: chaque main traçait sa ligne séparément, alors que je voulais deux pincements pour une corde.
- exp-04, Voyeur: des tuiles qui s'ouvrent là où le regard s'attarde. Mes yeux se fatiguent, le regard est nerveux, les tuiles flippent trop vite. Je pense qu'il faudrait deux états selon le mode utilisé, souris ou regard. Calibrer selon le mode de capture est à prendre en considération quand on conçoit une expérience.

## 5. Cours 4, 7 décembre (en classe)
Journal: [cours 4](2026-12-07_cours-04.md)
- Thème: tester une interaction. Atelier: une fonction par état.

## 6. Store, 13 décembre (autonome)
Journal: [Store](2026-12-13_exp-store.md)
- Une variante de Voyeur: des lattes de store vénitien, un balayage (main, bras ou souris) ouvre ou ferme, et dévoile une image ou un clip. À certains moments, le visage de l'utilisateur, capturé quelques instants avant.
- Le mouvement bas/haut est fatigant. Les lattes indépendantes brisent l'effet: le store doit bouger d'un seul bloc. Règle simple: un balayage complet révèle, le suivant cache, et le contenu change seulement quand tout est fermé.
- Variante: Store vertical (balayage latéral).
- Conclusion: manipuler des caches s'est avéré une approche pauvre. Trop de distance à balayer pour passer d'un état à l'autre, et le mouvement des lattes est difficile à contrôler. Nouvelle piste: changer d'état de façon plus locale.

## 7. Décape, 13 décembre (autonome)
Journal: [Décape](2026-12-13_exp-decape.md)
- Gratter, comme si on déchirait une couche pour révéler le contenu derrière, jusqu'au fond, où l'on découvre le visage du participant. Sept couches.
- Essai avec les mains et l'orientation de la tête (des lasers qui sortent des yeux, sans suivi des yeux, pas assez précis).
- La version à la souris est presque méditative, mais trop fatigante. Pistes: moins de mouvement circulaire, essayer une pression.

## Questions ouvertes
- Qu'est-ce qui reste de la fenêtre sur un autre monde du cours 1: le dévoilement (Voyeur, Store, Décape) ou l'entrée dans le monde?
- Quel geste n'est pas fatigant, pour un capteur donné?
