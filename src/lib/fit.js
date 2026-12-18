// A small Gaussian process regression that runs behind the homepage headline.
// Points live in a unit square: x from 0 to 1 left to right, y from 0 to 1 bottom to top.

const LENGTH = 0.085; // how far one point's influence reaches
const SCALE = 0.3; // prior standard deviation
const NOISE = 0.0006; // observation noise variance
const PRIOR = 0.62; // prior mean, so empty space drifts toward the upper middle
const GRID = 240;
const MAX_POINTS = 40;

const SEED = [
  [0.4, 0.55], [0.5, 0.74], [0.58, 0.8], [0.67, 0.6],
  [0.76, 0.46], [0.84, 0.62], [0.93, 0.83],
];

const kern = (a, b) => SCALE * SCALE * Math.exp(-((a - b) ** 2) / (2 * LENGTH * LENGTH));

function cholesky(A, n) {
  const L = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = A[i * n + j];
      for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
      L[i * n + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * n + j];
    }
  }
  return L;
}

function forward(L, b, n) {
  const x = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = b[i];
    for (let k = 0; k < i; k++) s -= L[i * n + k] * x[k];
    x[i] = s / L[i * n + i];
  }
  return x;
}

function backward(L, b, n) {
  const x = new Float64Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = b[i];
    for (let k = i + 1; k < n; k++) s -= L[k * n + i] * x[k];
    x[i] = s / L[i * n + i];
  }
  return x;
}

function posterior(points) {
  const n = points.length;
  const mean = new Float64Array(GRID);
  const sd = new Float64Array(GRID);
  if (n === 0) {
    mean.fill(PRIOR);
    sd.fill(SCALE);
    return { mean, sd };
  }
  const K = new Float64Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) K[i * n + j] = kern(points[i][0], points[j][0]) + (i === j ? NOISE : 0);
  }
  const L = cholesky(K, n);
  const alpha = backward(L, forward(L, points.map((p) => p[1] - PRIOR), n), n);
  const ks = new Float64Array(n);
  for (let g = 0; g < GRID; g++) {
    const x = g / (GRID - 1);
    let m = PRIOR;
    for (let i = 0; i < n; i++) {
      ks[i] = kern(x, points[i][0]);
      m += ks[i] * alpha[i];
    }
    const v = forward(L, ks, n);
    let vv = 0;
    for (let i = 0; i < n; i++) vv += v[i] * v[i];
    mean[g] = m;
    sd[g] = Math.sqrt(Math.max(SCALE * SCALE - vv, 0));
  }
  return { mean, sd };
}

export function startFit(root) {
  const canvas = root?.querySelector('canvas.fit');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let points = [];
  let w = 0, h = 0, dpr = 1;
  let drag = -1;
  let hover = -1;
  let tap = null;

  // The plot sits in the top part of the band so the headline below stays clear.
  const top = () => Math.max(96, h * 0.16);
  const bottom = () => h * (w < 700 ? 0.56 : 0.66);
  const toPx = (x, y) => [x * w, bottom() - y * (bottom() - top())];
  const toUnit = (px, py) => [
    Math.min(1, Math.max(0, px / w)),
    Math.min(1.15, Math.max(-0.15, (bottom() - py) / (bottom() - top()))),
  ];

  function resize() {
    const r = root.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    draw();
  }

  function draw() {
    const { mean, sd } = posterior(points);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Faint grid, like graph paper.
    ctx.strokeStyle = 'rgba(234, 234, 235, 0.05)';
    ctx.lineWidth = 1;
    const step = w < 700 ? 48 : 64;
    for (let x = step; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); ctx.stroke();
    }

    // Uncertainty: two bands, one and two standard deviations.
    for (const [k, alpha] of [[2, 0.1], [1, 0.14]]) {
      ctx.beginPath();
      for (let g = 0; g < GRID; g++) {
        const [px, py] = toPx(g / (GRID - 1), mean[g] + k * sd[g]);
        g ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      for (let g = GRID - 1; g >= 0; g--) {
        const [px, py] = toPx(g / (GRID - 1), mean[g] - k * sd[g]);
        ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = `rgba(215, 214, 203, ${alpha})`;
      ctx.fill();
    }

    // The fitted mean.
    ctx.beginPath();
    for (let g = 0; g < GRID; g++) {
      const [px, py] = toPx(g / (GRID - 1), mean[g]);
      g ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = 'rgba(234, 234, 235, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // The data.
    points.forEach(([x, y], i) => {
      const [px, py] = toPx(x, y);
      ctx.beginPath();
      ctx.arc(px, py, i === hover || i === drag ? 7 : 5, 0, Math.PI * 2);
      ctx.fillStyle = '#d7d6cb';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#232931';
      ctx.stroke();
    });
  }

  function seed() {
    points = [];
    if (reduce) {
      points = SEED.map((p) => [...p]);
      draw();
      return;
    }
    SEED.forEach((p, i) => setTimeout(() => { points.push([...p]); draw(); }, 350 + i * 220));
    draw();
  }

  const local = (e) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  function nearest(px, py) {
    let best = -1, bestD = 18 * 18;
    points.forEach(([x, y], i) => {
      const [qx, qy] = toPx(x, y);
      const d = (qx - px) ** 2 + (qy - py) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  // Clicks on links and buttons in the band go to them, not to the plot.
  const onControl = (e) => e.target.closest('a, button, nav');

  root.addEventListener('pointerdown', (e) => {
    if (onControl(e)) return;
    const [px, py] = local(e);
    drag = nearest(px, py);
    if (drag < 0 && e.pointerType === 'touch') {
      // On phones a touch may be the start of a scroll, so add the point on release.
      tap = [px, py];
      return;
    }
    if (drag < 0) {
      if (points.length >= MAX_POINTS) points.shift();
      points.push(toUnit(px, py));
      drag = points.length - 1;
    }
    root.setPointerCapture?.(e.pointerId);
    draw();
  });

  root.addEventListener('pointermove', (e) => {
    const [px, py] = local(e);
    if (drag >= 0) {
      points[drag] = toUnit(px, py);
      draw();
      return;
    }
    if (onControl(e)) { root.style.cursor = ''; return; }
    const h2 = nearest(px, py);
    root.style.cursor = h2 >= 0 ? 'grab' : 'crosshair';
    if (h2 !== hover) { hover = h2; draw(); }
  });

  const end = () => { tap = null; if (drag >= 0) { drag = -1; draw(); } };
  root.addEventListener('pointerup', (e) => {
    if (tap) {
      const [px, py] = local(e);
      if (Math.hypot(px - tap[0], py - tap[1]) < 10) {
        if (points.length >= MAX_POINTS) points.shift();
        points.push(toUnit(px, py));
        draw();
      }
    }
    end();
  });
  root.addEventListener('pointercancel', end);

  root.querySelector('[data-act="reset"]')?.addEventListener('click', seed);

  new ResizeObserver(resize).observe(root);
  resize();
  seed();
}
