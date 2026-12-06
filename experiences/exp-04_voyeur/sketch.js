// exp-04, Voyeur
// Intention: regarder révèle l'envers du décor. Une mosaïque de tuiles (flipboard) cache une image;
// là où le regard passe, les tuiles basculent, puis elles se referment derrière lui en laissant une traîne.
// Mécanisme:
//   le canvas est découpé en tuiles carrées (grille responsive)
//   le regard ouvre les tuiles dans un rayon, avec un décalage selon la distance (effet de vague)
//   une tuile qui n'est plus regardée se referme après `traine` ms: l'espace redevient opaque
// Le regard vient de la caméra (iris + orientation de la tête, calibrés sur 5 points).
// La souris reste le repli: elle joue le regard tant que la caméra n'est pas calibrée (touche m pour la forcer).

// Version affichée dans l'aide (touche a). À mettre à jour à chaque changement, avec les mêmes numéros que le README et le journal.
// Le build (date et heure) se lit tout seul: c'est la date de modification de sketch.js.
const VERSION = {
  numero: 'v4',
  modifs: [
    'deux états selon le capteur: regard (ouverture 250 ms, traîne 20 s) et souris (450 ms, 10,5 s)',
    'le mode actif est affiché dans l\'aide'
  ]
};

const REGLAGES = {
  media: 'assets/image.jpg', // image ou film (.mp4, .webm, .mov) déposé dans ce dossier
  tuile: 56,                 // px: taille cible d'une tuile (la grille s'ajuste pour remplir l'écran)
  joint: 1.5,                // px: espace entre les tuiles
  rayon: 3,                  // en tuiles: étendue du regard
  rayonFlou: 0.35,           // 0 à 1: à quel point le bord du regard est irrégulier
  dureeBascule: 950,         // ms: durée d'un demi-tour de tuile (adouci au début et à la fin)
  lissage: 0.35,             // 0 = très lissé, 1 = brut (pour la souris)

  // l'image révélée: sans joints entre les tuiles, nette près du regard, floue à la périphérie
  flou: 0,                   // px: rayon du flou de la périphérie, 0 = désactivé (20 donnait un flou léger, jugé désagréable pour l'instant)
  echelleFlou: 4,            // le flou est calculé sur une image réduite de ce facteur (plus grand = plus rapide, plus doux)
  netRayon: 1.6,             // en tuiles: zone parfaitement nette autour du regard
  netTransition: 2.4,        // en tuiles: largeur de la transition du net vers le flou
  vitesseNet: 0.06,          // 0 à 1: vitesse à laquelle la netteté apparaît et s'efface avec le regard

  // le regard
  pointsCalibration: [[0.5, 0.5], [0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]], // part de l'écran
  dureePoint: 1700,          // ms par point de calibration
  attentePoint: 700,         // ms au début de chaque point avant de mesurer (le temps d'y poser les yeux)
  visageStable: 800,         // ms de visage vu avant de lancer la calibration
  ridge: 0.02,               // régularisation de l'ajustement (évite les valeurs extrêmes)
  ecartMin: [0.02, 0.02, 0.05, 0.05], // plancher de variation attendue de h, v, lacet, tangage (la tête compte peu tant qu'elle n'a pas bougé pendant la calibration)
  lissageRegardMin: 0.05,    // regard immobile: très lissé
  lissageRegardMax: 0.3,     // regard qui saute: suit, mais sans à-coups
  vitesseRapide: 900,        // px/s: au-delà, le lissage est maximal
  vitesseMax: 1100,          // px/s: vitesse maximale du point de regard à l'écran (il glisse au lieu de sauter)
  clignement: 0.2,           // rapport paupières/largeur de l'œil sous lequel on ignore la mesure
  delaiVisagePerdu: 300,     // ms sans visage avant que le regard disparaisse
  clicAjuste: true           // un clic pendant que tu regardes la souris affine la calibration
};

// Le rythme dépend du capteur: la souris est précise et sans effort, le regard est imprécis et fatigue l'œil.
// Avec le regard, un coup d'œil doit suffire à ouvrir, et ce qui est révélé reste très longtemps.
// Avec la souris, balayer ne coûte rien: le rythme peut être plus serré. Chaque mode écrase les réglages communs ci-dessus.
const MODES = {
  regard: {
    delaiOuverture: 250,     // ms de regard soutenu sur une tuile avant qu'elle s'ouvre (un regard qui ne fait que passer n'ouvre rien)
    traine: 20000,           // ms: une tuile qui n'est plus regardée se referme après ce temps
    alea: 6000               // ms: variation aléatoire du moment de fermeture (traîne plus organique)
  },
  souris: {
    delaiOuverture: 450,
    traine: 10500,
    alea: 4500
  }
};

// ---------- logique des tuiles (sans p5, pour pouvoir la tester) ----------

// Grille qui remplit l'écran: des tuiles carrées d'environ `cible` px.
function construireGrille(largeur, hauteur, cible) {
  const colonnes = Math.max(1, Math.round(largeur / cible));
  const taille = largeur / colonnes;
  const lignes = Math.max(1, Math.ceil(hauteur / taille));
  const tuiles = [];
  for (let j = 0; j < lignes; j++) {
    for (let i = 0; i < colonnes; i++) {
      tuiles.push({
        i, j,
        x: i * taille, y: j * taille,
        cx: (i + 0.5) * taille, cy: (j + 0.5) * taille,
        val: 0,            // 0 = face avant (noir), 1 = envers (l'image)
        cible: 0,          // vers où la tuile bascule
        chaleur: 0,        // 0 à 1: le regard soutenu s'accumule, la tuile s'ouvre à 1
        regardeA: -1e9,    // dernier moment où elle a été regardée
        alea: Math.random()
      });
    }
  }
  return { colonnes, lignes, taille, tuiles };
}

// Met à jour les tuiles: le regard ouvre, la traîne referme, val avance vers cible.
// regard: { x, y } en px, ou null. maintenant et dt en ms.
function majTuiles(grille, regard, maintenant, dt, r) {
  const rayonPx = r.rayon * grille.taille;
  for (const t of grille.tuiles) {
    if (regard) {
      const d = Math.hypot(t.cx - regard.x, t.cy - regard.y);
      // bord irrégulier: chaque tuile a son propre rayon
      const limite = rayonPx * (1 - r.rayonFlou + r.rayonFlou * t.alea * 2);
      if (d < limite) {
        if (t.cible === 1) t.regardeA = maintenant;                  // regardée pendant qu'elle est ouverte: elle reste ouverte
        else {
          // le regard doit s'attarder: plus vite au centre qu'au bord (effet de vague naturel)
          t.chaleur = Math.min(1, t.chaleur + dt / r.delaiOuverture * (1 - 0.5 * d / rayonPx));
          if (t.chaleur >= 1) { t.cible = 1; t.regardeA = maintenant; }
        }
      } else if (t.cible === 0) {
        t.chaleur = Math.max(0, t.chaleur - dt / (r.delaiOuverture * 0.5));   // un regard qui s'éloigne refroidit vite
      }
    } else if (t.cible === 0) {
      t.chaleur = Math.max(0, t.chaleur - dt / (r.delaiOuverture * 0.5));
    }
    // la traîne: plus regardée depuis assez longtemps, la tuile se referme
    if (t.cible === 1 && maintenant - t.regardeA > r.traine + t.alea * r.alea) { t.cible = 0; t.chaleur = 0; }
    const pas = dt / r.dureeBascule;
    if (t.val < t.cible) t.val = Math.min(t.cible, t.val + pas);
    else if (t.val > t.cible) t.val = Math.max(t.cible, t.val - pas);
  }
}

// ---------- le regard: caractéristiques du visage et ajustement (sans p5, pour pouvoir les tester) ----------

// Points du maillage de visage MediaPipe (478 points, les iris sont aux indices 468 à 477).
const OEIL_D = { dehors: 33, dedans: 133, haut: 159, bas: 145, iris: 468 };   // œil droit de la personne (à gauche sur l'image)
const OEIL_G = { dehors: 263, dedans: 362, haut: 386, bas: 374, iris: 473 };  // œil gauche
const NEZ = 1;

// Quatre nombres qui décrivent où regarde la personne, sans unité (rapportés à la largeur des yeux):
//   h, v: position de l'iris dans l'œil (horizontal, vertical)
//   lacet, tangage: la tête tournée à droite/gauche et vers le haut/bas (le nez par rapport au milieu des yeux)
// Le signe n'a pas d'importance: la calibration apprend le sens.
function caracteristiques(lms, vw, vh) {
  if (!lms || lms.length < 478) return null;
  const P = k => ({ x: lms[k].x * vw, y: lms[k].y * vh });   // pixels de la vidéo: pas de déformation
  const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const ratioH = o => {
    const dehors = P(o.dehors), dedans = P(o.dedans), iris = P(o.iris);
    const axe = { x: dedans.x - dehors.x, y: dedans.y - dehors.y };
    const l2 = axe.x * axe.x + axe.y * axe.y || 1;
    return ((iris.x - dehors.x) * axe.x + (iris.y - dehors.y) * axe.y) / l2;   // 0 = côté extérieur, 1 = côté nez
  };
  const ratioV = o => {
    const haut = P(o.haut), bas = P(o.bas), iris = P(o.iris);
    const h = bas.y - haut.y || 1;
    return (iris.y - haut.y) / h;
  };
  const largeurOeil = o => d(P(o.dehors), P(o.dedans));
  const ouverture = o => d(P(o.haut), P(o.bas)) / (largeurOeil(o) || 1);

  const hD = ratioH(OEIL_D), hG = ratioH(OEIL_G);
  const h = (hD + (1 - hG)) / 2;                       // même sens pour les deux yeux
  const v = (ratioV(OEIL_D) + ratioV(OEIL_G)) / 2;
  const milieuYeux = { x: (P(33).x + P(263).x) / 2, y: (P(33).y + P(263).y) / 2 };
  const D = d(P(33), P(263)) || 1;
  const nez = P(NEZ);
  return {
    f: [h, v, (nez.x - milieuYeux.x) / D, (nez.y - milieuYeux.y) / D],
    clignement: Math.min(ouverture(OEIL_D), ouverture(OEIL_G)) < REGLAGES.clignement
  };
}

// Régression linéaire avec biais, ridge sur des caractéristiques centrées et réduites (les mesures varient très peu,
// de l'ordre de 0,05: sans cette mise à l'échelle la régularisation écraserait tout).
// Retourne { w, moy, ecart } ou null.
function ajusterAxe(lignes, cibles, ridge, ecartMin) {
  const k = lignes[0].length, n = k + 1, N = lignes.length;
  const moy = new Array(k).fill(0), ecart = new Array(k).fill(0);
  lignes.forEach(l => l.forEach((v, j) => { moy[j] += v / N; }));
  lignes.forEach(l => l.forEach((v, j) => { ecart[j] += (v - moy[j]) ** 2 / N; }));
  // plancher: pendant la calibration la tête bouge à peine; sans plancher on ajusterait du bruit et la moindre rotation de tête ferait sauter le regard
  for (let j = 0; j < k; j++) ecart[j] = Math.max(Math.sqrt(ecart[j]), ecartMin[j]);
  const A = lignes.map(l => [1, ...l.map((v, j) => (v - moy[j]) / ecart[j])]);

  const AtA = Array.from({ length: n }, () => new Array(n).fill(0));
  const Aty = new Array(n).fill(0);
  A.forEach((a, r) => {
    for (let i = 0; i < n; i++) {
      Aty[i] += a[i] * cibles[r];
      for (let j = 0; j < n; j++) AtA[i][j] += a[i] * a[j];
    }
  });
  for (let i = 1; i < n; i++) AtA[i][i] += ridge * N;   // le biais n'est pas régularisé
  // élimination de Gauss
  const M = AtA.map((row, i) => [...row, Aty[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    if (Math.abs(M[c][c]) < 1e-12) return null;
    for (let r = c + 1; r < n; r++) {
      const q = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= q * M[c][j];
    }
  }
  const w = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let somme = M[r][n];
    for (let j = r + 1; j < n; j++) somme -= M[r][j] * w[j];
    w[r] = somme / M[r][r];
  }
  return { w, moy, ecart };
}

const appliquerAxe = (ax, vals) => ax.w[0] + vals.reduce((s, v, j) => s + ax.w[j + 1] * (v - ax.moy[j]) / ax.ecart[j], 0);

// L'écran en x dépend surtout de h et du lacet, en y de v et du tangage (3 coefficients par axe: assez stable avec 5 points).
// échantillons: [{ f: [h, v, lacet, tangage], x, y }]. Retourne un modèle ou null.
function ajusterRegard(echantillons, ridge) {
  if (echantillons.length < 4) return null;
  const ax = ajusterAxe(echantillons.map(e => [e.f[0], e.f[2]]), echantillons.map(e => e.x), ridge, [REGLAGES.ecartMin[0], REGLAGES.ecartMin[2]]);
  const ay = ajusterAxe(echantillons.map(e => [e.f[1], e.f[3]]), echantillons.map(e => e.y), ridge, [REGLAGES.ecartMin[1], REGLAGES.ecartMin[3]]);
  return ax && ay ? { ax, ay } : null;
}

function predireRegard(modele, f) {
  return { x: appliquerAxe(modele.ax, [f[0], f[2]]), y: appliquerAxe(modele.ay, [f[1], f[3]]) };
}

// Valeur du milieu: ignore les mesures aberrantes (clignement, saut) pendant la calibration d'un point.
function mediane(valeurs) {
  const t = [...valeurs].sort((a, b) => a - b);
  return t[Math.floor(t.length / 2)];
}

// Lissage adaptatif: très lissé quand le regard est presque immobile, il suit vite quand il saute.
function lisserRegard(prec, nouveau, dtMs, r) {
  if (!prec) return { x: nouveau.x, y: nouveau.y };
  const vitesse = Math.hypot(nouveau.x - prec.x, nouveau.y - prec.y) / Math.max(dtMs, 1) * 1000;
  const t = Math.min(1, vitesse / r.vitesseRapide);
  const a = r.lissageRegardMin + (r.lissageRegardMax - r.lissageRegardMin) * t;
  let dx = (nouveau.x - prec.x) * a, dy = (nouveau.y - prec.y) * a;
  // le point glisse: il ne saute jamais plus vite que vitesseMax, même si les yeux, eux, sautent
  const pas = Math.hypot(dx, dy), maxPas = r.vitesseMax * Math.max(dtMs, 1) / 1000;
  if (pas > maxPas) { dx *= maxPas / pas; dy *= maxPas / pas; }
  return { x: prec.x + dx, y: prec.y + dy };
}

// ---------- version et build ----------

// '2026-12-06 18:42' (heure locale) à partir d'une date.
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

// ---------- p5 ----------

let grille = null;
let facade = null;           // la face avant de toutes les tuiles, dessinée une fois
let envers = null;           // les tuiles qui montrent l'image, sans joints (calque transparent)
let net = null;              // copie de ce calque, gardée nette près du regard seulement
let netAlpha = 0;            // 0 = tout flou, 1 = net autour du regard
let netPos = null;           // dernière position du regard (la netteté s'efface sur place)
let petit = null;            // calque réduit qui sert au flou
let media = null;            // image ou film derrière les tuiles
let regard = null;           // point regardé (lissé), ou null
let souris = false;          // la souris a bougé au moins une fois
let afficherAides = true;
let afficherCamera = false;
let dernierTemps = 0;

// la caméra et le regard
let video = null;
let dernierTempsVideo = -1;
let visage = null;           // { f, clignement, vuLe }: dernières caractéristiques du visage
let visageDepuis = 0;        // depuis quand le visage est vu sans interruption (0 = pas vu)
let modele = null;           // ajustement caméra -> écran
let echantillons = [];       // points de calibration, puis clics qui affinent
let calibration = null;      // { i, debut, mesures, points } pendant la calibration
let forceSouris = false;
let modeActif = 'souris';    // 'regard' (caméra calibrée) ou 'souris': choisit le bloc de MODES
let cameras = [];            // caméras disponibles: [{ id, nom }]
let cameraId = null;         // caméra utilisée
let menuCamera = false;      // le choix de caméra est affiché

function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', listerCameras);
  textFont('Helvetica Neue, Helvetica, Arial, sans-serif');
  chargerMedia();
  reconstruire();
  lireBuild();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  reconstruire();
  // la calibration est liée à la taille de l'écran
  if (modele) recalibrer();
}

function reconstruire() {
  grille = construireGrille(width, height, REGLAGES.tuile);
  facade = dessinerFacade(grille);
  envers = createGraphics(width, height);
  envers.pixelDensity(1);
  net = createGraphics(width, height);
  net.pixelDensity(1);
}

function draw() {
  background(0);
  const maintenant = millis();
  const dt = Math.min(64, maintenant - dernierTemps);
  dernierTemps = maintenant;

  detecterVisage(maintenant);
  gererCalibration(maintenant);

  // le regard: la caméra une fois calibrée, sinon la souris
  const regardeCamera = modele && !forceSouris && !calibration;
  if (calibration) {
    regard = null;
  } else if (regardeCamera) {
    if (visageVu(maintenant) && visage) {
      const brut = predireRegard(modele, visage.f);
      const marge = 60;
      const cible = { x: constrain(brut.x, -marge, width + marge), y: constrain(brut.y, -marge, height + marge) };
      regard = lisserRegard(regard, cible, dt, REGLAGES);
    } else if (maintenant - (visage ? visage.vuLe : 0) > REGLAGES.delaiVisagePerdu) {
      regard = null;
    }
  } else if (souris) {
    const cible = { x: mouseX, y: mouseY };
    regard = regard ? { x: lerp(regard.x, cible.x, REGLAGES.lissage), y: lerp(regard.y, cible.y, REGLAGES.lissage) } : cible;
  }
  modeActif = regardeCamera ? 'regard' : 'souris';
  majTuiles(grille, regard, maintenant, dt, Object.assign({}, REGLAGES, MODES[modeActif]));

  // 1. toutes les faces avant d'un coup, 2. seulement les tuiles qui bougent ou qui montrent l'envers
  image(facade, 0, 0);
  const ouvertes = [];
  for (const t of grille.tuiles) {
    if (t.val <= 0) continue;
    // la face avant de cette tuile s'efface (il y a une tuile qui bascule ou une fenêtre sur l'image)
    noStroke();
    fill(10);                       // presque noir: une tuile de profil ne fait pas une barre noire dure
    rect(t.x, t.y, grille.taille, grille.taille);
    if (t.val < 0.5) dessinerFaceAvant(t);
    else ouvertes.push(t);
  }
  envers.clear();
  for (const t of ouvertes) dessinerEnvers(t);
  composerEnvers(regard);

  if (afficherCamera) dessinerCamera();
  if (calibration) dessinerCalibration(maintenant);
  dessinerConsignes(maintenant);
  if (afficherAides) dessinerAides(maintenant, regardeCamera);
  if (menuCamera) dessinerMenuCamera();
}

function mouseMoved() { souris = true; }
function mouseDragged() { souris = true; }

function mousePressed() {
  if (clicMenuCamera()) return;
  if (!video) { demarrerCamera(); return; }
  // un clic pendant que tu regardes la souris ajoute un point de calibration
  if (REGLAGES.clicAjuste && modele && !calibration && visage && visageVu(millis()) && !visage.clignement) {
    echantillons.push({ f: visage.f.slice(), x: mouseX, y: mouseY });
    if (echantillons.length > 45) echantillons.splice(5, 1);   // on garde toujours les 5 points de départ
    const m = ajusterRegard(echantillons, REGLAGES.ridge);
    if (m) modele = m;
  }
}

function keyPressed() {
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (key === 'm' || key === 'M') forceSouris = !forceSouris;
  if (key === 'c' || key === 'C') recalibrer();
  if (key === 'k' || key === 'K') {
    if (!video) demarrerCamera();
    else listerCameras();
    menuCamera = !menuCamera;
  }
  if (menuCamera && key >= '1' && key <= '9') choisirCamera(Number(key) - 1);
}

// ---------- caméra et visage ----------

function lirePreference() { try { return localStorage.getItem('voyeur.camera'); } catch (e) { return null; } }
function sauverPreference(id) { try { localStorage.setItem('voyeur.camera', id); } catch (e) { /* stockage indisponible: tant pis */ } }

function arreterCamera() {
  if (!video) return;
  try {
    const flux = video.elt.srcObject;
    if (flux) flux.getTracks().forEach(t => t.stop());
  } catch (e) { /* déjà arrêtée */ }
  video.remove();
  video = null;
}

// id: une caméra précise; sans id, la dernière choisie sur cet appareil, sinon celle qui regarde l'utilisateur.
function demarrerCamera(id) {
  arreterCamera();
  const voulue = id || lirePreference();
  const video_ = { width: 640, height: 480 };
  if (voulue) video_.deviceId = { ideal: voulue };   // ideal: si elle a disparu, une autre prend le relais
  else video_.facingMode = 'user';
  video = createCapture({ video: video_, audio: false });
  video.hide();
  visage = null;
  visageDepuis = 0;
  dernierTempsVideo = -1;
  setTimeout(listerCameras, 900);                    // les noms n'apparaissent qu'une fois la caméra autorisée
}

async function listerCameras() {
  try {
    const appareils = await navigator.mediaDevices.enumerateDevices();
    cameras = appareils.filter(a => a.kind === 'videoinput').map((a, i) => ({ id: a.deviceId, nom: a.label || 'Caméra ' + (i + 1) }));
    const flux = video && video.elt.srcObject;
    const piste = flux && flux.getVideoTracks()[0];
    const reglages = piste && piste.getSettings();
    if (reglages && reglages.deviceId) cameraId = reglages.deviceId;
  } catch (e) { /* liste indisponible */ }
}

function choisirCamera(i) {
  menuCamera = false;
  const c = cameras[i];
  if (!c || c.id === cameraId) return;
  sauverPreference(c.id);
  cameraId = c.id;
  recalibrer();                                      // une autre caméra, un autre point de vue: on recalibre
  demarrerCamera(c.id);
}

// Le choix de caméra: une liste en haut à droite, un clic ou un chiffre pour choisir.
const MENU = { largeur: 340, ligne: 28 };
function rectMenu() {
  const hauteur = 40 + Math.max(1, cameras.length) * MENU.ligne;
  return { x: width - MENU.largeur - 16, y: 14, w: MENU.largeur, h: hauteur };
}

function dessinerMenuCamera() {
  const m = rectMenu();
  noStroke();
  fill(0, 200);
  rect(m.x, m.y, m.w, m.h, 4);
  fill(255, 140);
  textAlign(LEFT, TOP);
  textSize(12);
  text('Caméra (clic ou chiffre, k pour fermer)', m.x + 12, m.y + 12);
  textSize(14);
  if (!cameras.length) { fill(255, 110); text('Aucune caméra trouvée', m.x + 12, m.y + 40); return; }
  cameras.forEach((c, i) => {
    const y = m.y + 36 + i * MENU.ligne;
    const survol = mouseX > m.x && mouseX < m.x + m.w && mouseY > y && mouseY < y + MENU.ligne;
    if (survol) { fill(255, 30); rect(m.x + 4, y, m.w - 8, MENU.ligne, 3); }
    fill(255, c.id === cameraId ? 255 : 150);
    const nom = c.nom.length > 34 ? c.nom.slice(0, 33) + '…' : c.nom;
    text((c.id === cameraId ? '● ' : '○ ') + (i + 1) + '  ' + nom, m.x + 12, y + 6);
  });
}

// Un clic dans le menu choisit la caméra. Retourne true si le clic a été utilisé par le menu.
function clicMenuCamera() {
  if (!menuCamera) return false;
  const m = rectMenu();
  if (mouseX < m.x || mouseX > m.x + m.w || mouseY < m.y || mouseY > m.y + m.h) { menuCamera = false; return true; }
  const i = Math.floor((mouseY - (m.y + 36)) / MENU.ligne);
  if (i >= 0 && i < cameras.length) choisirCamera(i);
  return true;
}

function visageVu(maintenant) {
  return !!visage && maintenant - visage.vuLe < REGLAGES.delaiVisagePerdu;
}

function detecterVisage(maintenant) {
  const det = window.detecteurVisage;
  const v = video && video.elt;
  if (!det || !v || v.readyState < 2 || v.currentTime === dernierTempsVideo) return;
  dernierTempsVideo = v.currentTime;

  const res = det.detectForVideo(v, performance.now());
  const lms = res.faceLandmarks && res.faceLandmarks[0];
  const c = lms ? caracteristiques(lms, v.videoWidth, v.videoHeight) : null;
  if (c) {
    // pendant un clignement on garde la dernière mesure d'avant
    visage = { f: c.clignement && visage ? visage.f : c.f, clignement: c.clignement, vuLe: maintenant };
    if (!visageDepuis) visageDepuis = maintenant;
  } else if (!visageVu(maintenant)) {
    visageDepuis = 0;
  }
}

// ---------- calibration: cinq points, les yeux posés dessus ----------

function recalibrer() {
  modele = null;
  calibration = null;
  echantillons = [];
  regard = null;
}

function pointCalibration(i) {
  const [fx, fy] = REGLAGES.pointsCalibration[i];
  return { x: fx * width, y: fy * height };
}

function gererCalibration(maintenant) {
  if (!video || modele || forceSouris) return;

  if (!calibration) {
    if (visageDepuis && maintenant - visageDepuis > REGLAGES.visageStable && visageVu(maintenant)) {
      calibration = { i: 0, debut: maintenant, mesures: [], points: [] };
    }
    return;
  }

  // visage perdu: on attend et on recommence le point
  if (!visageVu(maintenant)) { calibration.debut = maintenant; calibration.mesures = []; return; }

  const t = maintenant - calibration.debut;
  if (t > REGLAGES.attentePoint && visage && !visage.clignement) calibration.mesures.push(visage.f.slice());
  if (t < REGLAGES.dureePoint) return;

  if (calibration.mesures.length < 6) { calibration.debut = maintenant; calibration.mesures = []; return; }   // trop peu de mesures: on refait
  const p = pointCalibration(calibration.i);
  const f = [0, 1, 2, 3].map(k => mediane(calibration.mesures.map(m => m[k])));
  calibration.points.push({ f, x: p.x, y: p.y });
  calibration.i++;
  calibration.debut = maintenant;
  calibration.mesures = [];

  if (calibration.i >= REGLAGES.pointsCalibration.length) {
    echantillons = calibration.points;
    modele = ajusterRegard(echantillons, REGLAGES.ridge);
    calibration = null;
    if (!modele) echantillons = [];
  }
}

// ---------- dessin de la calibration et des aides ----------

function dessinerCalibration(maintenant) {
  const n = REGLAGES.pointsCalibration.length;
  // les points à venir, discrets
  noStroke();
  for (let i = calibration.i + 1; i < n; i++) {
    const p = pointCalibration(i);
    fill(255, 40);
    circle(p.x, p.y, 8);
  }
  const p = pointCalibration(calibration.i);
  const t = constrain((maintenant - calibration.debut) / REGLAGES.dureePoint, 0, 1);
  noFill();
  stroke(255, 120);
  strokeWeight(1.5);
  circle(p.x, p.y, 70 - 50 * t);          // l'anneau se referme sur le point
  noStroke();
  fill(255);
  circle(p.x, p.y, 10);
}

function dessinerCamera() {
  const v = video && video.elt;
  if (!v || v.readyState < 2) return;
  const w = 200, h = w * v.videoHeight / v.videoWidth;
  push();
  translate(width - 16, height - 16 - h);
  scale(-1, 1);
  tint(255, 150);
  image(video, 0, 0, w, h);
  pop();
}

// Les consignes de mise en route (caméra, visage, calibration), en plein centre de l'écran.
// Pendant la calibration, si le point à regarder est près du centre, le texte passe au-dessus pour ne pas le cacher.
function dessinerConsignes(maintenant) {
  if (!video || modele || forceSouris) return;
  let titre, sous;
  if (window.erreurDetecteur) { titre = 'Détecteur indisponible'; sous = window.erreurDetecteur; }
  else if (!window.detecteurVisage) { titre = 'Chargement du détecteur de visage...'; sous = ''; }
  else if (calibration) {
    titre = 'Regarde chaque point sans bouger la tête';
    sous = 'Point ' + (calibration.i + 1) + ' sur ' + REGLAGES.pointsCalibration.length;
  } else if (!visageVu(maintenant)) { titre = 'Je ne vois pas ton visage'; sous = 'Place-toi devant la caméra (k pour changer de caméra)'; }
  else { titre = 'Visage vu'; sous = 'La calibration commence...'; }

  let y = height / 2;
  if (calibration) {
    const p = pointCalibration(calibration.i);
    if (Math.hypot(p.x - width / 2, p.y - height / 2) < 140) y -= 110;
  }
  noStroke();
  textAlign(CENTER, CENTER);
  fill(255, 230);
  textSize(24);
  text(titre, width / 2, y - (sous ? 14 : 0));
  if (sous) {
    fill(255, 140);
    textSize(15);
    text(sous, width / 2, y + 18);
  }
}

function dessinerAides(maintenant, regardeCamera) {
  if (regard) {
    noFill();
    stroke(255, 90);
    strokeWeight(1);
    circle(regard.x, regard.y, REGLAGES.rayon * grille.taille * 2);
    circle(regard.x, regard.y, 6);
  }
  let msg;
  if (window.erreurDetecteur) msg = 'Détecteur: ' + window.erreurDetecteur;
  else if (!video) msg = 'La souris joue le regard. Clique pour activer la caméra (regard)';
  else if (forceSouris) msg = 'Mode souris (m: revenir au regard)';
  else if (regardeCamera) msg = visageVu(maintenant) ? 'Regard actif, un clic pendant que tu regardes la souris affine la calibration' : 'Je ne vois pas ton visage';
  else msg = '';
  noStroke();
  fill(255, 110);
  textAlign(LEFT, TOP);
  textSize(13);
  if (msg) text(msg, 16, 14);
  text('a: aides   f: plein écran   v: aperçu caméra   k: choisir la caméra   c: recalibrer   m: souris', 16, 34);
  const m = MODES[modeActif];
  text('Mode ' + modeActif + ': ouverture après ' + m.delaiOuverture + ' ms, traîne ' + (m.traine / 1000).toFixed(1).replace('.0', '') + ' s', 16, 54);

  // version, build et modifications de cette version, en bas à gauche
  textAlign(LEFT, BOTTOM);
  textSize(12);
  const lignes = ['Voyeur ' + VERSION.numero + (buildInfo ? '   build ' + buildInfo : '')].concat(VERSION.modifs.map(m => '+ ' + m));
  lignes.forEach((l, i) => {
    fill(255, i === 0 ? 150 : 90);
    text(l, 16, height - 14 - (lignes.length - 1 - i) * 18);
  });
}

// ---------- faces des tuiles ----------

// Adoucit le mouvement: lent au début et à la fin du demi-tour, plus vif au milieu.
const adouci = v => v * v * (3 - 2 * v);


// Face avant: un noir légèrement différent d'une tuile à l'autre, une charnière au milieu, comme un flipboard.
function dessinerFacade(g) {
  const gr = createGraphics(width, height);
  gr.pixelDensity(1);
  gr.background(0);
  gr.noStroke();
  const j = REGLAGES.joint;
  for (const t of g.tuiles) {
    const n = 16 + t.alea * 12;
    gr.fill(n);
    gr.rect(t.x + j / 2, t.y + j / 2, g.taille - j, g.taille - j, 2);
    gr.fill(0, 120);
    gr.rect(t.x + j / 2, t.y + g.taille / 2 - 0.5, g.taille - j, 1);   // la charnière
  }
  return gr;
}

// Face avant d'une tuile qui bascule (avant le demi-tour). Rotation autour de son axe horizontal: la hauteur suit un cosinus.
function dessinerFaceAvant(t) {
  const taille = grille.taille, j = REGLAGES.joint;
  const echelle = Math.abs(Math.cos(adouci(t.val) * Math.PI));
  const n = Math.round(16 + t.alea * 12);
  const ctx = drawingContext;
  ctx.save();
  ctx.translate(t.cx, t.cy);
  ctx.scale(1, Math.max(echelle, 0.001));
  ctx.fillStyle = 'rgb(' + n + ',' + n + ',' + n + ')';
  ctx.fillRect(-taille / 2 + j / 2, -taille / 2 + j / 2, taille - j, taille - j);
  ctx.restore();
  noStroke();
  fill(0, 140 * (1 - echelle));     // plus sombre quand la tuile est de profil
  rect(t.x, t.y, taille, taille);
}

// L'envers d'une tuile (après le demi-tour): le morceau de l'image, sans joint. Dessiné sur le calque `envers`.
function dessinerEnvers(t) {
  if (!media) return;
  const iw = media.width || (media.elt && media.elt.videoWidth);
  const ih = media.height || (media.elt && media.elt.videoHeight);
  if (!iw || !ih) return;
  const taille = grille.taille;
  const echelle = Math.abs(Math.cos(adouci(t.val) * Math.PI));
  const s = Math.max(width / iw, height / ih);                     // l'image couvre tout le canvas (cover)
  const ox = (width - iw * s) / 2, oy = (height - ih * s) / 2;
  const marge = 0.5;                                               // déborde un peu: pas de fil noir entre deux tuiles ouvertes
  const cote = taille + marge * 2;
  const sx = (t.x - marge - ox) / s, sy = (t.y - marge - oy) / s;

  const ctx = envers.drawingContext;
  ctx.save();
  ctx.translate(t.cx, t.cy);
  ctx.scale(1, Math.max(echelle, 0.001));
  envers.image(media, -cote / 2, -cote / 2, cote, cote, sx, sy, cote / s, cote / s);
  if (t.val < 1) {
    ctx.fillStyle = 'rgba(0,0,0,' + (0.55 * (1 - echelle)).toFixed(3) + ')';   // ombre pendant le basculement
    ctx.fillRect(-cote / 2, -cote / 2, cote, cote);
  }
  ctx.restore();
}

// Flou portable (ctx.filter n'existe pas dans Safari): on réduit le calque, on en superpose 13 copies décalées
// en moyenne (un disque de rayon `flou`), puis on l'agrandit en lissant. Pas cher: l'image réduite est petite.
function flouter() {
  const k = Math.max(1, REGLAGES.echelleFlou);
  const w = Math.ceil(width / k), h = Math.ceil(height / k);
  if (!petit || petit.width !== w || petit.height !== h) {
    petit = createGraphics(w, h);
    petit.pixelDensity(1);
  }
  const c = petit.drawingContext;
  const r = REGLAGES.flou / k;
  const decalages = [[0, 0]];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    decalages.push([Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5]);
    decalages.push([Math.cos(a + Math.PI / 6) * r, Math.sin(a + Math.PI / 6) * r]);
  }
  c.save();
  c.clearRect(0, 0, w, h);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  // moyenne courante: la copie n a un poids de 1/(n+1), donc toutes les copies pèsent pareil à la fin
  decalages.forEach(([dx, dy], n) => {
    c.globalAlpha = 1 / (n + 1);
    c.drawImage(envers.elt, dx, dy, w, h);
  });
  c.restore();
  return petit.elt;
}

// Pose le calque `envers` sur le canvas: flou partout, net seulement autour du regard (comme un trou dans un mur).
function composerEnvers(pos) {
  netAlpha = lerp(netAlpha, pos ? 1 : 0, REGLAGES.vitesseNet);
  if (pos) netPos = { x: pos.x, y: pos.y };
  const ctx = drawingContext;

  if (REGLAGES.flou <= 0) {
    ctx.drawImage(envers.elt, 0, 0);       // sans flou, le calque est déjà net partout
    return;
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(flouter(), 0, 0, width, height);
  ctx.restore();

  if (!netPos || netAlpha < 0.01) return;
  const taille = grille.taille;
  const r0 = REGLAGES.netRayon * taille, r1 = (REGLAGES.netRayon + REGLAGES.netTransition) * taille;
  const nctx = net.drawingContext;
  nctx.save();
  nctx.clearRect(0, 0, width, height);
  nctx.drawImage(envers.elt, 0, 0);
  nctx.globalCompositeOperation = 'destination-in';                // ne garde le net que dans le disque autour du regard
  const g = nctx.createRadialGradient(netPos.x, netPos.y, r0, netPos.x, netPos.y, r1);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  nctx.fillStyle = g;
  nctx.fillRect(0, 0, width, height);
  nctx.restore();
  ctx.save();
  ctx.globalAlpha = netAlpha;
  ctx.drawImage(net.elt, 0, 0);
  ctx.restore();
}

function chargerMedia() {
  const chemin = REGLAGES.media;
  if (/\.(mp4|webm|mov)$/i.test(chemin)) {
    const v = createVideo(chemin);
    v.elt.muted = true;
    v.elt.playsInline = true;
    v.volume(0);
    v.loop();
    v.hide();
    media = v;
  } else if (chemin) {
    loadImage(chemin, img => { media = img; }, () => { media = null; });
  }
}

