// Un petit personnage ASCII marche le long de l'axe de la timeline (vue horizontale).
// Il marche de profil, d'un pas tranquille, jusqu'à la colonne du projet final, où il allume des feux d'artifice.
// Un clic sur le personnage le fait courir jusqu'au début, puis il reprend sa marche. Rien ne bouge si le système demande moins de mouvement.
(function () {
  const CHAMPS = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const PX = 14, LH = PX * 1.6;                 // taille du texte et hauteur de ligne, comme la page
  const VITESSE = 62;                            // px par seconde
  const PIEDS = -3;                              // réglage fin des pieds sur la barre (px): positif = plus bas
  const ALLUME = 1.0, SPECTACLE = 7.5;           // durées en secondes

  // de profil, tourné vers la droite: la tête, un bras qui se balance, des jambes en foulée
  const MARCHE = [
    [' o ', '/| ', '/ \\'],
    [' o ', ' |>', ' /\\'],
    [' o ', ' |\\', '/ \\'],
    [' o ', '<| ', '/\\ ']
  ];
  // en course, pour revenir au début
  const COURSE = [[' o ', '<|>', '/ >'], [' o ', '<|>', '< \\']];
  const ACCROUPI = ['   ', ' o ', '/|>'];
  const FETE = [['\\o/', ' | ', '/ \\'], [' o ', '/|\\', '/ \\']];
  const MIROIR = { '/': '\\', '\\': '/', '<': '>', '>': '<', '(': ')', ')': '(' };
  const miroir = rows => rows.map(r => r.split('').reverse().map(c => MIROIR[c] || c).join(''));

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { window.marcheur = { demarrer() {}, vitesse: 1 }; return; }

  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:40';
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  function ajuster() {
    const d = devicePixelRatio || 1;
    cv.width = Math.round(innerWidth * d); cv.height = Math.round(innerHeight * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  ajuster(); addEventListener('resize', ajuster);

  let etat = null, raf = 0, dernier = 0, dernierScroll = 0;
  let conteneur = null, axe = null, cols = [], chemin = null, sonde = null;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // La page recalcule la timeline à chaque changement de vue ou d'ordre: on relit alors l'axe.
  function demarrer() {
    cancelAnimationFrame(raf); etat = null;
    conteneur = document.querySelector('.h'); axe = document.querySelector('.rang.axe');
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!conteneur || !axe) return;                      // vue verticale: pas de personnage
    cols = [...axe.querySelectorAll('.col')];
    // une sonde de taille nulle posée sur la ligne de base du texte de l'axe: ses pieds se posent exactement sur la barre, quelle que soit la police
    sonde = document.createElement('span');
    sonde.style.cssText = 'display:inline-block;width:0;height:0';
    if (cols[0]) cols[0].appendChild(sonde);
    if (cols.length < 2) return;
    // l'ordre des colonnes dit où sont le début et la remise: la remise est la date la plus récente
    const dates = [...document.querySelectorAll('.h .rang:not(.axe) .col .dim')].map(e => e.textContent);
    const asc = dates.length < 2 || dates[0] <= dates[dates.length - 1];
    chemin = { debut: asc ? 0 : cols.length - 1, fin: asc ? cols.length - 1 : 0 };
    recommencer();
  }

  function recommencer() {
    const sens = chemin.fin > chemin.debut ? 1 : -1;
    etat = { phase: 'marche', t: 0, d: 0, sens, fusees: [], parts: [], prochaine: 0, spec: 0 };
    dernier = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(boucle);
  }

  function boucle(maintenant) {
    const dt = Math.max(0, Math.min(0.05, (maintenant - dernier) / 1000)); dernier = maintenant; // jamais négatif (la première image peut précéder le départ)
    if (!document.body.contains(axe)) return;
    ctx.font = PX + 'px ' + CHAMPS; ctx.textBaseline = 'alphabetic';
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const st = getComputedStyle(document.documentElement);
    const cl = { fg: st.getPropertyValue('--fg').trim() || '#111', dim: st.getPropertyValue('--dim').trim() || '#888', ac: st.getPropertyValue('--ac').trim() || '#e8590c' };
    const r = conteneur.getBoundingClientRect(), a = axe.getBoundingClientRect(), cw = ctx.measureText('o').width;
    // la barre: le haut des tirets sur la ligne de base de l'axe; les pieds s'arrêtent juste dessus
    const base = sonde.getBoundingClientRect().bottom;
    const barre = base - ctx.measureText('-').actualBoundingBoxAscent;
    const pieds = barre - ctx.measureText('/').actualBoundingBoxDescent + PIEDS;   // ligne de base de la rangée des jambes
    // positions dans le contenu de l'axe (indépendantes du défilement): le "o" de chaque colonne
    const cx = i => cols[i].getBoundingClientRect().left - a.left + cw / 2;
    const x0 = cx(chemin.debut), longueur = Math.abs(cx(chemin.fin) - x0);
    const e = etat, v = (window.marcheur.vitesse || 1);
    // survol ou clic maintenu sur le personnage: il se fige (pause) jusqu'à ce que la souris le quitte ou soit relâchée
    const fige = (e.survol || e.tenu) && e.phase === 'marche';
    if (!fige) e.t += dt;
    let rows, dy = 0;

    if (e.phase === 'marche') {
      if (!fige) e.d = Math.min(longueur, e.d + VITESSE * v * dt);
      const pas = fige ? 0 : Math.floor(e.t * 3.2 * v) % 4;
      rows = MARCHE[pas];
      dy = (pas % 2) ? 1.5 : 0;                          // un petit rebond à chaque pas, pour la démarche
      if (e.d >= longueur) { e.phase = 'allume'; e.t = 0; }
    } else if (e.phase === 'retour') {
      // après les feux, un clic sur le personnage: il court jusqu'au début de la timeline, puis reprend sa marche
      e.d = Math.max(0, e.d - VITESSE * 4 * v * dt);
      rows = COURSE[Math.floor(e.t * 9) % 2]; dy = (Math.floor(e.t * 9) % 2) ? 2 : 0;
      if (e.d <= 0) { e.phase = 'marche'; e.t = 0; }
    } else if (e.phase === 'allume') {
      rows = ACCROUPI;
      if (e.t >= ALLUME) { e.phase = 'feux'; e.t = 0; e.prochaine = 0; }
    } else if (e.phase === 'feux') {
      rows = FETE[Math.floor(e.t * 3) % 2]; dy = Math.floor(e.t * 3) % 2 ? 0 : -5;
      if (e.t >= e.prochaine && e.t < SPECTACLE - 1.5) { lancer(e, a.left + cx(chemin.fin), pieds - 2 * LH); e.prochaine = e.t + rnd(0.2, 0.55); }
      if (e.t >= SPECTACLE) { e.phase = 'fin'; e.t = 0; }
    } else if (e.phase === 'fin') {
      // attente: il fait signe doucement, en attendant un clic pour repartir
      rows = Math.floor(e.t * 1.6) % 2 ? FETE[1] : FETE[0];
    }

    // le personnage marche sur l'axe: ses pieds sont sur la ligne de la timeline
    const x = a.left + x0 + e.sens * e.d;
    const mir = (e.phase === 'retour' ? -e.sens : e.sens) < 0 ? miroir(rows) : rows;
    // la timeline défile pour suivre le personnage (sauf si la personne défile elle-même)
    if (maintenant - dernierScroll > 2500 && (e.phase === 'marche' || e.phase === 'allume' || e.phase === 'retour')) {
      conteneur.scrollLeft += Math.max(-14, Math.min(14, (x - (r.left + conteneur.clientWidth * 0.45)) * 0.08));
    }
    e.boite = null;
    if (x > r.left - 10 && x < r.right + 10) {
      // personnage blanc à contour foncé, quel que soit le thème: il reste visible sur un fond clair, gris ou sombre
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.lineJoin = 'round';
      mir.forEach((ligne, i) => {
        const lx = x - cw * 1.5, ly = pieds - (2 - i) * LH + dy;
        ctx.strokeText(ligne, lx, ly);
        ctx.fillText(ligne, lx, ly);
      });
      e.boite = { x: x - 24, y: pieds - 2 * LH - PX, w: 48, h: 2 * LH + PX + 4 };
      if (e.phase === 'allume' && Math.floor(e.t * 8) % 2) { ctx.fillStyle = cl.ac; ctx.fillText('*', x + e.sens * cw * 2.2, pieds); }
    }
    feux(e, dt, cl);
    raf = requestAnimationFrame(boucle);
  }

  // ---------- feux d'artifice ----------
  // des fusées droites et en angle: elles partent de la barre, montent en arc, puis éclatent
  function lancer(e, x, y) {
    const haute = Math.random() < 0.45;                                // près de la moitié montent très haut, parfois hors du cadre
    const ang = rnd(-0.9, 0.9) * (Math.random() < 0.4 ? 0.15 : 1);   // rad. depuis la verticale; 40 % presque droites
    const v = haute ? rnd(560, 760) : rnd(250, 360);
    e.fusees.push({ x: x + rnd(-60, 80), y, vx: Math.sin(ang) * v, vy: -Math.cos(ang) * v, vie: haute ? rnd(1.2, 1.7) : rnd(0.7, 1.15), t: 0, trace: [] });
  }
  function feux(e, dt, cl) {
    const couleurs = [cl.ac, cl.fg, cl.dim];
    for (const f of e.fusees) {
      if (f.fini) continue;
      f.t += dt; f.vy += 140 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.trace.push({ x: f.x, y: f.y, t: 0 });
      if (f.t >= f.vie) {
        f.fini = true;
        // une éclosion abondante: plusieurs couronnes concentriques d'étincelles, et un poids propre à chaque éclosion
        // (certaines retombent, d'autres flottent ou filent droit et sortent du cadre)
        const col = couleurs[Math.floor(rnd(0, 2.2))], n = Math.floor(rnd(60, 100));
        const g = [90, 60, 25, 0][Math.floor(rnd(0, 4))], ampleur = rnd(0.8, 1.5);
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2, couronne = [rnd(60, 120), rnd(130, 220), rnd(230, 360)][i % 3] * ampleur;
          e.parts.push({ x: f.x + Math.cos(ang) * 6, y: f.y + Math.sin(ang) * 6, vx: Math.cos(ang) * couronne, vy: Math.sin(ang) * couronne, t: 0, vie: rnd(1.2, 2.4), g: g * rnd(0.5, 1.2), col });
        }
      }
    }
    e.fusees = e.fusees.filter(f => !f.fini || f.trace.some(p => p.t < 0.3));
    for (const f of e.fusees) {
      f.trace.forEach(p => { p.t += dt; });
      f.trace = f.trace.filter(p => p.t < 0.3);
      if (!f.fini) { ctx.fillStyle = cl.fg; ctx.fillText(Math.abs(f.vx) < 0.35 * Math.abs(f.vy) ? '^' : f.vx > 0 ? '/' : '\\', f.x - 4, f.y); }
      ctx.fillStyle = cl.dim; f.trace.forEach(p => ctx.fillText('.', p.x - 2, p.y + 6));
    }
    for (const p of e.parts) {
      p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const k = p.t / p.vie;
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      ctx.fillStyle = p.col;
      ctx.fillText(k < 0.35 ? '*' : k < 0.7 ? '+' : '.', p.x - 4, p.y);
    }
    ctx.globalAlpha = 1;
    e.parts = e.parts.filter(p => p.t < p.vie);
  }

  addEventListener('wheel', () => { dernierScroll = performance.now(); }, { passive: true });
  addEventListener('touchstart', () => { dernierScroll = performance.now(); }, { passive: true });

  // pendant sa marche, le survol ou un clic maintenu sur le personnage le met en pause
  // à la fin, une fois les feux terminés, il attend; un clic le fait courir jusqu'au début
  const sur = ev => { const b = etat && etat.boite; return b && ev.clientX >= b.x - 10 && ev.clientX <= b.x + b.w + 10 && ev.clientY >= b.y - 10 && ev.clientY <= b.y + b.h + 10; };
  addEventListener('mousedown', ev => {
    if (!sur(ev)) return;
    if (etat.phase === 'marche') etat.tenu = true;
  });
  const relache = () => { if (etat) etat.tenu = false; };
  addEventListener('mouseup', relache);
  addEventListener('blur', relache);
  document.addEventListener('mouseleave', () => { if (etat) etat.survol = false; });
  addEventListener('click', ev => {
    if (!sur(ev) || etat.phase !== 'fin') return;
    etat.phase = 'retour'; etat.t = 0;
  });
  addEventListener('mousemove', ev => {
    const dessus = !!sur(ev);
    document.body.style.cursor = dessus ? 'pointer' : '';
    if (etat) etat.survol = dessus;
  });

  window.marcheur = { demarrer, vitesse: 1, get etat() { return etat; } };
  demarrer();
})();
