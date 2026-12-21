// exp-08, Dopamine (Tout va bien?!)
// Intention: une fenêtre plein pied, stores fermés. En s'approchant, les lattes s'entrouvrent sur un écran de nouvelles
// qui ne s'arrête jamais. Balayer fait passer à la suivante, toujours un peu plus alarmante. De temps en temps, au hasard,
// une image douce (un bébé, un champ de fleurs) tombe, comme la récompense variable des réseaux sociaux.
// Un temps passé devant la fenêtre s'affiche discrètement dans un coin de la vitre.
//
// Mécanisme (v0, sans caméra):
//   approche = molette ou flèches haut/bas (à remplacer par la distance du visage, v1) -> ouverture des lattes
//   balayage = glisser la souris vite à l'horizontale, ou flèches gauche/droite
//   intensité (0 à 1) = ce que l'algorithme "croit" que la personne veut: elle monte à chaque nouvelle vue,
//                       plus vite si la personne est restée dessus; elle gouverne le bandeau, le ticker, les titres, la secousse
//   positif = tirage au hasard après quelques nouvelles, jamais deux de suite (récompense variable)

const VERSION = {
  numero: 'v16',
  modifs: [
    'le dossier assets/local est ignoré par défaut (réglage clipsLocaux, ou ?local=1 dans l\'adresse pour l\'essayer chez soi)',
    'une poussière de pixels années 80 suit la main: elle montre que la caméra la voit et invite à balayer',
    'plus de silence: un son d\'ambiance couvre aussi les images, les clips sans piste ou à piste vide, et l\'attente de détection',
    'le logo Dopamine tombe seul 3,5 s avant les consignes de distance; les stores s\'ouvrent plus vite quand on s\'approche; reculer après le 100 % referme les stores en proportion de la distance, et le son baisse très lentement',
    'le logo tombe 3 s après la caméra avec un jingle synthétisé style années 80; trop près: un logo demande de reculer; tête tournée: un titre provocateur tombe, puis le défilement reprend',
    'les clips muets reçoivent une bande son d\'ambiance (assets/sons/)',
    'une main qui passe devant le visage ne referme plus les stores',
    'les clips passent en flux sans fin: liste mélangée, chaque clip une fois, puis remélangée; jamais le même clip de départ au rechargement',
    'balayage plus exigeant: hors de la zone du visage, plus large que quelques visages et franc; se gratter le nez ne change plus de vidéo',
    'plus de calibrage: la distance de départ est fixe (visage et mi-poitrine dans l\'image), les aides disent de reculer; la distance ne sert qu\'à déclencher le début',
    'le logo DOPAMINE pulse quand personne n\'est là, et tombe en bas de l\'écran quand la personne est bien placée; plus aucun logo ni accroche ensuite',
    'stores à moitié fermés après le logo: 3 s de regard, ou s\'approcher, ouvre à 100 % (lent puis de plus en plus vite); ils ne se referment que si la tête pivote',
    'la vidéo joue en boucle avec un son léger (10 %) jusqu\'à 50 % d\'ouverture, puis les vidéos s\'enchaînent et le son suit l\'ouverture',
    'balayage du geste de la main (ou du bras) dans les quatre sens, sans animer les stores',
    'vers 90 % d\'ouverture les lattes deviennent floues et transparentes (effet de mise au point)',
    'plein écran un instant après l\'autorisation de la caméra (sinon au prochain clic); échap en sort, f le remet',
    'le compteur de temps devant la fenêtre avance enfin',
    'compteur lumineux années 80 en haut à gauche; bande défilante façon chaîne d\'info avec le bloc DOPAMINE',
    'plus de VRAI/FAUX, de bandeau ni de rebord gris: la bande déroulante seule, et le temps passé en petit',
    'clips locaux non redistribuables: assets/local/ et medias.local.json, ignorés par git; crédits et licences dans CREDITS.md',
    'tête tournée mesurée par rapport à la position de face (neutre apprise pendant le "c\'est bon", ou touche c), avec hystérésis',
    'le visage plein cadre est plafonné à une largeur absolue (pleinMax) et l\'ouverture par la distance monte plus tôt',
    'le logo tombe et reste pendant l\'intro, avant les aides de distance',
    'écran noir jusqu\'à ce que la caméra soit accordée, puis le logo tombe, puis les aides de distance; plus de voix (le son est réservé à la vidéo)',
    'distance maximale X = 1 m (personne visible de la tête à la mi-torse); un visage plein cadre ouvre les stores au maximum',
    'ouverture en rampe d\'accélération (regard long, rapprochement); tête tournée: fermeture rapide, délai, puis réouverture rapide',
    'ni logo ni accroche devant une personne; stores refermés: trois invitations seulement',
    'balayage de la main: détection tolérante (deux échantillons, tête libre), diagnostics dans le panneau v',
    'le son de la vidéo suit l\'ouverture (presque muet fermé, plein volume ouvert à 100 %); clips de test avec son',
    'essai d\'un astérisque accroché au A du logo, retiré: l\'étoile ne se lit pas comme un astérisque (voir l\'historique)',
    'voix (reculez, encore un peu, vous y êtes presque, c\'est bon), puis les stores s\'entrouvrent et le logo tombe (touche m: muet)',
    'la personne est guidée jusqu\'à la distance de départ X (environ 1,2 m) par des aides pop-art, puis approcher ou regarder longtemps ouvre',
    'reculer, tourner la tête ferme; les accroches n\'apparaissent que stores refermés à leur état de départ',
    'balayage de la main plus tolérant (seuil plus bas, trous de détection permis), état de la main dans le panneau v',
    'panneau de test lisible (fond sombre, version et build), thème clair ou sombre selon le système (touche t)',
    'écran d\'accueil: la caméra se demande au clic, les stores restent fermés, puis un délai d\'intro laisse voir les pixels',
    'ouverture lente, lissée et sans saut (médiane + vitesse maximale); hystérésis avant de refermer',
    'le regard (tête de face) ouvre peu à peu; la tête tournée referme; le logo ne revient que si la personne part',
    'les accroches n\'apparaissent que quand les stores se referment; curseur caché; panneau de test (v)',
    'quand personne n\'est devant la fenêtre, le titre se met à hurler des accroches (REGLAGES.accroches) pour faire revenir',
    'chaque accroche change de couleurs, de mention et d\'étiquette, avec un coup de pop à chaque changement',
    'v4: caméra (distance du visage, balayage de la main)'
  ]
};

const REGLAGES = {
  autocollant: 'TOUT VA\nBIEN ?!', // texte de l'autocollant rose
  // Le logo: il pulse quand personne n'est devant la fenêtre, puis tombe en bas de l'écran quand la personne est bien placée.
  logo: { haut: 'DOPA', bas: 'MINE', etiquette: 'NOUVEAU!', petit: '*aucune garantie' },
  palettes: [                 // couleurs de l'explosion, qui changent d'une accroche à l'autre
    { ext: [255, 226, 0], ext2: [255, 196, 0], int: [232, 0, 52], pts: [160, 0, 40] },
    { ext: [0, 210, 245], ext2: [0, 170, 230], int: [255, 0, 140], pts: [170, 0, 90] },
    { ext: [255, 90, 20], ext2: [255, 60, 0], int: [255, 226, 0], pts: [255, 160, 0] }
  ],
  // Aides pop-art pour amener la personne à la distance de départ X (avant que les stores s'ouvrent).
  guides: {
    recule: { haut: 'RECULEZ!', bas: 'PLUS LOIN!', etiquette: 'TROP PRÈS', petit: '*on vous voit trop bien' },
    encore: { haut: 'ENCORE', bas: 'UN PEU...', etiquette: 'ALLEZ!', petit: '*à petits pas' },
    presque: { haut: 'PRESQUE!', bas: 'VOUS Y ÊTES', etiquette: 'ALLEZ!', petit: '*encore un tout petit pas' },
    parfait: { haut: 'C\'EST BON!', bas: 'NE BOUGEZ PLUS', etiquette: 'REGARDEZ!', petit: '*laissez faire les stores' },
    approche: { haut: 'APPROCHEZ', bas: 'UN PEU', etiquette: 'TROP LOIN', petit: '*on ne voit rien d\'ici' }
  },
  // Son des vidéos: léger (10 %) stores fermés, il monte avec l'ouverture jusqu'à 100 % (touche m: son coupé).
  // `pleine` = ouverture moyenne des lattes à laquelle le volume est maximal.
  son: { active: true, plancher: 0.10, courbe: 1.0, pleine: 1.0, ambiance: 0.7, effets: 0.4, descente: 0.04 },   // ambiance: part du volume pour la bande son ajoutée aux clips muets; effets: volume du jingle   // 10 % stores fermés, 100 % stores ouverts; descente: part de volume perdue par seconde quand la personne recule (le son perce les lattes qui se ferment)
  paletteParfait: { ext: [70, 225, 95], ext2: [20, 190, 80], int: [255, 226, 0], pts: [230, 150, 0] },
  manifeste: 'medias.json',   // listes de noms de fichiers: nouvelles dans assets/nouvelles/, positifs dans assets/positif/
  clipsLocaux: false,         // faux: le dossier assets/local est ignoré (jamais chargé). Pour l'essayer chez soi: ajouter ?local=1 à l'adresse
  manifesteLocal: 'medias.local.json',   // même forme, noms de fichiers dans assets/local/: clips non redistribuables, jamais versionnés (git les ignore)
  hauteurLatte: 58,           // px: hauteur cible d'une latte (leur nombre s'ajuste)
  raideur: 70,                // ressort: plus grand = plus vif
  amortissement: 10,          // ressort: plus petit = plus de rebond
  couplage: 22,               // les lattes se tirent les unes les autres (cordons d'un vrai store)
  plafond: 0.9,               // part de la latte visible quand elle est fermée: le reste laisse filtrer l'image derrière (1 = opaque)
  seuilRegard: 0.15,          // ouverture moyenne à partir de laquelle la personne "regarde" (le compteur tourne)
  pasOuverture: 0.12,         // flèches: part d'ouverture par appui
  sensibiliteMolette: 0.0012,

  balayage: {
    distance: 0.22,           // part de la largeur à traverser
    duree: 700,               // ms maximum pour la traverser
    transition: 380           // ms: glissement d'une nouvelle à l'autre
  },

  positif: {
    probabilite: 0.18,        // chance, à chaque balayage, qu'une image douce arrive (après `minimum` nouvelles)
    minimum: 2,               // nouvelles minimum entre deux images douces
    maximum: 9,               // au bout de ce nombre, la récompense arrive à coup sûr
    retombee: 0.0             // de combien l'intensité redescend après une image douce (0 = jamais: le cliquet ne recule pas)
  },

  intensite: {
    depart: 0.2,
    resteSec: 3,              // rester au moins ce temps sur une nouvelle compte comme de l'intérêt
    gainReste: 0.13,          // montée si la personne est restée
    gainRapide: 0.04          // montée même si elle a passé vite: l'algorithme ne se calme jamais
  },

  // La poussière de pixels qui suit la main (années 80): elle montre que la caméra voit la main et invite à balayer.
  poussiere: {
    active: true,
    couleurs: ['#ff00aa', '#00f0ff', '#ffe600', '#ffffff', '#8a2bff'],
    taille: 9,          // côté d'un grain, en pixels d'écran
    parImage: 6,        // grains nés à chaque image, même main immobile
    parVitesse: 120,    // grains de plus par largeur d'écran parcourue: un balayage laisse une longue traînée
    duree: 1.2,         // secondes de vie d'un grain
    max: 900,
    derive: 40          // dispersion des grains, en pixels par seconde
  },

  camera: {
    visage: {
      // Largeur du visage / largeur de l'image. Distance maximale X = 1 m: la personne est visible de la tête à la mi-torse.
      // Un visage plein cadre ouvre les stores au maximum. Avec une webcam d'ordinateur: environ 0,105 à 1 m, 0,19 à 55 cm.
      // Estimation: dépend de la caméra. Pour régler juste, se placer à 1 m de l'écran et appuyer sur c.
      depart: 0.105,          // distance maximale X (1 m): les stores partent d'ici
      tropPres: 0.62,         // largeur du visage au-delà de laquelle la personne est trop près: un logo demande de reculer
      finTropPres: 0.52,      // retour sous cette largeur (une tête qui remplit le cadre): les stores rouvrent doucement
      tolerance: 0.14,        // part autour de X comptée comme "bonne distance"; plus près = approche, plus loin = trop loin
      tropLoin: 0.8,          // sous cette part de X (environ 1,25 m): trop loin, les stores se referment, l'aide dit d'approcher
      pres: 4.0,              // multiple de X où le visage est plein cadre: ouverture maximale (environ 25 cm)
      pleinMax: 0.48,         // largeur du visage (part de l'image) plafonnant ce plein cadre: si X est grand, 4 X serait hors d'atteinte
      place: 900,             // ms à la bonne distance pour valider la position
      delaiRecule: 500,       // ms trop loin avant que les stores se referment
      lissage: 0.25,          // 0 = très lissé, 1 = brut
      perdu: 1200             // ms sans visage: la mesure est retenue, puis la tête est jugée détournée
    },
    main: {
      distance: 0.10,         // part de la largeur de l'image à traverser avec la main (à 1 m, la main est petite)
      distanceY: 0.15,        // part de la hauteur de l'image à traverser, pour un geste vers le haut ou le bas
      parVisage: 1.0,         // le geste doit aussi traverser au moins ce nombre de largeurs de visage (se gratter le nez est petit)
      vitesse: 0.35,          // vitesse minimale du geste, en largeurs d'image par seconde: un balayage est un coup franc, pas un geste lent
      zoneX: 1.0,             // zone du visage ignorée (début et fin du geste hors de la zone), en largeurs de visage, de chaque côté
      zoneY: 0.9,             // idem à la verticale: au-dessus et en dessous du nez
      duree: 700,             // ms maximum pour la traverser
      trou: 400,              // ms sans détection de la main avant d'oublier le geste (la détection clignote)
      verrou: 1100            // ms entre deux balayages de la main
    },
    manuelle: 2000,           // ms pendant lesquelles molette et flèches l'emportent sur la caméra
    presence: {
      logoSeul: 3500,         // ms: le logo Dopamine reste seul après sa chute, avant les consignes de distance (et avant de valider le placement)
      approcheVitesse: 2.0,   // s'approcher accélère l'ouverture: vitesse x (1 + ceci) quand la personne est tout près
      reculLoin: 0.50,        // une fois les stores à 100 %, reculer les referme: fermés quand la largeur du visage tombe à cette part de celle du placement
      reculPlein: 0.80,       // ... et ouverts à 100 % à cette part de la largeur du placement (marge large: tourner la tête ou se balancer ne ferme pas)
      vitesseRecul: 0.6,      // part d'ouverture par seconde quand les stores se referment parce que la personne recule: tranquille
      intro: 3000,            // ms après la caméra: on voit les stores fermés et la vidéo défiler avec le son, puis le logo tombe (avec le jingle)
      annonceEntree: 1500,    // ms: un logo d'annonce tombe et rebondit
      annonceTenue: 3000,     // ms: durée minimale de lecture d'une annonce
      annonceSortie: 900,     // ms: l'annonce tombe en bas de l'écran
      chute: 900,             // ms: le logo tombe en bas de l'écran quand la personne est bien placée
      entrouvre: 0.30,        // ouverture une fois le logo parti: stores à moitié fermés, on devine les vidéos entre les lattes
      seuilApproche: 0.15,    // s'approcher de la caméra à ce point déclenche l'ouverture (sans attendre le regard)
      seuilEnchaine: 0.5,     // ouverture à partir de laquelle les vidéos s'enchaînent (en dessous: la vidéo tourne en boucle)
      retourEnchaine: 0.4,    // hystérésis: les vidéos redeviennent une boucle sous cette ouverture
      dureeFixe: 8000,        // ms: durée d'une image de remplacement (sans vidéo) avant d'enchaîner
      vitesseOuvre: 0.08,     // part d'ouverture par seconde au début: très lent
      vitesseMax: 1.2,        // vitesse atteinte stores presque ouverts: la vitesse monte avec l'ouverture (rampe non linéaire)
      vitesseFerme: 1.4,      // tête qui pivote: ça ferme vite
      vitesseReprise: 1.2,    // la tête revient: les stores rouvrent vite
      vitesseDepart: 0.25     // la personne part: les stores se referment gentiment
    },
    regard: {
      seuilTete: 0.18,        // écart de rotation de la tête (nez décalé / largeur du visage) par rapport à la position de face: pivotée au-delà
      seuilRetour: 0.12,      // hystérésis: une fois pivotée, la tête doit revenir sous cet écart pour être de face
      delaiDetourne: 300,     // ms de tête pivotée avant de refermer (vite)
      delaiRetour: 600,       // ms de tête de face avant de rouvrir (puis la réouverture est rapide)
      delaiMain: 1500,        // ms: une main vue depuis moins longtemps protège contre la perte ou la rotation du visage
      graceMain: 2500,        // ms de plus avant de considérer le visage perdu quand une main le cache
      delaiTitre: 1000,       // ms de tête tournée avant qu'un titre provocateur tombe (un coup d'oeil de côté ne le déclenche pas)
      tenueRetour: 2500,      // ms de lecture du titre une fois la tête revenue, avant qu'il tombe et que les stores rouvrent
      delaiFocus: 0,          // ms de regard avant que le temps de focus commence
      dureeFocus: 3000        // ms de regard de face pour déclencher l'ouverture complète
    }
  },

  // Titres provocateurs: ils tombent quand la tête s'est tournée un moment, puis la personne retourne à son défilement.
  retour: [
    { haut: 'ENCORE,', bas: 'TOUJOURS PLUS!', etiquette: '+100%', petit: '*vous en voulez encore' },
    { haut: 'VOUS PARTEZ', bas: 'DÉJÀ?!', etiquette: 'VITE!', petit: '*ça commençait bien' },
    { haut: 'REGARDEZ', bas: 'ENCORE UN PEU!', etiquette: 'URGENT!', petit: '*la suite est pire' },
    { haut: 'NE LAISSEZ PAS', bas: 'FILER ÇA!', etiquette: 'EN DIRECT', petit: '*sans vous' },
    { haut: 'JUSTE UN', bas: 'DERNIER!', etiquette: 'PROMO!', petit: '*vous avez dit ça hier' }
  ],
  flou: { debut: 0.78, fin: 0.97, max: 14 },   // ouverture à partir de laquelle les lattes se floutent, ouverture où elles disparaissent, flou maximal en pixels
  cadre: { marge: 0.03, epaisseur: 0.03, rebord: 0 } // parts de la plus petite dimension
};

const TITRES = [
  ['Une situation inquiétante se précise', 'Ce que l\'on sait pour l\'instant', 'Les autorités restent prudentes', 'Un incident fait réagir'],
  ['La situation s\'aggrave', 'Scandale: les révélations s\'accumulent', 'Colère: la tension monte partout', 'Personne n\'avait vu ça venir'],
  ['ALERTE MAXIMALE: ça empire', 'TOUT BASCULE: regardez avant qu\'il soit trop tard', 'Indignation générale: c\'est pire que prévu', 'ILS NOUS CACHENT LA VÉRITÉ']
];
const MOTS = ['ALERTE', 'DIRECT', 'CRISE', 'CHOC'];

let pool = { nouvelles: [], positifs: [] };
let cur = null, prev = null;
let trans = { debut: -9999, dir: 1, axe: 'x' };
let lattes = [];            // { a, v }: a = 1 fermée, 0 de profil (ouverte)
let ouvertureCible = 0;
let intensite = REGLAGES.intensite.depart;
let tempsTotal = 0;         // s passées devant la fenêtre
let depuisPositif = 0;      // nouvelles vues depuis la dernière image douce
let nbBalayages = 0;
let appui = null;
let aide = false;
let buildInfo = '';
let debutPage = 0;
let dernierTemps = 0;

// caméra
let video = null, flux = null, cameras = [], cameraId = null;
let erreurCamera = '', demarrage = false, dernierTempsVideo = -1;
let visage = { largeur: 0, vu: -9999, yaw: 0, yawZero: 0, cx: 0.5, cy: 0.5 };   // yawZero: la tête de face, apprise pendant le placement
let histLargeur = [];       // dernières largeurs brutes: la médiane absorbe les sauts de position
let geste = { hist: [], dernier: -9999, vue: -9999, dx: 0, px: 0.5, py: 0.5 };
let grains = [], mainEcran = null;   // poussière de pixels derrière la main
let derniereManuelle = -9999;
let apercu = false;
let titreDepuis = null;     // moment où le titre est redevenu visible (les accroches repartent du début)

// interaction
let etat = 'accueil';       // accueil (avant le clic), puis repos / présence selon la caméra
let debutIntro = 0;
let ouvertureLisse = 0;     // l'ouverture réellement suivie par les lattes (lente, sans saut)
let presentDepuis = null;   // début de la présence continue (null = personne)
let regardDepuis = null;    // début du regard de face continu
let detourneDepuis = null;
let detourne = false;       // la tête est tournée ailleurs: stores fermés, accroches
let focus = 0;              // 0 à 1: le temps passé à regarder la fenêtre
let cibleDist = 0;          // ouverture voulue par la distance, retenue pendant les pertes brèves
let titreMode = 'logo';     // logo (pulse, personne), guide (aides de distance), chute (le logo tombe en bas) ou aucun
let logoDepuis = 0;
let valide = false;         // la personne s'est placée à la distance de départ X
let valideDepuis = null;
let placeDepuis = null;
let reculeDepuis = null;
let annonce = null;         // logo d'annonce qui tombe: { type 'retour' ou 'trop', acc, pal, debut, sortie, retourT }
let retourCompteur = 0;
let tropPres = false, tropPresDepuis = null;
let detourneT = 0;          // moment où la tête s'est tournée
let introFaite = false;     // le logo est tombé une première fois, avec le jingle
let audioCtx = null;        // jingle synthétisé (aucun fichier)
let memoMuet = {};   // clip (adresse) -> vrai s'il n'a pas de son: au 2e passage, pas d'attente
let sonsPool = [], ambiance = null, ambianceDe = null;   // bande son ajoutée aux clips muets
let armee = false;          // les stores se sont ouverts une fois: ils pourront se refermer sur une accroche
let guideCle = '';          // aide affichée tant que la personne n'est pas placée
let guideDepuis = 0;
let pret = false;           // la caméra est accordée (ou refusée): avant, écran noir
let sonPermis = false;      // un clic a eu lieu: le navigateur laisse jouer le son des vidéos
let sonNiveau = 0;          // volume des vidéos (0 à 1), suit l'ouverture des stores
let invitCompteur = 0;      // une invitation différente à chaque fermeture
let elan = 0;               // 0 à 1: accélération de l'ouverture quand la demande dure
let detourneAvant = false;
let focusAvant = 0;         // regard accumulé avant que la tête se détourne, rendu au retour
let reprise = false, repriseVue = false;   // la tête revient: les stores rouvrent vite
let stats = { cadres: 0, main: 0, fps: 0, fpsMain: 0, debut: 0 };   // cadence de détection, pour le panneau v
let ouvertPleine = false;   // les stores ont atteint 100 %: dès lors, reculer les referme en proportion de la distance
let largeurPlace = 0;       // largeur du visage au moment du placement (référence pour le recul)
let cibleRecul = 1, reculActif = false, sonT = 0;
let declenche = false;      // le focus est plein, ou la personne s'est approchée: les stores iront à 100 % (jusqu'à ce qu'elle parte)
let chuteDepuis = null;     // début de la chute du logo en bas de l'écran
let enchaine = false;       // stores ouverts à plus de 50 %: les vidéos s'enchaînent (sinon, boucle)
let logoTombe = false;      // les stores se sont entrouverts: le logo DOPAMINE est tombé
let modeTheme = 'auto';     // auto (préférence du système), clair, sombre
let systemeSombre = false;

// ---------- p5 ----------

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Helvetica Neue');
  debutPage = millis();
  dernierTemps = millis();
  logoDepuis = millis();
  try {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    systemeSombre = mq.matches;
    mq.addEventListener('change', e => { systemeSombre = e.matches; });
  } catch (e) { /* pas de préférence: thème clair */ }
  chargerManifeste();
  fetch('sketch.js', { method: 'HEAD' }).then(r => {
    const d = r.headers.get('last-modified');
    if (d) buildInfo = new Date(d).toLocaleString('fr-CA');
  }).catch(() => {});
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  lattes = [];
}

function draw() {
  const maintenant = millis();
  const dt = Math.min((maintenant - dernierTemps) / 1000, 0.033);
  dernierTemps = maintenant;
  if (etat === 'accueil' || !pret) { cursor(ARROW); dessinerAttente(maintenant); return; }   // écran noir jusqu'à la caméra
  if (sombre()) background(14, 13, 12); else background(38, 35, 32);

  noCursor();
  lireCamera(maintenant);
  appliquerCamera(maintenant, dt);
  const L = mesures();
  majLattes(L, dt);
  const ouverture = ouvertureMoyenne();
  // le compteur avance tant qu'une personne est placée et regarde la fenêtre (sans caméra: tant que les stores sont ouverts)
  if (video ? (valide && presentDepuis !== null && !detourne) : ouverture > 0.2) tempsTotal += dt;
  if (presentDepuis === null) {
    if (!video) titreMode = ouverture < 0.05 ? 'logo' : 'aucun';              // sans caméra: molette et flèches
    else if (titreMode !== 'logo') { titreMode = 'logo'; logoDepuis = maintenant; if (introFaite) sonLogo('fanfare'); }   // personne: le logo revient (avec le jingle) et pulse
  } else if (!valide) {
    titreMode = maintenant - debutIntro < REGLAGES.camera.presence.intro + REGLAGES.camera.presence.logoSeul ? 'logo' : 'guide';   // Dopamine d'abord, puis les aides de distance jusqu'au "c'est bon"
  } else if (chuteDepuis !== null && maintenant - chuteDepuis < REGLAGES.camera.presence.chute) {
    titreMode = 'chute';                                                      // le logo tombe en bas de l'écran
  } else {
    titreMode = 'aucun';                                                      // ensuite: ni logo ni accroche
  }
  if (maintenant - debutIntro < REGLAGES.camera.presence.intro) titreMode = 'aucun';   // d'abord les stores, la vidéo et le son
  else if (!introFaite) { introFaite = true; logoDepuis = maintenant; sonLogo('fanfare'); }   // puis boom: le logo tombe avec le jingle
  if (annonce) titreMode = 'annonce';
  majSon(ouverture);
  gererLecture(ouverture, maintenant);

  // contenu derrière les lattes, rogné à la vitre
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(L.px, L.py, L.pw, L.ph);
  drawingContext.clip();
  dessinerContenu(L, maintenant / 1000);
  dessinerLattes(L);
  dessinerTitre(L, ouverture);
  drawingContext.restore();

  dessinerCadre(L);
  dessinerRebord(L, maintenant);
  majPoussiere(dt, maintenant);
  dessinerPoussiere(maintenant);
  if (apercu) dessinerApercu();
  if (aide) dessinerAide();
}

// ---------- entrées ----------

// Boucle tant que les stores sont ouverts à moins de 50 %; au-delà, les vidéos s'enchaînent une après l'autre.
function gererLecture(ouverture, maintenant) {
  const P = REGLAGES.camera.presence;
  enchaine = ouverture > (enchaine ? P.retourEnchaine : P.seuilEnchaine);
  if (!cur) return;
  if (cur.video) {
    const el = cur.video.elt;
    if (cur.muet === undefined) {                                                                     // clip sans son? (ou piste vide)
      const cle = el.currentSrc;
      if (cle in memoMuet) cur.muet = memoMuet[cle];                                                  // déjà vu: réponse immédiate
      else if (el.currentTime > 1 && el.readyState >= 2) { cur.muet = !aSon(el); memoMuet[cle] = cur.muet; }
    }
    el.loop = !enchaine;
    if (!enchaine && el.ended) el.play();
    if (enchaine && el.ended) balayer(1, 'x');
  } else if (enchaine && maintenant - cur.debut > P.dureeFixe) {
    balayer(1, 'x');
  }
}

function mouseWheel(e) {
  derniereManuelle = millis();
  ouvertureCible = constrain(ouvertureCible - e.delta * REGLAGES.sensibiliteMolette, 0, 1);
  return false;
}

function keyPressed() {
  essaiPleinEcran();
  if (etat === 'accueil') commencer();
  const fleche = [UP_ARROW, DOWN_ARROW, LEFT_ARROW, RIGHT_ARROW].includes(keyCode) || key === ' ';
  if (keyCode === UP_ARROW || keyCode === DOWN_ARROW) derniereManuelle = millis();
  if (keyCode === UP_ARROW) ouvertureCible = constrain(ouvertureCible + REGLAGES.pasOuverture, 0, 1);
  if (keyCode === DOWN_ARROW) ouvertureCible = constrain(ouvertureCible - REGLAGES.pasOuverture, 0, 1);
  if (keyCode === RIGHT_ARROW || key === ' ' || key === 'n' || key === 'N') balayer(1);
  if (keyCode === LEFT_ARROW) balayer(-1);
  if (key === 'a' || key === 'A') aide = !aide;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (key === 'r' || key === 'R') recommencer();
  if (key === 'c' || key === 'C') calibrer();
  if (key === 'k' || key === 'K') cameraSuivante();
  if (key === 'v' || key === 'V') apercu = !apercu;
  if (key === 'm' || key === 'M') REGLAGES.son.active = !REGLAGES.son.active;
  if (key === 't' || key === 'T') modeTheme = modeTheme === 'auto' ? 'clair' : modeTheme === 'clair' ? 'sombre' : 'auto';
  if (fleche) return false;   // ne bloque pas les raccourcis du navigateur (Cmd+R, etc.)
}

function mousePressed() {
  essaiPleinEcran();
  if (etat === 'accueil') { commencer(); return; }
  appui = { x: mouseX, y: mouseY, t: millis() };
}

function mouseReleased() {
  if (!appui) return;
  const dx = mouseX - appui.x, dy = mouseY - appui.y, dt = millis() - appui.t;
  appui = null;
  const B = REGLAGES.balayage;
  if (Math.abs(dx) > width * B.distance && Math.abs(dx) > Math.abs(dy) * 1.5 && dt < B.duree) {
    balayer(dx < 0 ? 1 : -1);   // glisser vers la gauche amène la suivante par la droite
  }
}

// ---------- contenu et algorithme ----------

function chargerManifeste() {
  // le manifeste versionné (clips sous licence ouverte), puis le manifeste local s'il existe (absent du dépôt: pas d'erreur)
  const avecLocal = REGLAGES.clipsLocaux || new URLSearchParams(location.search).get('local') === '1';   // par défaut: seulement les clips du dépôt
  const local = avecLocal ? fetch(REGLAGES.manifesteLocal).then(r => (r.ok ? r.json() : {})).catch(() => ({})) : Promise.resolve({});
  loadJSON(REGLAGES.manifeste, m => local.then(l => construirePool(m, l)), () => local.then(l => construirePool({}, l)));
}

function construirePool(m, l = {}) {
  sonsPool = (m.sons || []).map(f => 'assets/sons/' + f);
  pool.nouvelles = (m.nouvelles || []).map(f => ({ type: 'nouvelle', src: 'assets/nouvelles/' + f }))
    .concat((l.nouvelles || []).map(f => ({ type: 'nouvelle', src: 'assets/local/' + f, local: true })));
  pool.positifs = (m.positifs || []).map(f => ({ type: 'positif', src: 'assets/positif/' + f }))
    .concat((l.positifs || []).map(f => ({ type: 'positif', src: 'assets/local/' + f, local: true })));
  // images de remplacement générées, tant qu'il n'y a pas de vrais clips
  if (!pool.nouvelles.length) for (let i = 0; i < 6; i++) pool.nouvelles.push({ type: 'nouvelle', src: null });
  if (!pool.positifs.length) for (let i = 0; i < 3; i++) pool.positifs.push({ type: 'positif', src: null });
  [...pool.nouvelles, ...pool.positifs].forEach((it, i) => { it.graine = i * 7.31; it.mot = MOTS[i % MOTS.length]; });
  recommencer();
}

function recommencer() {
  intensite = REGLAGES.intensite.depart;
  tempsTotal = 0;
  depuisPositif = 0;
  nbBalayages = 0;
  prev = null;
  sacs = { nouvelle: [], positif: [] };      // nouveau mélange à chaque rechargement
  cur = null;
  cur = choisir('nouvelle');
  // jamais le même clip de départ d'un rechargement à l'autre
  try {
    const dernier = localStorage.getItem('dopamine.depart');
    if (cur && cur.src && cur.src === dernier && pool.nouvelles.length > 1) cur = choisir('nouvelle');
    if (cur && cur.src) localStorage.setItem('dopamine.depart', cur.src);
  } catch (e) { /* stockage indisponible: tant pis */ }
  activer(cur);
}

// Flux sans fin: les clips passent tous une fois dans un ordre mélangé, puis la liste est remélangée (sans jamais
// recommencer par le clip qui vient de passer). Pas de répétition rapprochée, et tous les clips reviennent à égalité.
let sacs = { nouvelle: [], positif: [] };
function choisir(type) {
  const liste = type === 'positif' ? pool.positifs : pool.nouvelles;
  if (!liste.length) return null;
  const sac = sacs[type];
  if (!sac.length) {
    const m = liste.slice();
    for (let i = m.length - 1; i > 0; i--) { const k = Math.floor(random(i + 1)); [m[i], m[k]] = [m[k], m[i]]; }
    if (m.length > 1 && m[m.length - 1] === cur) { [m[0], m[m.length - 1]] = [m[m.length - 1], m[0]]; }   // le prochain tiré (la fin) n'est pas le clip en cours
    sacs[type] = m;
  }
  return sacs[type].pop();
}

function activer(it) {
  if (!it) return;
  it.debut = millis();
  it.tempsRegarde = 0;
  it.stamp = random() < 0.5;
  it.rotStamp = random(-0.12, 0.12);
  it.titre = random(TITRES[Math.min(2, Math.floor(intensite * 2.999))]);
  it.spectateurs = Math.floor(random(800, 4000) * (1 + intensite * 6));
  if (it.src && !it.pret) preparerVideo(it);
  else if (it.video) { it.video.elt.currentTime = 0; it.video.loop(); }
}

function preparerVideo(it) {
  it.pret = true;
  it.video = createVideo(it.src);
  it.video.hide();
  it.video.elt.muted = !sonPermis;   // le son suit l'ouverture des stores (majSon)
  it.video.volume(0);
  it.video.elt.setAttribute('playsinline', '');
  it.video.elt.onerror = () => { it.video = null; it.src = null; };
  it.video.loop();
}

function balayer(dir, axe = 'x') {
  if (!cur || millis() - trans.debut < REGLAGES.balayage.transition) return;
  nbBalayages++;

  // ce que l'algorithme apprend: la personne est restée, ou elle est passée vite
  if (cur.type === 'nouvelle') {
    const I = REGLAGES.intensite;
    intensite = Math.min(1, intensite + (cur.tempsRegarde >= I.resteSec ? I.gainReste : I.gainRapide));
    depuisPositif++;
  }

  // récompense variable: jamais deux de suite, jamais trop tôt, jamais trop tard
  const P = REGLAGES.positif;
  const veutPositif = cur.type === 'nouvelle' && depuisPositif >= P.minimum &&
                      (depuisPositif >= P.maximum || random() < P.probabilite);
  const suivante = veutPositif ? choisir('positif') : choisir('nouvelle');
  if (!suivante) return;
  if (suivante.type === 'positif') {
    depuisPositif = 0;
    intensite = Math.max(0, intensite - P.retombee);
  }

  if (prev && prev.video) prev.video.pause();
  prev = cur;
  cur = suivante;
  activer(cur);
  trans = { debut: millis(), dir, axe };
}

// ---------- mise en page ----------

function mesures() {
  const m = Math.min(width, height);
  const C = REGLAGES.cadre;
  const marge = m * C.marge, ep = m * C.epaisseur, rebord = m * C.rebord;
  const px = marge + ep, py = marge + ep;
  const pw = width - 2 * px;
  const ph = height - marge - rebord - ep - py;
  return { m, marge, ep, rebord, px, py, pw, ph };
}

// ---------- stores ----------

function majLattes(L, dt) {
  const n = Math.max(4, Math.round(L.ph / REGLAGES.hauteurLatte));
  if (lattes.length !== n) lattes = Array.from({ length: n }, () => ({ a: 1, v: 0 }));
  const cible = 1 - ouvertureLisse;
  const R = REGLAGES;
  const acc = lattes.map((s, i) => {
    const haut = lattes[i - 1] ? lattes[i - 1].a : s.a;
    const bas = lattes[i + 1] ? lattes[i + 1].a : s.a;
    return R.raideur * (cible - s.a) - R.amortissement * s.v + R.couplage * (haut + bas - 2 * s.a);
  });
  lattes.forEach((s, i) => {
    s.v += acc[i] * dt;
    s.a = constrain(s.a + s.v * dt, -1, 1);
  });
}

function ouvertureMoyenne() {
  if (!lattes.length) return 0;
  return 1 - lattes.reduce((t, s) => t + Math.abs(s.a), 0) / lattes.length;
}

function dessinerLattes(L) {
  const n = lattes.length;
  const h = L.ph / n;
  noStroke();
  // vers 90 % d'ouverture les lattes sortent du plan de mise au point: elles deviennent floues et transparentes, comme
  // les stores d'une vraie fenêtre quand l'oeil se fixe sur ce qu'il y a derrière
  const ouv = ouvertureMoyenne();
  const t = constrain((ouv - REGLAGES.flou.debut) / (REGLAGES.flou.fin - REGLAGES.flou.debut), 0, 1);
  const lisse = t * t * (3 - 2 * t);
  if (lisse >= 0.995) return;
  const ctx = drawingContext;
  ctx.save();
  ctx.globalAlpha = 1 - lisse;
  if (lisse > 0.02) ctx.filter = 'blur(' + (lisse * REGLAGES.flou.max).toFixed(1) + 'px)';
  lattes.forEach((s, i) => {
    const f = Math.abs(s.a);
    const bh = lerp(3, h * REGLAGES.plafond, f);
    const yc = L.py + (i + 0.5) * h;
    const nuit = sombre();
    const teinte = (nuit ? lerp(18, 62, f) : lerp(150, 218, f)) - (s.a < 0 ? (nuit ? -6 : 18) : 0);
    fill(teinte, teinte - 3, teinte - 10);
    rect(L.px, yc - bh / 2, L.pw, bh);
    fill(0, 55 * f);                       // ombre sous la latte
    rect(L.px, yc + bh / 2, L.pw, Math.min(3, h * 0.08));
    fill(255, (nuit ? 22 : 40) * f);       // reflet sur le dessus
    rect(L.px, yc - bh / 2, L.pw, 1.5);
  });
  ctx.restore();
  noStroke();
}

// Titre pop-art, façon affiche de liquidation des années 80. Il s'efface quand les stores s'ouvrent.
function etoile(n, R, r, rot, jitter) {
  const pts = [];
  for (let i = 0; i < 2 * n; i++) {
    const rr = i % 2 === 0 ? R * (1 + jitter * Math.sin(i * 12.9898)) : r;
    const ang = rot + (i * Math.PI) / n;
    pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]);
  }
  return pts;
}

function polygone(pts, dx, dy) {
  beginShape();
  pts.forEach(p => vertex(p[0] + (dx || 0), p[1] + (dy || 0)));
  endShape(CLOSE);
}

// mot en relief: ombre magenta, extrusion bleue, contour noir, face blanche
function motPop(txt, y, taille, largeurMax) {
  textFont('Impact');
  textStyle(NORMAL);
  textSize(taille);
  const w = textWidth(txt);
  if (w > largeurMax) taille *= largeurMax / w;
  textSize(taille);
  textAlign(CENTER, CENTER);
  push();
  translate(0, y);
  shearX(-0.2);
  strokeJoin(ROUND);
  const d = taille * 0.012;
  stroke(255, 0, 140); strokeWeight(taille * 0.06); fill(255, 0, 140);
  text(txt, taille * 0.2, taille * 0.2);
  for (let k = 14; k >= 1; k--) {
    stroke(0, 60, 170); fill(0, 60, 170);
    text(txt, k * d, k * d);
  }
  stroke(0); strokeWeight(taille * 0.16); fill(0);
  text(txt, 0, 0);
  noStroke(); fill(255);
  text(txt, 0, 0);
  pop();
  textFont('Helvetica Neue');
}

// Le son des vidéos suit l'ouverture: presque silencieux stores fermés, plein volume stores ouverts à 100 %.
function majSon(ouverture) {
  const S = REGLAGES.son;
  const ouvert = constrain(ouverture / S.pleine, 0, 1);
  const voulu = S.active && sonPermis ? S.plancher + (1 - S.plancher) * Math.pow(ouvert, S.courbe) : 0;   // 10 % au minimum, même stores fermés
  const dtSon = Math.min((millis() - sonT) / 1000, 0.1); sonT = millis();
  // quand la personne recule, les stores se ferment mais le son garde son niveau et ne baisse que très lentement: il perce les lattes
  sonNiveau = reculActif && voulu < sonNiveau ? Math.max(voulu, sonNiveau - S.descente * dtSon) : voulu;
  [cur, prev].forEach(it => {
    if (it && it.video) {
      it.video.elt.muted = !(S.active && sonPermis);
      it.video.volume(sonNiveau);
    }
  });
  // clip muet: on lui ajoute une bande son d'ambiance (un des sons de assets/sons/), au même volume que le son des vidéos
  // pas de silence: image, clip sans piste, piste vide, et le temps de savoir si le clip a du son (cur.muet inconnu) reçoivent un son d'ambiance
  const muet = cur && (!cur.video || cur.muet !== false) && sonsPool.length && S.active && sonPermis;
  if (muet) {
    if (!ambiance || ambianceDe !== cur) {
      if (ambiance) ambiance.pause();
      ambiance = new Audio(random(sonsPool)); ambiance.loop = true; ambianceDe = cur;
      ambiance.play().catch(() => {});
    }
    ambiance.volume = constrain(sonNiveau * S.ambiance, 0, 1);
  } else if (ambiance) { ambiance.pause(); ambiance = null; ambianceDe = null; }
}

// Vrai si le clip a une piste son (Chrome: octets audio décodés; Firefox et Safari: leurs propriétés)
function aSon(el) {
  if (typeof el.webkitAudioDecodedByteCount === 'number') {
    // une piste vide (silence numérique) pèse environ 150 octets/s contre 8000 et plus pour un vrai son: seuil à 2000
    return el.webkitAudioDecodedByteCount / Math.max(el.currentTime, 1) > 2000;
  }
  if (typeof el.mozHasAudio === 'boolean') return el.mozHasAudio;
  if (el.audioTracks) return el.audioTracks.length > 0;
  return true;
}

function sombre() { return modeTheme === 'sombre' || (modeTheme === 'auto' && systemeSombre); }

function rebond(x) {   // easeOutBounce: le logo tombe et rebondit
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) { x -= 1.5 / d; return n * x * x + 0.75; }
  if (x < 2.5 / d) { x -= 2.25 / d; return n * x * x + 0.9375; }
  x -= 2.625 / d;
  return n * x * x + 0.984375;
}

// Écran avant le clic: la caméra se demande ici, une seule fois, et rien ne s'ouvre avant.
// Écran noir: invitation à toucher, puis à autoriser la caméra. Le logo ne tombe qu'une fois la caméra accordée.
function dessinerAttente(maintenant) {
  background(0);
  const t = maintenant / 1000;
  const cx = width / 2, cy = height / 2;
  push();
  textAlign(CENTER, CENTER);
  textFont('Impact'); textStyle(NORMAL);
  textSize(Math.min(48, width * 0.045));
  noStroke();
  if (etat === 'accueil') fill(255, 140 + 115 * (Math.floor(t * 2) % 2));
  else fill(255);
  text(etat === 'accueil' ? 'TOUCHEZ POUR COMMENCER' : 'AUTORISEZ LA CAMÉRA', cx, cy);
  textFont('Helvetica Neue'); textStyle(NORMAL); textSize(Math.min(16, width * 0.014));
  fill(170);
  text('la caméra ne sert qu\'à mesurer votre distance: aucune image n\'est enregistrée ni envoyée', cx, cy + 46);
  pop();
}

function dessinerTitre(L, ouverture) {
  // Deux usages seulement: le logo DOPAMINE (il pulse quand personne n'est là, puis tombe en bas de l'écran quand la personne
  // est bien placée) et les aides de distance du début. Plus d'accroche ensuite.
  if (titreMode === 'aucun') return;
  const a = (titreMode === 'chute' || titreMode === 'annonce') ? 1 : 1 - constrain(ouverture * 4, 0, 1);
  if (a < 0.01) return;
  const t = millis() / 1000;
  const ctx = drawingContext;
  ctx.globalAlpha = a;

  const logo = titreMode === 'logo';
  const guide = titreMode === 'guide';
  const idx = 0;
  const ann = titreMode === 'annonce' && annonce;
  const phase = guide ? millis() - guideDepuis : 1e6;   // un coup de pop à chaque changement d'aide
  const acc = ann ? annonce.acc : guide ? (REGLAGES.guides[guideCle] || REGLAGES.guides.recule) : REGLAGES.logo;
  const pal = ann ? annonce.pal : guide
    ? (guideCle === 'parfait' ? REGLAGES.paletteParfait : REGLAGES.palettes[{ recule: 0, encore: 2, presque: 2, approche: 1 }[guideCle] || 0])
    : REGLAGES.palettes[0];
  const chute = logo ? rebond(constrain((millis() - logoDepuis) / 1500, 0, 1))
    : ann ? rebond(constrain((millis() - annonce.debut) / REGLAGES.camera.presence.annonceEntree, 0, 1)) : 1;   // le logo tombe en place
  const chuteBas = titreMode === 'chute'
    ? Math.pow(constrain((millis() - chuteDepuis) / REGLAGES.camera.presence.chute, 0, 1), 2.2) * L.ph * 1.25
    : (ann && annonce.sortie !== null)
      ? Math.pow(constrain((millis() - annonce.sortie) / REGLAGES.camera.presence.annonceSortie, 0, 1), 2.2) * L.ph * 1.25 : 0;   // puis tombe en bas
  const coup = Math.exp(-phase / 130);
  const pulse = logo ? 1 + 0.05 * Math.sin(t * 3.2) : 1 + 0.025 * Math.sin(t * 7);
  const R = Math.min(L.pw * 0.4, L.ph * 0.47) * pulse * (1 + 0.16 * coup);
  const sx = constrain((L.pw * 0.48) / R, 1, 1.3);   // l'explosion s'étire à l'horizontale pour contenir le mot

  push();
  translate(L.px + L.pw / 2, L.py + L.ph / 2 - (1 - chute) * L.ph * 0.95 + chuteBas);
  rotate(-0.06 + 0.02 * Math.sin(t * 2.3) + 0.05 * coup * (idx % 2 ? 1 : -1));

  push();
  scale(sx, 1);
  // explosion jaune, avec son ombre noire décalée
  const grande = etoile(18, R, R * 0.78, 0, 0.07);
  fill(0); noStroke();
  polygone(grande, R * 0.05, R * 0.06);
  const clignote = Math.floor(t * 4) % 2 === 0;
  fill(clignote ? color(...pal.ext) : color(...pal.ext2));
  stroke(0); strokeWeight(R * 0.04); strokeJoin(ROUND);
  polygone(grande);

  // explosion rouge, avec points ben-day plus gros vers le bas
  const petite = etoile(14, R * 0.84, R * 0.62, 0.12, 0.05);
  fill(...pal.int); stroke(0); strokeWeight(R * 0.025);
  polygone(petite);
  ctx.save();
  ctx.beginPath();
  petite.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  ctx.closePath();
  ctx.clip();
  noStroke(); fill(...pal.pts);
  const pas = R * 0.075;
  for (let gy = -R; gy < R; gy += pas) {
    for (let gx = -R; gx < R; gx += pas) {
      const x = gx + (Math.round(gy / pas) % 2 ? pas / 2 : 0);
      const d = pas * constrain(map(gy, -R * 0.6, R * 0.8, 0.1, 0.8), 0.1, 0.8);
      ellipse(x, gy, d / sx, d);
    }
  }
  ctx.restore();
  pop();

  // le grand mot, sur deux rangées
  const rangs = [acc.haut, acc.bas];
  const pas2 = R * 0.56;
  rangs.forEach((mot, k) => {
    motPop(mot, (k - (rangs.length - 1) / 2) * pas2 - R * 0.03, R * 0.7, R * 1.3 * sx);
  });

  // autocollant rose
  push();
  translate(-R * 0.84 * sx, -R * 0.6);
  rotate(-0.28 + 0.05 * Math.sin(t * 5));
  fill(255, 0, 140); stroke(0); strokeWeight(R * 0.02);
  polygone(etoile(12, R * 0.4, R * 0.3, 0, 0.04));
  textFont('Impact'); textStyle(NORMAL); textAlign(CENTER, CENTER);
  textSize(R * 0.13); textLeading(R * 0.14); stroke(0); strokeWeight(R * 0.035); fill(255);
  text(REGLAGES.autocollant, 0, 0);
  pop();

  // autocollant NOUVEAU!
  push();
  translate(R * 0.82 * sx, R * 0.62);
  rotate(0.22 - 0.05 * Math.sin(t * 5));
  fill(0, 200, 240); stroke(0); strokeWeight(R * 0.02);
  polygone(etoile(9, R * 0.3, R * 0.23, 0.2, 0.04));
  textFont('Impact'); textStyle(NORMAL); textAlign(CENTER, CENTER);
  textSize(R * 0.09); noStroke(); fill(0);
  text(acc.etiquette, 0, 0);
  pop();

  // petits caractères
  textFont('Helvetica Neue'); textStyle(BOLD); textSize(R * 0.075);
  textAlign(CENTER, CENTER); stroke(255); strokeWeight(R * 0.035); strokeJoin(ROUND); fill(0);
  text(acc.petit, 0, R * 0.97);
  noStroke();
  textStyle(NORMAL);

  pop();
  ctx.globalAlpha = 1;
}

// ---------- contenu derrière la vitre ----------

function dessinerContenu(L, t) {
  if (!cur) return;
  const T = REGLAGES.balayage.transition;
  const p = constrain((millis() - trans.debut) / T, 0, 1);
  const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  if (p >= 1 && prev) { if (prev.video) prev.video.pause(); prev = null; }
  const vert = trans.axe === 'y';
  const dx = vert ? 0 : trans.dir * L.pw, dy = vert ? trans.dir * L.ph : 0;
  if (prev) dessinerItem(prev, L.px - e * dx, L.py - e * dy, L.pw, L.ph, t);
  dessinerItem(cur, L.px + (1 - e) * dx, L.py + (1 - e) * dy, L.pw, L.ph, t);
}

function dessinerItem(it, x, y, w, h, t) {
  push();
  translate(x, y);
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(0, 0, w, h);
  drawingContext.clip();

  const secousse = it.type === 'nouvelle' ? intensite * intensite * 5 : 0;
  push();
  translate(random(-secousse, secousse), random(-secousse, secousse));
  if (it.video && it.video.elt.readyState >= 2 && it.video.elt.videoWidth) {
    const iw = it.video.elt.videoWidth, ih = it.video.elt.videoHeight;
    const s = Math.max(w / iw, h / ih), sw = w / s, sh = h / s;
    image(it.video, -secousse, -secousse, w + 2 * secousse, h + 2 * secousse, (iw - sw) / 2, (ih - sh) / 2, sw, sh);
  } else if (it.type === 'nouvelle') {
    imageNouvelle(it, w, h, t);
  } else {
    imagePositive(it, w, h, t);
  }
  pop();

  if (it.type === 'nouvelle') coucheInfo(it, w, h, t);
  else coucheDouce(w, h);

  drawingContext.restore();
  pop();
}

// images de remplacement (jusqu'à ce que de vrais clips soient dans assets/)
function imageNouvelle(it, w, h, t) {
  const I = intensite;
  const g = drawingContext.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgb(' + Math.round(lerp(50, 150, I)) + ',10,18)');
  g.addColorStop(1, 'rgb(18,6,10)');
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, w, h);
  noStroke();
  for (let k = 0; k < 9; k++) {
    const x = ((k * w / 6) + t * 40 * (1 + I * 2) + it.graine * 90) % (w * 1.4) - w * 0.2;
    push();
    translate(x, 0);
    rotate(-0.4);
    fill(255, 16);
    rect(0, -h, w * 0.05, h * 3);
    pop();
  }
  fill(255, 28 + 26 * Math.sin(t * 3 + it.graine));
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(h * 0.2);
  text(it.mot, w / 2, h * 0.36);
  textStyle(NORMAL);
}

function imagePositive(it, w, h, t) {
  const g = drawingContext.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgb(255,238,196)');
  g.addColorStop(1, 'rgb(255,204,176)');
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, w, h);
  noStroke();
  for (let k = 0; k < 10; k++) {
    const cx = w * (0.1 + 0.8 * ((Math.sin(it.graine + k * 2.1 + t * 0.2) + 1) / 2));
    const cy = h * (0.15 + 0.7 * ((Math.cos(it.graine * 1.3 + k * 1.7 + t * 0.15) + 1) / 2));
    fill(255, 255, 255, 60);
    circle(cx, cy, h * (0.1 + 0.05 * (k % 4)));
  }
}

// la couche "chaîne d'info", dessinée par-dessus: c'est elle qui porte le sensationnalisme
function coucheInfo(it, w, h, t) {
  const I = intensite;
  noStroke();
  // teinte rouge qui monte avec l'intensité
  fill(180, 0, 20, 30 * I);
  rect(0, 0, w, h);

  // seule la bande déroulante reste, au bas de l'image, façon chaîne d'info: bloc DOPAMINE fixe, texte qui défile à droite
  const th = h * 0.085;
  const ty = h - th;
  const bw = w * 0.17;
  fill(14, 16, 24, 240);
  rect(0, ty, w, th);
  fill(230, 20, 40);
  rect(0, ty - h * 0.006, w, h * 0.006);             // filet rouge au-dessus de la bande
  if (!it.ticker) {
    const tier = Math.min(2, Math.floor(I * 2.999));
    const toutes = TITRES.slice(0, tier + 1).flat();
    it.ticker = shuffle(toutes.slice()).slice(0, 6).join('   +++   ') + '   +++   ';
  }
  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath(); ctx.rect(bw, ty, w - bw, th); ctx.clip();   // le texte passe sous le bloc
  fill(255, 240);
  textFont('Helvetica Neue'); textStyle(BOLD);
  textSize(th * 0.46);
  textAlign(LEFT, CENTER);
  const vitesse = lerp(70, 240, I);
  const largeur = textWidth(it.ticker);
  const dec = ((millis() - it.debut) / 1000 * vitesse) % largeur;
  text(it.ticker, bw + 12 - dec, ty + th / 2);
  text(it.ticker, bw + 12 - dec + largeur, ty + th / 2);
  ctx.restore();
  fill(230, 20, 40);
  rect(0, ty, bw, th);                                // bloc fixe
  fill(0, 60);
  rect(bw, ty, 4, th);
  fill(255);
  textFont('Impact'); textStyle(NORMAL);
  textAlign(CENTER, CENTER);
  textSize(th * 0.52);
  text('DOPAMINE', bw / 2, ty + th / 2 + 1);
  textFont('Helvetica Neue');
}

function coucheDouce(w, h) {
  // aucun bandeau: le contraste fait le travail. Une vignette chaude seulement.
  const g = drawingContext.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.9);
  g.addColorStop(0, 'rgba(255,240,210,0)');
  g.addColorStop(1, 'rgba(255,190,140,0.35)');
  drawingContext.fillStyle = g;
  drawingContext.fillRect(0, 0, w, h);
}

// ---------- cadre, rebord, aide ----------

function dessinerCadre(L) {
  noStroke();
  if (sombre()) fill(46, 44, 41); else fill(238, 234, 226);
  const x0 = L.marge, y0 = L.marge, x1 = width - L.marge, y1 = L.py + L.ph + L.ep;
  rect(x0, y0, x1 - x0, L.ep);                       // haut
  rect(x0, y0, L.ep, y1 - y0);                       // gauche
  rect(x1 - L.ep, y0, L.ep, y1 - y0);                // droite
  rect(x0, y1 - L.ep, x1 - x0, L.ep);                // bas
  // filets d'ombre à l'intérieur de la vitre
  stroke(0, 70);
  strokeWeight(1.5);
  noFill();
  rect(L.px, L.py, L.pw, L.ph);
  noStroke();
}

function dessinerRebord(L, maintenant) {
  // le temps passé devant la fenêtre: petit compteur lumineux années 80, en haut à gauche de la vitre
  const t = formaterTemps(tempsTotal);
  const u = Math.max(0.7, Math.min(1.3, L.pw / 1400));
  const x = L.px + 14, y = L.py + 14, w = 190 * u, h = 56 * u;
  const ctx = drawingContext;
  push();
  noStroke();
  fill(10, 6, 22, 215);
  rect(x, y, w, h, 6 * u);
  ctx.save();
  ctx.shadowColor = 'rgba(255,0,170,0.95)'; ctx.shadowBlur = 10 * u;   // néon rose autour du cadre
  noFill(); stroke(255, 60, 190); strokeWeight(2.2 * u);
  rect(x, y, w, h, 6 * u);
  ctx.restore();
  noStroke();
  textFont('Impact'); textStyle(NORMAL);
  textAlign(CENTER, TOP);
  fill(255, 60, 190);
  textSize(10 * u);
  text('TEMPS DEVANT LA FENÊTRE', x + w / 2, y + 6 * u);
  ctx.save();
  ctx.shadowColor = 'rgba(0,240,255,0.95)'; ctx.shadowBlur = 12 * u;   // chiffres cyan lumineux
  fill(80, 245, 255);
  textSize(30 * u);
  textAlign(CENTER, CENTER);
  text(t, x + w / 2, y + h * 0.62);
  ctx.restore();
  textFont('Helvetica Neue');
  pop();
}

function formaterTemps(s) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return nf(m, 2) + ':' + nf(r, 2);
}

// Des grains de pixel naissent à la position de la main, répartis le long de son trajet: un balayage laisse une traînée.
function majPoussiere(dt, maintenant) {
  const Q = REGLAGES.poussiere;
  if (!Q.active) { grains.length = 0; mainEcran = null; return; }
  if (maintenant - geste.vue < 150) {
    const x = geste.px * width, y = geste.py * height, de = mainEcran || { x, y };
    const n = Math.min(40, Math.round(Q.parImage + Q.parVitesse * Math.hypot(x - de.x, y - de.y) / width));
    for (let i = 0; i < n; i++) {
      const k = n > 1 ? (i + 1) / n : 1;
      grains.push({ x: de.x + (x - de.x) * k + random(-8, 8), y: de.y + (y - de.y) * k + random(-8, 8),
        vx: random(-Q.derive, Q.derive), vy: random(-Q.derive, Q.derive * 0.4), nee: maintenant,
        vie: Q.duree * random(0.6, 1.2), c: random(Q.couleurs), t: Q.taille * random(0.6, 1.4) });
    }
    mainEcran = { x, y };
  } else mainEcran = null;
  for (const g of grains) { g.x += g.vx * dt; g.y += g.vy * dt; g.vy += 60 * dt; }   // ils retombent doucement
  grains = grains.filter(g => maintenant - g.nee < g.vie * 1000);
  if (grains.length > Q.max) grains.splice(0, grains.length - Q.max);
}

function dessinerPoussiere(maintenant) {
  if (!grains.length) return;
  const ctx = drawingContext, u = Math.max(0.7, Math.min(1.3, width / 1400));
  ctx.save();
  for (const g of grains) {
    const age = (maintenant - g.nee) / 1000 / g.vie;                    // 0 à la naissance, 1 à la fin
    const a = (1 - age) * (0.6 + 0.4 * Math.sin(maintenant * 0.03 + g.x));   // ils scintillent en s'éteignant
    const s = Math.max(2, Math.round(g.t * u * (1 - age * 0.5)));
    const gx = Math.round(g.x / s) * s, gy = Math.round(g.y / s) * s;     // alignés sur une grille: de vrais pixels
    ctx.globalAlpha = Math.max(0, Math.min(1, a)) * 0.7;
    ctx.fillStyle = '#12061f'; ctx.fillRect(gx - 2, gy - 2, s + 4, s + 4);   // un contour sombre: lisible sur le fond clair du logo
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = g.c; ctx.fillRect(gx, gy, s, s);
  }
  ctx.restore();
}

function dessinerAide() {
  const lignes = [
    'Tout va bien?!   ' + VERSION.numero + (buildInfo ? '   build ' + buildInfo : '')
  ].concat(VERSION.modifs.map(m => '+ ' + m)).concat([
    '',
    'reculer jusqu\'à voir le logo tomber, puis regarder 3 s de face ou s\'approcher   ouvre les stores (molette, \u2191 \u2193 sans caméra)',
    'pivoter la tête   referme les stores et baisse le son; de face, ils rouvrent vite et les vidéos reprennent',
    'balayer de la main ou du bras (haut-bas ou gauche-droite; ou glisser, \u2190 \u2192, espace)   vidéo suivante, sans bouger les stores',
    'c (réglage, pas nécessaire) ma position devient la distance de départ   t thème   m son coupé   k autre caméra   v aperçu   f plein écran (échap en sort)   r recommencer   a fermer',
    '',
    etatCamera(),
    etatInteraction(),
    'intensité ' + nf(intensite, 1, 2) + '   balayages ' + nbBalayages + '   depuis la douceur ' + depuisPositif
  ]);
  const tailleTexte = 14, pad = 16, lh = 22;
  textSize(tailleTexte);
  textStyle(NORMAL);
  let larg = 0;
  lignes.forEach(l => { larg = Math.max(larg, textWidth(l)); });
  fill(0, 215);
  noStroke();
  rect(20, 20, larg + pad * 2, lignes.length * lh + pad * 2, 6);
  fill(255);
  textAlign(LEFT, TOP);
  lignes.forEach((l, i) => text(l, 20 + pad, 20 + pad + i * lh));
}

// ---------- caméra ----------

const lirePreference = () => { try { return localStorage.getItem('dopamine.camera'); } catch (e) { return null; } };
const sauverPreference = id => { try { localStorage.setItem('dopamine.camera', id); } catch (e) { /* stockage indisponible: tant pis */ } };

// Un clic est toujours demandé au départ: il lance la caméra et donne au navigateur le droit de jouer le son des vidéos.\n
function commencer() {
  if (etat !== 'accueil') return;
  etat = 'repos';
  sonPermis = true;            // le clic autorise le son des vidéos
  ctxAudio();                  // et le jingle (créé pendant le geste)
  demarrerCamera(lirePreference());
}

async function demarrerCamera(id) {
  demarrage = true;
  arreterCamera();
  try {
    const contraintes = { width: { ideal: 1280 }, height: { ideal: 720 } };   // plus grand: le visage et la main restent détectables à 1,5 m
    if (id) contraintes.deviceId = { ideal: id };
    else contraintes.facingMode = 'user';
    flux = await navigator.mediaDevices.getUserMedia({ video: contraintes, audio: false });
    const v = document.createElement('video');
    v.srcObject = flux;
    v.muted = true;
    v.playsInline = true;
    await v.play();
    video = v;
    erreurCamera = '';
    const piste = flux.getVideoTracks()[0];
    cameraId = piste && piste.getSettings ? piste.getSettings().deviceId : id;
    if (cameraId) sauverPreference(cameraId);
    await listerCameras();
  } catch (e) {
    erreurCamera = String(e && e.message ? e.message : e);
    video = null;
  }
  demarrage = false;
  if (!pret) { pret = true; debutIntro = millis(); debutPage = millis(); logoDepuis = millis(); setTimeout(pleinEcran, 600); }   // plein écran un instant après l'autorisation, pour ne pas couvrir la fenêtre de la caméra   // caméra accordée (ou refusée): le logo tombe
}

// Plein écran après l'autorisation de la caméra. Le navigateur n'accepte que peu de temps après un geste: s'il refuse
// (autorisation lente), le prochain clic ou la prochaine touche le déclenche. Échap en sort; la touche f le remet.
let pleinEcranEnAttente = false;
function pleinEcran() {
  try {
    if (document.fullscreenElement) return;
    const p = document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen() : null;
    if (p && p.catch) p.catch(() => { pleinEcranEnAttente = true; });
  } catch (e) { pleinEcranEnAttente = true; }
}
function essaiPleinEcran() { if (pleinEcranEnAttente && pret) { pleinEcranEnAttente = false; pleinEcran(); } }

function arreterCamera() {
  if (flux) flux.getTracks().forEach(t => t.stop());
  flux = null;
  video = null;
  visage.vu = -9999;
  geste.hist = [];
}

async function listerCameras() {
  try {
    const liste = await navigator.mediaDevices.enumerateDevices();
    cameras = liste.filter(d => d.kind === 'videoinput').map((d, i) => ({ id: d.deviceId, nom: d.label || ('Caméra ' + (i + 1)) }));
  } catch (e) { cameras = []; }
}

function cameraSuivante() {
  if (!video) { demarrerCamera(lirePreference()); return; }
  if (cameras.length < 2) return;
  const i = cameras.findIndex(c => c.id === cameraId);
  demarrerCamera(cameras[(i + 1) % cameras.length].id);
}

// À chaque nouvelle image de la caméra: la largeur du visage (distance) et la main (balayage).
function lireCamera(maintenant) {
  if (!video || video.readyState < 2 || video.currentTime === dernierTempsVideo) return;
  dernierTempsVideo = video.currentTime;
  const ts = performance.now();
  const C = REGLAGES.camera;
  stats.cadres++;
  if (maintenant - stats.debut >= 1000) { stats.fps = stats.cadres; stats.fpsMain = stats.main; stats.cadres = 0; stats.main = 0; stats.debut = maintenant; }

  if (window.detecteurVisage) {
    try {
      const r = window.detecteurVisage.detectForVideo(video, ts);
      if (r.faceLandmarks && r.faceLandmarks.length) {
        const lm = r.faceLandmarks[0];
        const brut = Math.abs(lm[454].x - lm[234].x);   // d'une joue à l'autre
        const recent = maintenant - visage.vu < 1500;
        if (!recent) histLargeur = [];
        histLargeur.push(brut);
        if (histLargeur.length > 7) histLargeur.shift();
        const w = histLargeur.slice().sort((a, b) => a - b)[Math.floor(histLargeur.length / 2)];   // médiane: un saut isolé ne passe pas
        visage.largeur = recent ? visage.largeur + (w - visage.largeur) * C.visage.lissage : w;
        const yaw = brut > 0 ? (lm[1].x - (lm[234].x + lm[454].x) / 2) / brut : 0;   // nez décalé par rapport aux joues
        visage.yaw = recent ? visage.yaw + (yaw - visage.yaw) * 0.35 : yaw;
        visage.cx = 1 - lm[1].x; visage.cy = lm[1].y;   // le nez, en miroir comme la main: sert à ignorer les gestes près du visage
        visage.vu = maintenant;
      }
    } catch (e) { /* image perdue: on garde la dernière mesure */ }
  }

  if (window.detecteurMain) {
    try {
      const r = window.detecteurMain.detectForVideo(video, ts);
      if (r.landmarks && r.landmarks.length) {
        const p = r.landmarks[0][9];                // base du majeur: représente la main
        stats.main++;
        geste.hist.push({ t: maintenant, x: 1 - p.x, y: p.y });   // x en miroir, comme à l'écran
        geste.vue = maintenant; geste.px = 1 - p.x; geste.py = p.y;   // dernière position de la main, pour la poussière
        while (geste.hist.length && maintenant - geste.hist[0].t > C.main.duree) geste.hist.shift();
        evaluerGeste(maintenant);
      } else if (maintenant - geste.vue > C.main.trou) {
        geste.hist = [];                            // la détection clignote: on n'oublie le geste qu'après un vrai trou
      }
    } catch (e) { /* image perdue */ }
  }
}

// Balayage de la main ou du bras, dans les quatre sens: le plus grand écart horizontal, ou vertical, dans la fenêtre de temps,
// dans le sens du temps. Deux échantillons suffisent (un geste rapide n'en laisse que peu) et la tête peut regarder la main.
// Il ne touche pas aux stores: il change seulement de vidéo.
function evaluerGeste(maintenant) {
  const M = REGLAGES.camera.main, h = geste.hist;
  // se gratter le nez ou la tête n'est pas un balayage: le geste doit partir et finir hors de la zone du visage, traverser
  // plus que quelques largeurs de visage et être franc (rapide). La zone suit le visage vu récemment (une main le cache).
  const L = visage.largeur, vu = maintenant - visage.vu < 2500 && L > 0;
  const dansZone = p => vu && Math.abs(p.x - visage.cx) < L * M.zoneX && Math.abs(p.y - visage.cy) < L * M.zoneY;
  const minX = Math.max(M.distance, vu ? L * M.parVisage : 0), minY = Math.max(M.distanceY, vu ? L * M.parVisage * 1.8 : 0);
  let dx = 0, dxy = 0, dxt = 1, dy = 0, dyx = 0, dyt = 1;
  for (let i = 0; i < h.length - 1; i++) {
    if (dansZone(h[i])) continue;
    for (let j = i + 1; j < h.length; j++) {
      if (dansZone(h[j])) continue;
      const ex = h[j].x - h[i].x, ey = h[j].y - h[i].y, dtp = Math.max(0.05, (h[j].t - h[i].t) / 1000);
      if (Math.abs(ex) > Math.abs(dx)) { dx = ex; dxy = ey; dxt = dtp; }
      if (Math.abs(ey) > Math.abs(dy)) { dy = ey; dyx = ex; dyt = dtp; }
    }
  }
  geste.dx = Math.abs(dy) > Math.abs(dx) ? dy : dx;
  // sécurité: après un balayage, le reste du mouvement (fin du geste, retour du bras, changement de direction) ne compte pas.
  // Pendant le verrou, on oublie ce que la main fait: le prochain balayage doit repartir d'un geste neuf.
  if (maintenant - geste.dernier <= M.verrou) { h.length = 0; return; }
  if (h.length < 2) return;
  const horiz = Math.abs(dx) > minX && Math.abs(dx) > Math.abs(dxy) * 1.2 && Math.abs(dx) / dxt > M.vitesse;
  const vert = Math.abs(dy) > minY && Math.abs(dy) > Math.abs(dyx) * 1.2 && Math.abs(dy) / dyt > M.vitesse;
  if (!horiz && !vert) return;
  if (horiz && (!vert || Math.abs(dx) / minX >= Math.abs(dy) / minY)) balayer(dx < 0 ? 1 : -1, 'x');
  else balayer(dy < 0 ? 1 : -1, 'y');
  geste.dernier = maintenant;
  geste.hist = [];
}

// Machine d'états. 1) Personne: stores fermés, le logo pulse, la vidéo tourne en boucle à 10 % de son. 2) Une personne apparaît:
// les aides disent de reculer jusqu'à la distance de départ (visage et mi-poitrine dans l'image); quand elle y est, le logo tombe en
// bas de l'écran. 3) Stores à moitié fermés: elle a le temps de deviner les vidéos entre les lattes. 4) Trois secondes de regard de
// face, ou s'approcher: les stores vont à 100 %, lentement puis de plus en plus vite, et les vidéos s'enchaînent dès 50 %.
// 5) Ils ne se referment que si la tête pivote de côté (ou si la personne part); au retour, ils rouvrent vite.
// La cible n'est jamais suivie directement: l'ouverture lissée avance à vitesse limitée, donc aucun saut.
function appliquerCamera(maintenant, dt) {
  const P = REGLAGES.camera.presence, G = REGLAGES.camera.regard, V = REGLAGES.camera.visage;
  const manuel = maintenant - derniereManuelle < REGLAGES.camera.manuelle;
  if (video && !manuel) {
    // une main devant le visage le cache ou fausse sa rotation: tant qu'une main est vue (et un peu après), on garde l'état
    const mainRecente = maintenant - geste.vue < G.delaiMain;
    const vuRecent = maintenant - visage.vu < V.perdu + (mainRecente ? G.graceMain : 0);
    const X = V.depart, haut = 1 + V.tolerance;
    const r = vuRecent ? visage.largeur / X : 0;      // 1 = à la distance de départ, plus grand = plus près

    // présence: oubliée seulement après `absence` (hystérésis), pour que les pertes brèves ne referment rien
    if (vuRecent) { if (presentDepuis === null) presentDepuis = maintenant; }
    else if (maintenant - visage.vu > P.absence) {
      presentDepuis = null;
      valide = false; valideDepuis = null; placeDepuis = null; reculeDepuis = null;
      logoTombe = false; chuteDepuis = null; declenche = false; ouvertPleine = false; cibleRecul = 1; reculActif = false; guideCle = ''; focus = 0; focusAvant = 0;
    }

    // tête pivotée (nez décalé) ou visage perdu alors que la personne était là
    const ecartTete = Math.abs(visage.yaw - visage.yawZero);                   // par rapport à la position de face de cette personne
    const seuilTete = detourneDepuis !== null ? G.seuilRetour : G.seuilTete;   // hystérésis: sortir est plus facile qu'entrer
    if (vuRecent && !(mainRecente && !detourne) && ecartTete > seuilTete) { if (detourneDepuis === null) detourneDepuis = maintenant; }
    else detourneDepuis = null;
    detourne = (detourneDepuis !== null && maintenant - detourneDepuis > G.delaiDetourne) ||
               (!vuRecent && presentDepuis !== null);
    if (detourne && !detourneAvant) { focusAvant = focus; reprise = false; repriseVue = false; detourneT = maintenant; }     // la tête part: on retient le regard accumulé
    if (!detourne && detourneAvant && presentDepuis !== null) { focus = focusAvant; reprise = true; repriseVue = false; }   // elle revient: délai, puis réouverture rapide
    detourneAvant = detourne;

    // distance: trop près / bonne / trop loin (sert seulement au placement du début)
    const bonne = vuRecent && r >= V.tropLoin && r <= haut;

    // placement: tant que la personne n'y est pas, les aides disent de reculer (ou d'approcher)
    if (vuRecent && !valide) {
      let cle = 'parfait';
      if (r > 1.5) cle = 'recule'; else if (r > 1.25) cle = 'encore'; else if (r > haut) cle = 'presque';
      else if (r < V.tropLoin) cle = 'approche';
      if (cle !== guideCle) { guideCle = cle; guideDepuis = Math.max(maintenant, debutIntro + P.intro + P.logoSeul); }   // les aides attendent la fin de l'intro et du logo seul
    }
    if (!valide) {
      if (bonne) {
        if (placeDepuis === null) { placeDepuis = maintenant; visage.yawZero = visage.yaw; }
        else visage.yawZero += (visage.yaw - visage.yawZero) * 0.15;    // pendant le "ne bougez plus", la personne regarde la fenêtre: sa tête de face
        if (maintenant - placeDepuis > V.place && maintenant - debutIntro > P.intro + P.logoSeul) {   // le logo Dopamine d'abord, seul
          largeurPlace = visage.largeur;
          valide = true; valideDepuis = maintenant; chuteDepuis = maintenant; logoTombe = true;   // le logo tombe en bas de l'écran
          sonLogo('whoosh');
        }
      } else if (vuRecent) placeDepuis = null;
    }

    // regard de face continu et jauge de focus (le temps compte une fois le logo parti)
    const logoParti = valide && chuteDepuis !== null && maintenant - chuteDepuis > P.chute;
    if (vuRecent && !detourne && logoParti) {
      if (regardDepuis === null) regardDepuis = maintenant;
      if (maintenant - regardDepuis > G.delaiFocus) focus = Math.min(1, focus + dt * 1000 / G.dureeFocus);
    } else {
      regardDepuis = null;
      if (!detourne) focus = 0;
    }
    etat = presentDepuis === null ? 'repos' : (valide ? 'présence' : 'placement');

    // annonces: un logo tombe avec une accroche. Trop près: il demande de reculer, les stores se ferment puis rouvrent doucement.
    // Tête tournée un moment: un titre provocateur tombe, reste le temps d'être lu, puis la personne retourne à son défilement.
    if (presentDepuis === null || !valide) { annonce = null; tropPres = false; tropPresDepuis = null; }
    else {
      const trop = vuRecent && visage.largeur > (tropPres ? V.finTropPres : V.tropPres);
      if (trop) { if (tropPresDepuis === null) tropPresDepuis = maintenant; } else tropPresDepuis = null;
      tropPres = trop && tropPresDepuis !== null && (tropPres || maintenant - tropPresDepuis > 500);
      if (!annonce && tropPres) lancerAnnonce('trop');
      else if (!annonce && detourne && maintenant - detourneT > G.delaiTitre) lancerAnnonce('retour');
      if (annonce && annonce.sortie === null) {
        const lu = maintenant - annonce.debut > P.annonceEntree + P.annonceTenue;
        if (annonce.type === 'retour') annonce.retourT = detourne ? null : (annonce.retourT === null ? maintenant : annonce.retourT);
        const fini = annonce.type === 'retour' ? (annonce.retourT !== null && maintenant - annonce.retourT > G.tenueRetour && lu) : (!tropPres && lu);
        if (fini) {
          annonce.sortie = maintenant; sonLogo('whoosh');
          if (annonce.type === 'retour') { reprise = true; repriseVue = false; }   // le titre tombe: les stores rouvrent vite
        }
      } else if (annonce && maintenant - annonce.sortie > P.annonceSortie) annonce = null;
    }

    // s'approcher de la caméra déclenche aussi l'ouverture
    if (vuRecent) {
      const bas = X * haut, plein = Math.max(Math.min(X * V.pres, V.pleinMax), bas + 0.05);   // plein cadre, plafonné: atteignable
      const t = constrain((visage.largeur - bas) / (plein - bas), 0, 1);
      cibleDist = 0.95 * (1 - Math.pow(1 - t, 1.8));
    }
    if (vuRecent && logoParti && !detourne && (focus >= 1 || cibleDist > P.seuilApproche)) declenche = true;

    // cible: fermé sans personne, pendant les aides et tête pivotée; à moitié fermé après le logo; 100 % une fois déclenché
    let cible = 0;
    reculActif = false;
    if (maintenant - debutIntro < P.intro) cible = 0;                                          // intro: on entrevoit l'image
    else if (presentDepuis === null || !valide || detourne) cible = 0;
    else if (annonce && annonce.sortie === null) cible = 0;                                     // une annonce est affichée: stores fermés
    else if (reprise && (regardDepuis === null || maintenant - regardDepuis < G.delaiRetour)) cible = 0;   // au retour: un court délai
    else if (declenche) {                                                                       // ouvert à 100 %; reculer ensuite referme en proportion de la distance
      if (ouvertureLisse >= 0.97) ouvertPleine = true;
      if (ouvertPleine && largeurPlace > 0) {
        if (vuRecent) {
          const loin = largeurPlace * P.reculLoin, haut2 = largeurPlace * P.reculPlein;
          cibleRecul = constrain((visage.largeur - loin) / (haut2 - loin), 0, 1);
        }
        cible = cibleRecul; reculActif = true;
      } else { cible = 1; reculActif = false; }
    }
    else if (maintenant - chuteDepuis > 200) cible = P.entrouvre;                               // le logo part, les stores s'entrouvrent
    if (presentDepuis === null) { reprise = false; repriseVue = false; }
    ouvertureCible = cible;
  }

  // ouverture lissée, à vitesse limitée. L'ouverture est non linéaire: très lente au début, puis la vitesse monte avec
  // l'ouverture elle-même (rampe). La fermeture est rapide (tête pivotée), et la réouverture au retour l'est aussi.
  const ferme = ouvertureCible < ouvertureLisse - 0.01;
  if (reprise && ouvertureCible > ouvertureLisse + 0.03) repriseVue = true;
  if (reprise && repriseVue && ouvertureLisse >= ouvertureCible - 0.03) { reprise = false; repriseVue = false; }
  const elan = video && !manuel ? 1 + P.approcheVitesse * constrain(cibleDist / 0.95, 0, 1) : 1;   // plus la personne s'approche, plus ça s'ouvre vite
  let vitesse = (P.vitesseOuvre + (P.vitesseMax - P.vitesseOuvre) * ouvertureLisse * ouvertureLisse) * elan;
  if (reprise) vitesse = P.vitesseReprise;
  if (ferme) vitesse = presentDepuis === null ? P.vitesseDepart : (reculActif && !detourne ? P.vitesseRecul : P.vitesseFerme);
  if (manuel || !video) vitesse = P.vitesseMax * 1.5;                                           // molette et flèches: vif
  const voulu = (ouvertureCible - ouvertureLisse) * (ferme ? 3.5 : 3);                          // ralentit en arrivant
  ouvertureLisse += constrain(voulu, -vitesse, vitesse) * dt;
}

function lancerAnnonce(type) {
  const R = REGLAGES;
  const acc = type === 'trop' ? R.guides.recule : R.retour[retourCompteur % R.retour.length];
  const pal = type === 'trop' ? R.palettes[0] : R.palettes[retourCompteur % R.palettes.length];
  if (type === 'retour') retourCompteur++;
  annonce = { type, acc, pal, debut: millis(), sortie: null, retourT: null };
  sonLogo('fanfare');
}

// ---------- jingle synthétisé (Web Audio, aucun fichier ni droit à gérer) ----------

function ctxAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch (e) { audioCtx = null; }
  return audioCtx;
}

function noteSynth(c, dest, t, freq, dur, type, vol, vibrato) {
  const o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (vibrato) { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 6; lg.gain.value = freq * 0.012; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur + 0.1); }
  f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(900, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
}

// 'whoosh': le logo qui passe; 'fanfare': whoosh, impact, puis une fanfare synthé très années 80 (tada)
function sonLogo(type) {
  const S = REGLAGES.son;
  if (!S.active || !sonPermis) return;
  const c = ctxAudio(); if (!c) return;
  const t0 = c.currentTime + 0.03;
  const master = c.createGain(); master.gain.value = S.effets; master.connect(c.destination);
  // whoosh: du bruit filtré qui monte
  const n = Math.floor(c.sampleRate * 0.6), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
  bp.frequency.setValueAtTime(250, t0); bp.frequency.exponentialRampToValueAtTime(3200, t0 + 0.5);
  const wg = c.createGain(); wg.gain.setValueAtTime(0.0001, t0); wg.gain.exponentialRampToValueAtTime(0.5, t0 + 0.4); wg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
  src.connect(bp); bp.connect(wg); wg.connect(master); src.start(t0);
  if (type !== 'fanfare') return;
  const ti = t0 + 0.55;   // le logo touche le bas au premier rebond
  const bo = c.createOscillator(), bg = c.createGain();   // impact grave
  bo.type = 'sine'; bo.frequency.setValueAtTime(150, ti); bo.frequency.exponentialRampToValueAtTime(42, ti + 0.4);
  bg.gain.setValueAtTime(0.9, ti); bg.gain.exponentialRampToValueAtTime(0.0001, ti + 0.45);
  bo.connect(bg); bg.connect(master); bo.start(ti); bo.stop(ti + 0.5);
  [392, 523.25, 659.25, 783.99].forEach((f, i) => noteSynth(c, master, ti + 0.02 + i * 0.13, f, 0.22, 'sawtooth', 0.32, false));   // montée
  const tc = ti + 0.02 + 4 * 0.13;
  [523.25, 659.25, 783.99, 1046.5].forEach(f => { noteSynth(c, master, tc, f, 1.0, 'sawtooth', 0.22, true); noteSynth(c, master, tc, f * 1.005, 1.0, 'square', 0.1, true); });   // accord final
  for (let i = 0; i < 10; i++) noteSynth(c, master, tc + i * 0.055, 1568 * Math.pow(1.122, i), 0.25, 'sine', 0.18, false);   // pluie de cloches
}

// Touche c: la position actuelle devient "stores ouverts"; "fermés" est placé à un peu moins de la moitié.
function calibrer() {
  if (millis() - visage.vu > REGLAGES.camera.visage.perdu) return;
  REGLAGES.camera.visage.depart = visage.largeur;   // la position actuelle devient la distance de départ X
  visage.yawZero = visage.yaw;                      // et la tête de face
}

function etatCamera() {
  const V = REGLAGES.camera.visage;
  if (erreurCamera) return 'caméra: indisponible (' + erreurCamera + '), la souris et la molette suffisent';
  if (demarrage || !video) return 'caméra: démarrage...';
  if (window.erreurDetecteur) return 'détecteur: ' + window.erreurDetecteur;
  if (!window.detecteurVisage) return 'détecteur: chargement...';
  const vu = millis() - visage.vu < V.perdu;
  return 'caméra ' + (cameras.length ? (cameras.findIndex(c => c.id === cameraId) + 1) + '/' + cameras.length : '') +
         '   visage ' + (vu ? nf(visage.largeur, 1, 3) : 'non vu') + '   X ' + nf(V.depart, 1, 3) + (vu ? '   r ' + nf(visage.largeur / V.depart, 1, 2) : '') + '   image ' + stats.fps + '/s';
}

function etatInteraction() {
  const present = presentDepuis === null ? 'non' : nf((millis() - presentDepuis) / 1000, 1, 1) + ' s';
  return 'état ' + etat + '   présent ' + present + '   placé ' + (valide ? 'oui' : 'non') + '   aide ' + guideCle +
         '   tête ' + (detourne ? 'détournée' : 'de face') + ' (' + nf(visage.yaw - visage.yawZero, 1, 2) +
         ')   focus ' + nf(focus, 1, 2) + '   ouverture ' + nf(ouvertureLisse, 1, 2) + ' > ' + nf(ouvertureCible, 1, 2) +
         '   titre ' + titreMode + '   déclenché ' + (declenche ? 'oui' : 'non') + '   enchaîne ' + (enchaine ? 'oui' : 'non') + '   son ' + Math.round(sonNiveau * 100) + '%';
}

function etatMain() {
  const C = REGLAGES.camera.main, maintenant = millis();
  if (!window.detecteurMain) return 'main: détecteur non chargé';
  return 'main ' + (maintenant - geste.vue < 400 ? 'vue' : 'non vue') + ' (' + stats.fpsMain + '/s)   dx ' + nf(geste.dx, 1, 2) + ' / ' + nf(C.distance, 1, 2) +
         '   balayages ' + nbBalayages + (maintenant - geste.dernier < 1500 ? '   BALAYAGE!' : '');
}

function dessinerApercu() {
  if (!video || video.readyState < 2) return;
  const w = 220, h = w * video.videoHeight / video.videoWidth;
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(width - 20, 20);
  ctx.scale(-1, 1);                 // miroir
  ctx.globalAlpha = 0.9;
  ctx.drawImage(video, 0, 0, w, h);
  ctx.restore();
  noFill(); stroke(255, 120); strokeWeight(1);
  rect(width - 20 - w, 20, w, h);
  const pw = 340, ph = 200, px = width - 20 - pw, py = 20 + h + 6;
  noStroke(); fill(0, 220); rect(px, py, pw, ph, 6);          // fond sombre: lisible sur les stores clairs
  fill(255); textSize(12); textAlign(LEFT, TOP);
  const entete = 'Dopamine ' + VERSION.numero + '   build ' + (buildInfo || document.lastModified);
  text(entete + '\n' + etatCamera() + '\n' + etatMain() + '\n' + etatInteraction(), px + 10, py + 8, pw - 20, ph - 12);
}
