// exp-02, viewfinder
// Intention: ouvrir une fenêtre sur un autre monde en cadrant avec les mains, comme un chef opérateur.
// Mécanisme:
//   chaque main fait un L (pouce + index), les deux L aux coins opposés d'un rectangle
//   -> une fenêtre s'ouvre dans le noir, sur l'image (ou le film) qui joue derrière
//   le cadre suit les mains (position, taille, inclinaison); mains défaites -> la fenêtre se referme
// Sans caméra (ou sans mains visibles), la souris joue le rôle des mains: clic-glisser = cadre.

const REGLAGES = {
  media: 'assets/image.jpg', // image ou film (.mp4, .webm, .mov) déposé dans ce dossier; absent = image générée
  angleLMin: 55,             // degrés entre le pouce et l'index pour compter comme un L
  angleLMax: 125,
  opposition: 0.8,           // 0 à 2: à quel point les bras des deux L doivent être opposés (2 = parfaitement)
  doigtsReplies: true,       // majeur, annulaire et auriculaire repliés pour compter comme un L
  tailleMin: 80,             // px: côté minimal du cadre
  lissage: 0.5,              // 0 = très lissé, 1 = brut
  delaiFermeture: 250,       // ms de tolérance quand la détection saute avant de fermer la fenêtre
  fluiditeOuverture: 0.18    // 0 à 1: vitesse d'ouverture et de fermeture
};

let etat = 'attente';        // 'attente' (clic requis) -> 'actif'
let video = null;            // caméra (détection seulement, jamais affichée sauf touche v)
let dernierTempsVideo = -1;
let derniereMainVue = -9999;
let mainsVues = {};          // résultat de l'analyse de chaque main
let cadre = null;            // 4 coins lissés du cadre
let dernierCadreValide = -9999;
let ouverture = 0;           // 0 = fermée, 1 = ouverte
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

  // 1. cadre voulu cette image: deux L aux mains, sinon la souris
  let voulu = null;
  const ls = Object.values(mainsVues).filter(m => m.valide);
  if (mainsVisibles && ls.length === 2) voulu = cadreDepuisDeuxL(ls[0], ls[1], REGLAGES);
  else if (!mainsVisibles && souris && mouseIsPressed) voulu = cadreSouris();

  // 2. suivre le cadre voulu (lissé); le garder un instant si la détection saute
  if (voulu) {
    if (!cadre) cadre = voulu.map(p => ({ x: p.x, y: p.y }));
    else {
      // l'ordre des deux mains peut s'inverser d'une image à l'autre: on choisit l'ordre le plus proche
      const alt = [voulu[2], voulu[3], voulu[0], voulu[1]];
      const d1 = dist(cadre[0].x, cadre[0].y, voulu[0].x, voulu[0].y);
      const d2 = dist(cadre[0].x, cadre[0].y, alt[0].x, alt[0].y);
      const cible = d2 < d1 ? alt : voulu;
      cadre = cadre.map((p, i) => ({ x: lerp(p.x, cible[i].x, REGLAGES.lissage), y: lerp(p.y, cible[i].y, REGLAGES.lissage) }));
    }
    dernierCadreValide = maintenant;
  }
  const ferme = !voulu && maintenant - dernierCadreValide > REGLAGES.delaiFermeture;
  ouverture = lerp(ouverture, ferme ? 0 : 1, REGLAGES.fluiditeOuverture);
  if (ferme && ouverture < 0.01) { ouverture = 0; cadre = null; }

  // 3. la fenêtre
  if (cadre && ouverture > 0.01) dessinerFenetre(cadre, facile(ouverture));

  if (afficherAides) dessinerAides();
  dessinerHUD(mainsVisibles, ls.length);
}

function facile(t) { return 1 - Math.pow(1 - constrain(t, 0, 1), 3); }

function mousePressed() {
  if (etat === 'attente') { demarrer(); return; }
  souris = { x: mouseX, y: mouseY };
}

function mouseReleased() { souris = null; }

function keyPressed() {
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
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
  text('(sans caméra, la souris fonctionne: clic-glisser = cadre)', width / 2, height / 2 + 38);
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

function dessinerFenetre(pts, t) {
  // la fenêtre s'ouvre depuis son centre
  const centre = pts.reduce((a, p) => ({ x: a.x + p.x / 4, y: a.y + p.y / 4 }), { x: 0, y: 0 });
  const q = pts.map(p => ({ x: centre.x + (p.x - centre.x) * t, y: centre.y + (p.y - centre.y) * t }));

  const ctx = drawingContext;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(q[0].x, q[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(q[i].x, q[i].y);
  ctx.closePath();
  ctx.clip();
  dessinerMedia();
  ctx.restore();

  // contour fin et repères de coins, comme un viseur
  noFill();
  stroke(255, 220 * t);
  strokeWeight(1.5);
  beginShape();
  q.forEach(p => vertex(p.x, p.y));
  endShape(CLOSE);
  strokeWeight(3);
  for (let i = 0; i < 4; i++) {
    const p = q[i], suiv = q[(i + 1) % 4], prec = q[(i + 3) % 4];
    const a = norme(sous(suiv, p)), b = norme(sous(prec, p));
    const l = 18;
    line(p.x, p.y, p.x + a.x * l, p.y + a.y * l);
    line(p.x, p.y, p.x + b.x * l, p.y + b.y * l);
  }
}

function cadreSouris() {
  const a = souris, b = { x: mouseX, y: mouseY };
  if (Math.abs(b.x - a.x) < REGLAGES.tailleMin || Math.abs(b.y - a.y) < REGLAGES.tailleMin) return null;
  return [a, { x: b.x, y: a.y }, b, { x: a.x, y: b.y }];
}

// ---------- caméra et détection ----------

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
}

// Un L = pouce et index tendus à peu près à angle droit, les autres doigts repliés.
function analyserMain(lms, vw, vh) {
  const d = (a, b) => Math.hypot((a.x - b.x) * vw, (a.y - b.y) * vh);
  const poignet = lms[0];
  const paume = d(lms[0], lms[9]);
  const indexTendu = d(lms[8], poignet) > d(lms[6], poignet) * 1.15;
  const pouceTendu = d(lms[4], lms[5]) > paume * 0.55;
  const autresReplies = [[12, 10], [16, 14], [20, 18]].every(([bout, art]) => d(lms[bout], poignet) < d(lms[art], poignet) * 1.15);

  const p = k => versCanevas(lms[k]);
  const coin = milieu(p(2), p(5));              // la toile entre le pouce et l'index
  const dirIndex = norme(sous(p(8), p(5)));
  const dirPouce = norme(sous(p(4), p(2)));
  const angle = Math.acos(constrain(scal(dirIndex, dirPouce), -1, 1)) * 180 / Math.PI;
  const angleOk = angle >= REGLAGES.angleLMin && angle <= REGLAGES.angleLMax;

  return {
    coin, dirIndex, dirPouce, angle,
    boutIndex: p(8), boutPouce: p(4),
    valide: indexTendu && pouceTendu && angleOk && (!REGLAGES.doigtsReplies || autresReplies)
  };
}

// ---------- aides à l'écran ----------

function dessinerAides() {
  noFill();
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
}

function dessinerHUD(mainsVisibles, nbL) {
  noStroke();
  fill(255, 110);
  textAlign(LEFT, TOP);
  textSize(13);
  let msg = 'Forme un cadre: un L (pouce + index) avec chaque main, aux coins opposés';
  if (!mainsVisibles) msg = 'Aucune main vue, mode souris (clic-glisser = cadre)';
  else if (nbL === 1) msg = 'Un seul L reconnu, fais le deuxième avec l\'autre main';
  if (window.erreurDetecteur) msg = 'Détecteur: ' + window.erreurDetecteur;
  else if (!window.detecteurMains) msg = 'Chargement du détecteur de mains...';
  text(msg, 16, 14);
  text('a: aides   v: caméra   f: plein écran', 16, 34);
}
