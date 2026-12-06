// Harpe de la main, prototype interactif v0
// Intention: dessiner une corde dans l'air avec un pincement, l'entendre vibrer en la touchant.
// Mécanisme:
//   pincement (pouce + index sous un seuil)  -> trace une ligne
//   relâchement                              -> la ligne se tend en corde, une note lui est attribuée
//   bout d'un doigt qui traverse une corde   -> la corde est pincée (son + vibration)
// Sans caméra (ou sans mains visibles), la souris joue le rôle de la main: clic = pincement.

const REGLAGES = {
  pincementOn: 0.30,       // ratio distance pouce-index / taille de la paume: sous ce seuil, on pince
  pincementOff: 0.45,      // au-dessus de ce seuil, on relâche (écart = évite le scintillement)
  longueurMin: 90,         // px: sous cette longueur, le trait est ignoré
  maxCordes: 12,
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
  else delete mains.souris;

  for (const cle of Object.keys(mains)) majMain(mains[cle], maintenant);

  for (const c of cordes) dessinerCorde(c, maintenant);
  for (const cle of Object.keys(mains)) dessinerMain(mains[cle]);
  dessinerHUD(mainsVisibles);
}

function mousePressed() {
  if (etat === 'attente') demarrer();
}

function keyPressed() {
  if (key === 'c' || key === 'C') cordes = [];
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
  text('Harpe de la main', width / 2, height / 2 - 30);
  textSize(15);
  fill(160);
  text('Clique pour activer le son et la caméra', width / 2, height / 2 + 14);
  text('(sans caméra, la souris fonctionne: clic = pincement)', width / 2, height / 2 + 38);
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
    mettreAJourMain(cle, pointeur, bouts, ratio);
  });

  if (vus.size) derniereMainVue = millis();
  // une main disparue relâche son trait puis est retirée
  for (const cle of Object.keys(mains)) {
    if (cle !== 'souris' && !vus.has(cle)) {
      terminerTrace(mains[cle]);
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

function mettreAJourMain(cle, pointeur, bouts, ratio) {
  const h = mains[cle] || (mains[cle] = { cle, pince: false, trace: [], bouts: [], precBouts: [], pointeur: null, ratio: 1 });
  h.precBouts = h.bouts.length ? h.bouts : bouts;
  h.bouts = bouts.map((b, i) => lisser(h.precBouts[i], b));
  h.pointeur = lisser(h.pointeur, pointeur);
  h.ratio = ratio;
  if (!h.souris) {
    if (!h.pince && ratio < REGLAGES.pincementOn) h.pince = true;
    else if (h.pince && ratio > REGLAGES.pincementOff) h.pince = false;
  }
  return h;
}

function majMain(h, maintenant) {
  // début, suite, fin du tracé
  if (h.pince && !h.pincePrec) h.trace = [{ x: h.pointeur.x, y: h.pointeur.y }];
  if (h.pince) {
    const dernier = h.trace[h.trace.length - 1];
    if (!dernier || dist(dernier.x, dernier.y, h.pointeur.x, h.pointeur.y) > 4) h.trace.push({ x: h.pointeur.x, y: h.pointeur.y });
  }
  if (!h.pince && h.pincePrec) terminerTrace(h);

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
  h.pincePrec = h.pince;
}

function terminerTrace(h) {
  if (h.trace.length > 2) {
    const a = h.trace[0], b = h.trace[h.trace.length - 1];
    if (dist(a.x, a.y, b.x, b.y) >= REGLAGES.longueurMin) creerCorde(h.trace);
  }
  h.trace = [];
  h.pince = false;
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
    return { x: x + (nx / nl) * v, y: y + (ny / nl) * v };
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

function dessinerMain(h) {
  // trait en cours
  if (h.pince && h.trace.length > 1) {
    noFill();
    stroke(255, 200);
    strokeWeight(2);
    tracerPolyligne(h.trace);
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
  let msg = mainsVisibles ? 'Pince pouce + index pour tracer, balaie avec les doigts pour jouer'
                          : 'Aucune main vue, mode souris (clic = pincement)';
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
