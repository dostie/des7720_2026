// exp-08, Dopamine (Tout va bien?!)
// Intention: une fenêtre plein pied, stores fermés. En s'approchant, les lattes s'entrouvrent sur un écran de nouvelles
// qui ne s'arrête jamais. Balayer fait passer à la suivante, toujours un peu plus alarmante. De temps en temps, au hasard,
// une image douce (un bébé, un champ de fleurs) tombe, comme la récompense variable des réseaux sociaux.
// Un compteur discret, sur le rebord, additionne le temps passé devant la fenêtre.
//
// Mécanisme (v0, sans caméra):
//   approche = molette ou flèches haut/bas (à remplacer par la distance du visage, v1) -> ouverture des lattes
//   balayage = glisser la souris vite à l'horizontale, ou flèches gauche/droite
//   intensité (0 à 1) = ce que l'algorithme "croit" que la personne veut: elle monte à chaque nouvelle vue,
//                       plus vite si la personne est restée dessus; elle gouverne le bandeau, le ticker, les titres, la secousse
//   positif = tirage au hasard après quelques nouvelles, jamais deux de suite (récompense variable)

const VERSION = {
  numero: 'v6',
  modifs: [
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
  dureeAccroche: 3200,        // ms: temps d'affichage de chaque accroche tant que personne n'est devant la fenêtre
  // Les accroches défilent sur l'explosion quand les stores sont fermés. Deux rangées, `etiquette` = petit autocollant,
  // `petit` = mention en bas. Le titre DOPAMINE revient entre les accroches.
  accroches: [
    { haut: 'DOPA', bas: 'MINE', etiquette: 'NOUVEAU!', petit: '*aucune garantie' },
    { haut: 'VIENS', bas: 'ICI!', etiquette: 'GRATUIT!', petit: '*on t\'a vu partir' },
    { haut: 'REVIENS', bas: 'MAINTENANT', etiquette: 'URGENT!', petit: '*ça ne durera pas' },
    { haut: 'DOPA', bas: 'MINE', etiquette: 'NOUVEAU!', petit: '*aucune garantie' },
    { haut: 'TON CERVEAU', bas: 'EN VEUT +', etiquette: '+100%', petit: '*ce n\'est pas toi qui décides' },
    { haut: 'DERNIÈRE', bas: 'CHANCE!', etiquette: '-100%', petit: '*comme la dernière fois' },
    { haut: 'DOPA', bas: 'MINE', etiquette: 'NOUVEAU!', petit: '*aucune garantie' },
    { haut: 'TON TEMPS', bas: 'EST À NOUS', etiquette: 'OFFERT!', petit: '*merci pour ton attention' },
    { haut: 'ILS SONT', bas: 'TOUS LÀ!', etiquette: 'EN DIRECT', petit: '*sauf toi' },
    { haut: 'DOPA', bas: 'MINE', etiquette: 'NOUVEAU!', petit: '*aucune garantie' },
    { haut: 'JUSTE UN', bas: 'DERNIER!', etiquette: 'PROMO!', petit: '*tu as dit ça hier' },
    { haut: 'TU VAS', bas: 'ADORER ÇA', etiquette: 'GARANTI!', petit: '*ou pas' },
    { haut: 'APPROCHE', bas: 'TOI!', etiquette: 'VITE!', petit: '*si tu pars, tu rates tout' }
  ],
  palettes: [                 // couleurs de l'explosion, qui changent d'une accroche à l'autre
    { ext: [255, 226, 0], ext2: [255, 196, 0], int: [232, 0, 52], pts: [160, 0, 40] },
    { ext: [0, 210, 245], ext2: [0, 170, 230], int: [255, 0, 140], pts: [170, 0, 90] },
    { ext: [255, 90, 20], ext2: [255, 60, 0], int: [255, 226, 0], pts: [255, 160, 0] }
  ],
  manifeste: 'medias.json',   // listes de noms de fichiers: nouvelles dans assets/nouvelles/, positifs dans assets/positif/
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

  camera: {
    visage: {
      loin: 0.14,             // largeur du visage / largeur de l'image: à cette valeur, stores fermés
      pres: 0.34,             // à cette valeur, stores ouverts (touche c pour calibrer sur la position actuelle)
      lissage: 0.25,          // 0 = très lissé, 1 = brut
      perdu: 1200             // ms sans visage: les stores se referment
    },
    main: {
      distance: 0.3,          // part de la largeur de l'image à traverser avec la main
      duree: 600,             // ms maximum pour la traverser
      verrou: 900             // ms entre deux balayages de la main
    },
    manuelle: 2000,           // ms pendant lesquelles molette et flèches l'emportent sur la caméra
    presence: {
      intro: 2800,            // ms après le clic: stores fermés, on entrevoit l'image entre les lattes
      arrivee: 1500,          // ms de visage continu avant que les stores commencent à bouger
      absence: 3500,          // ms sans visage avant de considérer que la personne est partie (le logo tombe)
      vitesseOuvre: 0.14,     // part d'ouverture par seconde au maximum: lent, ça invite à se concentrer
      vitesseFerme: 0.5,      // quand la tête se détourne
      vitesseDepart: 0.2      // quand la personne part: les stores se referment gentiment
    },
    regard: {
      seuilTete: 0.13,        // rotation de la tête (nez décalé / largeur du visage) au-delà de laquelle elle est détournée
      delaiDetourne: 350,     // ms de tête détournée avant de refermer
      delaiRetour: 900,       // ms de tête de face avant de rouvrir
      delaiFocus: 1200,       // ms de regard avant que le temps de focus commence à ouvrir
      dureeFocus: 9000        // ms de regard continu pour ouvrir au maximum, à n'importe quelle distance
    }
  },

  cadre: { marge: 0.03, epaisseur: 0.03, rebord: 0.075 } // parts de la plus petite dimension
};

const TITRES = [
  ['Une situation inquiétante se précise', 'Ce que l\'on sait pour l\'instant', 'Les autorités restent prudentes', 'Un incident fait réagir'],
  ['La situation s\'aggrave', 'Scandale: les révélations s\'accumulent', 'Colère: la tension monte partout', 'Personne n\'avait vu ça venir'],
  ['ALERTE MAXIMALE: ça empire', 'TOUT BASCULE: regardez avant qu\'il soit trop tard', 'Indignation générale: c\'est pire que prévu', 'ILS NOUS CACHENT LA VÉRITÉ']
];
const MOTS = ['ALERTE', 'DIRECT', 'CRISE', 'CHOC'];

let pool = { nouvelles: [], positifs: [] };
let cur = null, prev = null;
let trans = { debut: -9999, dir: 1 };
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
let visage = { largeur: 0, vu: -9999, yaw: 0 };
let histLargeur = [];       // dernières largeurs brutes: la médiane absorbe les sauts de position
let geste = { hist: [], dernier: -9999 };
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
let titreMode = 'logo';     // logo (personne, tombe en place) ou accroche (les stores se referment devant quelqu'un)
let logoDepuis = 0;

// ---------- p5 ----------

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Helvetica Neue');
  debutPage = millis();
  dernierTemps = millis();
  logoDepuis = millis();
  chargerManifeste();
  verifierPermission();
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
  background(38, 35, 32);

  if (etat === 'accueil') cursor(ARROW); else noCursor();
  lireCamera(maintenant);
  appliquerCamera(maintenant, dt);
  const L = mesures();
  majLattes(L, dt);
  const ouverture = ouvertureMoyenne();
  if (presentDepuis === null) {
    if (titreMode !== 'logo') { titreMode = 'logo'; logoDepuis = maintenant; }   // personne: le logo retombe en place
  } else if (titreMode === 'logo' && ouverture > 0.3) {
    titreMode = 'accroche';                                                      // les stores se sont ouverts: le logo ne revient plus
  }
  const regarde = ouverture > REGLAGES.seuilRegard;
  if (regarde) {
    tempsTotal += dt;
    if (cur) cur.tempsRegarde += dt;
  }

  // contenu derrière les lattes, rogné à la vitre
  drawingContext.save();
  drawingContext.beginPath();
  drawingContext.rect(L.px, L.py, L.pw, L.ph);
  drawingContext.clip();
  dessinerContenu(L, maintenant / 1000);
  dessinerLattes(L);
  dessinerTitre(L, ouverture);
  if (etat === 'accueil') dessinerAccueil(L);
  drawingContext.restore();

  dessinerCadre(L);
  dessinerRebord(L, maintenant);
  if (apercu) dessinerApercu();
  if (aide) dessinerAide();
}

// ---------- entrées ----------

function mouseWheel(e) {
  derniereManuelle = millis();
  ouvertureCible = constrain(ouvertureCible - e.delta * REGLAGES.sensibiliteMolette, 0, 1);
  return false;
}

function keyPressed() {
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
  if (fleche) return false;   // ne bloque pas les raccourcis du navigateur (Cmd+R, etc.)
}

function mousePressed() {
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
  loadJSON(REGLAGES.manifeste, m => construirePool(m), () => construirePool({}));
}

function construirePool(m) {
  pool.nouvelles = (m.nouvelles || []).map(f => ({ type: 'nouvelle', src: 'assets/nouvelles/' + f }));
  pool.positifs = (m.positifs || []).map(f => ({ type: 'positif', src: 'assets/positif/' + f }));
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
  cur = choisir('nouvelle');
  activer(cur);
}

function choisir(type) {
  const liste = type === 'positif' ? pool.positifs : pool.nouvelles;
  if (!liste.length) return null;
  let it, essais = 0;
  do { it = random(liste); essais++; } while (it === cur && liste.length > 1 && essais < 10);
  return it;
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
  else if (it.video) it.video.loop();
}

function preparerVideo(it) {
  it.pret = true;
  it.video = createVideo(it.src);
  it.video.hide();
  it.video.elt.muted = true;
  it.video.volume(0);
  it.video.elt.setAttribute('playsinline', '');
  it.video.elt.onerror = () => { it.video = null; it.src = null; };
  it.video.loop();
}

function balayer(dir) {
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
  trans = { debut: millis(), dir };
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
  lattes.forEach((s, i) => {
    const f = Math.abs(s.a);
    const bh = lerp(3, h * REGLAGES.plafond, f);
    const yc = L.py + (i + 0.5) * h;
    const teinte = lerp(150, 218, f) - (s.a < 0 ? 18 : 0);
    fill(teinte, teinte - 3, teinte - 10);
    rect(L.px, yc - bh / 2, L.pw, bh);
    fill(0, 55 * f);                       // ombre sous la latte
    rect(L.px, yc + bh / 2, L.pw, Math.min(3, h * 0.08));
    fill(255, 40 * f);                     // reflet sur le dessus
    rect(L.px, yc - bh / 2, L.pw, 1.5);
  });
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

function rebond(x) {   // easeOutBounce: le logo tombe et rebondit
  const n = 7.5625, d = 2.75;
  if (x < 1 / d) return n * x * x;
  if (x < 2 / d) { x -= 1.5 / d; return n * x * x + 0.75; }
  if (x < 2.5 / d) { x -= 2.25 / d; return n * x * x + 0.9375; }
  x -= 2.625 / d;
  return n * x * x + 0.984375;
}

// Écran avant le clic: la caméra se demande ici, une seule fois, et rien ne s'ouvre avant.
function dessinerAccueil(L) {
  const t = millis() / 1000;
  const cx = L.px + L.pw / 2, y = L.py + Math.min(48, L.ph * 0.07);
  push();
  textAlign(CENTER, CENTER);
  textFont('Impact'); textStyle(NORMAL);
  textSize(Math.min(44, L.pw * 0.04));
  stroke(0); strokeWeight(7); strokeJoin(ROUND);
  fill(255, 255, 255, 140 + 115 * (Math.floor(t * 2) % 2));
  text('TOUCHE POUR COMMENCER', cx, y);
  textFont('Helvetica Neue'); textStyle(BOLD); textSize(Math.min(15, L.pw * 0.014));
  strokeWeight(4); fill(0);
  stroke(255);
  text('la caméra ne sert qu\'à mesurer ta distance: aucune image n\'est enregistrée ni envoyée', cx, y + 38);
  pop();
}

function dessinerTitre(L, ouverture) {
  const a = 1 - constrain(ouverture * 4, 0, 1);
  if (a < 0.01) { titreDepuis = null; return; }
  const t = millis() / 1000;
  const ctx = drawingContext;
  ctx.globalAlpha = a;

  // logo seul quand personne n'est là; les accroches ne défilent que quand les stores se referment devant quelqu'un
  const logo = titreMode === 'logo';
  let idx = 0, phase = 1e6;
  if (logo) {
    titreDepuis = null;
  } else {
    if (titreDepuis === null) titreDepuis = millis();
    const ecoule = millis() - titreDepuis;
    idx = Math.floor(ecoule / REGLAGES.dureeAccroche) + 1;   // la première accroche suit le logo
    phase = ecoule % REGLAGES.dureeAccroche;
  }
  const acc = REGLAGES.accroches[idx % REGLAGES.accroches.length];
  const pal = REGLAGES.palettes[idx % REGLAGES.palettes.length];
  const chute = logo ? rebond(constrain((millis() - logoDepuis) / 1500, 0, 1)) : 1;   // le logo tombe en place
  const coup = Math.exp(-phase / 130);   // coup de pop à chaque changement
  const R = Math.min(L.pw * 0.4, L.ph * 0.47) * (1 + 0.025 * Math.sin(t * 7)) * (1 + 0.16 * coup);
  const sx = constrain((L.pw * 0.48) / R, 1, 1.3);   // l'explosion s'étire à l'horizontale pour contenir le mot

  push();
  translate(L.px + L.pw / 2, L.py + L.ph / 2 - (1 - chute) * L.ph * 0.95);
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
  if (prev) dessinerItem(prev, L.px - trans.dir * e * L.pw, L.py, L.pw, L.ph, t);
  dessinerItem(cur, L.px + trans.dir * (1 - e) * L.pw, L.py, L.pw, L.ph, t);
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

  // EN DIRECT
  const clignote = (Math.floor(t * 2) % 2) === 0;
  fill(220, 20, 30, clignote ? 255 : 90);
  circle(w * 0.035, h * 0.06, h * 0.025);
  fill(255);
  textAlign(LEFT, CENTER);
  textStyle(BOLD);
  textSize(h * 0.028);
  text('EN DIRECT', w * 0.05, h * 0.06);

  // spectateurs
  textAlign(RIGHT, CENTER);
  textStyle(NORMAL);
  textSize(h * 0.024);
  fill(255, 200);
  text(it.spectateurs.toLocaleString('fr-CA') + ' spectateurs', w * 0.97, h * 0.06);

  // VRAI? FAUX?: à haute intensité, la réponse change toute seule
  const ambigu = I > 0.65;
  const mot = (ambigu ? (Math.floor(t * 1.4) % 2 === 0) : it.stamp) ? 'VRAI?' : 'FAUX?';
  push();
  translate(w * 0.82, h * 0.2);
  rotate(it.rotStamp);
  noFill();
  stroke(255, 235);
  strokeWeight(h * 0.006);
  rectMode(CENTER);
  rect(0, 0, h * 0.2, h * 0.085, 4);
  noStroke();
  fill(255, 235);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(h * 0.05);
  text(mot, 0, 0);
  rectMode(CORNER);
  pop();

  // bandeau titre
  const bh = h * (0.085 + 0.035 * I);
  const by = h * 0.78 - bh * 0.4;
  fill(190, 12, 28);
  rect(0, by, w, bh);
  fill(20, 8, 10);
  rect(0, by, w * 0.14, bh);
  fill(255);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(bh * 0.4);
  text('URGENT', w * 0.07, by + bh / 2);
  textAlign(LEFT, CENTER);
  textSize(bh * (0.42 + 0.06 * I));
  text(it.titre, w * 0.16, by + bh / 2);

  // ticker
  const th = h * 0.05;
  const ty = by + bh;
  fill(15, 8, 10, 235);
  rect(0, ty, w, th);
  if (!it.ticker) {
    const tier = Math.min(2, Math.floor(I * 2.999));
    const toutes = TITRES.slice(0, tier + 1).flat();
    it.ticker = shuffle(toutes.slice()).slice(0, 6).join('   +++   ') + '   +++   ';
  }
  fill(255, 230);
  textStyle(NORMAL);
  textSize(th * 0.5);
  textAlign(LEFT, CENTER);
  const vitesse = lerp(70, 240, I);
  const largeur = textWidth(it.ticker);
  const dec = ((millis() - it.debut) / 1000 * vitesse) % largeur;
  text(it.ticker, -dec, ty + th / 2);
  text(it.ticker, -dec + largeur, ty + th / 2);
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
  fill(238, 234, 226);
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
  const y = L.py + L.ph + L.ep;
  const h = height - L.marge - y + L.marge * 0.5;
  noStroke();
  fill(222, 217, 207);
  rect(L.marge * 0.4, y, width - L.marge * 0.8, h);
  fill(0, 45);
  rect(L.marge * 0.4, y + h - 3, width - L.marge * 0.8, 3);

  const taille = Math.min(18, h * 0.32);
  fill(90, 85, 78);
  textSize(taille);
  textStyle(NORMAL);
  textAlign(RIGHT, CENTER);
  text('temps passé devant la fenêtre   ' + formaterTemps(tempsTotal), width - L.marge - L.ep, y + h / 2);

  // consigne discrète au début
  const age = (maintenant - debutPage) / 1000;
  if (age < 25) {
    fill(90, 85, 78, 255 * constrain(1 - (age - 18) / 7, 0, 1));
    textAlign(LEFT, CENTER);
    text('approche-toi ou regarde: ouvrir     main: suivante     a: aide', L.marge + L.ep, y + h / 2);
  }
}

function formaterTemps(s) {
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return nf(m, 2) + ':' + nf(r, 2);
}

function dessinerAide() {
  const lignes = [
    'Tout va bien?!   ' + VERSION.numero + (buildInfo ? '   build ' + buildInfo : '')
  ].concat(VERSION.modifs.map(m => '+ ' + m)).concat([
    '',
    's\'approcher de la caméra (ou molette, \u2191 \u2193)   ouvrir les stores; regarder la fenêtre aussi, longtemps',
    'tourner la tête   referme les stores, les accroches reviennent',
    'balayer de la main (ou glisser, \u2190 \u2192, espace)   nouvelle suivante',
    'c calibrer la distance   k autre caméra   v aperçu   f plein écran   r recommencer   a fermer',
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

// Safari ne dit pas l'état de la permission: on attend alors le clic. Si elle est déjà accordée, on saute l'accueil.
async function verifierPermission() {
  try {
    const p = await navigator.permissions.query({ name: 'camera' });
    if (p.state === 'granted') commencer();
  } catch (e) { /* pas d'API: l'écran d'accueil reste */ }
}

function commencer() {
  if (etat !== 'accueil') return;
  etat = 'repos';
  debutIntro = millis();
  debutPage = millis();
  logoDepuis = millis();
  demarrerCamera(lirePreference());
}

async function demarrerCamera(id) {
  demarrage = true;
  arreterCamera();
  try {
    const contraintes = { width: { ideal: 640 }, height: { ideal: 480 } };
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
}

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
        visage.vu = maintenant;
      }
    } catch (e) { /* image perdue: on garde la dernière mesure */ }
  }

  if (window.detecteurMain) {
    try {
      const r = window.detecteurMain.detectForVideo(video, ts);
      if (r.landmarks && r.landmarks.length) {
        const p = r.landmarks[0][9];                // base du majeur: représente la main
        geste.hist.push({ t: maintenant, x: 1 - p.x, y: p.y });   // x en miroir, comme à l'écran
        while (geste.hist.length && maintenant - geste.hist[0].t > C.main.duree) geste.hist.shift();
        const a = geste.hist[0], b = geste.hist[geste.hist.length - 1];
        const dx = b.x - a.x, dy = b.y - a.y;
        if (!detourne && geste.hist.length > 3 && Math.abs(dx) > C.main.distance && Math.abs(dx) > Math.abs(dy) * 1.6 &&
            maintenant - geste.dernier > C.main.verrou) {
          balayer(dx < 0 ? 1 : -1);
          geste.dernier = maintenant;
          geste.hist = [];
        }
      } else {
        geste.hist = [];
      }
    } catch (e) { /* image perdue */ }
  }
}

// Machine d'états de l'approche. La distance ET le temps de regard décident de l'ouverture cible; la cible n'est jamais
// suivie directement: l'ouverture lissée avance à vitesse limitée (lente à l'ouverture), donc aucun saut même si la
// personne change de place d'un coup. Tête détournée: tout se referme, la jauge de regard repart de zéro.
function appliquerCamera(maintenant, dt) {
  const P = REGLAGES.camera.presence, G = REGLAGES.camera.regard, V = REGLAGES.camera.visage;
  const manuel = maintenant - derniereManuelle < REGLAGES.camera.manuelle;
  if (video && !manuel) {
    const vuRecent = maintenant - visage.vu < V.perdu;

    // présence: oubliée seulement après `absence` (hystérésis), pour que les pertes brèves ne referment rien
    if (vuRecent) { if (presentDepuis === null) presentDepuis = maintenant; }
    else if (maintenant - visage.vu > P.absence) presentDepuis = null;

    // tête détournée (nez décalé) ou visage perdu alors que la personne était là
    if (vuRecent && Math.abs(visage.yaw) > G.seuilTete) { if (detourneDepuis === null) detourneDepuis = maintenant; }
    else detourneDepuis = null;
    detourne = (detourneDepuis !== null && maintenant - detourneDepuis > G.delaiDetourne) ||
               (!vuRecent && presentDepuis !== null);

    // regard de face continu et jauge de focus
    if (vuRecent && !detourne) {
      if (regardDepuis === null) regardDepuis = maintenant;
      if (maintenant - regardDepuis > G.delaiFocus) focus = Math.min(1, focus + dt * 1000 / G.dureeFocus);
    } else {
      regardDepuis = null;
      focus = 0;
    }
    etat = presentDepuis === null ? 'repos' : 'présence';

    if (vuRecent) {
      const t = constrain((visage.largeur - V.loin) / (V.pres - V.loin), 0, 1);
      cibleDist = 0.95 * t * t * (3 - 2 * t);
    }
    const f = 0.95 * focus * focus * (3 - 2 * focus);
    let cible = Math.max(cibleDist, f);
    if (maintenant - debutIntro < P.intro) cible = 0;                                          // intro: on entrevoit l'image
    else if (presentDepuis === null || detourne) cible = 0;
    else if (maintenant - presentDepuis < P.arrivee) cible = 0;                                 // laisse la personne arriver
    else if (regardDepuis === null || maintenant - regardDepuis < G.delaiRetour) cible = 0;     // et rouvre seulement de face
    ouvertureCible = cible;
  }

  // ouverture lissée: vitesse limitée, plus lente à l'ouverture qu'à la fermeture
  let vitesse = P.vitesseOuvre;
  if (ouvertureCible < ouvertureLisse) vitesse = presentDepuis === null ? P.vitesseDepart : P.vitesseFerme;
  if (manuel || !video) vitesse *= 4;                                                           // molette et flèches: plus vif
  const voulu = (ouvertureCible - ouvertureLisse) * (ouvertureCible < ouvertureLisse ? 3.5 : 1.6);   // ralentit en arrivant, plus net à la fermeture
  ouvertureLisse += constrain(voulu, -vitesse, vitesse) * dt;
}

// Touche c: la position actuelle devient "stores ouverts"; "fermés" est placé à un peu moins de la moitié.
function calibrer() {
  if (millis() - visage.vu > REGLAGES.camera.visage.perdu) return;
  REGLAGES.camera.visage.pres = visage.largeur;
  REGLAGES.camera.visage.loin = visage.largeur * 0.45;
}

function etatCamera() {
  const V = REGLAGES.camera.visage;
  if (erreurCamera) return 'caméra: indisponible (' + erreurCamera + '), la souris et la molette suffisent';
  if (demarrage || !video) return 'caméra: démarrage...';
  if (window.erreurDetecteur) return 'détecteur: ' + window.erreurDetecteur;
  if (!window.detecteurVisage) return 'détecteur: chargement...';
  const vu = millis() - visage.vu < V.perdu;
  return 'caméra ' + (cameras.length ? (cameras.findIndex(c => c.id === cameraId) + 1) + '/' + cameras.length : '') +
         '   visage ' + (vu ? nf(visage.largeur, 1, 3) : 'non vu') + '   loin ' + nf(V.loin, 1, 3) + '   près ' + nf(V.pres, 1, 3);
}

function etatInteraction() {
  const present = presentDepuis === null ? 'non' : nf((millis() - presentDepuis) / 1000, 1, 1) + ' s';
  return 'état ' + etat + '   présent ' + present + '   tête ' + (detourne ? 'détournée' : 'de face') + ' (' + nf(visage.yaw, 1, 2) +
         ')   focus ' + nf(focus, 1, 2) + '   ouverture ' + nf(ouvertureLisse, 1, 2) + ' > ' + nf(ouvertureCible, 1, 2) + '   titre ' + titreMode;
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
  noStroke(); fill(255); textSize(12); textAlign(LEFT, TOP);
  text(etatCamera() + '\n' + etatInteraction(), width - 20 - w, 20 + h + 6, w, 120);
}
