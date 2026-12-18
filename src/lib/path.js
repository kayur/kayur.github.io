// The career path: pick a stop to read about it. On wide screens the stops
// sit along a winding line drawn through their dots.

export function startPath(wrap) {
  if (!wrap) return;
  const list = wrap.querySelector('.path');
  const svg = wrap.querySelector('.path-line');
  const line = svg.querySelector('path');
  const stops = [...list.querySelectorAll('.stop')];

  function select(stop, focus) {
    for (const s of stops) {
      const on = s === stop;
      s.classList.toggle('is-active', on);
      s.querySelector('.stop-btn').setAttribute('aria-expanded', on ? 'true' : 'false');
    }
    if (focus) stop.querySelector('.stop-btn').focus();
    draw();
  }

  stops.forEach((stop, i) => {
    const btn = stop.querySelector('.stop-btn');
    btn.addEventListener('click', () => select(stop));
    btn.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      const next = stops[i + step];
      if (!next) return;
      e.preventDefault();
      select(next, true);
    });
  });

  // A smooth curve through the dot centers (Catmull-Rom, drawn as Beziers).
  function draw() {
    const box = wrap.getBoundingClientRect();
    if (getComputedStyle(svg).display === 'none' || !box.width) return;
    const pts = stops.map((s) => {
      const r = s.querySelector('.stop-dot').getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
    }
    line.setAttribute('d', d);
  }

  new ResizeObserver(draw).observe(wrap);
  draw();
}
