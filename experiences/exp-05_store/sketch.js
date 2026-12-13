// exp-05, Store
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
  numero: 'v4',
  modifs: [
    'lattes reliées entre elles (couplage, un doigt agit sur 3 lattes): le store bouge comme un seul objet',
    'un balayage se termine quand les lattes cessent de basculer (avant, la caméra le prolongeait sans fin)',
    'les lattes se ferment toujours sur la même face (plus de joints entre faces opposées)',
    'la caméra s\'active dès l\'ouverture de la page (souris et mouvement fonctionnent tout de suite)',
    'capture discrète du visage pendant le jeu, gardée en mémoire seulement, révélée à la fin de la séquence',
    'moins de balayages par contenu: 1 à 2, le store se referme seul après 1,5 s'
  ]
};

const REGLAGES = {
  manifeste: 'medias.json',  // liste des images et clips (voir README)
  hauteurLatte: 64,          // px: hauteur cible d'une latte (leur nombre s'ajuste pour remplir l'écran)
  plafond: 0.965,            // part de la latte visible quand elle est fermée: le reste laisse filtrer une fente de lumière
  raideur: 60,               // ressort: plus grand = plus vif
  amortissement: 9,          // ressort: plus petit = plus de rebond
  couplage: 28,              // les lattes se tirent les unes les autres (comme les cordons d'un vrai store): plus grand = plus solidaires
  rayonDoigt: 1,             // un doigt agit sur la latte touchée et ce nombre de lattes de chaque côté

  // gestes
  vitesseBras: 1.5,          // souris, en hauteurs d'écran par seconde: au-delà, le geste est un balayage de bras
  vitesseBrasMain: 1.0,      // main vue par la caméra (la paume), même unité
  longueurBras: 0.28,        // en largeurs d'écran: trajet rapide nécessaire pour déclencher un balayage de bras
  bandeBras: 0.34,           // en hauteurs d'écran: demi-hauteur de la zone touchée par un bras
  vagueMs: 90,               // ms de décalage par 100 px de distance, pour que la vague parte du bras
  verrouMs: 380,             // ms pendant lesquelles une latte touchée à la souris ne rebascule pas
  verrouDoigtMs: 800,        // idem pour les doigts: cinq bouts de doigts passent l'un après l'autre sur la même latte
  reposTrait: 350,           // ms sans mouvement: le balayage est terminé
  lattesMinBalayage: 3,      // un balayage au doigt doit faire basculer au moins ce nombre de lattes
  doigts: [8, 12, 16, 20],   // points MediaPipe suivis: index, majeur, annulaire, auriculaire
  paume: 9,                  // point MediaPipe qui représente la main entière (base du majeur)
  lissageMain: 0.55,         // 0 = très lissé, 1 = brut

  // le bras vu par la caméra: mouvement entre deux images
  mouvement: {
    largeur: 64, hauteur: 36,   // taille de l'image réduite sur laquelle on compare
    seuilPixel: 26,             // écart de luminosité (0 à 255) pour compter un pixel comme "en mouvement"
    masseMin: 0.035,            // part de l'image qui doit bouger pour compter comme un bras
    masseMax: 0.7,              // au-delà, c'est un changement de lumière, pas un geste
    fenetre: 500,               // ms: durée sur laquelle on suit le centre du mouvement
    trajet: 0.22                // part de l'image que le centre du mouvement doit traverser
  },

  // Ce qu'il y a derrière le store, dans l'ordre. `n` = nombre de balayages avant de passer à la suite.
  //   { couleur: '#rrggbb' }  un aplat    { media: 'video' | 'image' }  le prochain clip ou la prochaine image (mélangés)
  //   `fois: 14` répète l'étape 14 fois; `n: [1, 3]` tire le nombre de balayages au hasard entre 1 et 3
  //   { visage: true }        le visage du joueur, pris discrètement pendant le jeu (sauté s'il n'y a pas de capture)
  // Une fois la séquence finie, le store continue avec des images et des clips au hasard (`rythme`).
  sequence: [
    { couleur: '#d8452b', n: 1 },
    { couleur: '#2447a8', n: 1 },
    { couleur: '#e8b923', n: 1 },
    { couleur: '#1f6b4f', n: 1 },
    { media: 'video', n: 2 },
    { media: 'image', fois: 14, n: [1, 2] },
    { visage: true, n: 1 }
  ],
  // capture discrète du visage, gardée en mémoire seulement (jamais enregistrée, jamais envoyée)
  capture: {
    intervalle: 3000,        // ms entre deux essais de capture
    max: 8,                  // images gardées (on jette la moins bonne)
    ageMin: 8000,            // ms: on préfère une image prise avant ce délai, pour que la personne ait oublié
    tailleMin: 0.2           // hauteur minimale du visage, en part de l'image
  },
  tenueVisage: 9000,         // ms: le visage reste derrière le store au moins ce temps après avoir été vu, même si on balaie

  // rythme après la séquence: nombre de balayages avant de changer de contenu
  rythme: { debut: 1, fin: 3, montee: 8, alea: 1 }, // de `debut` à `fin` en `montee` contenus, plus ou moins `alea`
  fermetureAuto: 1500,       // ms: si le contenu doit changer mais que le store reste ouvert, il se referme tout seul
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

// Décide si l'historique du centre du mouvement est un balayage de bras. Rend { y, sens } ou null.
function detecterBras(historique, trajet) {
  if (historique.length < 2) return null;
  const a = historique[0], b = historique[historique.length - 1];
  const dx = b.cx - a.cx, dy = b.cy - a.cy;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < trajet) return null;
  const y = historique.reduce((s, p) => s + p.cy, 0) / historique.length;
  const sens = Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 1 : -1) : (dy >= 0 ? 1 : -1);
  return { y, sens };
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
const files = { image: [], video: [] }; // ordre de passage par type, mélangé
let contenu = null;          // { media, entree }: ce qui est derrière les lattes (null = seulement la lumière)
let precedent = null;        // contenu qui s'efface pendant le fondu
let indexContenu = 0;        // combien de contenus ont été montrés
let compte = 0;              // balayages depuis le dernier changement
let requis = 2;              // balayages à faire avant le prochain changement
let pendantChangement = false;
let dernierGeste = 0;
let titreCv = null;          // calque du titre, découpé par les lattes
let titreAlpha = 1;
let titreVu = false;         // le titre disparaît au premier balayage et ne revient pas
let souris = false;
let trait = { actif: false, dernier: 0, toggles: 0, bras: false }; // le balayage en cours: il dure tant que des lattes basculent
let verrouBras = 0;          // pas de nouveau bras avant ce moment
let afficherAides = false;
let afficherCamera = false;
let balayages = 0;           // total, pour l'aide
const pointeurs = new Map(); // souris, paumes et bouts de doigts: { x, y, t, bande, vu }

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
let historiqueMouv = [];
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
  SEQ = deroulerSequence(REGLAGES.sequence);
  reconstruire();
  chargerManifeste();
  requis = tirerN(SEQ[0].n, Math.random);
  lireBuild();
  demarrerCamera(lirePreference()); // la page demande l'accès à la caméra dès l'ouverture
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  reconstruire();
}

function reconstruire() {
  const ancien = lattes;
  const n = Math.max(6, Math.round(height / REGLAGES.hauteurLatte));
  const h = height / n;
  lattes = [];
  for (let j = 0; j < n; j++) {
    const o = ancien.length ? ancien[Math.min(ancien.length - 1, Math.floor(j / n * ancien.length))] : null;
    lattes.push({
      y0: j * h, h,
      a: o ? o.a : 1, v: 0, cible: o ? o.cible : 1,
      verrou: 0, attente: null
    });
  }
  pointeurs.forEach(p => { p.bande = indiceBande(p.y); });
  dessinerTitre();
}

function draw() {
  const maintenant = millis();
  const dt = Math.min(deltaTime, 50) / 1000;

  lireCamera(maintenant);
  surveillerVisage(maintenant);
  if (souris) majPointeur('souris', mouseX, mouseY, maintenant, { bras: true, doigts: true, seuilBras: REGLAGES.vitesseBras });
  oublierPointeurs(maintenant);
  finDeTrait(maintenant);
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
function mousePressed() { if (!video && !demarrage) demarrerCamera(lirePreference()); }

function keyPressed() {
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (key === 'k' || key === 'K') cameraSuivante();
  if (key === 'n' || key === 'N') { pendantChangement = true; fermerTout(millis()); } // passer au contenu suivant
  if (key === 'r' || key === 'R') recommencer();
}

function recommencer() {
  contenu = null; precedent = null; indexContenu = 0; compte = 0; balayages = 0; etape = 0;
  pendantChangement = false; titreVu = false; titreAlpha = 1;
  requis = tirerN(SEQ[0].n, Math.random);
  const t = millis();
  for (const l of lattes) { l.cible = 1; l.attente = { t, cible: 1 }; }
  medias.forEach(m => { if (m.type === 'video') m.el.pause(); });
}

// ---------- gestes ----------

function indiceBande(y) { return lattes.findIndex(l => y >= l.y0 && y < l.y0 + l.h); }

// Un pointeur (souris, paume, bout de doigt) bouge. Lent: il fait basculer les lattes qu'il croise.
// Rapide et long: c'est un bras, qui fait basculer toute une zone.
function majPointeur(id, x, y, maintenant, opt) {
  const p = pointeurs.get(id);
  if (!p) { pointeurs.set(id, { x, y, t: maintenant, vu: maintenant, bande: indiceBande(y), rapide: 0 }); return; }
  p.vu = maintenant;
  const dx = x - p.x, dy = y - p.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return;
  const vitesse = dist / (Math.max(maintenant - p.t, 1) / 1000);

  if (vitesse > opt.seuilBras * height) {
    if (opt.bras) {
      p.rapide += dist;
      if (p.rapide > REGLAGES.longueurBras * width && maintenant > verrouBras) {
        declencherBras(y, dx >= 0 ? 1 : -1, maintenant);
        p.rapide = 0;
      }
    }
  } else {
    p.rapide = 0;
    if (opt.doigts) {
      const haut = Math.min(p.y, y), bas = Math.max(p.y, y);
      const verrou = opt.verrou || REGLAGES.verrouMs;
      for (let i = 0; i < lattes.length; i++) {
        const l = lattes[i];
        if (bas >= l.y0 && haut <= l.y0 + l.h && i !== p.bande && basculer(i, maintenant, verrou)) {
          trait.toggles++;
        }
      }
    }
  }
  p.x = x; p.y = y; p.t = maintenant;
  p.bande = indiceBande(y);
}

function oublierPointeurs(maintenant) {
  pointeurs.forEach((p, id) => { if (id !== 'souris' && maintenant - p.vu > 250) pointeurs.delete(id); });
}

// Fait basculer la latte i et ses voisines: fermée -> ouverte, ouverte -> fermée (toujours sur la même face).
function basculer(i, maintenant, verrou) {
  const centre = lattes[i];
  if (maintenant < centre.verrou) return false;
  const cible = Math.abs(centre.cible) >= 0.5 ? 0 : 1; // fermée -> ouverte, ouverte -> fermée (toujours sur la même face)
  for (let j = Math.max(0, i - REGLAGES.rayonDoigt); j <= Math.min(lattes.length - 1, i + REGLAGES.rayonDoigt); j++) {
    lattes[j].cible = cible;
    lattes[j].attente = null;
    lattes[j].verrou = Math.max(lattes[j].verrou, maintenant + verrou);
  }
  activite(maintenant);
  return true;
}

// Une latte a basculé: le balayage en cours se poursuit (ou commence).
function activite(maintenant) {
  if (!trait.actif) trait = { actif: true, dernier: maintenant, toggles: 0, bras: false };
  trait.dernier = maintenant;
  premierGeste(maintenant);
  dernierGeste = maintenant;
}

// Un bras fait basculer les lattes de sa zone vers le même état, en vague à partir de sa hauteur.
function declencherBras(y, sens, maintenant) {
  const demi = REGLAGES.bandeBras * height;
  const zone = lattes.filter(l => Math.abs(l.y0 + l.h / 2 - y) <= demi);
  if (!zone.length) return;
  const ouvertes = zone.filter(l => Math.abs(l.cible) < 0.5).length;
  const ouvrir = ouvertes < zone.length / 2;
  for (const l of zone) {
    const retard = Math.abs(l.y0 + l.h / 2 - y) * REGLAGES.vagueMs / 100;
    l.attente = { t: maintenant + retard, cible: ouvrir ? 0 : 1 };
    l.verrou = maintenant + REGLAGES.verrouMs;
  }
  verrouBras = maintenant + 450;
  activite(maintenant);
  trait.bras = true;
}

// Le premier geste révèle le premier contenu et fait disparaître le titre pour toujours.
function premierGeste(maintenant) {
  if (titreVu) return;
  titreVu = true;
  nouveauContenu(maintenant);
}

function finDeTrait(maintenant) {
  if (!trait.actif || maintenant - trait.dernier < REGLAGES.reposTrait) return;
  trait.actif = false;
  if (trait.bras || trait.toggles >= REGLAGES.lattesMinBalayage) balayageTermine();
}

function balayageTermine() {
  balayages++;
  compte++;
  if (compte >= requis) pendantChangement = true;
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
    historiqueMouv = [];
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
  flux = null; video = null; mains = []; pointeurs.forEach((p, id) => { if (id !== 'souris') pointeurs.delete(id); });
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
  mains.forEach((lm, h) => {
    const pos = k => ({ x: (1 - lm[k].x) * width, y: lm[k].y * height }); // l'image est en miroir
    const palm = pos(REGLAGES.paume);
    majPointeurLisse('paume' + h, palm.x, palm.y, maintenant, { bras: true, doigts: false, seuilBras: REGLAGES.vitesseBrasMain });
    for (const k of REGLAGES.doigts) {
      const q = pos(k);
      majPointeurLisse('doigt' + h + '_' + k, q.x, q.y, maintenant, { bras: false, doigts: true, seuilBras: REGLAGES.vitesseBrasMain, verrou: REGLAGES.verrouDoigtMs });
    }
  });
}

// Lisse un peu la position (les points de la main tremblent) avant de la passer au pointeur.
function majPointeurLisse(id, x, y, maintenant, opt) {
  const p = pointeurs.get(id);
  const a = REGLAGES.lissageMain;
  if (p) { x = p.x + (x - p.x) * a; y = p.y + (y - p.y) * a; }
  majPointeur(id, x, y, maintenant, opt);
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
    if (r.masse >= m.masseMin && r.masse <= m.masseMax) historiqueMouv.push({ t: maintenant, cx: mouv.cx, cy: mouv.cy });
    historiqueMouv = historiqueMouv.filter(p => maintenant - p.t <= m.fenetre);
    const bras = detecterBras(historiqueMouv, m.trajet);
    if (bras && maintenant > verrouBras) {
      declencherBras(bras.y * height, bras.sens, maintenant);
      historiqueMouv = [];
    }
  }
  grisPrec = gris;
}

// ---------- lattes ----------

function mettreAJourLattes(maintenant, dt) {
  for (const l of lattes) {
    if (l.attente && maintenant >= l.attente.t) { l.cible = l.attente.cible; l.attente = null; }
  }
  // chaque latte est tirée vers sa cible par un ressort, et vers ses voisines par le couplage
  const n = lattes.length, kc = REGLAGES.couplage;
  const avant = lattes.map(l => l.a);
  for (let i = 0; i < n; i++) {
    const l = lattes[i];
    const haut = avant[Math.max(0, i - 1)], bas = avant[Math.min(n - 1, i + 1)];
    const acc = REGLAGES.raideur * (l.cible - l.a) - REGLAGES.amortissement * l.v + kc * (haut + bas - 2 * l.a);
    l.v += acc * dt;
    l.a = borne(l.a + l.v * dt, -1.25, 1.25);
  }
}

function fermerTout(maintenant) {
  lattes.forEach((l, i) => {
    l.attente = { t: maintenant + i * 35, cible: 1 };
    l.verrou = maintenant + REGLAGES.verrouMs;
  });
}

function toutFerme() {
  return lattes.every(l => ouverture(l.a) < 0.15 && Math.abs(l.cible) >= 0.5 && !l.attente);
}

// Le contenu change seulement quand le store est refermé: la personne ne voit pas la coupure.
function gererChangement(maintenant) {
  if (contenu && contenu.tenue) {
    // le visage doit rester assez longtemps: la minuterie démarre quand le store s'est ouvert dessus
    const ouvert = lattes.reduce((s, l) => s + ouverture(l.a), 0) / lattes.length;
    if (!contenu.vuDepuis && ouvert > 0.4) contenu.vuDepuis = maintenant;
    if (!contenu.vuDepuis || maintenant - contenu.vuDepuis < contenu.tenue) return;
  }
  if (!pendantChangement) return;
  if (toutFerme()) {
    nouveauContenu(maintenant);
    pendantChangement = false;
  } else if (maintenant - dernierGeste > REGLAGES.fermetureAuto && !trait.actif && !lattes.some(l => l.attente)) {
    fermerTout(maintenant);
  }
}

// ---------- contenus ----------

// Prochain média d'un type ('image' ou 'video'), mélangé, sans répéter le dernier. Sans type: n'importe lequel.
function prochainMedia(type) {
  const t = type || (Math.random() < 0.8 ? 'image' : 'video');
  const prets = medias.map((m, i) => (m.pret && m.type === t ? i : -1)).filter(i => i >= 0);
  if (!prets.length) {
    if (type) return null;
    return prochainMedia(t === 'image' ? 'video' : 'image');
  }
  let file = files[t].filter(i => medias[i] && medias[i].pret);
  if (!file.length) {
    file = melanger(prets.length, -1, Math.random).map(k => prets[k]);
    if (file.length > 1 && file[0] === dernierMedia) [file[0], file[1]] = [file[1], file[0]];
  }
  const i = file.shift();
  files[t] = file;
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
    else if (e.visage) c = { visageCv: choisirVisage(maintenant), tenue: REGLAGES.tenueVisage };
    else {
      const m = prochainMedia(e.media);
      if (m) c = { media: m };
    }
    etape++;
  } else {
    requis = balayagesRequis(indexContenu - SEQ.length, REGLAGES.rythme, Math.random);
    const m = prochainMedia();
    if (m) c = { media: m };
  }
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
  if (!det) return mouv.masse < 0.05 ? immobile : null;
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
  return 0.4 * borne(taille / 0.5, 0, 1) + 0.2 * centre + 0.25 * ouverts + 0.15 * immobile;
}

// Toutes les quelques secondes, garde en mémoire une image de la caméra si elle montre bien un visage.
function surveillerVisage(maintenant) {
  if (!video || video.readyState < 2 || !video.videoWidth) return;
  if (maintenant - derniereCapture < REGLAGES.capture.intervalle) return;
  derniereCapture = maintenant;
  const score = noterVisage();
  if (score === null) return;
  const cv = document.createElement('canvas');
  cv.width = video.videoWidth; cv.height = video.videoHeight;
  cv.getContext('2d').drawImage(video, 0, 0);
  captures.push({ cv, t: maintenant, score });
  if (captures.length > REGLAGES.capture.max) {
    let pire = 0;
    captures.forEach((c, i) => { if (c.score < captures[pire].score) pire = i; });
    captures.splice(pire, 1);
  }
}

// Le meilleur visage parmi ceux pris il y a assez longtemps (sinon parmi tous).
function choisirVisage(maintenant) {
  const vieux = captures.filter(c => maintenant - c.t >= REGLAGES.capture.ageMin);
  const lot = vieux.length ? vieux : captures;
  if (!lot.length) return null;
  return lot.reduce((a, b) => (b.score > a.score ? b : a)).cv;
}

async function chargerManifeste() {
  try {
    const r = await fetch(REGLAGES.manifeste, { cache: 'no-store' });
    const data = await r.json();
    for (const e of data.medias || []) medias.push(chargerMedia(e));
  } catch (e) {
    console.warn('Manifeste illisible:', e);
  }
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
  const g = ctx.createLinearGradient(0, 0, 0, height);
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
    const H = l.h * REGLAGES.plafond * S;
    if (H < 0.5) continue;
    const cy = l.y0 + l.h / 2;
    const haut = cy - H / 2, bas = cy + H / 2;
    const face = l.a >= 0;

    // ombre portée sur ce qu'il y a derrière, tant que la latte n'est pas fermée
    if (S < 0.97) {
      const ombre = ctx.createLinearGradient(0, bas, 0, bas + 16);
      ombre.addColorStop(0, 'rgba(0,0,0,0.38)');
      ombre.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ombre;
      ctx.fillRect(0, bas, width, 16);
    }

    // corps de la latte: la face tournée vers le haut accroche la lumière
    const g = ctx.createLinearGradient(0, haut, 0, bas);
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
    ctx.fillRect(0, haut, width, H);

    // le titre est imprimé sur la face avant: il s'écrase quand la latte tourne
    if (titreAlpha > 0.01 && face && titreCv) {
      ctx.globalAlpha = titreAlpha;
      ctx.drawImage(titreCv, 0, l.y0, width, l.h, 0, haut, width, H);
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = face ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, haut, width, 1);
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
      const r = REGLAGES.doigts.includes(k) ? 4 : (k === REGLAGES.paume ? 5 : 1.8);
      ctx.beginPath(); ctx.arc(x0 + (1 - q.x) * w, y0 + q.y * h, r, 0, Math.PI * 2); ctx.fill();
    });
  });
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
  const ouvertes = lattes.filter(l => Math.abs(l.cible) < 0.5).length;
  text('a: aides   f: plein écran   v: aperçu caméra   k: autre caméra   n: contenu suivant   r: recommencer', 16, 14);
  text('Souris: lente = doigt (trois lattes à la fois), rapide = bras (zone en vague). Caméra: doigts et bras', 16, 34);
  text('Lattes ouvertes ' + ouvertes + '/' + lattes.length + '   balayages ' + balayages + '   contenu ' + indexContenu + ' (étape ' + Math.min(etape, SEQ.length) + '/' + SEQ.length + ')'
    + '   prochain changement après ' + requis + ' balayages (' + compte + ' faits)', 16, 54);
  text('Médias chargés: ' + medias.filter(m => m.pret).length + '/' + medias.length, 16, 74);
  let cam;
  if (erreurCamera) cam = 'Caméra: ' + erreurCamera;
  else if (!video) cam = 'Caméra: éteinte (clic pour l\'activer)';
  else {
    const nom = (cameras.find(c => c.id === cameraId) || {}).nom || 'active';
    cam = 'Caméra: ' + nom + '   mains ' + mains.length + '   mouvement ' + Math.round(mouv.masse * 100) + ' %'
      + (window.erreurMain ? '   Modèle de main: ' + window.erreurMain : (window.detecteurMain ? '' : '   Modèle de main: chargement'));
  }
  text(cam, 16, 94);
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
if (typeof module !== 'undefined') module.exports = { choisirVisage, deroulerSequence, tirerN, ouverture, balayagesRequis, melanger, borne, analyserMouvement, detecterBras };
