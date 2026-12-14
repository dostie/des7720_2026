// exp-07, Décape
// On gratte avec la souris, les mains ou l'orientation de la tête pour retirer des couches d'image, comme on décape une peinture. Sept couches:
// six images au hasard, et au fond le visage de la personne, pris au départ (mains et bras hors de l'image).
// La profondeur grattée est mémorisée dans une carte (une valeur par petite cellule): gratter longtemps au même endroit
// creuse couche après couche jusqu'au visage, sans toucher au reste.

const VERSION = {
  numero: 'v3',
  modifs: [
    'sept couches: six images, puis le visage au fond',
    'la souris décape; le bord de chaque couche est déchiré, avec un liseré de papier et une ombre',
    'touche m: souris, mains (paume), tête (lasers qui sortent des yeux), ou tout; touche c: recentrer la tête',
    'le visage est pris au départ, sans main ni bras dans l\'image, fond flouté'
  ]
};

const REGLAGES = {
  couches: 7,                // nombre de couches: couches - 1 images, puis le visage au fond
  manifeste: '../exp-05_store/medias.json', // les images de Store (les fichiers ne sont pas dupliqués)

  pinceau: {
    rayon: 0.11,             // part du plus petit côté de l'écran: la taille de la zone décapée
    duree: 0.3,              // secondes de grattage soutenu au même endroit pour traverser la première couche
    effort: 0.1,             // chaque couche plus profonde est plus dure à traverser, de ce facteur
    vitesse: 2,              // le grattage est plein à cette vitesse (en rayons par seconde); plus lent = plus faible
    douceur: 1.5             // 1 = bord du pinceau très doux, plus grand = plus concentré au centre
  },
  entree: {
    mode: 'souris'           // souris, mains, tete ou tout (touche m pour changer)
  },
  main: {
    zone: 0.7,               // part de l'image caméra qui couvre tout l'écran (centrée): plus petit = moins de bras à bouger
    lissage: 0.55,           // 1 = suit chaque image sans lissage
    vitesse: 1.6,            // grattage plein à cette vitesse (rayons par seconde)
    forceMin: 0.4            // la main qui passe gratte au moins à cette force (0 à 1)
  },
  tete: {
    gainX: 3.0,              // plus grand = moins de rotation de la tête pour traverser l'écran
    gainY: 6.0,
    lissage: 0.3,
    force: 0.85              // le laser gratte toujours à cette force, sans besoin de bouger vite
  },
  carte: { largeur: 360 },   // résolution de la carte de profondeur (la hauteur suit l'écran)
  dechirure: {
    bruit: 0.4,              // irrégularité du bord déchiré
    bord: 0.12,              // épaisseur du bord, en profondeur: plus petit = coupure plus nette
    lisere: '#f1ead9',       // couleur du papier à l'endroit de la déchirure
    ombre: 0.5,              // force de l'ombre portée sur la couche dessous
    usure: 0.55              // la couche s'amincit avant de se déchirer: transparence maximale juste avant le trou
  },
  fin: { part: 0.4, attente: 10000 }, // quand le visage couvre cette part de l'écran pendant `attente` ms, on recommence

  mouvement: { largeur: 64, hauteur: 36, seuilPixel: 26, masseMin: 0.035, masseMax: 0.7, masseCapture: 0.04 },
  capture: {
    intervalle: 900,         // ms entre deux essais de capture
    max: 4,                  // images gardées (on jette la moins bonne)
    ageMin: 0,               // pas de délai: la photo est prise au départ
    tailleMin: 0.2,          // hauteur minimale du visage, en part de l'image
    calme: 900,              // ms sans main ni mouvement dans l'image avant de prendre une photo (pas de bras en l'air)
    elargir: 1.12,           // le visage net: son contour grossi de ce facteur
    flouFond: 14,            // le fond est réduit de ce facteur puis agrandi: plus grand = plus flou
    attenteMax: 25000        // ms: sans visage après ce temps, on commence quand même (une image au fond)
  },
  enLigne: { actif: true, toujours: true, reserve: 10, part: 0.33, max: 12, url: 'https://picsum.photos/seed/{graine}/1600/900' },
  videos: { actif: false },
  fondu: 450
};

// ---------- état ----------
let etat = 'accueil';        // accueil (avant le clic), capture (le visage), jeu
let medias = [];
let dernierMedia = -1;
const vus = { image: new Set(), video: new Set() };
let couches = [];            // [{ src: { el, iw, ih } | canvas, cover: canvas }] de la plus haute à la plus profonde
let GW = 0, GH = 0;          // taille de la carte de profondeur
let D = null;                // profondeur grattée par cellule, de 0 (rien) à couches - 1 (visage)
let bruit = null, fibre = null;
let masques = [], liseres = [], pleine = [], visible = [];
let tmpCv = null, tmpCtx = null;
let sale = true;             // la carte a changé: il faut recalculer les masques
let precs = new Map(), souris = false;
let mode = 'souris', pointsMains = [], lissMains = new Map(), tete = { vu: false, x: 0.5, y: 0.5, t: 0, pose: null }, neutreTete = { dx: 0, ratio: 0.5 }, avis = '', avisJusque = 0;
let aGratte = false, titreAlpha = 1;
let partVisage = 0, depuisVisage = 0, debutCapture = 0, premiereCapture = 0, debutJeu = 0;
let faceCv = null;
let afficherAides = false, afficherCamera = false;
let video = null, flux = null, cameras = [], cameraId = null, erreurCamera = '', demarrage = false, dernierTempsVideo = -1;
let mains = [], mouv = { masse: 0, cx: 0.5, cy: 0.5 }, grisPrec = null, petitCv = null, petitCtx = null;
let captures = [], derniereCapture = 0, dernierActif = 0;

// ---------- p5 ----------
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  textFont('Helvetica Neue, Helvetica, Arial, sans-serif');
  petitCv = document.createElement('canvas');
  petitCv.width = REGLAGES.mouvement.largeur; petitCv.height = REGLAGES.mouvement.hauteur;
  petitCtx = petitCv.getContext('2d', { willReadFrequently: true });
  tmpCv = document.createElement('canvas'); tmpCtx = tmpCv.getContext('2d');
  chargerManifeste();
  preparerCarte();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  preparerCarte(true);
  couches.forEach(construireCouvert);
}

function draw() {
  const maintenant = millis();
  const dt = Math.min(deltaTime, 50) / 1000;
  background(10);
  const ctx = drawingContext;

  if (etat === 'accueil') { dessinerAccueil(ctx, maintenant); return; }
  if (etat === 'capture') { gererCapture(maintenant); dessinerAttente(maintenant); if (afficherAides) dessinerAides(); return; }

  if (afficherCamera || mode !== 'souris') lireCamera(maintenant);
  const pts = pointeurs(maintenant);
  gratter(pts);
  if (sale) { calculerMasques(); sale = false; }
  dessinerCouches(ctx);
  surveillerFin(maintenant, dt);
  if (titreAlpha > 0) { if (aGratte) titreAlpha = Math.max(0, titreAlpha - dt / 0.5); dessinerTitre(); }
  dessinerCurseurs(ctx, pts);
  if (afficherCamera) dessinerApercuCamera(ctx);
  if (afficherAides) dessinerAides();
  dessinerAvis(maintenant);
}

function mouseMoved() { souris = true; }
function mouseDragged() { souris = true; }
function touchMoved() { souris = true; return false; }
function mousePressed() { if (etat === 'accueil') entrer(); }

function keyPressed() {
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (etat === 'accueil') { if (key === 'Enter' || key === ' ') entrer(); return; }
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (key === 'k' || key === 'K') cameraSuivante();
  if (key === 'r' || key === 'R') recommencer();
  if (key === 'm' || key === 'M') changerMode();
  if (key === 'c' || key === 'C') recentrerTete();
}

// Le clic lance la caméra, puis la capture du visage.
function entrer() {
  if (etat !== 'accueil') return;
  etat = 'capture';
  debutCapture = millis(); premiereCapture = 0;
  captures = []; derniereCapture = 0; dernierActif = millis();
  demarrerCamera(lirePreference());
}

function recommencer() {
  couches = []; aGratte = false; titreAlpha = 1; partVisage = 0; depuisVisage = 0; faceCv = null;
  vus.image.clear();
  D && D.fill(0); sale = true;
  etat = 'capture'; debutCapture = millis(); premiereCapture = 0; captures = []; derniereCapture = 0; dernierActif = millis();
  if (!video && !demarrage) demarrerCamera(lirePreference());
}

// ---------- capture du visage au départ ----------
// On attend une image où le visage est net, centré, les yeux ouverts, sans main ni bras dans l'image.
function gererCapture(maintenant) {
  lireCamera(maintenant);
  surveillerVisage(maintenant);
  if (captures.length && !premiereCapture) premiereCapture = maintenant;
  const assez = captures.length >= 2 || (premiereCapture && maintenant - premiereCapture > 2500);
  const abandon = maintenant - debutCapture > REGLAGES.capture.attenteMax || (erreurCamera && !demarrage);
  if (!assez && !abandon) return;
  if (!imagesPretes()) return; // on attend que les images soient chargées
  faceCv = captures.length ? choisirVisage(maintenant) : null;
  demarrerJeu(maintenant);
}

const imagesPretes = () => medias.filter(m => m.type === 'image' && m.pret).length >= 1;

function demarrerJeu(maintenant) {
  const n = REGLAGES.couches;
  couches = [];
  for (let k = 0; k < n - 1; k++) {
    const m = prochainMedia('image');
    if (!m) break;
    couches.push({ el: m.el, iw: m.el.naturalWidth || m.el.width, ih: m.el.naturalHeight || m.el.height });
  }
  // le fond: le visage, ou à défaut une dernière image
  if (faceCv) couches.push({ el: faceCv, iw: faceCv.width, ih: faceCv.height, visage: true });
  else { const m = prochainMedia('image'); if (m) couches.push({ el: m.el, iw: m.el.naturalWidth, ih: m.el.naturalHeight }); }
  couches.forEach(construireCouvert);
  D.fill(0); sale = true; aGratte = false; titreAlpha = 1; partVisage = 0; depuisVisage = 0; debutJeu = maintenant;
  etat = 'jeu';
}

// Chaque couche est dessinée une fois à la taille de l'écran, pour ne pas refaire le travail à chaque image.
function construireCouvert(c) {
  const cv = document.createElement('canvas');
  cv.width = width; cv.height = height;
  dessinerSourceCouvrante(cv.getContext('2d'), c.el, c.iw, c.ih, 1);
  c.cover = cv;
}

// ---------- la carte de profondeur ----------
function preparerCarte(redimension) {
  const ancien = D, ow = GW, oh = GH;
  GW = REGLAGES.carte.largeur; GH = Math.max(2, Math.round(GW * height / width));
  D = new Float32Array(GW * GH);
  if (redimension && ancien && ow) {
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) D[y * GW + x] = ancien[Math.min(oh - 1, Math.floor(y / GH * oh)) * ow + Math.min(ow - 1, Math.floor(x / GW * ow))];
  }
  // deux bruits fixes: un doux (la forme irrégulière du bord) et un fin (les fibres du papier)
  bruit = new Float32Array(GW * GH); fibre = new Float32Array(GW * GH);
  const gx = 24, gy = Math.max(2, Math.round(24 * GH / GW)), gx2 = 70, gy2 = Math.max(2, Math.round(70 * GH / GW));
  const reseau = (w, h) => Array.from({ length: (w + 1) * (h + 1) }, () => Math.random());
  const a = reseau(gx, gy), b = reseau(gx2, gy2);
  const lisse = t => t * t * (3 - 2 * t);
  const val = (r, w, h, u, v) => {
    const x = u * w, y = v * h, x0 = Math.floor(x), y0 = Math.floor(y), fx = lisse(x - x0), fy = lisse(y - y0);
    const i = (yy, xx) => r[yy * (w + 1) + xx];
    return (i(y0, x0) * (1 - fx) + i(y0, x0 + 1) * fx) * (1 - fy) + (i(y0 + 1, x0) * (1 - fx) + i(y0 + 1, x0 + 1) * fx) * fy;
  };
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const u = x / GW, v = y / GH;
    bruit[y * GW + x] = 0.65 * val(a, gx, gy, u, v) + 0.35 * val(b, gx2, gy2, u, v);
    fibre[y * GW + x] = Math.random();
  }
  const n = Math.max(1, REGLAGES.couches - 1);
  masques = []; liseres = []; pleine = new Array(n).fill(true); visible = new Array(n).fill(true);
  for (let j = 0; j < n; j++) {
    for (const liste of [masques, liseres]) {
      const cv = document.createElement('canvas'); cv.width = GW; cv.height = GH;
      liste.push({ cv, ctx: cv.getContext('2d'), img: cv.getContext('2d').createImageData(GW, GH) });
    }
  }
  tmpCv.width = width; tmpCv.height = height;
  sale = true;
}

// Les pinceaux: la souris, la paume de chaque main, et le "laser" de la tête, selon le mode.
// Chacun gratte plus fort quand il bouge vite (la tête, elle, gratte toujours là où elle regarde).
function pointeurs(maintenant) {
  const liste = [];
  if ((mode === 'souris' || mode === 'tout') && souris) liste.push({ id: 'souris', type: 'souris', x: mouseX, y: mouseY, t: maintenant });
  if (mode === 'mains' || mode === 'tout') liste.push(...pointsMains);
  if ((mode === 'tete' || mode === 'tout') && tete.vu) liste.push({ id: 'tete', type: 'tete', x: tete.x * width, y: tete.y * height, t: tete.t });
  return liste;
}

function gratter(liste) {
  const R = REGLAGES.pinceau.rayon * Math.min(width, height);
  const ids = new Set(liste.map(p => p.id));
  for (const id of [...precs.keys()]) if (!ids.has(id)) precs.delete(id);
  for (const p of liste) {
    const pr = precs.get(p.id);
    if (!pr) { precs.set(p.id, { x: p.x, y: p.y, t: p.t }); continue; }
    if (p.t === pr.t) continue;                         // pas de nouvelle position depuis la dernière image
    if (p.t - pr.t > 500) { precs.set(p.id, { x: p.x, y: p.y, t: p.t }); continue; }
    const dt = Math.min(p.t - pr.t, 150) / 1000;
    const dist = Math.hypot(p.x - pr.x, p.y - pr.y);
    const v = borne(dist / dt / (R * (p.type === 'main' ? REGLAGES.main.vitesse : REGLAGES.pinceau.vitesse)), 0, 1);
    const force = p.type === 'tete' ? REGLAGES.tete.force : p.type === 'main' ? Math.max(REGLAGES.main.forceMin, v) : v;
    if (force > 0.03) {
      const n = Math.max(1, Math.ceil(dist / (R * 0.8)));
      for (let i = 1; i <= n; i++) tamponner(pr.x + (p.x - pr.x) * i / n, pr.y + (p.y - pr.y) * i / n, R, force * dt / REGLAGES.pinceau.duree / n);
      aGratte = true;
    }
    precs.set(p.id, { x: p.x, y: p.y, t: p.t });
  }
}

function changerMode() {
  const ordre = ['souris', 'mains', 'tete', 'tout'];
  mode = ordre[(ordre.indexOf(mode) + 1) % ordre.length];
  precs.clear();
  if (mode !== 'souris' && !video && !demarrage) demarrerCamera(lirePreference());
  const noms = { souris: 'souris', mains: 'mains', tete: 'tête: lasers des yeux', tout: 'souris, mains et tête' };
  avis = 'mode ' + noms[mode]; avisJusque = millis() + 2500;
}

// Prend l'orientation actuelle de la tête comme le centre de l'écran.
function recentrerTete() {
  if (tete.pose) { neutreTete = { dx: tete.pose.dx, ratio: tete.pose.ratio }; avis = 'tête recentrée'; avisJusque = millis() + 1500; }
}

function tamponner(px, py, R, inc) {
  const k = GW / width, cx = px * k, cy = py * k, r = R * k, max = REGLAGES.couches - 1;
  const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(GW - 1, Math.ceil(cx + r));
  const y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(GH - 1, Math.ceil(cy + r));
  const p = REGLAGES.pinceau;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const d = Math.hypot(x - cx, y - cy) / r;
    if (d >= 1) continue;
    const i = y * GW + x, w = Math.pow(1 - d, p.douceur);
    D[i] = Math.min(max, D[i] + inc * w / (1 + p.effort * Math.floor(D[i])));
  }
  sale = true;
}

// Pour chaque couche (sauf le fond), la partie encore en place, et le liseré de papier le long de la déchirure.
function calculerMasques() {
  const n = REGLAGES.couches - 1, dc = REGLAGES.dechirure;
  const lr = parseInt(dc.lisere.slice(1, 3), 16), lg = parseInt(dc.lisere.slice(3, 5), 16), lb = parseInt(dc.lisere.slice(5, 7), 16);
  for (let j = 0; j < n; j++) {
    const m = masques[j].img.data, l = liseres[j].img.data, seuil = j + 1;
    let tout = true, aucun = true;
    for (let i = 0; i < D.length; i++) {
      const d = D[i] + (bruit[i] - 0.5) * dc.bruit;
      const a = borne((seuil - d) / dc.bord, 0, 1);
      const usure = borne(d - j, 0, 1);
      m[i * 4 + 3] = Math.min(a, 1 - dc.usure * usure) * 255;
      const r = 4 * a * (1 - a) * (0.5 + 0.5 * fibre[i]);
      l[i * 4] = lr; l[i * 4 + 1] = lg; l[i * 4 + 2] = lb; l[i * 4 + 3] = r * 255;
      if (a < 1) tout = false;
      if (a > 0) aucun = false;
    }
    pleine[j] = tout; visible[j] = !aucun;
    masques[j].ctx.putImageData(masques[j].img, 0, 0);
    liseres[j].ctx.putImageData(liseres[j].img, 0, 0);
  }
}

function dessinerCouches(ctx) {
  const n = couches.length;
  if (!n) return;
  // le fond d'abord (le visage), puis chaque couche par-dessus, de la plus profonde à la plus haute
  ctx.drawImage(couches[n - 1].cover, 0, 0);
  for (let j = n - 2; j >= 0; j--) {
    if (!visible[j] || !couches[j].cover) continue;
    if (pleine[j]) { ctx.drawImage(couches[j].cover, 0, 0); continue; }
    tmpCtx.globalCompositeOperation = 'source-over';
    tmpCtx.clearRect(0, 0, width, height);
    tmpCtx.drawImage(couches[j].cover, 0, 0);
    tmpCtx.globalCompositeOperation = 'destination-in';
    tmpCtx.drawImage(masques[j].cv, 0, 0, width, height);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,' + REGLAGES.dechirure.ombre + ')';
    ctx.shadowBlur = 16; ctx.shadowOffsetX = 4; ctx.shadowOffsetY = 7;
    ctx.drawImage(tmpCv, 0, 0);
    ctx.restore();
    ctx.drawImage(liseres[j].cv, 0, 0, width, height);
  }
}

// Quand le visage couvre assez l'écran pendant un moment, on recommence avec de nouvelles images et un nouveau visage.
function surveillerFin(maintenant, dt) {
  const seuil = REGLAGES.couches - 1 - 0.05;
  let n = 0;
  for (let i = 0; i < D.length; i += 3) if (D[i] >= seuil) n++;
  partVisage = n / Math.ceil(D.length / 3);
  if (partVisage >= REGLAGES.fin.part) {
    depuisVisage += dt * 1000;
    if (depuisVisage > REGLAGES.fin.attente) recommencer();
  } else depuisVisage = 0;
}

// ---------- caméra: seulement pour le visage au départ ----------
function lireMains(maintenant) {
  mains = [];
  const det = window.detecteurMain;
  if (!det) return;
  let r;
  try { r = det.detectForVideo(video, performance.now()); } catch (e) { return; }
  mains = (r && r.landmarks) || [];
  if (mains.length) dernierActif = maintenant;
  // la paume (poignet et base des doigts), en miroir, étirée pour que le centre de l'image couvre tout l'écran
  const z = REGLAGES.main, t = maintenant;
  pointsMains = mains.map((lm, h) => {
    const pt = [0, 5, 9, 13, 17].reduce((a, k) => ({ x: a.x + lm[k].x / 5, y: a.y + lm[k].y / 5 }), { x: 0, y: 0 });
    const cx = borne(((1 - pt.x) - 0.5) / z.zone + 0.5, 0, 1) * width, cy = borne((pt.y - 0.5) / z.zone + 0.5, 0, 1) * height;
    const id = 'main' + h, prec = lissMains.get(id);
    const x = prec && t - prec.t < 500 ? prec.x + (cx - prec.x) * z.lissage : cx, y = prec && t - prec.t < 500 ? prec.y + (cy - prec.y) * z.lissage : cy;
    lissMains.set(id, { x, y, t });
    return { id, type: 'main', x, y, t };
  });
}

// L'orientation de la tête, sans suivre les yeux: où est le nez par rapport au visage.
// Gauche-droite: le nez entre les deux bords du visage. Haut-bas: le nez entre la ligne des yeux et le menton.
function poseTete(lm) {
  const g = lm[234], d = lm[454], nez = lm[1], yg = lm[33], yd = lm[263], menton = lm[152];
  const largeur = Math.abs(d.x - g.x) || 1e-3;
  const yeux = (yg.y + yd.y) / 2;
  return { dx: (nez.x - (g.x + d.x) / 2) / largeur, ratio: (nez.y - yeux) / ((menton.y - yeux) || 1e-3) };
}

function lireTete(maintenant) {
  const det = window.detecteurVisage;
  if (!det) { tete.vu = false; return; }
  let r;
  try { r = det.detectForVideo(video, performance.now()); } catch (e) { return; }
  const lm = r && r.faceLandmarks && r.faceLandmarks[0];
  if (!lm) { tete.vu = false; return; }
  const pose = poseTete(lm), c = REGLAGES.tete;
  // image non miroir: la tête tournée vers la droite de la personne déplace le nez vers la gauche de l'image
  const x = borne(0.5 - c.gainX * (pose.dx - neutreTete.dx), 0, 1), y = borne(0.5 + c.gainY * (pose.ratio - neutreTete.ratio), 0, 1);
  const k = tete.vu ? c.lissage : 1;
  tete.x += (x - tete.x) * k; tete.y += (y - tete.y) * k;
  tete.vu = true; tete.t = maintenant; tete.pose = pose;
  dernierActif = maintenant;
}

function lireMouvement(maintenant) {
  const m = REGLAGES.mouvement;
  petitCtx.drawImage(video, 0, 0, m.largeur, m.hauteur);
  const px = petitCtx.getImageData(0, 0, m.largeur, m.hauteur).data;
  const gris = new Float32Array(m.largeur * m.hauteur);
  for (let i = 0; i < gris.length; i++) gris[i] = px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11;
  if (grisPrec) {
    const r = analyserMouvement(gris, grisPrec, m.seuilPixel, m.largeur, m.hauteur);
    mouv = { masse: r.masse, cx: 1 - r.cx, cy: r.cy };
    if (r.masse >= m.masseCapture) dernierActif = maintenant;
  }
  grisPrec = gris;
}

// ---------- écrans ----------
function dessinerAccueil(ctx, maintenant) {
  noStroke(); textAlign(CENTER, CENTER);
  fill(236, 227, 210); textStyle(BOLD);
  textSize(Math.min(height * 0.16, width * 0.12));
  text('DÉCAPE', width / 2, height * 0.45);
  textStyle(NORMAL);
  fill(255, 190 + 50 * Math.sin(maintenant / 500));
  textSize(Math.max(14, height * 0.022));
  text('cliquer pour entrer', width / 2, height * 0.68);
  fill(255, 150);
  textSize(Math.max(11, height * 0.016));
}

function dessinerAttente(maintenant) {
  noStroke(); textAlign(CENTER, CENTER);
  fill(255, 200 + 55 * Math.sin(maintenant / 400));
  textSize(Math.max(16, height * 0.03));
  text('un instant', width / 2, height / 2);
}

function dessinerTitre() {
  noStroke(); textAlign(CENTER, CENTER); textStyle(BOLD);
  fill(236, 227, 210, 255 * titreAlpha);
  textSize(Math.min(height * 0.16, width * 0.12));
  text('DÉCAPE', width / 2, height * 0.5);
  textStyle(NORMAL);
}

// Un repère pour les pinceaux qui ne sont pas la souris: cercle de la taille du pinceau, et un point (rouge pour la tête).
function dessinerCurseurs(ctx, liste) {
  const R = REGLAGES.pinceau.rayon * Math.min(width, height);
  for (const p of liste) {
    if (p.type === 'souris') continue;
    const laser = p.type === 'tete';
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = laser ? 'rgba(255,70,50,0.7)' : 'rgba(255,255,255,0.6)';
    ctx.beginPath(); ctx.arc(p.x, p.y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = laser ? 'rgba(255,70,50,0.95)' : 'rgba(255,255,255,0.9)';
    ctx.shadowColor = laser ? 'rgba(255,40,20,0.9)' : 'rgba(255,255,255,0.6)'; ctx.shadowBlur = laser ? 14 : 6;
    ctx.beginPath(); ctx.arc(p.x, p.y, laser ? 5 : 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function dessinerAvis(maintenant) {
  if (!avis || maintenant > avisJusque) return;
  noStroke(); textAlign(CENTER, CENTER); textSize(Math.max(13, height * 0.02));
  fill(0, 130); const w = textWidth(avis) + 28; rect(width / 2 - w / 2, height - 64, w, 32, 6);
  fill(255, 230); text(avis, width / 2, height - 48);
}

function dessinerAides() {
  noStroke(); fill(255, 170); textAlign(LEFT, TOP); textSize(13);
  const o = (t, y) => { fill(0, 120); rect(8, y - 3, textWidth(t) + 16, 20); fill(255, 200); text(t, 16, y); };
  o('a: aides   f: plein écran   v: aperçu caméra   k: autre caméra   r: recommencer   m: mode   c: recentrer la tête', 14);
  o('Mode ' + mode + ' (m). Souris et mains: plus tu bouges vite, plus tu gratte. Tête: le laser gratte où tu regardes. Les couches profondes résistent plus.', 36);
  o('État: ' + etat + '   couches ' + couches.length + '   visage découvert ' + Math.round(partVisage * 100) + ' %', 58);
  o('Médias chargés: ' + medias.filter(m => m.pret).length + '/' + medias.length + '   en ligne: ' + medias.filter(m => m.enLigne && m.pret).length + '/' + medias.filter(m => m.enLigne).length, 80);
  const cam = erreurCamera ? 'Caméra: ' + erreurCamera : (video ? 'Caméra active   mains ' + mains.length + '   mouvement ' + Math.round(mouv.masse * 100) + ' %' : 'Caméra: éteinte');
  o(cam + '   Visages en mémoire: ' + captures.length + (window.detecteurVisage ? '' : '   Détecteur de visage: chargement'), 102);
  o('L\'image de ton visage reste en mémoire pendant l\'expérience, jamais enregistrée ni envoyée.', 124);
  textAlign(LEFT, BOTTOM); textSize(12);
  const lignes = ['Décape ' + VERSION.numero].concat(VERSION.modifs.map(m => '+ ' + m));
  lignes.forEach((l, i) => { fill(255, i === 0 ? 190 : 140); text(l, 16, height - 14 - (lignes.length - 1 - i) * 18); });
}

// ---------- repris de Store ----------
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

const OVALE = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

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


function ovaleVisage(lm, elargir) {
  const pts = OVALE.map(i => ({ x: lm[i].x, y: lm[i].y }));
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cy = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  return pts.map(p => ({ x: cx + (p.x - cx) * elargir, y: cy + (p.y - cy) * elargir }));
}


const lirePreference = () => { try { return localStorage.getItem('decape.camera'); } catch (e) { return null; } };

const sauverPreference = id => { try { localStorage.setItem('decape.camera', id); } catch (e) { /* stockage indisponible: tant pis */ } };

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
  flux = null; video = null; mains = [];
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
  if (etat === 'jeu' && (mode === 'tete' || mode === 'tout')) lireTete(maintenant);
}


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
    ovale: ovaleVisage(lm, REGLAGES.capture.elargir),
    pose: poseTete(lm)
  };
}


// Toutes les quelques secondes, garde en mémoire une image de la caméra si elle montre bien un visage,
// et seulement quand rien ne bouge dans l'image: ni main ni bras en l'air, pas de geste en cours.
function surveillerVisage(maintenant) {
  if (!video || video.readyState < 2 || !video.videoWidth) return;
  if (maintenant - derniereCapture < REGLAGES.capture.intervalle) return;
  if (maintenant - dernierActif < REGLAGES.capture.calme) return;
  derniereCapture = maintenant;
  const note = noterVisage();
  if (note === null) return;
  const cv = document.createElement('canvas');
  cv.width = video.videoWidth; cv.height = video.videoHeight;
  cv.getContext('2d').drawImage(video, 0, 0);
  captures.push({ cv, t: maintenant, score: note.score, ovale: note.ovale, pose: note.pose });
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
  const meilleur = lot.reduce((a, b) => (b.score > a.score ? b : a));
  // la tête vue de face à ce moment-là sert de centre pour viser avec la tête
  if (meilleur.pose) neutreTete = { dx: meilleur.pose.dx, ratio: meilleur.pose.ratio };
  return composerPortrait(meilleur);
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

