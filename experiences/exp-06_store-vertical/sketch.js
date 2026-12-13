// exp-06, Store vertical: variante de exp-05_store, lattes verticales et balayage latéral
// Intention: un store vénitien plein écran. Balayer (doigts, bras, souris) fait pivoter les lattes,
// qui s'ouvrent ou se referment sur une image ou un clip. Après quelques balayages, le contenu change.
// Le rythme est calibré: court au début (surprise), plus long ensuite (anticipation, friction).
// Mécanisme:
//   chaque latte a un angle `a` entre -1 et 1 (±1 = fermée sur l'une de ses deux faces, 0 = de profil, donc ouverte)
//   un ressort tire l'angle vers sa cible (léger dépassement, comme un vrai store)
//   un geste lent (doigt) bascule les lattes une à une, au passage; un geste rapide (bras) en bascule toute une zone, en vague
//   les balayages sont comptés; le contenu derrière change seulement quand le store est refermé
// Les gestes viennent de la souris, ou de la caméra: les doigts par MediaPipe (bout des doigts), le bras par le mouvement dans l'image.

// Version affichée dans l'aide (touche a). À mettre à jour à chaque changement, avec les mêmes numéros que le README et le journal.
// Le build (date et heure) se lit tout seul: c'est la date de modification de sketch.js.
const VERSION = {
  numero: 'v2',
  modifs: [
    'le store bouge d\'un seul bloc: toutes les lattes suivent le geste avec une vague douce, plus de lattes qui restent en arrière',
    'le visage reste aussi longtemps que les autres images: balayer pour ouvrir garde l\'image, balayer pour fermer la change',
    'l\'image ne change qu\'une fois le store refermé et immobile (délai), et un nouveau balayage attend jusque-là'
  ]
};

const REGLAGES = {
  manifeste: '../exp-05_store/medias.json', // la même liste que Store (les fichiers ne sont pas dupliqués)
  hauteurLatte: 72,          // px: largeur cible d'une latte verticale (leur nombre s'ajuste pour remplir l'écran)
  plafond: 0.98,             // part de la latte visible quand elle est fermée: le reste laisse filtrer une fente de lumière
  raideur: 60,               // ressort: plus grand = plus vif
  amortissement: 9,          // ressort: plus petit = plus de rebond
  couplage: 28,              // les lattes se tirent les unes les autres (comme les cordons d'un vrai store): plus grand = plus solidaires

  // le balayage: une traversée du cadre, de haut en bas ou de bas en haut
  balayage: {
    debut: 0.08,             // part de la hauteur à parcourir avant que les lattes commencent à suivre le geste
    recul: 0.07,             // un retour en arrière plus petit que ça est un tremblement, pas un demi-tour
    repos: 1500,             // ms sans mouvement: le balayage commencé est abandonné et les lattes reviennent
    vagueMs: 60,             // ms de décalage par 100 px: à l'arrivée, les lattes restantes finissent de basculer en vague
    onde: 0.35,              // le store bouge d'un seul bloc; ce décalage (0 à 1) fait courir une vague douce le long du geste
    delaiChangement: 350,    // ms: le store doit être refermé depuis ce temps avant que l'image change
    verrou: 500,             // ms après un balayage avant d'en accepter un autre
    // trajet = part de la hauteur à traverser, zone = part du bord à atteindre pour que la traversée compte
    souris: { trajet: 0.5, zone: 0.12 },
    main: { trajet: 0.4, zone: 0.22 },        // hauteur moyenne de la main vue par la caméra
    mouvement: { trajet: 0.25, zone: 0.3 }    // centre du mouvement: il n'atteint jamais le bord, d'où une zone plus large
  },
  lissageMain: 0.5,          // 0 = très lissé, 1 = brut

  // le bras vu par la caméra: mouvement entre deux images
  mouvement: {
    largeur: 64, hauteur: 36,   // taille de l'image réduite sur laquelle on compare
    seuilPixel: 26,             // écart de luminosité (0 à 255) pour compter un pixel comme "en mouvement"
    masseMin: 0.035,            // part de l'image qui doit bouger pour compter comme un geste
    masseMax: 0.7,              // au-delà, c'est un changement de lumière, pas un geste
    masseCapture: 0.04          // au-delà, ça bouge trop pour prendre une photo
  },

  // Ce qu'il y a derrière le store, dans l'ordre. `n` = nombre de fermetures du store avant de passer à la suite (1 = l'image change à chaque fois que le store se referme).
  //   { couleur: '#rrggbb' }  un aplat    { media: 'video' | 'image' }  le prochain clip ou la prochaine image (mélangés)
  //   `fois: 14` répète l'étape 14 fois; `n: [1, 3]` tire le nombre de fermetures au hasard entre 1 et 3
  //   { visage: true }        le visage du joueur, pris discrètement pendant le jeu (sauté s'il n'y a pas de capture)
  // Une fois la séquence finie, le store continue avec des images et des clips au hasard (`rythme`).
  sequence: [
    { couleur: '#d8452b', n: 1 },
    { couleur: '#2447a8', n: 1 },
    { couleur: '#e8b923', n: 1 },
    { couleur: '#1f6b4f', n: 1 },
    { media: 'video', n: 2 },
    { media: 'image', fois: 3, n: 1 },
    { visage: true, n: 1 }       // le premier visage arrive tôt, après environ 8 contenus
  ],
  // ensuite, des images au hasard, et des visages de plus en plus souvent à mesure que la personne joue
  visages: {
    debut: 0.1,              // chance qu'un contenu soit un visage, juste après le premier
    fin: 0.5,                // chance après `montee` ms de jeu
    montee: 150000,          // ms de jeu pour passer de `debut` à `fin`
    ecartMin: 2              // contenus minimum entre deux visages
  },
  // capture discrète du visage, gardée en mémoire seulement (jamais enregistrée, jamais envoyée)
  capture: {
    intervalle: 3000,        // ms entre deux essais de capture
    max: 8,                  // images gardées (on jette la moins bonne)
    ageMin: 5000,            // ms: on préfère une image prise avant ce délai, pour que la personne ait oublié
    tailleMin: 0.2,          // hauteur minimale du visage, en part de l'image
    calme: 900,              // ms sans main ni mouvement dans l'image avant de prendre une photo (pas de bras en l'air)
    elargir: 1.12,           // le visage net: son contour grossi de ce facteur
    flouFond: 14             // le fond est réduit de ce facteur puis agrandi: plus grand = plus flou
  },
  // photos en ligne (Picsum, des photos Unsplash au hasard, sans clé): mêlées aux images locales quand le réseau répond
  enLigne: {
    actif: true,             // false = seulement les médias du dépôt
    toujours: true,          // true = toutes les images viennent d'en ligne, une nouvelle photo à chaque fois; les locales servent sans réseau
    reserve: 8,              // photos en ligne chargées d'avance (remplacées à mesure qu'on les montre)
    part: 0.33,              // si `toujours` est false: part des images qui viennent d'en ligne (0.33 = une sur trois)
    max: 12,                 // si `toujours` est false: nombre maximal de photos en ligne
    url: 'https://picsum.photos/seed/{graine}/1600/900'
  },
  videos: { actif: false },  // false = pas de vidéos pour l'instant (images et couleurs seulement)
  son: {
    volume: 0.85,            // volume maximal d'un clip, store grand ouvert
    courbe: 1.6,             // plus grand = le son reste étouffé plus longtemps quand le store s'ouvre
    fondu: 0.15              // part de l'ouverture sous laquelle le clip est muet
  },

  // rythme après la séquence: nombre de balayages avant de changer de contenu
  rythme: { debut: 1, fin: 3, montee: 8, alea: 1 }, // de `debut` à `fin` en `montee` contenus, plus ou moins `alea`
  fondu: 450,                // ms: fondu d'un contenu à l'autre
  lumiere: ['#fff6e2', '#ffd9a0', '#ffb978'] // la lumière qui filtre avant le premier balayage
};

// ---------- logique pure (sans p5) ----------
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// Déroule les étapes répétées (`fois`) en une liste à plat.
function deroulerSequence(seq) {
  const plat = [];
  for (const e of seq) for (let i = 0; i < (e.fois || 1); i++) plat.push(e);
  return plat;
}

// Nombre de balayages d'une étape: un nombre, ou une plage [min, max] tirée au hasard.
function tirerN(n, aleatoire) {
  if (Array.isArray(n)) return n[0] + Math.floor(aleatoire() * (n[1] - n[0] + 1));
  return n || 1;
}

// 0 = fermée, 1 = de profil (ouverte)
function ouverture(a) { return 1 - Math.abs(Math.sin(borne(a, -1, 1) * Math.PI / 2)); }

// Nombre de balayages avant le contenu numéro n: court d'abord, plus long ensuite.
function balayagesRequis(n, r, aleatoire) {
  const t = borne(n / r.montee, 0, 1);
  const base = Math.round(r.debut + (r.fin - r.debut) * t);
  const alea = Math.round((aleatoire() * 2 - 1) * r.alea);
  return Math.max(1, base + alea);
}

// Mélange sans répéter le dernier contenu vu.
function melanger(n, dernier, aleatoire) {
  const ordre = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(aleatoire() * (i + 1));
    [ordre[i], ordre[j]] = [ordre[j], ordre[i]];
  }
  if (n > 1 && ordre[0] === dernier) [ordre[0], ordre[1]] = [ordre[1], ordre[0]];
  return ordre;
}

// Compare deux images en gris (même taille). Rend la part des pixels qui ont bougé et leur centre (0 à 1).
function analyserMouvement(gris, precedent, seuil, w, h) {
  let n = 0, sx = 0, sy = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (Math.abs(gris[i] - precedent[i]) > seuil) { n++; sx += x; sy += y; }
    }
  }
  if (!n) return { masse: 0, cx: 0.5, cy: 0.5 };
  return { masse: n / (w * h), cx: (sx / n + 0.5) / w, cy: (sy / n + 0.5) / h };
}

// Contour du visage (points MediaPipe du pourtour), agrandi autour de son centre. Rend des points normalisés (0 à 1).
const OVALE = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
function ovaleVisage(lm, elargir) {
  const pts = OVALE.map(i => ({ x: lm[i].x, y: lm[i].y }));
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return pts.map(p => ({ x: cx + (p.x - cx) * elargir, y: cy + (p.y - cy) * elargir }));
}

// Chance qu'un contenu au hasard soit un visage: monte avec le temps de jeu.
function probaVisage(ms, cfg) {
  return cfg.debut + (cfg.fin - cfg.debut) * borne(ms / cfg.montee, 0, 1);
}

function formaterBuild(d) {
  const p = n => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

let buildInfo = '';
async function lireBuild() {
  try {
    const r = await fetch('sketch.js', { method: 'HEAD', cache: 'no-store' });
    const d = r.headers.get('Last-Modified');
    const date = d ? new Date(d) : new Date(document.lastModified);
    if (!isNaN(date)) buildInfo = formaterBuild(date);
  } catch (e) {
    const date = new Date(document.lastModified);
    if (!isNaN(date)) buildInfo = formaterBuild(date);
  }
}

// ---------- état ----------
let lattes = [];
let medias = [];             // { type: 'image' | 'video', el, pret }
let ordre = [];              // ordre de passage (indices dans medias)
let rang = 0;
let dernierMedia = -1;
let SEQ = [];                // la séquence déroulée
let etape = 0;               // prochaine étape de REGLAGES.sequence
const vus = { image: new Set(), video: new Set() }; // médias déjà montrés dans le tour en cours, par type
let contenu = null;          // { media, entree }: ce qui est derrière les lattes (null = seulement la lumière)
let precedent = null;        // contenu qui s'efface pendant le fondu
let indexContenu = 0;        // combien de contenus ont été montrés
let entree = false;          // la personne a cliqué: caméra, micro et son sont demandés
let audioCtx = null;         // débloqué par le clic
let niveauMicro = 0;         // niveau sonore du micro (0 à 1), jamais enregistré
let analyseurMicro = null, fluxMicro = null, erreurMicro = '';
let debutJeu = 0;            // moment du premier balayage
let depuisVisage = 99;       // contenus depuis le dernier visage
let compte = 0;              // fermetures du store depuis le dernier changement de contenu
let requis = 1;              // fermetures à faire avant le prochain changement
let pendantChangement = false;
let etatOuvert = false;      // dernier état atteint par un balayage complet
let balayage = null;         // traversée en cours: { source, dir, ancre, front, ouvrir, maj }
let verrouChangement = 0;      // tant que l'image n'a pas changé, un nouveau balayage attend (au plus jusqu'à ce moment)
let finFermeture = 0;        // moment où le dernier balayage de fermeture s'est terminé
let verrouBalayage = 0;      // pas de nouveau balayage avant ce moment
let dernierActif = 0;        // dernière fois qu'une main ou un mouvement était vu dans l'image
const suiveurs = new Map();  // un par source (souris, mains, mouvement): { y, dir, ancre, extreme, t }
let titreCv = null;          // calque du titre, découpé par les lattes
let titreAlpha = 1;
let titreVu = false;         // le titre disparaît dès que le premier balayage commence et ne revient pas
let souris = false;
let afficherAides = false;
let afficherCamera = false;
let balayages = 0;           // total, pour l'aide

// caméra
let video = null;
let flux = null;
let cameras = [];            // [{ id, nom }]
let cameraId = null;
let erreurCamera = '';
let demarrage = false;
let dernierTempsVideo = -1;
let mains = [];              // landmarks des mains vues à la dernière image
let mouv = { masse: 0, cx: 0.5, cy: 0.5 };
let grisPrec = null;
let petitCv = null, petitCtx = null;
let captures = [];           // visages gardés en mémoire: { cv, t, score }
let derniereCapture = 0;

// ---------- p5 ----------
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  textFont('Helvetica Neue, Helvetica, Arial, sans-serif');
  petitCv = document.createElement('canvas');
  petitCv.width = REGLAGES.mouvement.largeur;
  petitCv.height = REGLAGES.mouvement.hauteur;
  petitCtx = petitCv.getContext('2d', { willReadFrequently: true });
  SEQ = deroulerSequence(REGLAGES.sequence.filter(e => REGLAGES.videos.actif || e.media !== 'video'));
  reconstruire();
  chargerManifeste();
  requis = tirerN(SEQ[0].n, Math.random);
  lireBuild();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  reconstruire();
}

function reconstruire() {
  const ancien = lattes;
  const n = Math.max(6, Math.round(width / REGLAGES.hauteurLatte));
  const h = width / n;
  lattes = [];
  for (let j = 0; j < n; j++) {
    const o = ancien.length ? ancien[Math.min(ancien.length - 1, Math.floor(j / n * ancien.length))] : null;
    lattes.push({
      y0: j * h, h,
      a: o ? o.a : 1, v: 0, cible: o ? o.cible : 1,
      retard: 0
    });
  }
  dessinerTitre();
}

function draw() {
  const maintenant = millis();
  const dt = Math.min(deltaTime, 50) / 1000;
  preparerContenuInitial(maintenant);

  if (!entree) {
    mettreAJourLattes(maintenant, dt);
    dessinerFond(drawingContext, maintenant);
    dessinerLattes(drawingContext);
    dessinerEntree(drawingContext, maintenant);
    return;
  }
  lireCamera(maintenant);
  lireMicro();
  majSon();
  surveillerVisage(maintenant);
  if (souris) suivre('souris', mouseX, maintenant, REGLAGES.balayage.souris);
  abandonner(maintenant);
  mettreAJourLattes(maintenant, dt);
  gererChangement(maintenant);

  if (titreVu) titreAlpha = Math.max(0, titreAlpha - dt / 0.5);

  const ctx = drawingContext;
  dessinerFond(ctx, maintenant);
  dessinerLattes(ctx);
  if (afficherCamera) dessinerApercuCamera(ctx);
  if (afficherAides) dessinerAides();
  else if (!titreVu) dessinerIndice();
}

function mouseMoved() { souris = true; }
function mouseDragged() { souris = true; }
function touchMoved() { souris = true; return false; }
function mousePressed() {
  if (!entree) { entrer(); return; }
  if (!video && !demarrage) demarrerCamera(lirePreference());
}

// Un clic est nécessaire: c'est lui qui permet au navigateur de jouer du son, et c'est le bon moment pour
// demander la caméra et le micro.
function entrer() {
  if (entree) return;
  entree = true;
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    audioCtx.resume();
  } catch (e) { audioCtx = null; }
  medias.forEach(m => { if (m.type === 'video') m.el.muted = false; });
  demarrerCamera(lirePreference());
  demarrerMicro();
}

async function demarrerMicro() {
  try {
    fluxMicro = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true }, video: false });
    if (!audioCtx) return;
    const src = audioCtx.createMediaStreamSource(fluxMicro);
    analyseurMicro = audioCtx.createAnalyser();
    analyseurMicro.fftSize = 512;
    src.connect(analyseurMicro); // jamais relié aux haut-parleurs: on lit seulement le niveau
  } catch (e) {
    erreurMicro = String(e && e.message ? e.message : e);
  }
}

// Niveau sonore du micro, juste pour l'affichage pour le moment: aucun son n'est gardé.
function lireMicro() {
  if (!analyseurMicro) return;
  const d = new Uint8Array(analyseurMicro.fftSize);
  analyseurMicro.getByteTimeDomainData(d);
  let somme = 0;
  for (let i = 0; i < d.length; i++) { const v = (d[i] - 128) / 128; somme += v * v; }
  niveauMicro = borne(Math.sqrt(somme / d.length) * 4, 0, 1);
}

// Le son d'un clip passe à travers le store: silence quand il est fermé, plein volume grand ouvert.
function majSon() {
  const o = lattes.reduce((t, l) => t + ouverture(l.a), 0) / lattes.length;
  const v = REGLAGES.son;
  const gain = borne((o - v.fondu) / (1 - v.fondu), 0, 1);
  medias.forEach(m => {
    if (m.type !== 'video') return;
    const actif = contenu && contenu.media === m;
    try { m.el.volume = actif ? Math.pow(gain, v.courbe) * v.volume : 0; } catch (e) { /* iOS ignore le volume */ }
  });
}

function keyPressed() {
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (!entree) { if (key === 'Enter' || key === ' ') entrer(); return; }
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (key === 'k' || key === 'K') cameraSuivante();
  if (key === 'n' || key === 'N') { pendantChangement = true; forcerEtat(false, millis()); } // passer au contenu suivant
  if (key === 'r' || key === 'R') recommencer();
}

// Dès le début, une image est déjà derrière le store: la lumière qui filtre entre les lattes la laisse deviner.
// Elle est choisie dès qu'une image est chargée (photo en ligne ou une des tiennes), avant même le premier clic.
function preparerContenuInitial(maintenant) {
  if (contenu || titreVu) return;
  const m = prochainMedia('image');
  if (m) contenu = { media: m, entree: maintenant - REGLAGES.fondu, vuDepuis: 0, initial: true };
}

function recommencer() {
  contenu = null; precedent = null; debutJeu = 0; depuisVisage = 99; indexContenu = 0; compte = 0; balayages = 0; etape = 0;
  pendantChangement = false; titreVu = false; titreAlpha = 1; etatOuvert = false; balayage = null; suiveurs.clear();
  requis = tirerN(SEQ[0].n, Math.random);
  forcerEtat(false, millis());
  medias.forEach(m => { if (m.type === 'video') m.el.pause(); });
}

// ---------- gestes ----------
// Un balayage est une traversée du cadre, de haut en bas ou de bas en haut. Pendant la traversée, les lattes que le
// geste a dépassées basculent en suivant la main. À l'arrivée près du bord, tout le store finit de basculer, même les
// lattes que le geste n'a pas touchées. Les balayages alternent: ouvrir (révèle le contenu), fermer (le recouvre).
// Le contenu change quand le store est refermé. Chaque source (souris, main, mouvement) suit sa propre trajectoire.

// Une source donne sa hauteur (en px). On y suit la direction, le point de départ et le point le plus loin atteint.
function suivre(id, y, maintenant, cfg) {
  let s = suiveurs.get(id);
  if (!s || (maintenant - s.t > REGLAGES.balayage.repos && Math.abs(y - s.y) > 1)) {
    // première mesure, ou geste repris après une pause: on repart d'ici
    if (balayage && balayage.source === id) annulerBalayage();
    suiveurs.set(id, { y, dir: 0, ancre: y, extreme: y, t: maintenant });
    return;
  }
  const dy = y - s.y;
  if (Math.abs(dy) < 1) return;
  s.t = maintenant;
  s.y = y;
  const d = dy > 0 ? 1 : -1;
  if (s.dir === 0) { s.dir = d; s.extreme = y; }
  else if (d === s.dir) s.extreme = y;
  else if (Math.abs(y - s.extreme) > REGLAGES.balayage.recul * width) {
    // demi-tour franc: une nouvelle traversée commence là où l'ancienne s'est arrêtée
    if (balayage && balayage.source === id) annulerBalayage();
    s.dir = d; s.ancre = s.extreme; s.extreme = y;
  } else return; // tremblement

  const trajet = Math.abs(s.extreme - s.ancre);
  if (trajet >= REGLAGES.balayage.debut * width) commencerBalayage(id, s, maintenant);
  if (balayage && balayage.source === id) {
    balayage.front = s.extreme;
    balayage.maj = maintenant;
    const debut = REGLAGES.balayage.debut * width, fin = cfg.trajet * width;
    balayage.p = borne((trajet - debut) / Math.max(1, fin - debut), 0, 1); // avancement du store, de 0 (état d'avant) à 1 (nouvel état)
    const bord = s.dir > 0 ? s.extreme >= width * (1 - cfg.zone) : s.extreme <= width * cfg.zone;
    if (bord && trajet >= cfg.trajet * width) terminerBalayage(maintenant);
  }
}

function commencerBalayage(id, s, maintenant) {
  if (balayage || maintenant < verrouBalayage) return;
  if (pendantChangement && maintenant < verrouChangement) return; // l'image n'a pas encore changé: on attend, pour ne jamais la changer en plein geste
  balayage = { source: id, dir: s.dir, ancre: s.ancre, front: s.extreme, ouvrir: !etatOuvert, maj: maintenant, p: 0 };
  premierGeste(maintenant);
}

// La traversée est allée au bout: le store prend son nouvel état, les lattes restantes basculent en vague.
function terminerBalayage(maintenant) {
  etatOuvert = balayage.ouvrir;
  const n = lattes.length;
  lattes.forEach((l, i) => { // le store termine d'un seul bloc, avec la même vague que pendant le geste
    const q = balayage.dir > 0 ? i / (n - 1) : 1 - i / (n - 1);
    l.retard = maintenant + q * 150;
  });
  balayage = null;
  verrouBalayage = maintenant + REGLAGES.balayage.verrou;
  balayages++;
  if (!etatOuvert) {
    finFermeture = maintenant;
    compte++;
    if (compte >= requis) { pendantChangement = true; verrouChangement = maintenant + 2500; }
  }
  suiveurs.forEach(s => { s.dir = 0; s.ancre = s.extreme; });
}

// Geste interrompu ou renversé: le store revient à son dernier état.
function annulerBalayage() { balayage = null; }

function abandonner(maintenant) {
  if (balayage && maintenant - balayage.maj > REGLAGES.balayage.repos) annulerBalayage();
}

// Le premier geste révèle le premier contenu (derrière les lattes encore fermées) et fait disparaître le titre pour toujours.
function premierGeste(maintenant) {
  if (titreVu) return;
  titreVu = true;
  debutJeu = maintenant;
  if (!contenu) nouveauContenu(maintenant); // sinon l'image déjà là est révélée par ce premier balayage
}

// Met tout le store dans un état, lattes en cascade (touche n, recommencer).
function forcerEtat(ouvert, maintenant) {
  etatOuvert = ouvert;
  balayage = null;
  lattes.forEach((l, i) => { l.retard = maintenant + i * 35; });
}

// ---------- caméra ----------

const lirePreference = () => { try { return localStorage.getItem('store.camera'); } catch (e) { return null; } };
const sauverPreference = id => { try { localStorage.setItem('store.camera', id); } catch (e) { /* stockage indisponible: tant pis */ } };

async function demarrerCamera(id) {
  demarrage = true;
  arreterCamera();
  try {
    const contraintes = { width: { ideal: 1280 }, height: { ideal: 720 } };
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
    grisPrec = null;
    const piste = flux.getVideoTracks()[0];
    cameraId = piste && piste.getSettings ? piste.getSettings().deviceId : id;
    if (cameraId) sauverPreference(cameraId);
    await listerCameras();
  } catch (e) {
    erreurCamera = String(e && e.message ? e.message : e);
    video = null;
  }
  demarrage = false;
}

function arreterCamera() {
  if (flux) flux.getTracks().forEach(t => t.stop());
  flux = null; video = null; mains = []; suiveurs.forEach((s, id) => { if (id !== 'souris') suiveurs.delete(id); });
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

// À chaque nouvelle image de la caméra: les mains (doigts) et le mouvement (bras).
function lireCamera(maintenant) {
  if (!video || video.readyState < 2 || video.currentTime === dernierTempsVideo) return;
  dernierTempsVideo = video.currentTime;
  lireMains(maintenant);
  lireMouvement(maintenant);
}

function lireMains(maintenant) {
  mains = [];
  const det = window.detecteurMain;
  if (!det) return;
  let r;
  try { r = det.detectForVideo(video, performance.now()); } catch (e) { return; }
  mains = (r && r.landmarks) || [];
  if (mains.length) dernierActif = maintenant;
  mains.forEach((lm, h) => {
    const y = (1 - lm.reduce((t, q) => t + q.x, 0) / lm.length) * width; // position horizontale moyenne de la main, à l'écran (image en miroir)
    const prec = suiveurs.get('main' + h);
    const lisse = prec ? prec.y + (y - prec.y) * REGLAGES.lissageMain : y;
    suivre('main' + h, lisse, maintenant, REGLAGES.balayage.main);
  });
}

function lireMouvement(maintenant) {
  const m = REGLAGES.mouvement;
  petitCtx.drawImage(video, 0, 0, m.largeur, m.hauteur);
  const px = petitCtx.getImageData(0, 0, m.largeur, m.hauteur).data;
  const gris = new Float32Array(m.largeur * m.hauteur);
  for (let i = 0; i < gris.length; i++) gris[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
  if (grisPrec) {
    const r = analyserMouvement(gris, grisPrec, m.seuilPixel, m.largeur, m.hauteur);
    mouv = { masse: r.masse, cx: 1 - r.cx, cy: r.cy }; // l'image est en miroir
    if (r.masse >= m.masseCapture) dernierActif = maintenant;
    if (r.masse >= m.masseMin && r.masse <= m.masseMax) suivre('mouvement', mouv.cx * width, maintenant, REGLAGES.balayage.mouvement);
  }
  grisPrec = gris;
}

// ---------- lattes ----------

function mettreAJourLattes(maintenant, dt) {
  // Le store est un seul objet: toutes les lattes vont du même état au même état, avec un léger décalage
  // le long du geste. Il n'y a jamais des lattes qui ont tourné et d'autres non.
  const ancien = etatOuvert ? 0 : 1;
  const n = lattes.length;
  if (balayage) {
    const nouveau = balayage.ouvrir ? 0 : 1, w = REGLAGES.balayage.onde;
    lattes.forEach((l, i) => {
      const q = balayage.dir > 0 ? i / (n - 1) : 1 - i / (n - 1);
      const pi = borne(balayage.p * (1 + w) - q * w, 0, 1);
      l.cible = ancien + (nouveau - ancien) * pi;
    });
  } else {
    const voulu = ancien;
    for (const l of lattes) if (maintenant >= l.retard) l.cible = voulu;
  }
  // chaque latte est tirée vers sa cible par un ressort, et vers ses voisines par le couplage
  const kc = REGLAGES.couplage;
  const avant = lattes.map(l => l.a);
  for (let i = 0; i < n; i++) {
    const l = lattes[i];
    const haut = avant[Math.max(0, i - 1)], bas = avant[Math.min(n - 1, i + 1)];
    const acc = REGLAGES.raideur * (l.cible - l.a) - REGLAGES.amortissement * l.v + kc * (haut + bas - 2 * l.a);
    l.v += acc * dt;
    l.a = borne(l.a + l.v * dt, -1.25, 1.25);
  }
}

function toutFerme() {
  return !etatOuvert && !balayage && lattes.every(l => ouverture(l.a) < 0.15 && l.cible === 1 && maintenantMs() >= l.retard);
}
const maintenantMs = () => millis();

// Le contenu change seulement quand le store est refermé: la personne ne voit pas la coupure.
function gererChangement(maintenant) {
  // le contenu change seulement quand le store est refermé et immobile, jamais en plein balayage
  if (!pendantChangement || !toutFerme() || maintenant - finFermeture < REGLAGES.balayage.delaiChangement) return;
  nouveauContenu(maintenant);
  pendantChangement = false;
}

// ---------- contenus ----------

// Prochain média d'un type ('image' ou 'video'), mélangé, sans répéter le dernier. Sans type: n'importe lequel.
function prochainMedia(type) {
  const t = type || (REGLAGES.videos.actif && Math.random() >= 0.8 ? 'video' : 'image');
  const prets = medias.map((m, i) => (m.pret && m.type === t ? i : -1)).filter(i => i >= 0);
  if (!prets.length) {
    if (type) return null;
    return prochainMedia(t === 'image' ? 'video' : 'image');
  }
  // toutes les images viennent d'en ligne tant qu'une photo est prête: une nouvelle photo à chaque fois
  if (t === 'image' && REGLAGES.enLigne.actif && REGLAGES.enLigne.toujours) {
    const neuves = prets.filter(k => medias[k].enLigne && !medias[k].montree);
    if (neuves.length) {
      const k = neuves[Math.floor(Math.random() * neuves.length)];
      medias[k].montree = true;
      ajouterUneEnLigne(); // la réserve se remplit pour la suivante
      dernierMedia = k;
      return medias[k];
    }
  }
  // tirage au hasard parmi les médias prêts pas encore montrés dans ce tour; un média qui finit de charger
  // en retard (photo en ligne) entre donc tout de suite dans le tirage
  let reste = prets.filter(i => !vus[t].has(i));
  if (!reste.length) {
    vus[t].clear();
    reste = prets.filter(i => i !== dernierMedia);
    if (!reste.length) reste = prets;
  }
  const i = reste[Math.floor(Math.random() * reste.length)];
  vus[t].add(i);
  dernierMedia = i;
  return medias[i];
}

// Le contenu de l'étape suivante de la séquence, puis des médias au hasard.
function nouveauContenu(maintenant) {
  // le visage est sauté quand aucune capture n'est disponible (pas de caméra, accès refusé)
  while (SEQ[etape] && SEQ[etape].visage && !captures.length) etape++;
  const e = SEQ[etape];
  let c = null;
  if (e) {
    requis = tirerN(e.n, Math.random);
    if (e.couleur) c = { couleur: e.couleur };
    else if (e.visage) c = { visageCv: choisirVisage(maintenant) };
    else {
      const m = prochainMedia(e.media);
      if (m) c = { media: m };
    }
    etape++;
  } else {
    requis = balayagesRequis(indexContenu - SEQ.length, REGLAGES.rythme, Math.random);
    const v = REGLAGES.visages;
    if (captures.length && depuisVisage >= v.ecartMin && Math.random() < probaVisage(maintenant - debutJeu, v)) {
      c = { visageCv: choisirVisage(maintenant) };
    } else {
      const m = prochainMedia();
      if (m) c = { media: m };
    }
  }
  depuisVisage = c && c.visageCv ? 0 : depuisVisage + 1;
  if (contenu && contenu.visageCv) captures = []; // le visage a été vu: on l'oublie, d'autres captures suivront
  precedent = contenu;
  contenu = c ? Object.assign(c, { entree: maintenant, vuDepuis: 0 }) : null;
  indexContenu++;
  compte = 0;
  if (contenu && contenu.media && contenu.media.type === 'video') { contenu.media.el.currentTime = 0; contenu.media.el.play().catch(() => {}); }
  setTimeout(() => {
    if (precedent && precedent.media && precedent.media.type === 'video' && (!contenu || contenu.media !== precedent.media)) precedent.media.el.pause();
    precedent = null;
  }, REGLAGES.fondu + 100);
}

// ---------- capture du visage ----------

// Note de 0 à 1 pour l'image courante, ou null si elle ne vaut pas la peine d'être gardée.
// Avec le détecteur de visage: taille, centrage, yeux ouverts, immobilité. Sans lui: seulement l'immobilité.
function noterVisage() {
  const immobile = borne(1 - mouv.masse / 0.08, 0, 1);
  const det = window.detecteurVisage;
  if (!det) return mouv.masse < 0.05 ? { score: immobile, ovale: null } : null;
  let r;
  try { r = det.detectForVideo(video, performance.now()); } catch (e) { return null; }
  const lm = r && r.faceLandmarks && r.faceLandmarks[0];
  if (!lm) return null;
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
  for (const q of lm) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
  const taille = y1 - y0;
  if (taille < REGLAGES.capture.tailleMin) return null;
  const centre = 1 - Math.min(1, Math.hypot((x0 + x1) / 2 - 0.5, (y0 + y1) / 2 - 0.5) / 0.5);
  let ouverts = 1;
  const bs = r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories;
  if (bs) {
    const clign = n => (bs.find(c => c.categoryName === n) || { score: 0 }).score;
    ouverts = 1 - (clign('eyeBlinkLeft') + clign('eyeBlinkRight')) / 2;
  }
  return {
    score: 0.4 * borne(taille / 0.5, 0, 1) + 0.2 * centre + 0.25 * ouverts + 0.15 * immobile,
    ovale: ovaleVisage(lm, REGLAGES.capture.elargir)
  };
}

// Toutes les quelques secondes, garde en mémoire une image de la caméra si elle montre bien un visage,
// et seulement quand rien ne bouge dans l'image: ni main ni bras en l'air, pas de geste en cours.
function surveillerVisage(maintenant) {
  if (!video || video.readyState < 2 || !video.videoWidth) return;
  if (maintenant - derniereCapture < REGLAGES.capture.intervalle) return;
  if (balayage || maintenant - dernierActif < REGLAGES.capture.calme) return;
  derniereCapture = maintenant;
  const note = noterVisage();
  if (note === null) return;
  const cv = document.createElement('canvas');
  cv.width = video.videoWidth; cv.height = video.videoHeight;
  cv.getContext('2d').drawImage(video, 0, 0);
  captures.push({ cv, t: maintenant, score: note.score, ovale: note.ovale });
  if (captures.length > REGLAGES.capture.max) {
    let pire = 0;
    captures.forEach((c, i) => { if (c.score < captures[pire].score) pire = i; });
    captures.splice(pire, 1);
  }
}

// Le meilleur visage parmi ceux pris il y a assez longtemps (sinon parmi tous), avec le fond flouté.
function choisirVisage(maintenant) {
  const vieux = captures.filter(c => maintenant - c.t >= REGLAGES.capture.ageMin);
  const lot = vieux.length ? vieux : captures;
  if (!lot.length) return null;
  return composerPortrait(lot.reduce((a, b) => (b.score > a.score ? b : a)));
}

// Fond flou (image réduite puis agrandie, ce qui marche partout), visage net avec un bord adouci.
function composerPortrait(c) {
  const w = c.cv.width, h = c.cv.height;
  const creer = (cw, ch) => { const k = document.createElement('canvas'); k.width = cw; k.height = ch; return k; };
  const f = REGLAGES.capture.flouFond;
  const petit = creer(Math.max(2, Math.round(w / f)), Math.max(2, Math.round(h / f)));
  const pctx = petit.getContext('2d');
  pctx.imageSmoothingQuality = 'high';
  pctx.drawImage(c.cv, 0, 0, petit.width, petit.height);
  const sortie = creer(w, h);
  const ctx = sortie.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(petit, 0, 0, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 0, w, h);

  // contour du visage, ou une ellipse au centre quand on ne l'a pas (pas de détecteur)
  const pts = c.ovale || Array.from({ length: 36 }, (_, i) => {
    const t = i / 36 * Math.PI * 2;
    return { x: 0.5 + Math.cos(t) * 0.17, y: 0.46 + Math.sin(t) * 0.28 };
  });
  // masque adouci: on dessine le contour hors du canvas, seule son ombre floue y entre
  const masque = creer(w, h);
  const mctx = masque.getContext('2d');
  mctx.shadowColor = '#fff';
  mctx.shadowBlur = h * 0.05;
  mctx.shadowOffsetX = w * 3;
  mctx.fillStyle = '#fff';
  for (let k = 0; k < 2; k++) {
    mctx.beginPath();
    pts.forEach((p, i) => { if (i) mctx.lineTo(p.x * w - w * 3, p.y * h); else mctx.moveTo(p.x * w - w * 3, p.y * h); });
    mctx.closePath();
    mctx.fill();
  }
  const net = creer(w, h);
  const nctx = net.getContext('2d');
  nctx.drawImage(c.cv, 0, 0);
  nctx.globalCompositeOperation = 'destination-in';
  nctx.drawImage(masque, 0, 0);
  ctx.drawImage(net, 0, 0);
  return sortie;
}

async function chargerManifeste() {
  try {
    const r = await fetch(REGLAGES.manifeste, { cache: 'no-store' });
    const data = await r.json();
    const base = new URL(REGLAGES.manifeste, location.href);
    for (const e of data.medias || []) medias.push(chargerMedia(Object.assign({}, e, { fichier: new URL(e.fichier, base).href })));
  } catch (e) {
    console.warn('Manifeste illisible:', e);
  }
  ajouterEnLigne();
}

// Sans réseau, ou si une photo ne charge pas, elle reste « pas prête » et n'est jamais montrée.
function ajouterEnLigne() {
  const o = REGLAGES.enLigne;
  if (!o.actif || navigator.onLine === false) return;
  const locales = medias.filter(m => m.type === 'image').length;
  const n = o.toujours ? o.reserve : Math.min(o.max, Math.round(locales * o.part / (1 - o.part)));
  for (let i = 0; i < n; i++) ajouterUneEnLigne();
}

function ajouterUneEnLigne() {
  const graine = Math.random().toString(36).slice(2, 10);
  const m = chargerMedia({ type: 'image', fichier: REGLAGES.enLigne.url.replace('{graine}', graine) });
  m.enLigne = true;
  medias.push(m);
}

function chargerMedia(e) {
  const m = { type: e.type === 'video' ? 'video' : 'image', el: null, pret: false };
  if (m.type === 'video') {
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.addEventListener('loadeddata', () => { m.pret = true; });
    v.addEventListener('error', () => console.warn('Clip illisible:', e.fichier));
    v.src = e.fichier;
    m.el = v;
  } else {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { m.pret = true; };
    img.onerror = () => console.warn('Image illisible:', e.fichier);
    img.src = e.fichier;
    m.el = img;
  }
  return m;
}

// ---------- dessin ----------

function dessinerSourceCouvrante(ctx, el, iw, ih, alpha) {
  if (!iw || !ih) return;
  const echelle = Math.max(width / iw, height / ih);
  const sw = width / echelle, sh = height / echelle;
  ctx.globalAlpha = alpha;
  ctx.drawImage(el, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, width, height);
  ctx.globalAlpha = 1;
}

function dessinerMediaCouvrant(ctx, m, alpha) {
  const el = m.el;
  dessinerSourceCouvrante(ctx, el, m.type === 'video' ? el.videoWidth : el.naturalWidth, m.type === 'video' ? el.videoHeight : el.naturalHeight, alpha);
}

function dessinerFond(ctx, maintenant) {
  // la lumière derrière le store: c'est elle qui filtre entre les lattes au départ
  const g = ctx.createLinearGradient(0, 0, width, 0);
  g.addColorStop(0, REGLAGES.lumiere[0]);
  g.addColorStop(0.55, REGLAGES.lumiere[1]);
  g.addColorStop(1, REGLAGES.lumiere[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  if (precedent && contenuPret(precedent)) dessinerContenu(ctx, precedent, 1);
  if (contenu && contenuPret(contenu)) dessinerContenu(ctx, contenu, borne((maintenant - contenu.entree) / REGLAGES.fondu, 0, 1));
}

const contenuPret = c => !!(c.couleur || c.visageCv || (c.media && c.media.pret));

function dessinerContenu(ctx, c, alpha) {
  if (c.media) { dessinerMediaCouvrant(ctx, c.media, alpha); return; }
  if (c.visageCv) { dessinerSourceCouvrante(ctx, c.visageCv, c.visageCv.width, c.visageCv.height, alpha); return; }
  ctx.globalAlpha = alpha;
  if (c.couleur) {
    ctx.fillStyle = c.couleur;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.globalAlpha = 1;
}

function dessinerLattes(ctx) {
  for (const l of lattes) {
    const S = Math.abs(Math.sin(borne(l.a, -1, 1) * Math.PI / 2));
    const L = l.h * REGLAGES.plafond * S;   // largeur apparente de la latte
    if (L < 0.5) continue;
    const cx = l.y0 + l.h / 2;
    const gauche = cx - L / 2, droite = cx + L / 2;
    const face = l.a >= 0;

    // ombre portée sur ce qu'il y a derrière, tant que la latte n'est pas fermée
    if (S < 0.97) {
      const ombre = ctx.createLinearGradient(droite, 0, droite + 16, 0);
      ombre.addColorStop(0, 'rgba(0,0,0,0.38)');
      ombre.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ombre;
      ctx.fillRect(droite, 0, 16, height);
    }

    // corps de la latte: la face tournée vers la gauche accroche la lumière
    const g = ctx.createLinearGradient(gauche, 0, droite, 0);
    if (face) {
      g.addColorStop(0, '#323236');
      g.addColorStop(0.5, '#1b1b1e');
      g.addColorStop(1, '#0f0f11');
    } else {
      g.addColorStop(0, '#1a1a1d');
      g.addColorStop(0.6, '#0e0e10');
      g.addColorStop(1, '#070708');
    }
    ctx.fillStyle = g;
    ctx.fillRect(gauche, 0, L, height);

    // le titre est imprimé sur la face avant: il s'écrase quand la latte tourne
    if (titreAlpha > 0.01 && face && titreCv) {
      ctx.globalAlpha = titreAlpha;
      ctx.drawImage(titreCv, l.y0, 0, l.h, height, gauche, 0, L, height);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = face ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(gauche, 0, 1, height);
  }
}

function dessinerTitre() {
  const cv = document.createElement('canvas');
  cv.width = width; cv.height = height;
  const c = cv.getContext('2d');
  const mot = 'STORE';
  const police = '700 100px "Helvetica Neue", Helvetica, Arial, sans-serif';
  c.font = police;
  const espace = 18;
  const mesures = [...mot].map(ch => c.measureText(ch).width);
  const total = mesures.reduce((s, w) => s + w, 0) + espace * (mot.length - 1);
  const taille = Math.min(100 * (width * 0.62) / total, height * 0.34);
  const k = taille / 100;
  c.font = police.replace('100px', taille + 'px');
  c.fillStyle = '#ece3d2';
  c.textBaseline = 'middle';
  let x = (width - total * k) / 2;
  [...mot].forEach((ch, i) => {
    c.fillText(ch, x, height / 2);
    x += (mesures[i] + espace) * k;
  });
  titreCv = cv;
}

// Aperçu de la caméra en miroir, avec les bouts de doigts, la paume et le centre du mouvement.
function dessinerApercuCamera(ctx) {
  if (!video) return;
  const w = 260, h = Math.round(w * (video.videoHeight || 480) / (video.videoWidth || 640));
  const x0 = width - w - 16, y0 = 16;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.translate(x0 + w, y0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);
  ctx.restore();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w, h);
  // mouvement
  ctx.fillStyle = mouv.masse >= REGLAGES.mouvement.masseMin ? 'rgba(255,90,60,0.95)' : 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(x0 + mouv.cx * w, y0 + mouv.cy * h, 6, 0, Math.PI * 2); ctx.fill();
  // mains
  mains.forEach(lm => {
    ctx.fillStyle = 'rgba(80,220,255,0.95)';
    lm.forEach((q, k) => {
      const r = 2.5;
      ctx.beginPath(); ctx.arc(x0 + (1 - q.x) * w, y0 + q.y * h, r, 0, Math.PI * 2); ctx.fill();
    });
  });
}

// Avant le clic: le store fermé, le titre, et une phrase sur ce que la page va demander.
function dessinerEntree(ctx, maintenant) {
  noStroke();
  textAlign(CENTER, CENTER);
  const pulse = 210 + 45 * Math.sin(maintenant / 500);
  fill(255, pulse);
  textSize(Math.max(14, height * 0.022));
  text('cliquer pour entrer', width / 2, height * 0.72);
  fill(255, 160);
  textSize(Math.max(11, height * 0.016));
  text('la page va demander ta caméra, ton micro et le son', width / 2, height * 0.77);
  text('rien n\'est enregistré ni envoyé', width / 2, height * 0.80);
}

function dessinerIndice() {
  noStroke();
  fill(255, 80);
  textAlign(RIGHT, BOTTOM);
  textSize(12);
  text(video ? 'a: aides' : (demarrage ? 'autorise la caméra pour jouer avec le corps   a: aides' : 'clic: activer la caméra   a: aides'), width - 16, height - 14);
}

function dessinerAides() {
  noStroke();
  fill(255, 120);
  textAlign(LEFT, TOP);
  textSize(13);
  text('a: aides   f: plein écran   v: aperçu caméra   k: autre caméra   n: contenu suivant   r: recommencer', 16, 14);
  text('Balayage: traverser le cadre de gauche à droite ou de droite à gauche (souris, main ou bras devant la caméra). Chaque balayage ouvre, puis ferme le store.', 16, 34);
  text('Store ' + (etatOuvert ? 'ouvert' : 'fermé') + (balayage ? ' (balayage en cours)' : '') + '   balayages ' + balayages + '   contenu ' + indexContenu + ' (étape ' + Math.min(etape, SEQ.length) + '/' + SEQ.length + ')'
    + '   changement après ' + requis + ' fermeture(s), ' + compte + ' faite(s)', 16, 54);
  text('Médias chargés: ' + medias.filter(m => m.pret).length + '/' + medias.length + '   en ligne: ' + medias.filter(m => m.enLigne && m.pret).length + '/' + medias.filter(m => m.enLigne).length, 16, 74);
  let cam;
  if (erreurCamera) cam = 'Caméra: ' + erreurCamera;
  else if (!video) cam = 'Caméra: éteinte (clic pour l\'activer)';
  else {
    const nom = (cameras.find(c => c.id === cameraId) || {}).nom || 'active';
    cam = 'Caméra: ' + nom + '   mains ' + mains.length + '   mouvement ' + Math.round(mouv.masse * 100) + ' %'
      + (window.erreurMain ? '   Modèle de main: ' + window.erreurMain : (window.detecteurMain ? '' : '   Modèle de main: chargement'));
  }
  text(cam, 16, 94);
  text('Micro: ' + (erreurMicro ? erreurMicro : (analyseurMicro ? 'actif, niveau ' + Math.round(niveauMicro * 100) + ' % (jamais enregistré)' : 'en attente')) + '   Son: ' + (audioCtx ? audioCtx.state : 'éteint'), 16, 154);
  text('Visages en mémoire: ' + captures.length + (window.detecteurVisage ? '' : (window.erreurVisage ? '   Détecteur de visage: ' + window.erreurVisage : '   Détecteur de visage: chargement')), 16, 114);
  text('Une image de ton visage est gardée en mémoire pendant l\'expérience, jamais enregistrée ni envoyée.', 16, 134);
  textAlign(LEFT, BOTTOM);
  textSize(12);
  const lignes = ['Store ' + VERSION.numero + (buildInfo ? '   build ' + buildInfo : '')].concat(VERSION.modifs.map(m => '+ ' + m));
  lignes.forEach((l, i) => {
    fill(255, i === 0 ? 170 : 110);
    text(l, 16, height - 14 - (lignes.length - 1 - i) * 18);
  });
}

// Pour tester la logique sans navigateur (node).
if (typeof module !== 'undefined') module.exports = { choisirVisage, deroulerSequence, tirerN, ouverture, balayagesRequis, melanger, borne, analyserMouvement, ovaleVisage, probaVisage };
