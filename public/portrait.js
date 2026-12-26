/* The portrait dissolves into noise and a different picture is denoised out of it,
   the way image diffusion looks. It is drawn, not generated: every picture is a fixed file, and no model runs.
   Mouse: on hover. Touch: on tap. Keyboard: the button inside it. Reduced motion: a plain swap.
   Without this script the page shows the one picture it always had. */
(function () {
  var me = document.querySelector('.portrait'), img = me && me.querySelector('.dots'); if (!img || !window.HTMLCanvasElement) return;
  var PICS = [
    { src: img.getAttribute('src'), alt: img.alt },
    { src: '/portrait/blue-shirt.png', alt: 'Kayur in turquoise glasses, eyes and mouth wide open, drawn in dots' },
    { src: '/portrait/marathon.png', alt: 'Kayur in turquoise glasses, making a face with tongue out, drawn in dots' },
    { src: '/portrait/profile.png', alt: 'Kayur from the side, with a full beard and turquoise glasses, drawn in dots' },
    { src: '/portrait/hoodie.png', alt: 'Kayur in a black jacket with a half smile, drawn in dots' },
    { src: '/portrait/smile.png', alt: 'Kayur smiling in a white T-shirt, drawn in dots' }
  ];
  var N = 96, PAL = [[35, 41, 49], [96, 112, 120], [188, 196, 197], [240, 237, 227]], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  var OUT = 360, IN = 1640, STEP = 40; // milliseconds: back into noise, then out of it
  var calm = matchMedia('(prefers-reduced-motion: reduce)'), now = 0, busy = false;

  var cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true }), frame = cx.createImageData(N, N);
  cv.width = cv.height = N; cv.className = 'static'; cv.setAttribute('aria-hidden', 'true'); cv.hidden = true; me.appendChild(cv);
  var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'another'; btn.setAttribute('aria-label', 'Show a different picture'); me.appendChild(btn);
  var said = document.createElement('span'); said.className = 'visually-hidden'; said.setAttribute('role', 'status'); me.appendChild(said);

  // A picture (or noise) split into bands, from the broadest shapes to the finest detail. The bands add back up to it exactly.
  var BLUR = [11, 5.5, 2.7, 1.2], AMP = [0.26, 0.3, 0.32, 0.36, 0.5];
  function blur(a, sigma) {
    var R = Math.ceil(sigma * 2.5), g = [], sum = 0, i; for (i = -R; i <= R; i++) { g.push(Math.exp(-i * i / (2 * sigma * sigma))); sum += g[i + R]; }
    var pass = function (src, dx, dy) { var o = new Float32Array(N * N); for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var t = 0; for (var j = -R; j <= R; j++) { var u = Math.max(0, Math.min(N - 1, x + j * dx)), v = Math.max(0, Math.min(N - 1, y + j * dy)); t += src[v * N + u] * g[j + R]; } o[y * N + x] = t / sum; } return o; };
    return pass(pass(a, 1, 0), 0, 1);
  }
  function split(a) {
    var out = [], prev = null; BLUR.concat(0).forEach(function (s) { var b = s ? blur(a, s) : a; out.push(prev ? b.map(function (v, k) { return v - prev[k]; }) : Float32Array.from(b)); prev = b; }); return out;
  }
  // one noise field per change, so it settles instead of flickering
  function noise() {
    var a = new Float32Array(N * N); for (var k = 0; k < a.length; k++) a[k] = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(6.2832 * Math.random());
    return split(a).map(function (b, i) { var m = 0, v = 0; b.forEach(function (x) { m += x; }); m /= b.length; b.forEach(function (x) { v += (x - m) * (x - m); }); v = Math.sqrt(v / b.length) || 1; return b.map(function (x) { return (x - m) / v * AMP[i] + (i ? 0 : 1.5); }); });
  }
  function load(p) { // the picture as palette numbers 0 to 3, then as bands
    return p.ready || (p.ready = new Promise(function (ok, no) {
      var i = new Image(); i.onerror = function () { p.ready = null; no(); };
      i.onload = function () {
        cx.clearRect(0, 0, N, N); cx.drawImage(i, 0, 0, N, N); var d = cx.getImageData(0, 0, N, N).data, a = new Float32Array(N * N), k, q;
        for (k = 0; k < N * N; k++) { var best = 1e9; for (q = 0; q < 4; q++) { var e = Math.abs(d[k * 4] - PAL[q][0]); if (e < best) { best = e; a[k] = q; } } }
        p.bands = split(a); ok(p);
      }; i.src = p.src;
    }));
  }
  // s: 0 is only noise, 1 is the picture. Broad shapes settle first, detail last, everywhere at once,
  // while the noise left over thins out steadily.
  function paint(p, z, s) {
    var d = frame.data, w = AMP.map(function (_, b) { var t = Math.max(0, Math.min(1, (s - b * 0.15) / 0.4)); return 1 - (1 - t) * (1 - t); }), left = Math.pow(1 - s, 1.2);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var k = y * N + x, tone = 0; for (var b = 0; b < w.length; b++) tone += p.bands[b][k] * w[b] + z[b][k] * (b ? left : 1) * (1 - w[b]);
      var lo = Math.max(0, Math.min(2, Math.floor(tone))), v = lo + (tone - lo > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? 1 : 0);
      d[k * 4] = PAL[v][0]; d[k * 4 + 1] = PAL[v][1]; d[k * 4 + 2] = PAL[v][2]; d[k * 4 + 3] = 255;
    }
    cx.putImageData(frame, 0, 0);
  }
  function pick() { var o = []; PICS.forEach(function (_, i) { if (i && i !== now) o.push(i); }); return o[Math.floor(Math.random() * o.length)]; } // one of the five, never the one showing
  function show(i, tell) { now = i; img.src = PICS[i].src; img.alt = PICS[i].alt; me.classList.add('changed'); if (tell) said.textContent = PICS[i].alt; }
  function change(tell) {
    if (busy) return; busy = true; var from = PICS[now], i = pick(), to = PICS[i];
    Promise.all([load(from), load(to)]).then(function () {
      if (calm.matches) { show(i, tell); busy = false; return; }
      var z = noise(), t0 = performance.now(), last = -STEP, swapped = false; paint(from, z, 1); cv.hidden = false;
      (function tick(t) {
        t = Math.max(0, t - t0); if (!swapped && t >= OUT) { swapped = true; show(i, tell); }
        if (t >= OUT + IN) { cv.hidden = true; busy = false; return; }
        if (t - last >= STEP) { last = t; if (t < OUT) paint(from, z, 1 - t / OUT); else paint(to, z, (t - OUT) / IN); }
        requestAnimationFrame(tick);
      })(t0);
    }, function () { busy = false; }); // a picture that will not load leaves things as they were
  }
  me.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') change(false); });
  btn.addEventListener('click', function () { change(true); });
  window.addEventListener('load', function () { (window.requestIdleCallback || setTimeout)(function () { PICS.forEach(function (p) { load(p).catch(function () {}); }); }); });
})();
