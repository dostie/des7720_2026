// exp-05, Store
// Intention: un store vénitien plein écran. Balayer (doigts, bras, souris) fait pivoter les lattes,
// qui s'ouvrent ou se referment sur une image ou un clip. Après quelques balayages, le contenu change.
// Le rythme est calibré: court au début (surprise), plus long ensuite (anticipation, friction).
// Mécanisme:
//   chaque latte a un angle `a` entre -1 et 1 (±1 = fermée sur l'une de ses deux faces, 0 = de profil, donc ouverte)
//   un ressort tire l'angle vers sa cible (léger dépassement, comme un vrai store)
//   un geste lent (doigt) bascule les lattes une à une, au passage; un geste rapide (bras) en bascule toute une zone, en vague
//   les balayages sont comptés; le contenu derrière change seulement quand le store est refermé

// Version affichée dans l'aide (touche a). À mettre à jour à chaque changement, avec les mêmes numéros que le README et le journal.
// Le build (date et heure) se lit tout seul: c'est la date de modification de sketch.js.
const VERSION = {
  numero: 'v0',
  modifs: [
    'lattes à ressort, fermées au départ avec une fente de lumière et le titre STORE',
    'souris: doigt (lent, lattes une à une) et bras (rapide, zone en vague)',
    'rythme: le contenu change après un nombre de balayages qui grandit'
  ]
};

const REGLAGES = {
  manifeste: 'medias.json',  // liste des images et clips (voir README)
  hauteurLatte: 64,          // px: hauteur cible d'une latte (leur nombre s'ajuste pour remplir l'écran)
  plafond: 0.965,            // part de la latte visible quand elle est fermée: le reste laisse filtrer une fente de lumière
  raideur: 60,               // ressort: plus grand = plus vif
  amortissement: 9,          // ressort: plus petit = plus de rebond

  // geste à la souris
  vitesseBras: 1.5,          // en hauteurs d'écran par seconde: au-delà, le geste est un balayage de bras
  longueurBras: 0.28,        // en largeurs d'écran: trajet rapide nécessaire pour déclencher un balayage de bras
  bandeBras: 0.34,           // en hauteurs d'écran: demi-hauteur de la zone touchée par un bras
  vagueMs: 90,               // ms de décalage par 100 px de distance, pour que la vague parte du bras
  verrouMs: 380,             // ms pendant lesquelles une latte touchée ne rebascule pas
  reposTrait: 350,           // ms sans mouvement: le balayage est terminé
  lattesMinBalayage: 3,      // un balayage au doigt doit faire basculer au moins ce nombre de lattes

  // rythme: nombre de balayages avant de changer de contenu
  rythme: { debut: 2, fin: 7, montee: 8, alea: 1 }, // de `debut` à `fin` en `montee` contenus, plus ou moins `alea`
  fermetureAuto: 2600,       // ms: si le contenu doit changer mais que le store reste ouvert, il se referme tout seul
  fondu: 450,                // ms: fondu d'un contenu à l'autre
  lumiere: ['#fff6e2', '#ffd9a0', '#ffb978'] // la lumière qui filtre avant le premier balayage
};

// ---------- logique pure (sans p5) ----------
const borne = (v, a, b) => Math.max(a, Math.min(b, v));

// 0 = fermée, 1 = de profil (ouverte)
function ouverture(a) { return 1 - Math.abs(Math.sin(borne(a, -1, 1) * Math.PI / 2)); }

// Nombre de balayages avant le contenu numéro n: court d'abord, plus long ensuite.
function balayagesRequis(n, r, aleatoire) {
  const t = borne(n / r.montee, 0, 1);
  const base = Math.round(r.debut + (r.fin - r.debut) * t);
  const alea = Math.round((aleatoire() * 2 - 1) * r.alea);
  return Math.max(2, base + alea);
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
let px = null, py = null;    // position précédente du pointeur
let trait = { actif: false, dernier: 0, toggles: 0, bras: false, rapide: 0, verrouBras: 0 };
let afficherAides = false;
let balayages = 0;           // total, pour l'aide

// ---------- p5 ----------
function setup() {
  createCanvas(windowWidth, windowHeight);
  pixelDensity(1);
  textFont('Helvetica Neue, Helvetica, Arial, sans-serif');
  reconstruire();
  chargerManifeste();
  requis = balayagesRequis(0, REGLAGES.rythme, Math.random);
  lireBuild();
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
      dedans: false, verrou: 0, attente: null
    });
  }
  dessinerTitre();
}

function draw() {
  const maintenant = millis();
  const dt = Math.min(deltaTime, 50) / 1000;

  traiterPointeur(maintenant);
  finDeTrait(maintenant);
  mettreAJourLattes(maintenant, dt);
  gererChangement(maintenant);

  if (titreVu) titreAlpha = Math.max(0, titreAlpha - dt / 0.5);

  const ctx = drawingContext;
  dessinerFond(ctx, maintenant);
  dessinerLattes(ctx);
  if (afficherAides) dessinerAides();
  else if (!titreVu) dessinerIndice();
}

function mouseMoved() { souris = true; }
function mouseDragged() { souris = true; }
function touchMoved() { souris = true; return false; }

function keyPressed() {
  if (key === 'a' || key === 'A') afficherAides = !afficherAides;
  if (key === 'f' || key === 'F') fullscreen(!fullscreen());
  if (key === 'n' || key === 'N') { pendantChangement = true; fermerTout(millis()); } // passer au contenu suivant
  if (key === 'r' || key === 'R') recommencer();
}

function recommencer() {
  contenu = null; precedent = null; indexContenu = 0; compte = 0; balayages = 0;
  pendantChangement = false; titreVu = false; titreAlpha = 1;
  requis = balayagesRequis(0, REGLAGES.rythme, Math.random);
  const t = millis();
  for (const l of lattes) { l.cible = 1; l.attente = { t, cible: 1 }; }
  medias.forEach(m => { if (m.type === 'video') m.el.pause(); });
}

// ---------- gestes ----------

function traiterPointeur(maintenant) {
  if (!souris) return;
  if (px === null) { px = mouseX; py = mouseY; return; }
  const dx = mouseX - px, dy = mouseY - py;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.5) return;
  const vitesse = dist / (Math.max(deltaTime, 1) / 1000);

  if (!trait.actif) trait = { actif: true, dernier: maintenant, toggles: 0, bras: false, rapide: 0, verrouBras: trait.verrouBras };
  trait.dernier = maintenant;

  if (vitesse > REGLAGES.vitesseBras * height) {
    // bras: un grand mouvement rapide fait basculer toute une zone
    trait.rapide += dist;
    if (trait.rapide > REGLAGES.longueurBras * width && maintenant > trait.verrouBras) {
      gesteBras(mouseY, dx >= 0 ? 1 : -1, maintenant);
      trait.rapide = 0;
      trait.bras = true;
      trait.verrouBras = maintenant + 450;
      premierGeste(maintenant);
      dernierGeste = maintenant;
    }
  } else {
    // doigt: chaque latte croisée bascule, l'une après l'autre
    trait.rapide = 0;
    const haut = Math.min(py, mouseY), bas = Math.max(py, mouseY);
    for (const l of lattes) {
      const croise = bas >= l.y0 && haut <= l.y0 + l.h;
      if (croise && !l.dedans) {
        if (basculer(l, dy >= 0 ? 1 : -1, maintenant)) {
          trait.toggles++;
          premierGeste(maintenant);
          dernierGeste = maintenant;
        }
      }
      l.dedans = mouseY >= l.y0 && mouseY < l.y0 + l.h;
    }
  }
  px = mouseX; py = mouseY;
}

// Fait basculer une latte: fermée -> ouverte, ouverte -> fermée sur la face qui regarde dans le sens du geste.
function basculer(l, sens, maintenant) {
  if (maintenant < l.verrou) return false;
  l.verrou = maintenant + REGLAGES.verrouMs;
  l.cible = Math.abs(l.cible) >= 0.5 ? 0 : sens;
  l.attente = null;
  return true;
}

// Un bras fait basculer les lattes de sa zone vers le même état, en vague à partir de sa hauteur.
function gesteBras(y, sens, maintenant) {
  const demi = REGLAGES.bandeBras * height;
  const zone = lattes.filter(l => Math.abs(l.y0 + l.h / 2 - y) <= demi);
  if (!zone.length) return;
  const ouvertes = zone.filter(l => Math.abs(l.cible) < 0.5).length;
  const ouvrir = ouvertes < zone.length / 2;
  for (const l of zone) {
    const retard = Math.abs(l.y0 + l.h / 2 - y) * REGLAGES.vagueMs / 100;
    l.attente = { t: maintenant + retard, cible: ouvrir ? 0 : sens };
    l.verrou = maintenant + REGLAGES.verrouMs;
  }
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

// ---------- lattes ----------

function mettreAJourLattes(maintenant, dt) {
  for (const l of lattes) {
    if (l.attente && maintenant >= l.attente.t) { l.cible = l.attente.cible; l.attente = null; }
    const acc = REGLAGES.raideur * (l.cible - l.a) - REGLAGES.amortissement * l.v;
    l.v += acc * dt;
    l.a = borne(l.a + l.v * dt, -1.25, 1.25);
  }
}

function fermerTout(maintenant) {
  lattes.forEach((l, i) => {
    l.attente = { t: maintenant + i * 35, cible: Math.random() < 0.5 ? 1 : -1 };
    l.verrou = maintenant + REGLAGES.verrouMs;
  });
}

function toutFerme() {
  return lattes.every(l => ouverture(l.a) < 0.1 && Math.abs(l.cible) >= 0.5 && !l.attente);
}

// Le contenu change seulement quand le store est refermé: la personne ne voit pas la coupure.
function gererChangement(maintenant) {
  if (!pendantChangement) return;
  if (toutFerme()) {
    nouveauContenu(maintenant);
    compte = 0;
    requis = balayagesRequis(indexContenu, REGLAGES.rythme, Math.random);
    pendantChangement = false;
  } else if (maintenant - dernierGeste > REGLAGES.fermetureAuto && trait.actif === false && !lattes.some(l => l.attente)) {
    fermerTout(maintenant);
  }
}

// ---------- contenus ----------

function prochainMedia() {
  const prets = medias.map((m, i) => (m.pret ? i : -1)).filter(i => i >= 0);
  if (!prets.length) return null;
  if (rang >= ordre.length || ordre.some(i => !medias[i] || !medias[i].pret)) {
    ordre = melanger(prets.length, -1, Math.random).map(k => prets[k]);
    if (ordre.length > 1 && ordre[0] === dernierMedia) [ordre[0], ordre[1]] = [ordre[1], ordre[0]];
    rang = 0;
  }
  const i = ordre[rang++];
  dernierMedia = i;
  return medias[i];
}

function nouveauContenu(maintenant) {
  const m = prochainMedia();
  precedent = contenu;
  contenu = m ? { media: m, entree: maintenant } : null;
  indexContenu++;
  if (m && m.type === 'video') { m.el.currentTime = 0; m.el.play().catch(() => {}); }
  setTimeout(() => {
    if (precedent && precedent.media.type === 'video' && (!contenu || contenu.media !== precedent.media)) precedent.media.el.pause();
    precedent = null;
  }, REGLAGES.fondu + 100);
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

function dessinerMediaCouvrant(ctx, m, alpha) {
  const el = m.el;
  const iw = m.type === 'video' ? el.videoWidth : el.naturalWidth;
  const ih = m.type === 'video' ? el.videoHeight : el.naturalHeight;
  if (!iw || !ih) return;
  const echelle = Math.max(width / iw, height / ih);
  const sw = width / echelle, sh = height / echelle;
  ctx.globalAlpha = alpha;
  ctx.drawImage(el, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, width, height);
  ctx.globalAlpha = 1;
}

function dessinerFond(ctx, maintenant) {
  // la lumière derrière le store: c'est elle qui filtre entre les lattes au départ
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, REGLAGES.lumiere[0]);
  g.addColorStop(0.55, REGLAGES.lumiere[1]);
  g.addColorStop(1, REGLAGES.lumiere[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  if (precedent && precedent.media.pret) dessinerMediaCouvrant(ctx, precedent.media, 1);
  if (contenu && contenu.media.pret) {
    const t = borne((maintenant - contenu.entree) / REGLAGES.fondu, 0, 1);
    dessinerMediaCouvrant(ctx, contenu.media, t);
  }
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

function dessinerIndice() {
  noStroke();
  fill(255, 70);
  textAlign(RIGHT, BOTTOM);
  textSize(12);
  text('a: aides', width - 16, height - 14);
}

function dessinerAides() {
  noStroke();
  fill(255, 120);
  textAlign(LEFT, TOP);
  textSize(13);
  const ouvertes = lattes.filter(l => Math.abs(l.cible) < 0.5).length;
  text('a: aides   f: plein écran   n: contenu suivant   r: recommencer', 16, 14);
  text('Souris: lente = doigt (lattes une à une), rapide = bras (zone en vague)', 16, 34);
  text('Lattes ouvertes ' + ouvertes + '/' + lattes.length + '   balayages ' + balayages + '   contenu ' + indexContenu
    + '   prochain changement après ' + requis + ' balayages (' + compte + ' faits)', 16, 54);
  text('Médias chargés: ' + medias.filter(m => m.pret).length + '/' + medias.length, 16, 74);
  textAlign(LEFT, BOTTOM);
  textSize(12);
  const lignes = ['Store ' + VERSION.numero + (buildInfo ? '   build ' + buildInfo : '')].concat(VERSION.modifs.map(m => '+ ' + m));
  lignes.forEach((l, i) => {
    fill(255, i === 0 ? 170 : 110);
    text(l, 16, height - 14 - (lignes.length - 1 - i) * 18);
  });
}

// Pour tester la logique sans navigateur (node).
if (typeof module !== 'undefined') module.exports = { ouverture, balayagesRequis, melanger, borne };
