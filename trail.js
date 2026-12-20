// Traînée de la souris, partagée par les pages du site (timeline, journaux, projet final).
// La balle du logo (. o O) laisse une traînée sous la souris: O au curseur, puis o, puis . avant de s'éteindre.
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return;
  const zone = document.createElement('div');
  zone.setAttribute('aria-hidden', 'true');
  zone.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:50;user-select:none;font:14px/1 ui-monospace,"SF Mono",Menlo,Consolas,monospace';
  document.body.appendChild(zone);
  const ETAPES = [['O', 'var(--ac, #e8590c)'], ['o', 'var(--fg, #111)'], ['.', 'var(--dim, #888)']];
  let lx = -99, ly = -99, dernier = 0;
  function poser(x, y) {
    if (zone.childElementCount > 40) return;
    const e = document.createElement('span');
    e.style.cssText = 'position:absolute;line-height:1;left:' + (x - 4) + 'px;top:' + (y - 8) + 'px';
    zone.appendChild(e);
    ETAPES.forEach(([c, col], k) => setTimeout(() => { e.textContent = c; e.style.color = col; }, k * 140));
    setTimeout(() => e.remove(), ETAPES.length * 140);
  }
  addEventListener('mousemove', ev => {
    const t = performance.now();
    if (t - dernier < 25 || Math.hypot(ev.clientX - lx, ev.clientY - ly) < 18) return;
    dernier = t; lx = ev.clientX; ly = ev.clientY;
    poser(ev.clientX, ev.clientY);
  });
})();
