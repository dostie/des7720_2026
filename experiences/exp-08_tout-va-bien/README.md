# exp-08, Dopamine (Tout va bien?!)

## Intention de design
Reprise de Store, avec une autre entrée: l'approche au lieu du balayage. Une fenêtre plein pied, stores fermés. En s'approchant, les lattes s'entrouvrent sur un écran de nouvelles qui ne s'arrête jamais. Un balayage fait passer à la suivante, toujours un peu plus alarmante. De temps en temps, au hasard, une image douce arrive (un bébé, un champ de fleurs). Un petit compteur, dans un coin de la vitre, additionne le temps passé devant la fenêtre.

Le propos: reproduire en grand format la mécanique des algorithmes de réseaux sociaux, qui carburent au sensationnalisme et à la colère (vrais ou faux), avec la récompense variable pour faire rester. Pendant ce temps, on regarde moins ce qui nous entoure.

## Mécanisme
- **Approche**: la caméra mesure la largeur du visage (d'une joue à l'autre, en part de la largeur de l'image). S'approcher ouvre les stores, reculer les ferme, personne devant la fenêtre = fermés. Réglages `camera.visage` (`loin`, `pres`). La touche `c` calibre sur la position actuelle. La molette et les flèches haut/bas restent en secours et l'emportent 2 s sur la caméra.
- **Invitations**: quand les stores se referment devant une personne (tête tournée, recul), l'explosion pop-art affiche une invitation parmi trois (ALLEZ, ENCORE UN PEU!, REVENEZ VOIR ÇA!, VOUS ALLEZ TOUT RATER!), une autre à chaque fermeture (`REGLAGES.invitations`). Tout est au vouvoiement. Jamais de logo ni d'invitation stores ouverts. Au départ: écran noir, autorisation de la caméra, le logo tombe, puis des aides (RECULEZ!, ENCORE UN PEU, C'EST BON!) amènent la personne à 1 m (`REGLAGES.guides`). Pas de voix: le son est réservé à la vidéo.
- **Son**: celui des vidéos suit l'ouverture, presque muet stores fermés, plein volume à 100 % (`REGLAGES.son`, touche m pour couper). Clips de test dans `assets/` (webm synthétiques, tons différents).
- **Clips**: `medias.json` liste les clips du dépôt (sous licence ouverte). Les clips non redistribuables vont dans `assets/local/` et se listent dans `medias.local.json` (même forme, noms de fichiers seulement); git les ignore, la page les charge depuis l'ordinateur. Sources, auteurs et licences: `CREDITS.md`.
- **Stores**: des lattes à ressort reliées entre elles (comme dans Store). Fermées, elles portent le titre.
- **Balayage**: balayer la main à l'horizontale devant la caméra (la base du majeur doit traverser 30 % de l'image en moins de 0,6 s), ou glisser vite à la souris, ou flèches gauche/droite, ou espace. La nouvelle glisse hors du cadre, la suivante entre.
- **Intensité** (0 à 1): ce que l'algorithme croit que la personne veut. Elle monte à chaque balayage, plus vite si la personne est restée plus de 3 s sur la nouvelle, et ne redescend pas. Elle gouverne la teinte rouge, la vitesse de la bande défilante, le niveau des titres et la secousse de l'image.
- **Récompense variable**: après au moins 2 nouvelles, à chaque balayage une chance sur 5 environ qu'une image douce arrive; garantie au bout de 9. Jamais deux de suite. L'intensité ne redescend pas après (`retombee: 0`), c'est un réglage à essayer.
- **Compteur**: tourne tant que les stores sont assez ouverts (`seuilRegard`).
- Tous les réglages sont dans `REGLAGES`, en haut de `sketch.js`. Touches: `a` aide (version, build, intensité, état de la caméra), `c` calibrer la distance, `k` autre caméra, `v` aperçu de la caméra, `f` plein écran, `r` recommencer.
- **Vie privée**: l'image de la caméra n'est ni enregistrée ni envoyée; elle sert seulement à mesurer le visage et la main.

## Vidéos
Tant que `medias.json` est vide, le sketch génère des images de remplacement (rouge pour les nouvelles, pastel pour les images douces). Pour de vrais clips:
1. Déposer des fichiers dans `assets/nouvelles/` et `assets/positif/` (clips courts en boucle, 10 à 30 s, H.264, 720p suffit, sans son nécessaire: ils jouent muets).
2. Les lister dans `medias.json`: `{ "nouvelles": ["incendie.mp4"], "positifs": ["bebe.mp4"] }`.

Droits et dépôt: n'utiliser que des clips libres de droits (Pexels, Pixabay, Wikimedia, Archive.org) ou les tiens. Le `.gitignore` exclut les `.mp4`, donc ils restent sur ton ordinateur et ne seront pas en ligne sur GitHub Pages (la démo en classe fonctionne en local). Éviter `.webm`, qui serait versionné.

## Lancer
Depuis la racine du repo: `npm run dev`, puis http://localhost:5500/experiences/exp-08_tout-va-bien/

## Variantes
| Version | Changement | Effet observé | Commit |
|---|---|---|---|
| v0 | Cadre, stores à ressort, nouvelles de remplacement, intensité, récompense variable, compteur | | `c494bd9` |
| v1 | Plus de montant ni de cordon au centre; lattes fermées qui laissent filtrer l'image (`plafond` 0,9); titre pop-art années 80 | | `45a725b` |
| v2 | Titre DOPAMINE sur l'explosion pop-art, TOUT VA BIEN ?! en bandeau dessous (`titre`, `sousTitre`) | | `b011991` |
| v3 | DOPAMINE sur deux rangées; TOUT VA BIEN ?! remplace SUPER FLASH! sur l'autocollant, plus de bandeau | | `24ee4d1` |
| v4 | Caméra: distance du visage ouvre les stores, balayage de la main, calibrage (c), choix de caméra (k), aperçu (v) | | `ea52ea2` |
| v5 | Quand personne n'est devant la fenêtre, le titre défile en accroches marketing brutales (`accroches`), avec couleurs et étiquettes qui changent | | `c19d6a2` |
| v6 | Écran d'accueil (la caméra se demande au clic), intro avant l'ouverture, ouverture lente et sans saut, regard de face qui ouvre, tête tournée qui referme, accroches seulement à la fermeture, logo seulement quand la personne part | | `afff9f1` |
| v7 | Aides pop-art pour reculer jusqu'à la distance de départ X (RECULEZ!, C'EST BON!) et voix, puis approche ou regard long qui ouvre; recul et tête tournée referment; accroches seulement stores fermés; balayage de la main plus tolérant; panneau de test lisible; thème clair ou sombre selon le système (touche t) | | `fe724a5` |
| v8 | Essai d'un astérisque pop-art accroché au A du logo, retiré: l'étoile ne se lit pas comme un astérisque; le logo reste celui de la v7 | | `f6f3f79`, `4d57860` |
| v9 | Écran noir jusqu'à la caméra, puis le logo tombe; distance maximale 1 m, visage plein cadre = ouverture maximale; ouverture en rampe d'accélération; tête tournée: fermeture rapide, délai, réouverture rapide; trois invitations seulement, stores refermés; balayage plus tolérant avec diagnostics; voix retirée; son de la vidéo selon l'ouverture; clips de test | | `57254f3` |
| v10 | Tête tournée mesurée par rapport à la position de face (neutre apprise pendant le "c'est bon", ou touche c) avec hystérésis; visage plein cadre plafonné à une largeur absolue (`pleinMax`) et ouverture par la distance qui monte plus tôt; le logo tombe et reste pendant l'intro avant les aides | | `2305061` |
| v11 | Clips locaux non redistribuables (`assets/local/`, `medias.local.json`), ignorés par git; `CREDITS.md` pour les sources et licences | | `e1d8450` |
| v12 | Interaction repensée d'après la capture de séance: plus de calibrage; le logo pulse sans personne et tombe quand la personne est bien placée; stores mi-fermés, puis 3 s de regard ou approche ouvrent à 100 % (lent puis rapide); ils ne se referment que si la tête pivote; vidéo en boucle puis enchaînée au-delà de 50 %; son à 10 % minimum; balayage haut-bas ou gauche-droite sans animer les stores; plus de VRAI/FAUX, d'accroches ni de rebord gris | | `05b2531` |

## Transparence sur l'assistance

Le concept, la direction artistique, les titres, les règles d'interaction et toutes les décisions de design sont de Sébastien Dostie. Il a aussi testé chaque version devant la caméra et orienté la suite à partir de ses observations. Claude (Anthropic, modèle Sonnet 5.5) a assisté sur le plan technique:

- écriture et révision du code p5.js et de l'intégration de MediaPipe (distance du visage, direction de la tête, balayage de la main), à partir des règles décrites par l'auteur;
- organisation des fichiers: structure du dossier, manifestes `medias.json` et `medias.local.json`, page d'aperçu des clips;
- traitement des clips avec ffmpeg: extraits, cadrages, normalisation du son, retrait des métadonnées, floutage de l'adresse sur les enveloppes;
- tenue de `CREDITS.md` d'après les sources indiquées par l'auteur, sans vérification indépendante des licences;
- rédaction des messages de commit et du tableau d'historique, relus et validés par l'auteur avant chaque commit;
- vérifications de confidentialité avant publication.

Claude n'a ni commité ni publié sans l'accord explicite de l'auteur.

## Suite prévue
- Réaction du visage (surprise, froncement) pour nourrir l'intensité, avec les blendshapes du détecteur de visage.
- Vrais clips, son (ambiance d'alerte qui monte, soupir de soulagement pour l'image douce).
