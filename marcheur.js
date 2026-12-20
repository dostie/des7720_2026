// Un petit personnage ASCII marche le long de l'axe de la timeline (vue horizontale).
// Il fait une roulade à chaque date, et, rendu à la colonne du projet final, il allume des feux d'artifice.
// Cliquer sur le personnage le fait recommencer. Rien ne bouge si le système demande moins de mouvement.
(function () {
  const CHAMPS = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const PX = 14, LH = PX * 1.6;                 // taille du texte et hauteur de ligne, comme la page
  const VITESSE = 70;                            // px par seconde
  const ROULADE = 1.1, ALLUME = 1.0, SPECTACLE = 6.5; // durées en secondes

  const MARCHE = [[' o ', '/|\\', '/ >'], [' o ', '/|\\', '< \\']];
  const ROULE = [
    [' o ', '/|\\', '/ \\'], ['   ', ' o_', '/| '], ['   ', '(@)', '   '], ['\\ /', ' | ', ' o '],
    ['   ', '(@)', '   '], ['   ', '_o ', ' |\\'], [' o ', '/|\\', '/ \\']
  ];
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
  let conteneur = null, axe = null, cols = [], chemin = null;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // La page recalcule la timeline à chaque changement de vue ou d'ordre: on relit alors l'axe.
  function demarrer() {
    cancelAnimationFrame(raf); etat = null;
    conteneur = document.querySelector('.h'); axe = document.querySelector('.rang.axe');
    ctx.clearRect(0, 0, cv.width, cv.height);
    if (!conteneur || !axe) return;                      // vue verticale: pas de personnage
    cols = [...axe.querySelectorAll('.col')];
    if (cols.length < 2) return;
    // l'ordre des colonnes dit où sont le début et la remise: la remise est la date la plus récente
    const dates = [...document.querySelectorAll('.h .rang:not(.axe) .col .dim')].map(e => e.textContent);
    const asc = dates.length < 2 || dates[0] <= dates[dates.length - 1];
    chemin = { debut: asc ? 0 : cols.length - 1, fin: asc ? cols.length - 1 : 0 };
    recommencer();
  }

  function recommencer() {
    const sens = chemin.fin > chemin.debut ? 1 : -1;
    etat = { phase: 'marche', t: 0, d: 0, sens, passes: new Set(), roule: 0, fusees: [], parts: [], prochaine: 0, spec: 0 };
    dernier = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(boucle);
  }

  function boucle(maintenant) {
    const dt = Math.min(0.05, (maintenant - dernier) / 1000); dernier = maintenant;
    if (!document.body.contains(axe)) return;
    ctx.font = PX + 'px ' + CHAMPS; ctx.textBaseline = 'top';
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const st = getComputedStyle(document.documentElement);
    const cl = { fg: st.getPropertyValue('--fg').trim() || '#111', dim: st.getPropertyValue('--dim').trim() || '#888', ac: st.getPropertyValue('--ac').trim() || '#e8590c' };
    const r = conteneur.getBoundingClientRect(), a = axe.getBoundingClientRect(), cw = ctx.measureText('o').width;
    // positions dans le contenu de l'axe (indépendantes du défilement): le "o" de chaque colonne
    const cx = i => cols[i].getBoundingClientRect().left - a.left + cw / 2;
    const x0 = cx(chemin.debut), longueur = Math.abs(cx(chemin.fin) - x0);
    const e = etat, v = (window.marcheur.vitesse || 1);
    e.t += dt;
    let rows, dy = 0;

    if (e.phase === 'marche') {
      e.d = Math.min(longueur, e.d + VITESSE * v * dt);
      rows = MARCHE[Math.floor(e.t * 4) % 2];
      // une roulade à chaque date passée (sauf le début et la remise)
      for (let k = 0; k < cols.length; k++) {
        if (k === chemin.fin || k === chemin.debut || e.passes.has(k)) continue;
        if (e.d >= Math.abs(cx(k) - x0)) { e.passes.add(k); e.phase = 'roulade'; e.t = 0; break; }
      }
      if (e.phase === 'marche' && e.d >= longueur) { e.phase = 'allume'; e.t = 0; }
    }
    if (e.phase === 'roulade') {
      rows = ROULE[Math.min(ROULE.length - 1, Math.floor(e.t / ROULADE * ROULE.length))];
      e.d = Math.min(longueur, e.d + VITESSE * 1.6 * v * dt);
      if (e.t >= ROULADE / v) { e.phase = 'marche'; e.t = 0; }
    } else if (e.phase === 'allume') {
      rows = ACCROUPI;
      if (e.t >= ALLUME) { e.phase = 'feux'; e.t = 0; e.prochaine = 0; }
    } else if (e.phase === 'feux') {
      rows = FETE[Math.floor(e.t * 3) % 2]; dy = Math.floor(e.t * 3) % 2 ? 0 : -5;
      if (e.t >= e.prochaine && e.t < SPECTACLE - 1.5) { lancer(e, a.left + cx(chemin.fin), a.top - 2 * LH); e.prochaine = e.t + rnd(0.35, 0.8); }
      if (e.t >= SPECTACLE) { e.phase = 'fin'; e.t = 0; }
    } else if (e.phase === 'fin') {
      rows = FETE[0];
    }

    // le personnage marche sur l'axe: ses pieds sont sur la ligne de la timeline
    const x = a.left + x0 + e.sens * e.d;
    const mir = e.sens < 0 ? miroir(rows) : rows;
    // la timeline défile pour suivre le personnage (sauf si la personne défile elle-même)
    if (maintenant - dernierScroll > 2500 && (e.phase === 'marche' || e.phase === 'roulade' || e.phase === 'allume')) {
      conteneur.scrollLeft += Math.max(-14, Math.min(14, (x - (r.left + conteneur.clientWidth * 0.45)) * 0.08));
    }
    e.boite = null;
    if (x > r.left - 10 && x < r.right + 10) {
      ctx.fillStyle = cl.fg;
      mir.forEach((ligne, i) => ctx.fillText(ligne, x - cw * 1.5, a.top - (3 - i) * LH + dy));
      e.boite = { x: x - 24, y: a.top - 3 * LH - 8, w: 48, h: 3 * LH + 8 };
      if (e.phase === 'allume' && Math.floor(e.t * 8) % 2) { ctx.fillStyle = cl.ac; ctx.fillText('*', x + e.sens * cw * 2.2, a.top - LH); }
    }
    feux(e, dt, cl);
    raf = requestAnimationFrame(boucle);
  }

  // ---------- feux d'artifice ----------
  function lancer(e, x, y) {
    e.fusees.push({ x: x + rnd(-120, 160), y, vy: -rnd(240, 330), haut: y - rnd(110, 230), trace: [] });
  }
  function feux(e, dt, cl) {
    const couleurs = [cl.ac, cl.fg, cl.dim];
    for (const f of e.fusees) {
      f.y += f.vy * dt; f.trace.push({ x: f.x, y: f.y, t: 0 });
      if (f.y <= f.haut) {
        f.fini = true;
        const col = couleurs[Math.floor(rnd(0, 2.2))], n = Math.floor(rnd(14, 22));
        for (let i = 0; i < n; i++) {
          const ang = (i / n) * Math.PI * 2 + rnd(-.1, .1), v = rnd(70, 150);
          e.parts.push({ x: f.x, y: f.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, t: 0, vie: rnd(0.9, 1.5), col });
        }
      }
    }
    e.fusees = e.fusees.filter(f => !f.fini || f.trace.some(p => p.t < 0.3));
    for (const f of e.fusees) {
      f.trace.forEach(p => { p.t += dt; });
      f.trace = f.trace.filter(p => p.t < 0.3);
      if (!f.fini) { ctx.fillStyle = cl.fg; ctx.fillText('^', f.x - 4, f.y); }
      ctx.fillStyle = cl.dim; f.trace.forEach(p => ctx.fillText('.', p.x - 2, p.y + 6));
    }
    for (const p of e.parts) {
      p.t += dt; p.vy += 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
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

  // cliquer sur le personnage: on recommence
  addEventListener('click', ev => {
    const b = etat && etat.boite;
    if (b && ev.clientX >= b.x && ev.clientX <= b.x + b.w && ev.clientY >= b.y && ev.clientY <= b.y + b.h) recommencer();
  });
  addEventListener('mousemove', ev => {
    const b = etat && etat.boite;
    document.body.style.cursor = b && ev.clientX >= b.x && ev.clientX <= b.x + b.w && ev.clientY >= b.y && ev.clientY <= b.y + b.h ? 'pointer' : '';
  });

  window.marcheur = { demarrer, vitesse: 1, get etat() { return etat; } };
  demarrer();
})();
