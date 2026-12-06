// Harpe, prototype interactif v1
// Intention: tendre une corde dans l'air entre deux pincements, puis la jouer.
// Mécanisme:
//   deux mains qui pincent (pouce + index)   -> une corde se tend entre les deux pincements
//   relâchement d'un des deux pincements     -> la corde est fixée, une note lui est attribuée
//   bout d'un doigt qui traverse une corde   -> la corde est pincée (son + vibration)
//   pincement d'une main sur une corde       -> on la tire, elle vibre au relâchement
//   main ouverte qui balaie tout l'écran     -> toutes les cordes s'effacent, on recommence
// Sans caméra (ou sans mains visibles), la souris joue le rôle de la main: clic-glisser = tendre une corde.

const REGLAGES = {
  pincementOn: 0.30,       // ratio distance pouce-index / taille de la paume: sous ce seuil, on pince
  pincementOff: 0.45,      // au-dessus de ce seuil, on relâche (écart = évite le scintillement)
  longueurMin: 90,         // px: sous cette longueur, le trait est ignoré
  maxCordes: 64,           // au-delà, la plus ancienne corde est retirée
  distanceSaisie: 40,      // px: un pincement à cette distance d'une corde la saisit
  balayageLargeur: 0.55,   // part de la largeur de l'écran à franchir pour effacer
  balayageDuree: 600,      // ms: le balayage doit être fait dans ce temps
  balayageDelai: 1500,     // ms minimum entre deux effacements
  effacementDuree: 550,    // ms: durée de l'animation d'effacement
  tensionMin: 150,         // ms: deux pincements plus courts que ça ne créent pas de corde (évite les faux départs)
  boutsDoigts: [8, 12, 16, 20], // index, majeur, annulaire, auriculaire
  gamme: [0, 2, 4, 7, 9],  // pentatonique majeure: tout sonne bien ensemble
  noteBase: 48,            // do3 en MIDI
  nbOctaves: 3,
  delaiApresCreation: 350, // ms avant qu'une nouvelle corde puisse être pincée
  delaiEntrePincages: 120, // ms minimum entre deux pincements de la même corde
  lissage: 0.55,           // 0 = très lissé, 1 = brut
  sons: []                 // plus tard: ['assets/sons/stem1.mp3', ...] au lieu du synthé
};

let etat = 'attente';      // 'attente' (clic requis) -> 'actif'
let video = null;
let dernierTempsVideo = -1;
let derniereMainVue = -9999;
let mains = {};            // clé: 'Left' | 'Right' | 'souris'
let cordes = [];
let afficherCamera = true;
let effacement = null;     // effacement en cours: { depuis, sens }
let dernierBalayage = -9999;
let tension = null;        // corde en cours de tension entre deux pincements: { a, b, depuis }

// ---------- p5 ----------

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('Helvetica Neue, Helvetica, Arial, sans-serif');
}

function draw() {
  background(17);

  if (etat === 'attente') {
    ecranAccueil();
    return;
  }

  dessinerCamera();
  detecterMains();
  const maintenant = millis();
  const mainsVisibles = maintenant - derniereMainVue < 800;
  if (!mainsVisibles) majSouris();
  else if (mains.souris) { relacherSaisie(mains.souris); delete mains.souris; }

  if (!effacement) for (const cle of Object.keys(mains)) detecterBalayage(mains[cle], maintenant);
  gererPincements(maintenant);
  for (const cle of Object.keys(mains)) majMain(mains[cle], maintenant);
  for (const cle of Object.keys(mains)) mains[cle].pincePrec = mains[cle].pince;

  if (effacement) {
    const t = constrain((maintenant - effacement.depuis) / REGLAGES.effacementDuree, 0, 1);
    if (t >= 1) { cordes = []; effacement = null; }
    else {
      // les cordes glissent dans le sens du balayage en s'estompant
      const facile = 1 - Math.pow(1 - t, 3);
      push();
      translate(effacement.sens * facile * width * 0.2, 0);
      drawingContext.globalAlpha = 1 - t;
      for (const c of cordes) dessinerCorde(c, maintenant);
      drawingContext.globalAlpha = 1;
      pop();
    }
  } else {
    for (const c of cordes) dessinerCorde(c, maintenant);
  }
  dessinerTension();
  for (const cle of Object.keys(mains)) dessinerMain(mains[cle]);
  dessinerHUD(mainsVisibles);
}

function mousePressed() {
  if (etat === 'attente') demarrer();
}

function keyPressed() {
  if (key === 'c' || key === 'C') { cordes = []; effacement = null; }
  if (key === 'v' || key === 'V') afficherCamera = !afficherCamera;
  if (keyCode === BACKSPACE) cordes.pop();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ---------- démarrage (le clic débloque l'audio et la caméra) ----------

function demarrer() {
  userStartAudio();
  video = createCapture({ video: { facingMode: 'user', width: 640, height: 480 }, audio: false });
  video.hide();
  etat = 'actif';
}

function ecranAccueil() {
  fill(240);
  noStroke();
  textAlign(CENTER, CENTER);
  textSize(28);
  text('Harpe', width / 2, height / 2 - 30);
  textSize(15);
  fill(160);
  text('Clique pour activer le son et la caméra', width / 2, height / 2 + 14);
  text('(sans caméra, la souris fonctionne: clic-glisser = tendre une corde)', width / 2, height / 2 + 38);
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
  if (!afficherCamera || v.readyState < 2) return;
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
  const vus = new Set();
  const vw = v.videoWidth, vh = v.videoHeight;

  res.landmarks.forEach((lms, i) => {
    const cle = res.handedness[i][0].categoryName;
    if (vus.has(cle)) return;
    vus.add(cle);

    // ratio de pincement, calculé en pixels vidéo pour ne pas déformer les distances
    const d = (a, b) => Math.hypot((a.x - b.x) * vw, (a.y - b.y) * vh);
    const paume = d(lms[0], lms[9]);
    const ratio = d(lms[4], lms[8]) / paume;

    const pointeur = versCanevas({ x: (lms[4].x + lms[8].x) / 2, y: (lms[4].y + lms[8].y) / 2 });
    const bouts = REGLAGES.boutsDoigts.map(k => versCanevas(lms[k]));
    // main ouverte: les quatre bouts de doigts sont plus loin du poignet que leur articulation du milieu
    const ouverte = [[8, 6], [12, 10], [16, 14], [20, 18]].every(([bout, art]) => d(lms[bout], lms[0]) > d(lms[art], lms[0]) * 1.15);
    const centrePaume = versCanevas({ x: (lms[0].x + lms[9].x) / 2, y: (lms[0].y + lms[9].y) / 2 });
    mettreAJourMain(cle, pointeur, bouts, ratio, { paume: centrePaume, ouverte });
  });

  if (vus.size) derniereMainVue = millis();
  // une main disparue relâche son trait puis est retirée
  for (const cle of Object.keys(mains)) {
    if (cle !== 'souris' && !vus.has(cle)) {
      terminerTrace(mains[cle]);
      relacherSaisie(mains[cle]);
      delete mains[cle];
    }
  }
}

// ---------- souris (repli et outil de dev) ----------

function majSouris() {
  const p = { x: mouseX, y: mouseY };
  const h = mettreAJourMain('souris', p, [p], mouseIsPressed ? 0 : 1);
  h.pince = mouseIsPressed;
  h.souris = true;
}

// ---------- état d'une main ----------

function lisser(prec, nouveau) {
  if (!prec) return { x: nouveau.x, y: nouveau.y };
  const a = REGLAGES.lissage;
  return { x: prec.x + (nouveau.x - prec.x) * a, y: prec.y + (nouveau.y - prec.y) * a };
}

function mettreAJourMain(cle, pointeur, bouts, ratio, info) {
  const h = mains[cle] || (mains[cle] = { cle, pince: false, trace: [], bouts: [], precBouts: [], pointeur: null, ratio: 1 });
  h.precBouts = h.bouts.length ? h.bouts : bouts;
  h.bouts = bouts.map((b, i) => lisser(h.precBouts[i], b));
  h.pointeur = lisser(h.pointeur, pointeur);
  h.ratio = ratio;
  h.paume = info ? info.paume : null;
  h.ouverte = info ? info.ouverte : false;
  if (!h.souris) {
    if (!h.pince && ratio < REGLAGES.pincementOn) h.pince = true;
    else if (h.pince && ratio > REGLAGES.pincementOff) h.pince = false;
  }
  return h;
}

function majMain(h, maintenant) {
  // à la souris seulement: clic-glisser = une corde entre le point de départ et le point d'arrivée
  // (avec les mains, la corde se tend entre deux pincements, voir gererPincements)
  if (h.souris && !h.saisie) {
    if (h.pince && !h.pincePrec) h.trace = [{ x: h.pointeur.x, y: h.pointeur.y }];
    if (h.pince && h.trace.length) {
      const dernier = h.trace[h.trace.length - 1];
      if (dist(dernier.x, dernier.y, h.pointeur.x, h.pointeur.y) > 4) h.trace.push({ x: h.pointeur.x, y: h.pointeur.y });
    }
    if (!h.pince && h.pincePrec) terminerTrace(h);
  }

  // pincer les cordes avec les bouts de doigts (jamais pendant un pincement)
  if (!h.pince) {
    h.bouts.forEach((b, i) => {
      const p = h.precBouts[i];
      for (const c of cordes) {
        if (maintenant - c.creeA < REGLAGES.delaiApresCreation) continue;
        if (maintenant - c.dernierPincage < REGLAGES.delaiEntrePincages) continue;
        if (segmentsSeCroisent(p, b, c.a, c.b)) {
          const vitesse = dist(p.x, p.y, b.x, b.y);
          pincer(c, constrain(map(vitesse, 2, 60, 0.3, 1), 0.3, 1));
        }
      }
    });
  }

  // mémoriser l'état pour la prochaine image (draw tourne plus vite que la caméra)
  h.precBouts = h.bouts.map(b => ({ x: b.x, y: b.y }));
}

function terminerTrace(h) {
  if (h.trace.length >= 2) {
    const a = h.trace[0], b = h.trace[h.trace.length - 1];
    if (dist(a.x, a.y, b.x, b.y) >= REGLAGES.longueurMin) creerCorde([a, b]);
  }
  h.trace = [];
  h.pince = false;
}

// ---------- balayage: une main ouverte qui traverse l'écran efface toutes les cordes ----------

function detecterBalayage(h, maintenant) {
  if (!h.paume || h.souris) return;
  const hist = h.histPaume || (h.histPaume = []);
  hist.push({ x: h.paume.x, y: h.paume.y, t: maintenant, ouverte: h.ouverte && !h.pince });
  while (hist.length && maintenant - hist[0].t > REGLAGES.balayageDuree) hist.shift();
  if (!cordes.length || maintenant - dernierBalayage < REGLAGES.balayageDelai || hist.length < 5) return;
  if (hist.filter(p => p.ouverte).length < hist.length * 0.8) return;
  const dx = hist[hist.length - 1].x - hist[0].x;
  const ys = hist.map(p => p.y);
  const dy = Math.max(...ys) - Math.min(...ys);
  // large, horizontal, assez rapide (toute la distance dans balayageDuree)
  if (Math.abs(dx) >= width * REGLAGES.balayageLargeur && dy < Math.abs(dx) * 0.6) {
    h.histPaume = [];
    effacer(Math.sign(dx));
  }
}

function effacer(sens) {
  dernierBalayage = millis();
  tension = null;
  for (const h of Object.values(mains)) {
    if (h.saisie) { h.saisie.tire = null; h.saisie = null; }
  }
  effacement = { depuis: millis(), sens };
}

// ---------- pincements: tendre une corde à deux mains, tirer une corde à une main ----------

function projectionSurCorde(c, p) {
  const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
  const l2 = dx * dx + dy * dy || 1;
  const u = constrain(((p.x - c.a.x) * dx + (p.y - c.a.y) * dy) / l2, 0, 1);
  return { u, x: c.a.x + dx * u, y: c.a.y + dy * u };
}

function cordeProche(p) {
  let meilleure = null, dmin = REGLAGES.distanceSaisie;
  for (const c of cordes) {
    const q = projectionSurCorde(c, p);
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < dmin) { dmin = d; meilleure = c; }
  }
  return meilleure;
}

function gererPincements(maintenant) {
  const toutes = Object.values(mains);
  const reelles = toutes.filter(h => !h.souris);

  // 1. un pincement d'une seule main, près d'une corde, la saisit; au relâchement elle vibre
  for (const h of toutes) {
    if (h.pince && !h.pincePrec && !h.saisie) {
      const autrePince = toutes.some(o => o !== h && o.pince);
      const c = autrePince ? null : cordeProche(h.pointeur);
      if (c) {
        h.saisie = c;
        c.tire = h.pointeur;
      }
    }
    if (h.saisie && !h.pince) relacherSaisie(h);
  }

  // 2. deux mains qui pincent: une corde se tend entre les deux pincements
  const libres = reelles.filter(h => h.pince && !h.saisie).sort((m, n) => m.pointeur.x - n.pointeur.x);
  if (libres.length === 2) {
    const a = { x: libres[0].pointeur.x, y: libres[0].pointeur.y };
    const b = { x: libres[1].pointeur.x, y: libres[1].pointeur.y };
    tension = { a, b, depuis: tension ? tension.depuis : maintenant };
  } else if (tension) {
    // un des deux pincements est relâché: la corde est fixée là où elle était tendue
    const { a, b, depuis } = tension;
    if (maintenant - depuis >= REGLAGES.tensionMin && dist(a.x, a.y, b.x, b.y) >= REGLAGES.longueurMin) creerCorde([a, b]);
    tension = null;
  }
}

function relacherSaisie(h) {
  const c = h.saisie;
  if (!c) return;
  const q = projectionSurCorde(c, h.pointeur);
  const ecart = dist(h.pointeur.x, h.pointeur.y, q.x, q.y);
  c.tire = null;
  pincer(c, constrain(map(ecart, 5, 120, 0.3, 1), 0.3, 1));
  h.saisie = null;
}

// ---------- cordes ----------

function reechantillonner(pts, n) {
  // n points répartis à égale distance le long du tracé
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
  const sortie = [];
  let cible = 0, parcouru = 0, i = 1;
  for (let k = 0; k < n; k++) {
    cible = (total * k) / (n - 1);
    while (i < pts.length - 1 && parcouru + dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) < cible) {
      parcouru += dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y);
      i++;
    }
    const seg = dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y) || 1;
    const t = constrain((cible - parcouru) / seg, 0, 1);
    sortie.push({ x: lerp(pts[i - 1].x, pts[i].x, t), y: lerp(pts[i - 1].y, pts[i].y, t) });
  }
  return sortie;
}

function noteSelonLongueur(longueur) {
  // corde longue = grave, corde courte = aiguë
  const n = REGLAGES.gamme.length * REGLAGES.nbOctaves;
  const t = constrain(longueur / (min(width, height) * 0.95), 0, 1);
  const i = constrain(floor((1 - t) * n), 0, n - 1);
  return REGLAGES.noteBase + 12 * floor(i / REGLAGES.gamme.length) + REGLAGES.gamme[i % REGLAGES.gamme.length];
}

function creerCorde(trace) {
  if (effacement) return;
  const a = trace[0], b = trace[trace.length - 1];
  const midi = noteSelonLongueur(dist(a.x, a.y, b.x, b.y));
  const c = {
    a, b, midi,
    trace: reechantillonner(trace, 28),
    creeA: millis(),
    dernierPincage: -9999,
    vib: 0, vibDepuis: 0,
    teinte: ((midi - REGLAGES.noteBase) * 23) % 360,
    indexSon: cordes.length
  };
  cordes.push(c);
  if (cordes.length > REGLAGES.maxCordes) cordes.shift();
  pincer(c, 0.8);
}

function pincer(c, intensite) {
  c.dernierPincage = millis();
  c.vib = intensite;
  c.vibDepuis = millis();
  jouerNote(c, intensite);
}

function segmentsSeCroisent(p1, p2, p3, p4) {
  const o = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  return (o(p1, p2, p3) * o(p1, p2, p4) < 0) && (o(p3, p4, p1) * o(p3, p4, p2) < 0);
}

function dessinerCorde(c, maintenant) {
  const age = maintenant - c.creeA;
  const morph = 1 - Math.pow(1 - constrain(age / 450, 0, 1), 3); // la ligne dessinée se tend en corde
  const vibAmp = c.vib * Math.exp(-(maintenant - c.vibDepuis) / 450) * 26;
  const nx = -(c.b.y - c.a.y), ny = c.b.x - c.a.x;
  const nl = Math.hypot(nx, ny) || 1;
  const n = c.trace.length;

  const pts = c.trace.map((p, i) => {
    const t = i / (n - 1);
    const x = lerp(p.x, lerp(c.a.x, c.b.x, t), morph);
    const y = lerp(p.y, lerp(c.a.y, c.b.y, t), morph);
    const v = vibAmp * Math.sin(Math.PI * t) * Math.sin((maintenant - c.vibDepuis) * 0.06 + t * 2);
    let tx = 0, ty = 0;
    if (c.tire) {
      // corde tirée: elle suit le pincement, ancrée à ses deux bouts
      const q = projectionSurCorde(c, c.tire);
      const u = constrain(q.u, 0.1, 0.9);
      const poids = t < u ? t / u : (1 - t) / (1 - u);
      tx = (c.tire.x - q.x) * poids;
      ty = (c.tire.y - q.y) * poids;
    }
    return { x: x + (nx / nl) * v + tx, y: y + (ny / nl) * v + ty };
  });

  colorMode(HSB, 360, 100, 100, 100);
  noFill();
  stroke(c.teinte, 40, 100, 14);
  strokeWeight(10 + vibAmp * 0.3);
  tracerPolyligne(pts);
  stroke(c.teinte, 25, 100, 95);
  strokeWeight(2.5);
  tracerPolyligne(pts);
  noStroke();
  fill(c.teinte, 25, 100, 95);
  circle(c.a.x, c.a.y, 8);
  circle(c.b.x, c.b.y, 8);
  colorMode(RGB, 255);
}

function tracerPolyligne(pts) {
  beginShape();
  for (const p of pts) vertex(p.x, p.y);
  endShape();
}

// ---------- affichage des mains ----------

function dessinerTension() {
  if (!tension) return;
  const { a, b } = tension;
  noFill();
  stroke(255, 200);
  strokeWeight(2);
  line(a.x, a.y, b.x, b.y);
  noStroke();
  fill(255, 220);
  circle(a.x, a.y, 8);
  circle(b.x, b.y, 8);
}

function dessinerMain(h) {
  // trait en cours (souris seulement)
  if (h.pince && h.trace.length > 1) {
    noFill();
    stroke(255, 200);
    strokeWeight(2);
    line(h.trace[0].x, h.trace[0].y, h.pointeur.x, h.pointeur.y);
  }
  // bouts des doigts (seulement quand la main ne pince pas)
  noStroke();
  if (!h.pince) {
    fill(255, 120);
    for (const b of h.bouts) circle(b.x, b.y, 10);
  }
  // pointeur de pincement: l'anneau se referme quand on pince
  noFill();
  stroke(255, h.pince ? 255 : 110);
  strokeWeight(h.pince ? 3 : 1.5);
  const r = h.souris ? (h.pince ? 14 : 24) : map(constrain(h.ratio, 0.2, 1), 0.2, 1, 12, 40);
  circle(h.pointeur.x, h.pointeur.y, r);
}

function dessinerHUD(mainsVisibles) {
  noStroke();
  fill(255, 110);
  textAlign(LEFT, TOP);
  textSize(13);
  let msg = mainsVisibles ? 'Pince des deux mains pour tendre une corde, balaie avec les doigts ou pince une corde pour la jouer, balaie la main ouverte pour tout effacer'
                          : 'Aucune main vue, mode souris (clic-glisser = tendre une corde)';
  if (window.erreurDetecteur) msg = 'Détecteur: ' + window.erreurDetecteur;
  else if (!window.detecteurMains) msg = 'Chargement du détecteur de mains...';
  text(msg, 16, 14);
  text('c: effacer   Retour arrière: annuler   v: caméra', 16, 34);
}

// ---------- son: corde pincée (Karplus-Strong) ou échantillon ----------

const tampons = {};
let sortieMaitre = null;
let echantillons = null;

function sortie() {
  if (sortieMaitre) return sortieMaitre;
  const ctx = getAudioContext();
  const gain = ctx.createGain();
  gain.gain.value = 0.5;
  const comp = ctx.createDynamicsCompressor();
  gain.connect(comp);
  comp.connect(ctx.destination);
  sortieMaitre = gain;
  return gain;
}

function tamponCorde(midi) {
  if (tampons[midi]) return tampons[midi];
  const ctx = getAudioContext();
  const sr = ctx.sampleRate;
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  const N = Math.max(2, Math.round(sr / f));
  const tampon = ctx.createBuffer(1, Math.floor(sr * 3), sr);
  const out = tampon.getChannelData(0);
  const ligne = new Float32Array(N);
  for (let i = 0; i < N; i++) ligne[i] = Math.random() * 2 - 1;
  let k = 0;
  for (let i = 0; i < out.length; i++) {
    const a = ligne[k], b = ligne[(k + 1) % N];
    ligne[k] = 0.5 * (a + b) * 0.997;   // moyenne = filtre passe-bas, 0.997 = durée de la résonance
    out[i] = a;
    k = (k + 1) % N;
  }
  tampons[midi] = tampon;
  return tampon;
}

function jouerNote(c, intensite) {
  const ctx = getAudioContext();
  if (ctx.state !== 'running') ctx.resume();

  // option "chanson": chaque corde reçoit un échantillon de REGLAGES.sons
  if (REGLAGES.sons.length) {
    if (!echantillons) echantillons = REGLAGES.sons.map(chemin => loadSound(chemin));
    const s = echantillons[c.indexSon % echantillons.length];
    if (s && s.isLoaded()) { s.setVolume(intensite); s.play(); }
    return;
  }

  const src = ctx.createBufferSource();
  src.buffer = tamponCorde(c.midi);
  const g = ctx.createGain();
  g.gain.value = intensite;
  src.connect(g);
  g.connect(sortie());
  src.start();
}
