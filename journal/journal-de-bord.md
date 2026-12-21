# Journal de bord, DES7720 partie 2

Un seul fil chronologique qui traverse tous les journaux (cours, expérimentations, synthèse de semaine, cheminement). Les journaux d'origine restent intacts: chaque entrée ci-dessous renvoie à sa source. Les phrases entre guillemets viennent de mes notes (orthographe corrigée). Les étiquettes et les thèmes sont des hypothèses de lecture, à confirmer ou à corriger.

Étiquettes: `friction` `fatigue` `dévoilement` `capteur` `visage` `délai` `son` `méthode` `ancrage`

---

## Semaine 1

### 16 novembre, cours 1 (en classe)
Source: [cours 1](2026-11-16_cours-01.md)
- Thème du cours: le code comme matière, prise en main de p5.js et GitHub.
- L'idée de départ, déjà là: dessiner avec les doigts, devant la caméra, une fenêtre qui s'ouvre sur un autre monde. En la pointant, on y entre, et dans cet autre monde on peut dessiner une autre fenêtre.
- Premier essai: un rectangle avec contour qui suit la souris et laisse une trace.
- Piste notée: utiliser la caméra pour révéler une image, puis une vidéo.
- Étiquettes: `dévoilement` `capteur`

## Semaine 2

### 23 novembre, cours 2 (en classe)
Source: [cours 2](2026-11-23_cours-02.md)
- Thème: friction et résistance. Exercice 3 (conditions, animations et sons).
- Inspiration: James Murphy (LCD Soundsystem), le son désagréable des tourniquets du métro de New York, transformé en ensemble harmonique et mélodie.
- Deuxième contact avec p5.js, à la recherche de repères. Je me dis déjà qu'en quatre cours, il est impossible d'absorber la syntaxe et toutes les bibliothèques: j'utiliserai un agent pour le code, l'intégration et le déploiement, et je garde l'idéation, la conception et l'itération.
- Les sections intention, effet, accident et prochaine piste de l'exercice 3 ne sont pas remplies.
- Étiquettes: `friction` `son` `méthode`

## Semaine 3

Synthèse de la semaine: [2026-11-30_semaine-03.md](2026-11-30_semaine-03.md)

### 30 novembre, cours 3 (en classe)
Source: [cours 3](2026-11-30_cours-03.md)
- Thème: friction en contexte. Cinq principes (inconfort, délai, engagement du corps, non-positif, imprévisibilité) et quatre questions pour évaluer la friction (intention, proportion, autonomie, accessibilité).
- Activités d'équipe: échange d'un objet en 30 s avec une contrainte, puis app de rencontre et app de musique. Observation: « parfois, la contrainte prenait le dessus sur le décompte », ou ralentissait les échanges.
- Référence: Built for Mars.
- Exercice 4 (délais et boucles) et exp-01 (friction). Le journal d'exp-01 est un squelette vide, comme son README.
- Étiquettes: `friction` `délai`

![Tableau blanc, sujet 01: app de rencontre, swipe](media/app-rencontre_swipe-shred_flou.jpg)

![Tableau blanc, sujet 02: app de musique, ad-lib randomizer](media/app-musique_ad-lib-randomizer_flou.jpg)

### 6 décembre, Harpe (autonome)
Source: [Harpe](2026-12-06_exp-harpe.md)
- Une corde tendue entre deux pincements, puis jouée avec les doigts ou d'une seule main.
- Premier test filmé: chaque main traçait sa ligne séparément, alors que je voulais deux pincements pour une corde. Corrigé en v1.
- Une main ouverte qui balaie l'écran efface tout.
- Mise de côté après le 6 décembre, sans suite pour l'instant: « j'y reviendrai un jour ». Elle revient au cours 5 avec la piste du zip-it.
- Étiquettes: `capteur` `son`

### 6 décembre, Viewfinder (autonome)
Source: [Viewfinder](2026-12-06_exp-viewfinder.md)
- Deux mains en L forment un cadre, comme un chef opérateur, qui ouvre une fenêtre dans le noir. C'est l'idée du cours 1, enfin avec la caméra.
- Le cadre se pose, se déplace au pincement, s'étire par les coins.
- Première expérimentation avec MediaPipe et début de ma recherche sur cadrer un regard: la souche de Voyeur, puis de Store, Décape et Dopamine.
- Étiquettes: `dévoilement` `capteur`

### 6 décembre, Voyeur (autonome)
Source: [Voyeur](2026-12-06_exp-voyeur.md)
- Des tuiles qui s'ouvrent là où le regard s'attarde, pour révéler une image. La souris sert de repli.
- Observations: « mes yeux se fatiguent », « le regard est nerveux », les tuiles flippent trop vite. Ce qui est révélé doit rester révélé plus longtemps.
- Décision: un délai intentionnel pour inviter à se concentrer, puis deux états selon le capteur (regard, souris).
- Principe retenu: calibrer l'expérience selon le mode de capture fait partie du design.
- Décision de méthode (synthèse de la semaine 3): itérer avec un agent conversationnel, sans me préoccuper de la syntaxe de p5.js, parce que quatre semaines de cours sont trop peu pour entrer dans la zone créative.
- Étiquettes: `fatigue` `dévoilement` `capteur` `délai` `méthode`

## Semaine 4

Synthèse de la semaine: [2026-12-07_semaine-04.md](2026-12-07_semaine-04.md)

### 7 décembre, cours 4 (absent)
Source: [cours 4](2026-12-07_cours-04.md)
- Thème: tester une interaction. Atelier: une fonction par état.
- Cours manqué, rien à signaler.

### 13 décembre, Store et Store vertical (autonome)
Source: [Store](2026-12-13_exp-store.md)
- Variante de Voyeur: des lattes de store vénitien, un balayage de la main, du bras ou de la souris ouvre ou ferme. À certains moments, on dévoile le visage de l'utilisateur, capturé quelques instants avant. Store est aussi un jeu de mots sur storage.
- Douze versions. Règle trouvée: un balayage complet révèle, le suivant cache, et le contenu change seulement quand tout est fermé.
- Observations: le mouvement bas/haut est fatigant, les lattes indépendantes brisent l'effet.
- Conclusion: manipuler des caches est une approche pauvre (trop de distance à balayer, mouvement des lattes difficile à contrôler). Nouvelle piste: changer d'état de façon plus locale.
- Étiquettes: `fatigue` `dévoilement` `visage` `délai` `capteur`

### 13 décembre, Décape (autonome)
Source: [Décape](2026-12-13_exp-decape.md)
- Gratter, comme déchirer une couche pour révéler ce qui est derrière. Sept couches, et au fond le visage du participant, pris discrètement au départ.
- Essai des mains et de l'orientation de la tête comme pinceaux (des « lasers qui sortent des yeux », sans suivi des yeux, pas assez précis).
- Observation: la version avec la tête et les mains est « presque méditative », mais le geste à la souris est trop fatigant.
- Pistes: moins de mouvement circulaire, essayer une pression. En réserve: des morceaux d'image qui tombent avec la gravité.
- Étiquettes: `fatigue` `dévoilement` `visage` `capteur`

## Semaine 5

Synthèse de la semaine: [2026-12-14_semaine-05.md](2026-12-14_semaine-05.md)

### 14 décembre, cours 5, présentation des projets (en classe)
Source: [cours 5](2026-12-14_cours-05.md)
- Pas d'idée claire de projet final: j'ai présenté devant la cohorte et Junior mes explorations avec MediaPipe, en commençant par la Harpe.
- Harpe: le pincement dans l'espace pour créer des cordes de longueurs différentes, donc des notes différentes, a été bien reçu. De la discussion est née une piste: un collègue évoque de jouer avec le dialogue de politiciens, et l'idée devient un geste de « zip-it »: pincer puis balayer latéralement pour fermer les lèvres de quelqu'un qu'on ne veut plus entendre. Piste aimée, mais elle demande du temps pour trouver un vrai sens.
- Parcours Voyeur: présenté à rebours, de Décape (le plus récent) jusqu'à Voyeur. Belle conversation. Store a eu le meilleur effet.
- Retour de Junior: passer de l'expérimentation technique à un ancrage dans une expérience qui a une raison d'être. Je suis d'accord, mais je n'ai pas encore trouvé l'idée.
- Piste pour ancrer Store: la fenêtre sur l'extérieur comme façon de changer de canal de nouvelles météo, pour répondre à « il fait beau aujourd'hui? ».
- Test: présenté seul, en démo. Avec du recul, des petits ateliers où chacun essaie auraient permis de capter la réaction des gens, plutôt que de la capter à travers moi qui présentais.
- Étiquettes: `ancrage` `son` `dévoilement` `méthode`

### 20 décembre, Dopamine (Tout va bien ?!) (autonome)
Source: README de `experiences/exp-08_tout-va-bien/` (pas de journal propre)
- Reprise de Store, avec une autre entrée: l'approche au lieu du balayage. Une fenêtre plein pied, stores fermés. En s'approchant, les lattes s'entrouvrent sur un écran de nouvelles qui ne s'arrête jamais. Un balayage fait passer à la suivante, toujours un peu plus alarmante, avec au hasard une image douce (récompense variable) et un compteur du temps passé.
- Le propos: reproduire en grand la mécanique des algorithmes d'engagement, qui carburent au sensationnalisme.
- Le titre devient Dopamine, avec Tout va bien ?! en sous-titre. Tout le texte est au vouvoiement, sans voix: le son est gardé pour les vidéos, presque muet stores fermés, plein volume stores ouverts.
- Mises en situation à plusieurs endroits (centre d'art, métro, place, forêt). La forêt ou le jardin est un geste critique: le vrai contenu est tout autour de nous.
- Onze versions en une journée, dont la mesure de la distance par la largeur du visage et l'ouverture des stores en rampe.
- Étiquettes: `ancrage` `dévoilement` `capteur` `son` `friction`

---

## Thèmes qui se dégagent (hypothèses)

### 1. La fenêtre qui s'ouvre sur un autre monde
Cours 1 (la fenêtre dessinée avec les doigts), Viewfinder (le cadre à deux L, début de la recherche sur cadrer un regard), Voyeur (les tuiles qui s'ouvrent), Store (les lattes), Décape (les couches), Dopamine (le retour de Store, ancré dans un propos). Ce qui varie, c'est le geste qui dévoile. Ce qui reste, c'est qu'on regarde derrière quelque chose.
Question que le fil pose: qu'est-ce qui reste de l'idée de départ, le dévoilement ou l'entrée dans le monde? (déjà notée dans le cheminement)

### 2. La fatigue du corps comme première observation
À chaque essai, la première chose que je note est la fatigue: les yeux (Voyeur), le mouvement bas/haut (Store), le geste circulaire (Décape). C'est le test d'un geste: est-il soutenable?
Lien à explorer avec le cours 2 et 3: la friction était un sujet de cours (inconfort, engagement du corps), mais ici la fatigue me dérange. Quelle est la différence entre une friction voulue et une friction subie?

### 3. Le délai intentionnel
Délai d'ouverture des tuiles (450 ms, puis 250 ms au regard), traîne plus longue, délai sur le balayage du store. Le cours 3 en fait un principe de friction. Dans mes essais, le délai sert surtout à calmer le capteur et à inviter à la concentration.

### 4. Le capteur dicte le design
Souris, regard, main, bras, orientation de la tête. Chaque capteur demande ses propres réglages (deux états dans Voyeur), et ses propres limites (le suivi des yeux est trop nerveux, donc la tête). Le choix du capteur est une décision de design, pas un détail technique.

### 5. Le visage de l'autre, capturé en secret
Voyeur (le titre le dit), Store (storage, la capture du voyeur), Décape (le visage au fond des sept couches). La capture discrète revient trois fois. Dans Décape, je note qu'il ne faut pas informer l'utilisateur que son image sera prise.
Question à regarder de près, parce que le cours 3 propose les critères d'autonomie et d'intention pour évaluer une friction: où passe la limite entre la surprise voulue et le manque de consentement? Pour la présentation, c'est un thème que quelqu'un va probablement soulever.

### 6. Du global au local
Store demande de balayer tout l'espace pour passer d'un état à l'autre. Décape change d'état localement, là où est le geste. Le passage de l'un à l'autre est la décision de design la plus nette de la session.

### 7. Le son
Les tourniquets du métro (cours 2), la corde de la Harpe, le son des clips à travers le store. Un fil plus mince, peut-être à reprendre.

### 9. L'ancrage dans une expérience
Le retour du cours 5 nomme ce que le fil laissait voir: sept expériences sur des gestes et des capteurs, aucune sur une situation. Deux pistes émergent: Store comme fenêtre météo du quotidien, et la Harpe avec le zip-it sur des vidéos de politiciens. Dans les deux cas, le geste existe déjà, c'est le contexte qui manque.
Question: à quelle situation de tous les jours un de mes gestes répond-il?

### 8. La méthode
Un agent conversationnel pour itérer sans la syntaxe, observations notées par version, jugements francs (« approche pauvre »). La décision du 6 décembre formalise ce que je pressentais dès le cours 2: je garde l'idéation, la conception et l'itération, et je délègue le code, l'intégration et le déploiement. À nommer dans le bilan réflexif (posture critique face aux outils, dont l'IA).

---

## Trous à combler
- Cours 2: intention, ce que j'ai changé, effet et accident vides. Seule la réflexion sur l'agent est notée.
- Viewfinder: effet observé et accident à compléter, ainsi que ce qui l'a fait quitter pour Voyeur.
- Harpe: accident vide.
- Zip-it: reste à préciser ce qu'il advient de la piste née du cours 5.
- Dopamine (exp-08): pas de journal, et la colonne « effet observé » de son README est vide.
- Synthèses des semaines 4 et 5: la section « Réflexion » est à écrire.

## Réglé
- Cours 4: manqué, rien à signaler.
- Exp-00 (test d'installation de Junior) et exp-01 (friction, jamais dépassé le modèle): rien à dire, pas de journal.
- Cours 5: rempli. La piste météo est devenue Dopamine.
- Synthèses des semaines 4 et 5: rédigées ([semaine 4](2026-12-07_semaine-04.md), [semaine 5](2026-12-14_semaine-05.md)).
- Photos: les seules images sont celles du tableau blanc du cours 3, déjà dans ce journal.
