// exp-02, viewfinder
// Intention: ouvrir une fenêtre sur un autre monde en cadrant avec les mains, comme un chef opérateur.
// Mécanisme:
//   1. poser    deux L aux coins opposés d'un rectangle, tenus un instant -> la fenêtre se pose et reste
//   2. déplacer pincer à l'intérieur du cadre (comme avec des pincettes) et glisser
//   3. étirer   pincer un coin: le coin opposé reste en place; pincer deux coins opposés: les deux bougent
//   4. effacer  balayer toute la largeur avec la main ouverte
// Sans caméra, la souris joue le rôle des mains:
//   glisser dans le vide = nouveau cadre, glisser dedans = déplacer, glisser un coin = étirer,
//   double-clic ou Échap = effacer.

const REGLAGES = {
  media: 'assets/image.jpg', // image ou film (.mp4, .webm, .mov) déposé dans ce dossier; absent = image générée
  angleLMin: 55,             // degrés entre le pouce et l'index pour compter comme un L
  angleLMax: 125,
  opposition: 0.8,           // 0 à 2: à quel point les bras des deux L doivent être opposés (2 = parfaitement)
  doigtsReplies: true,       // majeur, annulaire et auriculaire repliés pour compter comme un L
  tailleMin: 80,             // px: côté minimal du cadre
  lissage: 0.5,              // 0 = très lissé, 1 = brut
  delaiFermeture: 250,       // ms de tolérance quand les deux L sautent avant d'abandonner le brouillon
  fluiditeOuverture: 0.18,   // 0 à 1: vitesse d'ouverture et de fermeture
  delaiPose: 500,            // ms: les deux L doivent rester stables ce temps pour poser le cadre
  stabilite: 35,             // px: le brouillon qui bouge de plus que ça repart de zéro
  pincementOn: 0.30,         // ratio distance pouce-index / taille de la paume: sous ce seuil, on pince
  pincementOff: 0.45,        // au-dessus de ce seuil, on relâche
  rayonCoin: 70,             // px: un pincement à cette distance d'un coin saisit le coin
  margeCorps: 20,            // px: marge autour du cadre où un pincement saisit encore le cadre
  delaiMainPerdue: 200,      // ms: sans voir la main, on relâche ce qu'elle tenait
  balayageLargeur: 0.55,     // part de la largeur de l'écran à franchir pour effacer
  balayageDuree: 600,        // ms: le balayage doit être fait dans ce temps
  balayageDelai: 1500,       // ms minimum entre deux effacements
  effacementDuree: 550       // ms: durée de l'animation d'effacement
};

let etat = 'attente';        // 'attente' (clic requis) -> 'actif'
let video = null;            // caméra (détection seulement, jamais affichée sauf touche v)
let dernierTempsVideo = -1;
let derniereMainVue = -9999;
let mainsVues = {};          // résultat de l'analyse de chaque main (dernière détection)
let pinces = {};             // état de pincement persistant de chaque main: { pince, pt, vuLe }
let brouillon = null;        // 4 coins lissés du cadre en cours de formation (deux L)
let brouillonSource = null;  // 'mains' ou 'souris'
let dernierBrouillonValide = -9999;
let debutStable = 0, refStable = null;
let attendreLacher = false;  // après la pose, les deux L doivent se défaire avant d'en former un nouveau
let ouvertureBrouillon = 0;
let fenetre = null;          // le cadre posé: { cx, cy, w, h, ang }
let ouverture = 0;           // 0 = fermée, 1 = ouverte
let effacement = null;       // { debut, dir } pendant l'animation d'effacement
let dernierEffacement = -9999;
let prises = {};             // ce que tient chaque pointeur: { type: 'coin', i } ou { type: 'corps', dx, dy }
let media = null;            // image ou film derrière le noir
let afficherCamera = false;
let afficherAides = true;
let souris = null;           // départ du cadre à la souris

// ---------- géométrie (sans p5, pour pouvoir la tester) ----------

const sous = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
const plus = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
const mult = (a, k) => ({ x: a.x * k, y: a.y * k });
const scal = (a, b) => a.x * b.x + a.y * b.y;
const norme = a => { const l = Math.hypot(a.x, a.y) || 1; return { x: a.x / l, y: a.y / l }; };
const milieu = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

// A et B: { coin, dirIndex, dirPouce } (deux L). Retourne les 4 coins du cadre, ou null.
// Les bras des deux L doivent s'opposer: l'index de l'un face à l'index (ou au pouce) de l'autre.
function cadreDepuisDeuxL(A, B, reglages) {
  const optionDirecte = -(scal(A.dirIndex, B.dirIndex) + scal(A.dirPouce, B.dirPouce));
  const optionCroisee = -(scal(A.dirIndex, B.dirPouce) + scal(A.dirPouce, B.dirIndex));
  const croisee = optionCroisee > optionDirecte;
  const a1 = A.dirIndex, a2 = A.dirPouce;
  const b1 = croisee ? B.dirPouce : B.dirIndex, b2 = croisee ? B.dirIndex : B.dirPouce;
  if (Math.max(optionDirecte, optionCroisee) < reglages.opposition) return null;

  const u = norme(sous(a1, b1));          // direction du premier côté
  let v = { x: -u.y, y: u.x };            // perpendiculaire
  if (scal(v, sous(a2, b2)) < 0) v = mult(v, -1);
  const delta = sous(B.coin, A.coin);
  const w = scal(delta, u), h = scal(delta, v);
  // les bras doivent pointer l'un vers l'autre: le cadre est devant eux, pas derrière
  if (w < reglages.tailleMin || h < reglages.tailleMin) return null;
  const p0 = A.coin;
  return [p0, plus(p0, mult(u, w)), B.coin, plus(p0, mult(v, h))];
}

// Le cadre posé est un rectangle: centre, taille, angle. Ordre des coins:
// 0 haut-gauche, 1 haut-droite, 2 bas-droite, 3 bas-gauche (dans le repère du rectangle).
const SIGNES = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const axes = r => ({ u: { x: Math.cos(r.ang), y: Math.sin(r.ang) }, v: { x: -Math.sin(r.ang), y: Math.cos(r.ang) } });

function coinsDe(r) {
  const { u, v } = axes(r);
  return SIGNES.map(([sx, sy]) => ({
    x: r.cx + u.x * sx * r.w / 2 + v.x * sy * r.h / 2,
    y: r.cy + u.y * sx * r.w / 2 + v.y * sy * r.h / 2
  }));
}

function rectDepuisCoins(q) {
  const c = { x: (q[0].x + q[1].x + q[2].x + q[3].x) / 4, y: (q[0].y + q[1].y + q[2].y + q[3].y) / 4 };
  const dx = q[1].x - q[0].x, dy = q[1].y - q[0].y;
  return {
    cx: c.x, cy: c.y,
    w: Math.hypot(dx, dy),
    h: Math.hypot(q[3].x - q[0].x, q[3].y - q[0].y),
    ang: Math.atan2(dy, dx)
  };
}

function dansRect(r, p, marge) {
  const { u, v } = axes(r);
  const d = { x: p.x - r.cx, y: p.y - r.cy };
  return Math.abs(scal(d, u)) <= r.w / 2 + marge && Math.abs(scal(d, v)) <= r.h / 2 + marge;
}

// Ce qu'un pincement saisit: un coin (le plus proche, dans le rayon), sinon le cadre, sinon rien.
function quePrendre(r, p, reglages) {
  if (!r) return null;
  let meilleur = -1, d0 = reglages.rayonCoin;
  coinsDe(r).forEach((c, i) => {
    const d = Math.hypot(c.x - p.x, c.y - p.y);
    if (d < d0) { d0 = d; meilleur = i; }
  });
  if (meilleur >= 0) return { type: 'coin', i: meilleur };
  if (dansRect(r, p, reglages.margeCorps)) return { type: 'corps', dx: p.x - r.cx, dy: p.y - r.cy };
  return null;
}

// Un coin tiré, le coin opposé reste en place. L'angle ne change pas.
function etirerUnCoin(r, i, p, tailleMin) {
  const [sx, sy] = SIGNES[i];
  const o = coinsDe(r)[(i + 2) % 4];
  const { u, v } = axes(r);
  const d = sous(p, o);
  const w = Math.max(tailleMin, scal(d, u) * sx);
  const h = Math.max(tailleMin, scal(d, v) * sy);
  return {
    cx: o.x + (u.x * sx * w + v.x * sy * h) / 2,
    cy: o.y + (u.y * sx * w + v.y * sy * h) / 2,
    w, h, ang: r.ang
  };
}

// Deux coins opposés tirés: ils vont tous les deux sous les mains (agrandir et déplacer d'un geste).
function etirerDeuxCoins(r, i, pi, pj, tailleMin) {
  const j = (i + 2) % 4;
  const [sx, sy] = SIGNES[j];
  const { u, v } = axes(r);
  const d = sous(pj, pi);
  const w = Math.max(tailleMin, scal(d, u) * sx);
  const h = Math.max(tailleMin, scal(d, v) * sy);
  return {
    cx: pi.x + (u.x * sx * w + v.x * sy * h) / 2,
    cy: pi.y + (u.y * sx * w + v.y * sy * h) / 2,
    w, h, ang: r.ang
  };
}

// Applique ce que tiennent les pointeurs (positions: { id: {x, y} }). Retourne le nouveau cadre.
function appliquerPrises(r, prises, positions, tailleMin) {
  const ids = Object.keys(prises).filter(id => positions[id]);
  if (!ids.length) return r;
  const coins = ids.filter(id => prises[id].type === 'coin');
  if (coins.length === 2) {
    const [a, b] = coins;
    if ((prises[a].i + 2) % 4 === prises[b].i) return etirerDeuxCoins(r, prises[a].i, positions[a], positions[b], tailleMin);
  }
  const id = coins.length ? coins[0] : ids[0];
  const p = positions[id], pr = prises[id];
  if (pr.type === 'coin') return etirerUnCoin(r, pr.i, p, tailleMin);
  return { ...r, cx: p.x - pr.dx, cy: p.y - pr.dy };
}

// ---------- p5 ----------

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Helvetica Neue, Helvetica, Arial, sans-serif');
}

function draw() {
  background(0);

  if (etat === 'attente') {
    ecranAccueil();
    return;
  }

  const maintenant = millis();
  if (afficherCamera) dessinerCamera();
  detecterMains();
  const mainsVisibles = maintenant - derniereMainVue < 800;
  const pointeurs = majPointeurs(maintenant);

  // 1. prises: ce que chaque pincement (ou la souris) tient du cadre posé
  gererPrises(pointeurs);
  if (fenetre && !effacement && Object.keys(prises).length) {
    fenetre = appliquerPrises(fenetre, prises, pointeurs, REGLAGES.tailleMin);
  }

  // 2. brouillon: deux L (ou la souris), seulement si rien n'est tenu
  const ls = Object.values(mainsVues).filter(m => m.valide);
  let voulu = null;
  if (ls.length < 2) attendreLacher = false;
  if (!Object.keys(prises).length && !effacement) {
    if (mainsVisibles && ls.length === 2 && !attendreLacher) { voulu = cadreDepuisDeuxL(ls[0], ls[1], REGLAGES); brouillonSource = 'mains'; }
    else if (souris && mouseIsPressed) { voulu = cadreSouris(); brouillonSource = 'souris'; }
  }
  majBrouillon(voulu, maintenant);

  // 3. balayage de la main ouverte: efface le cadre posé
  detecterBalayage(maintenant);

  // 4. animations d'ouverture et d'effacement
  if (effacement) {
    ouverture = lerp(ouverture, 0, REGLAGES.fluiditeOuverture);
    if (maintenant - effacement.debut > REGLAGES.effacementDuree || ouverture < 0.01) { fenetre = null; effacement = null; ouverture = 0; prises = {}; }
  } else if (fenetre) {
    ouverture = lerp(ouverture, 1, REGLAGES.fluiditeOuverture);
  }

  // 5. dessin
  if (fenetre && ouverture > 0.01) {
    const cache = !!brouillon;           // pendant un nouveau brouillon, l'ancien cadre n'est qu'un contour
    dessinerFenetre(coinsDe(fenetre), facile(ouverture), { contourSeul: cache, tenu: Object.keys(prises).length > 0, decalage: effacement ? decalageEffacement(maintenant) : null });
  }
  if (brouillon && ouvertureBrouillon > 0.01) {
    dessinerFenetre(brouillon, facile(ouvertureBrouillon), { progression: progressionPose(maintenant) });
  }

  if (afficherAides) dessinerAides(pointeurs);
  dessinerHUD(mainsVisibles, ls.length);
}

function facile(t) { return 1 - Math.pow(1 - constrain(t, 0, 1), 3); }

// ---------- le brouillon (deux L ou souris) devient un cadre posé s'il est tenu assez longtemps ----------

function majBrouillon(voulu, maintenant) {
  if (voulu) {
    if (!brouillon) brouillon = voulu.map(p => ({ x: p.x, y: p.y }));
    else {
      // l'ordre des deux mains peut s'inverser d'une image à l'autre: on choisit l'ordre le plus proche
      const alt = [voulu[2], voulu[3], voulu[0], voulu[1]];
      const d1 = dist(brouillon[0].x, brouillon[0].y, voulu[0].x, voulu[0].y);
      const d2 = dist(brouillon[0].x, brouillon[0].y, alt[0].x, alt[0].y);
      const cible = d2 < d1 ? alt : voulu;
      brouillon = brouillon.map((p, i) => ({ x: lerp(p.x, cible[i].x, REGLAGES.lissage), y: lerp(p.y, cible[i].y, REGLAGES.lissage) }));
    }
    dernierBrouillonValide = maintenant;

    if (brouillonSource === 'mains') {
      const r = rectDepuisCoins(brouillon);
      const bouge = !refStable || Math.hypot(r.cx - refStable.cx, r.cy - refStable.cy) > REGLAGES.stabilite
        || Math.hypot(r.w - refStable.w, r.h - refStable.h) > REGLAGES.stabilite;
      if (bouge) { refStable = r; debutStable = maintenant; }
      else if (maintenant - debutStable >= REGLAGES.delaiPose) poserBrouillon();
    }
  } else if (brouillon && brouillonSource === 'souris' && !souris) {
    // (la pose à la souris se fait au relâchement, voir mouseReleased)
  }

  const abandon = brouillon && !voulu && maintenant - dernierBrouillonValide > REGLAGES.delaiFermeture;
  if (abandon) { brouillon = null; refStable = null; }
  ouvertureBrouillon = lerp(ouvertureBrouillon, brouillon ? 1 : 0, REGLAGES.fluiditeOuverture);
  if (!brouillon && ouvertureBrouillon < 0.02) ouvertureBrouillon = 0;
}

function progressionPose(maintenant) {
  if (brouillonSource !== 'mains' || !refStable) return 1;
  return constrain((maintenant - debutStable) / REGLAGES.delaiPose, 0, 1);
}

function poserBrouillon() {
  if (!brouillon) return;
  if (brouillonSource === 'mains') attendreLacher = true;
  fenetre = rectDepuisCoins(brouillon);
  ouverture = Math.max(ouverture, ouvertureBrouillon);
  effacement = null;
  brouillon = null;
  ouvertureBrouillon = 0;
  refStable = null;
  prises = {};
}

// ---------- souris ----------

function mousePressed() {
  if (etat === 'attente') { demarrer(); return; }
  const p = { x: mouseX, y: mouseY };
  const prise = fenetre && !effacement ? quePrendre(fenetre, p, REGLAGES) : null;
  if (prise) prises.souris = prise;
  else souris = p;
}

function mouseReleased() {
  delete prises.souris;
  if (souris && brouillon && brouillonSource === 'souris') poserBrouillon();
  souris = null;
}

function doubleClicked() { effacer(0); }

function keyPressed() {
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (keyCode === ESCAPE || keyCode === BACKSPACE || key === 'x' || key === 'X') effacer(0);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ---------- démarrage (le clic débloque la caméra et la lecture du film) ----------

function demarrer() {
  video = createCapture({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
  video.hide();
  chargerMedia();
  etat = 'actif';
}

function ecranAccueil() {
  fill(240);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(28);
  text('Viewfinder', width / 2, height / 2 - 30);
  textSize(15);
  fill(160);
  text('Clique pour activer la caméra', width / 2, height / 2 + 14);
  text('(sans caméra, la souris fonctionne: glisser = cadre)', width / 2, height / 2 + 38);
}

// ---------- le monde derrière le noir ----------

function chargerMedia() {
  const chemin = REGLAGES.media;
  if (/\.(mp4|webm|mov)$/i.test(chemin)) {
    const v = createVideo(chemin);
    v.elt.muted = true;
    v.elt.playsInline = true;
    v.elt.onerror = () => { media = imageGeneree(); };
    v.volume(0);
    v.loop();
    v.hide();
    media = v;
  } else if (chemin) {
    loadImage(chemin, img => { media = img; }, () => { media = imageGeneree(); });
  } else {
    media = imageGeneree();
  }
}

// Image de remplacement: ciel de fin de journée, soleil bas, collines, grain. Remplacée par ton image dès qu'elle existe.
function imageGeneree() {
  const W = 1600, H = 900;
  const g = createGraphics(W, H);
  g.pixelDensity(1);
  const c = g.drawingContext;
  const ciel = c.createLinearGradient(0, 0, 0, H * 0.7);
  ciel.addColorStop(0, '#0c1d2e');
  ciel.addColorStop(0.55, '#c2603a');
  ciel.addColorStop(1, '#f2b66b');
  c.fillStyle = ciel;
  c.fillRect(0, 0, W, H);
  g.noStroke();
  g.fill(255, 232, 170, 235);
  g.circle(W * 0.64, H * 0.58, 150);
  const couches = [[0.64, '#3a2a3a'], [0.72, '#241a2a'], [0.82, '#110d17']];
  couches.forEach(([base, couleur], k) => {
    g.fill(couleur);
    g.beginShape();
    g.vertex(0, H);
    for (let x = 0; x <= W; x += 20) g.vertex(x, H * base + Math.sin(x * 0.004 + k * 2.1) * 40 + Math.sin(x * 0.011 + k) * 14);
    g.vertex(W, H);
    g.endShape(g.CLOSE);
  });
  for (let i = 0; i < 9000; i++) {
    g.fill(255, random(4, 22));
    g.rect(random(W), random(H), 2, 2);
  }
  return g;
}

function dessinerMedia() {
  if (!media) return;
  const iw = media.width || media.elt?.videoWidth || width;
  const ih = media.height || media.elt?.videoHeight || height;
  if (!iw || !ih) return;
  const s = Math.max(width / iw, height / ih);   // plein cadre (cover)
  image(media, (width - iw * s) / 2, (height - ih * s) / 2, iw * s, ih * s);
}

// ---------- la fenêtre ----------

// pts: 4 coins. t: ouverture (0 à 1, la fenêtre s'ouvre depuis son centre).
// opt: contourSeul (pas d'image), tenu (cadre pincé, plus marqué), progression (0 à 1, brouillon qui se pose), decalage (effacement)
function dessinerFenetre(pts, t, opt = {}) {
  const centre = pts.reduce((a, p) => ({ x: a.x + p.x / 4, y: a.y + p.y / 4 }), { x: 0, y: 0 });
  const dec = opt.decalage || { x: 0, y: 0 };
  const q = pts.map(p => ({ x: centre.x + (p.x - centre.x) * t + dec.x, y: centre.y + (p.y - centre.y) * t + dec.y }));

  if (!opt.contourSeul) {
    const ctx = drawingContext;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(q[0].x, q[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y);
    ctx.closePath();
    ctx.clip();
    dessinerMedia();
    ctx.restore();
  }

  // contour fin et repères de coins, comme un viseur
  const prog = opt.progression === undefined ? 1 : opt.progression;
  const alpha = opt.contourSeul ? 70 : opt.tenu ? 255 : 150 + 70 * prog;
  noFill();
  stroke(255, alpha * t);
  strokeWeight(opt.tenu ? 2.5 : 1.5);
  beginShape();
  q.forEach(p => vertex(p.x, p.y));
  endShape(CLOSE);
  strokeWeight(opt.tenu ? 4 : 3);
  const l = (opt.tenu ? 26 : 10 + 10 * prog);   // les repères grandissent pendant que le brouillon se pose
  for (let i = 0; i < 4; i++) {
    const p = q[i], suiv = q[(i + 1) % 4], prec = q[(i + 3) % 4];
    const a = norme(sous(suiv, p)), b = norme(sous(prec, p));
    line(p.x, p.y, p.x + a.x * l, p.y + a.y * l);
    line(p.x, p.y, p.x + b.x * l, p.y + b.y * l);
  }
}

function cadreSouris() {
  const a = souris, b = { x: mouseX, y: mouseY };
  if (Math.abs(b.x - a.x) < REGLAGES.tailleMin || Math.abs(b.y - a.y) < REGLAGES.tailleMin) return null;
  return [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
}

// ---------- pincements: qui tient quoi ----------

let etaitPince = {};

// Positions des pointeurs qui pincent (mains) ou qui tiennent le cadre (souris).
function majPointeurs(maintenant) {
  const pos = {};
  for (const [cle, st] of Object.entries(pinces)) {
    if (maintenant - st.vuLe > REGLAGES.delaiMainPerdue) st.pince = false;
    if (st.pince && st.pt) pos[cle] = { x: st.pt.x, y: st.pt.y };
  }
  if (prises.souris) pos.souris = { x: mouseX, y: mouseY };
  return pos;
}

function gererPrises(pointeurs) {
  for (const id of Object.keys(prises)) {
    if (id !== 'souris' && !pointeurs[id]) delete prises[id];   // pincement relâché ou main perdue
  }
  for (const id of Object.keys(pointeurs)) {
    if (id !== 'souris' && !etaitPince[id] && !prises[id] && fenetre && !effacement) {
      const prise = quePrendre(fenetre, pointeurs[id], REGLAGES);
      // un coin ou le cadre ne peut être tenu que par une main à la fois
      const dejaTenu = Object.entries(prises).some(([autre, p]) => autre !== id && prise && p.type === prise.type && p.i === prise.i);
      if (prise && !dejaTenu) prises[id] = prise;
    }
  }
  etaitPince = {};
  for (const id of Object.keys(pointeurs)) etaitPince[id] = true;
}

// ---------- effacer ----------

function effacer(dir) {
  const maintenant = millis();
  if (!fenetre || effacement) return;
  effacement = { debut: maintenant, dir };
  dernierEffacement = maintenant;
  prises = {};
  brouillon = null;
  refStable = null;
}

function decalageEffacement(maintenant) {
  const t = constrain((maintenant - effacement.debut) / REGLAGES.effacementDuree, 0, 1);
  return { x: effacement.dir * width * 0.3 * t * t, y: 0 };
}

const histMains = {};

// Une main ouverte qui traverse l'écran efface le cadre posé (même geste que la Harpe).
function detecterBalayage(maintenant) {
  for (const [cle, m] of Object.entries(mainsVues)) {
    const hist = histMains[cle] || (histMains[cle] = []);
    hist.push({ x: m.paume.x, y: m.paume.y, t: maintenant, ouverte: m.ouverte && !(pinces[cle] && pinces[cle].pince) });
    while (hist.length && maintenant - hist[0].t > REGLAGES.balayageDuree) hist.shift();
    if (!fenetre || effacement || brouillon || Object.keys(prises).length) continue;
    if (maintenant - dernierEffacement < REGLAGES.balayageDelai || hist.length < 5) continue;
    if (hist.filter(p => p.ouverte).length < hist.length * 0.8) continue;
    const dx = hist[hist.length - 1].x - hist[0].x;
    const ys = hist.map(p => p.y);
    const dy = Math.max(...ys) - Math.min(...ys);
    if (Math.abs(dx) >= width * REGLAGES.balayageLargeur && dy < Math.abs(dx) * 0.6) {
      hist.length = 0;
      effacer(Math.sign(dx));
    }
  }
  for (const cle of Object.keys(histMains)) if (!mainsVues[cle]) histMains[cle].length = 0;
}

// Convertit un point normalisé MediaPipe (0 à 1) en pixels du canevas, image en miroir, plein cadre (cover).
function versCanevas(lm) {
  const v = video.elt;
  const vw = v.videoWidth, vh = v.videoHeight;
  const s = Math.max(width / vw, height / vh);
  const ox = (width - vw * s) / 2, oy = (height - vh * s) / 2;
  return { x: (1 - lm.x) * vw * s + ox, y: lm.y * vh * s + oy };
}

function dessinerCamera() {
  const v = video.elt;
  if (v.readyState < 2) return;
  const vw = v.videoWidth, vh = v.videoHeight;
  const s = Math.max(width / vw, height / vh);
  push();
  translate(width / 2, height / 2);
  scale(-s, s);
  tint(255, 55);
  image(video, -vw / 2, -vh / 2, vw, vh);
  pop();
}

function detecterMains() {
  const det = window.detecteurMains;
  const v = video.elt;
  if (!det || v.readyState < 2 || v.currentTime === dernierTempsVideo) return;
  dernierTempsVideo = v.currentTime;

  const res = det.detectForVideo(v, performance.now());
  const vus = {};
  res.landmarks.forEach((lms, i) => {
    const cle = res.handedness[i][0].categoryName;
    if (vus[cle]) return;
    vus[cle] = analyserMain(lms, v.videoWidth, v.videoHeight);
  });
  mainsVues = vus;
  if (Object.keys(vus).length) derniereMainVue = millis();

  // pincement de chaque main (avec hystérésis), point de pincement lissé
  for (const [cle, m] of Object.entries(vus)) {
    const st = pinces[cle] || (pinces[cle] = { pince: false, pt: null, vuLe: 0 });
    st.pt = st.pt ? { x: lerp(st.pt.x, m.pointPince.x, REGLAGES.lissage), y: lerp(st.pt.y, m.pointPince.y, REGLAGES.lissage) } : { x: m.pointPince.x, y: m.pointPince.y };
    if (!st.pince && m.ratio < REGLAGES.pincementOn) st.pince = true;
    else if (st.pince && m.ratio > REGLAGES.pincementOff) st.pince = false;
    st.vuLe = millis();
    st.ratio = m.ratio;
  }
}

// Un L = pouce et index tendus à peu près à angle droit, les autres doigts repliés.
// Un pincement = bout du pouce et bout de l'index qui se touchent (comme des pincettes).
function analyserMain(lms, vw, vh) {
  const d = (a, b) => Math.hypot((a.x - b.x) * vw, (a.y - b.y) * vh);
  const poignet = lms[0];
  const paume = d(lms[0], lms[9]);
  const indexTendu = d(lms[8], poignet) > d(lms[6], poignet) * 1.15;
  const pouceTendu = d(lms[4], lms[5]) > paume * 0.55;
  const autresReplies = [[12, 10], [16, 14], [20, 18]].every(([bout, art]) => d(lms[bout], poignet) < d(lms[art], poignet) * 1.15);
  const ouverte = [[8, 6], [12, 10], [16, 14], [20, 18]].every(([bout, art]) => d(lms[bout], poignet) > d(lms[art], poignet) * 1.15);

  const p = k => versCanevas(lms[k]);
  const coin = milieu(p(2), p(5));              // la toile entre le pouce et l'index
  const dirIndex = norme(sous(p(8), p(5)));
  const dirPouce = norme(sous(p(4), p(2)));
  const angle = Math.acos(constrain(scal(dirIndex, dirPouce), -1, 1)) * 180 / Math.PI;
  const angleOk = angle >= REGLAGES.angleLMin && angle <= REGLAGES.angleLMax;
  const centrePaume = [0, 5, 9, 13, 17].map(p).reduce((a, q) => ({ x: a.x + q.x / 5, y: a.y + q.y / 5 }), { x: 0, y: 0 });

  return {
    coin, dirIndex, dirPouce, angle,
    boutIndex: p(8), boutPouce: p(4),
    pointPince: milieu(p(4), p(8)),
    ratio: d(lms[4], lms[8]) / paume,
    paume: centrePaume, ouverte,
    valide: indexTendu && pouceTendu && angleOk && (!REGLAGES.doigtsReplies || autresReplies)
  };
}

// ---------- aides à l'écran ----------

function dessinerAides(pointeurs) {
  noFill();
  // les L: coin et bras
  for (const m of Object.values(mainsVues)) {
    stroke(255, m.valide ? 200 : 70);
    strokeWeight(m.valide ? 2 : 1);
    line(m.coin.x, m.coin.y, m.boutIndex.x, m.boutIndex.y);
    line(m.coin.x, m.coin.y, m.boutPouce.x, m.boutPouce.y);
    noStroke();
    fill(255, m.valide ? 230 : 90);
    circle(m.coin.x, m.coin.y, m.valide ? 10 : 6);
    noFill();
  }
  // les pincettes: un anneau qui se referme quand on pince; un coin s'allume quand il est à portée ou tenu
  const maintenant = millis();
  const curseurs = [];
  for (const [cle, st] of Object.entries(pinces)) {
    if (maintenant - st.vuLe < REGLAGES.delaiMainPerdue && st.pt) curseurs.push({ id: cle, p: st.pt, pince: st.pince, ratio: st.ratio });
  }
  curseurs.forEach(c => {
    const r = c.pince ? 10 : map(constrain(c.ratio, REGLAGES.pincementOn, 1), REGLAGES.pincementOn, 1, 12, 36);
    noFill();
    stroke(255, c.pince ? 255 : 130);
    strokeWeight(c.pince ? 3 : 1.5);
    circle(c.p.x, c.p.y, r);
  });
  if (fenetre && !effacement) {
    const cs = coinsDe(fenetre);
    const pts = curseurs.map(c => c.p);
    if (mouseX > 0 && mouseY > 0) pts.push({ x: mouseX, y: mouseY });
    cs.forEach((c, i) => {
      const tenu = Object.values(prises).some(pr => pr.type === 'coin' && pr.i === i);
      const proche = pts.some(p => dist(p.x, p.y, c.x, c.y) < REGLAGES.rayonCoin);
      if (!tenu && !proche) return;
      noFill();
      stroke(255, tenu ? 255 : 150);
      strokeWeight(tenu ? 3 : 1.5);
      circle(c.x, c.y, tenu ? 34 : 26);
    });
  }
}

function dessinerHUD(mainsVisibles, nbL) {
  noStroke();
  fill(255, 110);
  textAlign(LEFT, TOP);
  textSize(13);
  let msg = 'Forme un cadre: un L (pouce + index) avec chaque main, aux coins opposés, et tiens-le un instant';
  if (fenetre && !effacement) msg = 'Pince dedans pour déplacer, pince un coin pour étirer (deux coins opposés, une main chacun), balaie la main ouverte pour effacer';
  else if (brouillon && brouillonSource === 'mains') msg = 'Tiens le cadre, il se pose...';
  else if (!mainsVisibles) msg = 'Aucune main vue, mode souris (glisser = cadre, double-clic = effacer)';
  else if (nbL === 1) msg = 'Un seul L reconnu, fais le deuxième avec l\'autre main';
  if (window.erreurDetecteur) msg = 'Détecteur: ' + window.erreurDetecteur;
  else if (!window.detecteurMains) msg = 'Chargement du détecteur de mains...';
  text(msg, 16, 14);
  text('a: aides   v: caméra   f: plein écran   x ou Échap: effacer', 16, 34);
}
