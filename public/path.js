/* The career line on the homepage. Stops and small circles can be dragged in both directions, only for fun;
   the order of the stops, their cards and the arrow keys never change. Without this script the page shows its plain line.
   Places are counted in stop spacings: 0 is where CMU starts, 6 is where Meta starts. */
window.PathPlay = (function () {
  // stops: [across, up]. dots: [across, up, after which stop, unseen point before, unseen point after];
  // the unseen points travel with their dot, so one dot carries a whole loop. fan: how wide the shaded ends open.
  var C = {
    d: {stops: [[0,0.34],[1.12,0.8],[2.05,0.3],[3,0.78],[4.15,0.3],[5.05,0.88],[6,0.45]],dots: [[0.5,0.42,0],[1.57,1.14,1,[0.19,-0.46],[-0.17,-0.84]],[3.52,0.7,3],[4.62,0.04,4,[0.18,0.46],[-0.22,0.68]]],fan: 0.6},
    p: {stops: [[0.03,0.19],[1.08,0.76],[2.06,0.31],[3,0.8],[4.05,0.52],[4.87,0.97],[6.01,1]],dots: [[2.25,0.93,1],[1.25,0.22,1]]}
  };
  // Optional mobile-only review layouts: only an explicit URL parameter changes the phone layout.
  // Keep the same milestone order, pixel icons and overall rising path.
  var review = new URLSearchParams(location.search).get('careerPath');
  var options = {
    'spread': {
      stops: [[0.03,0.19],[1.08,0.85],[2.06,0.31],[3,0.8],[4.05,0.52],[4.87,0.97],[6.01,1]],
      dots: [[0.55,0.42,0],[3.52,0.69,3]]
    },
    'uw-earlier': {
      stops: [[0.03,0.19],[1.03,0.87],[1.77,0.68],[3.12,0.8],[4.05,0.45],[4.87,0.97],[6.01,1]],
      dots: [[2.39,0.29,2],[4.48,0.77,4]]
    },
    'rhythm': {
      stops: [[0.03,0.19],[1.15,0.91],[2.12,0.37],[3.06,0.81],[4.12,0.39],[5.02,0.94],[6.01,1]],
      dots: [[2.58,0.61,2],[5.52,1.10,5]]
    },
    // Relabel an existing bend as UW, retaining the original ordered control points.
    'wave-upper': {
      stops: [[0.03,0.19],[1.08,0.76],[2.25,0.93],[3,0.8],[4.05,0.52],[4.87,0.97],[6.01,1]],
      dots: [[1.25,0.22,2],[2.06,0.31,2]]
    },
    'wave-lower': {
      stops: [[0.03,0.19],[1.08,0.76],[1.25,0.22],[3,0.8],[4.05,0.52],[4.87,0.97],[6.01,1]],
      dots: [[2.25,0.93,1],[2.06,0.31,2]]
    }
  };
  if (Object.prototype.hasOwnProperty.call(options, review)) {
    C.p = options[review];
  }
  var N = 7, NAMES = ['CMU', 'Stanford', 'UW', 'Google', 'Apple', 'Malleable', 'Meta'], REACH = 1.5;
  var hooks, layer, bar, said, tabs, states = {}, active = null, W = { d: 960, p: 390 };
  var py = function (v) { return 120 - v * 74; };
  function key() { return matchMedia('(max-width: 560px)').matches ? 'p' : 'd'; }
  function st() { return states[key()]; }
  function fresh(k) { return { stops: C[k].stops.map(function (p, i) { return { stop: i, u: p[0], v: p[1] }; }), dots: (C[k].dots || []).map(function (d) { return { u: d[0], v: d[1], g: d[2], pre: d[3], post: d[4] }; }) }; }
  function ax(k) { return hooks.XS[k].slice().reverse(); }
  function xAt(k, u) { var X = ax(k), i = Math.max(0, Math.min(N - 2, Math.floor(u))); return u < 0 ? X[0] * (1 + u) : u > N - 1 ? X[N - 1] + (1 - X[N - 1]) * (u - N + 1) : X[i] + (X[i + 1] - X[i]) * (u - i); }
  function uAt(k, x) { var X = ax(k); if (x < X[0]) return x / X[0] - 1; if (x > X[N - 1]) return N - 1 + (x - X[N - 1]) / (1 - X[N - 1]); for (var i = 0; i < N - 1; i++) if (x <= X[i + 1]) return i + (x - X[i]) / (X[i + 1] - X[i]); return N - 1; }
  // the site's regression, run once for across and once for up and down
  function fit(P, at, L, prior) {
    var S2 = 0.09, k = function (a, b) { return S2 * Math.exp(-Math.pow(a - b, 2) / (2 * L * L)); }, m = P.length, G = [];
    for (var i = 0; i < m; i++) { G.push([]); for (var j = 0; j <= i; j++) { var s = k(P[i][0], P[j][0]) + (i === j ? P[i][2] : 0); for (var q = 0; q < j; q++) s -= G[i][q] * G[j][q]; G[i][j] = i === j ? Math.sqrt(Math.max(s, 1e-10)) : s / G[j][j]; } }
    var fwd = function (b) { var x = []; for (var i = 0; i < m; i++) { var s = b[i]; for (var q = 0; q < i; q++) s -= G[i][q] * x[q]; x[i] = s / G[i][i]; } return x; }, y = fwd(P.map(function (p) { return p[1] - prior(p[0]); }));
    return at.map(function (t) { var v = fwd(P.map(function (p) { return k(t, p[0]); })), a = prior(t), e = 0; for (var i = 0; i < m; i++) { a += v[i] * y[i]; e += v[i] * v[i]; } return [a, Math.sqrt(Math.max(S2 - e, 0))]; });
  }
  function curve(k) {
    var s = states[k], T = [{ u: -1, v: s.stops[0].v + 0.1, end: 1 }]; s.stops.forEach(function (p, i) { T.push(p); s.dots.forEach(function (d) { if (d.g !== i) return; var by = function (o) { if (o) T.push({ u: d.u + o[0], v: d.v + o[1] }); }; by(d.pre); T.push(d); by(d.post); }); }); T.push({ u: N, v: s.stops[N - 1].v + 0.1, end: 1 });
    var unit = (ax(k)[1] - ax(k)[0]) * W[k], t = [0]; for (var i = 1; i < T.length; i++) t.push(t[i - 1] + Math.sqrt(Math.max(0.08, Math.hypot((xAt(k, T[i].u) - xAt(k, T[i - 1].u)) * W[k], (T[i].v - T[i - 1].v) * 74) / unit)));
    var end = t[t.length - 1], at = [], line = function (q) { return -1 + (N + 1) * q / end; }; for (i = 0; i <= 420; i++) at.push(end * i / 420);
    var c = 0.3, L = 0.95, X = fit(T.map(function (p, i) { return [t[i], line(t[i]) + (p.u - line(t[i])) * c, 0.000001]; }), at, L, line), Y = fit(T.map(function (p, i) { return [t[i], p.v, p.end ? (C[k].fan || 0.05) : 0.000008]; }), at, L, function () { return 0.5; });
    return at.map(function (q, i) { var u = line(q) + (X[i][0] - line(q)) / c, y = Y[i][0], sd = Y[i][1], o = C[k].fan ? Math.max(0, Math.min(1, Math.max(-u, u - N + 1))) : 0, w = o * o * (3 - 2 * o); return [u, y + (0.5 - y) * w, sd * (1 + 1.3 * Math.tanh(o * 4))]; });
  }
  function shapes(k, c) {
    var pt = c.map(function (p) { return [xAt(k, p[0]) * W[k], py(p[1])]; }), f = function (p) { return (p[0] / W[k] * 1000).toFixed(1) + ' ' + p[1].toFixed(1); };
    var nr = pt.map(function (_, i) { if (c[i][0] < 0 || c[i][0] > N - 1) return [0, 1]; var a = pt[Math.max(0, i - 1)], b = pt[Math.min(pt.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    var band = function (m) { var o = '', e = function (i, q) { var h = c[i][2] * 74 * m; h = C[k].fan ? 46 * Math.tanh(h / 46) : Math.min(h, 46); return [pt[i][0] + nr[i][0] * h * q, pt[i][1] + nr[i][1] * h * q]; }; for (var i = 0; i < pt.length - 1; i++) { var j = Math.min(pt.length - 1, i + 2), q = [e(i, 1), e(j, 1), e(j, -1), e(i, -1)], ar = 0; q.forEach(function (p, h) { var r = q[(h + 1) % 4]; ar += p[0] * r[1] - r[0] * p[1]; }); if (ar < 0) q.reverse(); o += 'M' + q.map(f).join('L') + 'Z'; } return o; };
    return { wide: band(2), near: band(1), line: 'M' + pt.map(f).join('L') };
  }
  function draw() {
    if (!hooks) return; var k = key(), s = st(), g = document.querySelector('.ln.' + k), h = shapes(k, curve(k));
    ['wide', 'near', 'line'].forEach(function (n) { g.querySelector('.' + n).setAttribute('d', h[n]); });
    s.stops.forEach(function (p) { var a = tab(p.stop); a.style.left = (xAt(k, p.u) * 100).toFixed(2) + '%'; a.querySelector('.stop-point').style.top = (py(p.v) / 164 * 100).toFixed(2) + '%'; });
    s.dots.forEach(function (d) { d.el.style.left = (xAt(k, d.u) * 100).toFixed(2) + '%'; d.el.style.top = (py(d.v) / 164 * 100).toFixed(2) + '%'; });
  }
  function tab(i) { return tabs[N - 1 - i]; } // the page lists them newest first
  function px(p) { var k = key(); return [xAt(k, p.u) * layer.clientWidth, py(p.v) * layer.clientHeight / 164]; }
  function box(p, at) { var a = tab(p.stop), w = Math.max(a.querySelector('.stop-label span').offsetWidth, 30) / 2 + 1, r = key() === 'p' ? 14 : 18, up = a.classList.contains('label-above'); return [at[0] - w, at[1] - (up ? 40 : r), at[0] + w, at[1] + (up ? r : 40)]; }
  function free(p, u, v) { // room for the icon and its label, inside the drawing, clear of the other stops
    var k = key(), at = [xAt(k, u) * layer.clientWidth, py(v) * layer.clientHeight / 164], b = box(p, at); if (b[0] < 2 || b[2] > layer.clientWidth - 2) return false;
    return st().stops.every(function (o) { if (o === p) return true; var c = box(o, px(o)); return b[2] <= c[0] || b[0] >= c[2] || b[3] <= c[1] || b[1] >= c[3]; });
  }
  function moveStop(p, u, v) { // slide along whatever is in the way; stay within reach of where the stop began
    u = Math.max(p.stop - REACH, Math.min(p.stop + REACH, u)); v = Math.max(-0.1, Math.min(1.1, v)); var ou = p.u, ov = p.v;
    for (var i = 1; i <= 12; i++) { var nu = ou + (u - ou) * i / 12, nv = ov + (v - ov) * i / 12; if (free(p, nu, nv)) { p.u = nu; p.v = nv; } else if (free(p, nu, p.v)) p.u = nu; else if (free(p, p.u, nv)) p.v = nv; }
    st().dots.forEach(function (d) { moveDot(d, d.u, d.v); }); return Math.abs(p.u - ou) + Math.abs(p.v - ov) > 0.005;
  }
  function moveDot(d, u, v) {
    var k = key(), w = layer.clientWidth, h = layer.clientHeight / 164, ou = d.u, ov = d.v, x = Math.max(0.03, Math.min(0.97, xAt(k, Math.max(-0.9, Math.min(N - 0.1, u))))) * w, y = py(Math.max(-0.3, Math.min(1.35, v))) * h;
    for (var n = 0, hit = true; n < 8 && hit; n++) { hit = false; st().stops.forEach(function (p) { // keep clear of every icon and label
      var b = box(p, px(p)), g = 7; if (x <= b[0] - g || x >= b[2] + g || y <= b[1] - g || y >= b[3] + g) return; hit = true;
      var out = [[b[0] - g, y], [b[2] + g, y], [x, b[1] - g], [x, b[3] + g]].filter(function (q) { return q[0] >= w * 0.02 && q[0] <= w * 0.98 && q[1] >= 8 && q[1] <= layer.clientHeight - 4; }).sort(function (a, c) { return Math.hypot(a[0] - x, a[1] - y) - Math.hypot(c[0] - x, c[1] - y); });
      var q = out[n < 4 ? 0 : (n - 3) % out.length] || [x, y]; x = q[0]; y = q[1]; }); }
    d.u = uAt(k, x / w); d.v = (120 - y / h) / 74; return Math.abs(d.u - ou) + Math.abs(d.v - ov) > 0.005;
  }
  function title(p) { return p.stop !== undefined ? NAMES[p.stop] : 'circle ' + (st().dots.indexOf(p) + 1); }
  function show() {
    st().dots.forEach(function (d, i) { d.el.classList.toggle('on', d === active); d.el.setAttribute('aria-label', 'Shaping circle ' + (i + 1) + ' of ' + st().dots.length + ', between ' + NAMES[d.g] + ' and ' + NAMES[d.g + 1]); });
  }
  function say(t) { said.textContent = ''; setTimeout(function () { said.textContent = t; }, 30); }
  function nudge(p, dir, big) {
    var ph = key() === 'p', s = big ? 3 : 1, du = { left: -1, right: 1 }[dir] || 0, dv = { up: 1, down: -1 }[dir] || 0, f = p.stop !== undefined ? moveStop : moveDot;
    var ok = f(p, p.u + du * s * (ph ? 0.17 : 0.09), p.v + dv * s * 0.11); draw(); say(ok ? title(p) + ' moved ' + dir : title(p) + ' cannot go further ' + dir);
  }
  function drag(el, p, opt) { // shared by stops and circles: a press is a press until it travels
    var d = null;
    el.addEventListener('pointerdown', function (e) { if (e.button || d) return; if (opt.stop) e.stopPropagation(); var c = px(p()), r = layer.getBoundingClientRect(); d = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: e.clientX - r.left - c[0], oy: e.clientY - r.top - c[1], moved: false, far: e.pointerType === 'mouse' ? 5 : 9 }; el._drag = false; if (opt.press) opt.press(); });
    window.addEventListener('pointermove', function (e) {
      if (!d || e.pointerId !== d.id || (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < d.far)) return; if (!d.moved) { d.moved = true; el._drag = true; el.classList.add('held'); try { el.setPointerCapture(d.id); } catch (_) {} }
      var r = layer.getBoundingClientRect(), u = uAt(key(), (e.clientX - d.ox - r.left) / r.width), v = (120 - (e.clientY - d.oy - r.top) / r.height * 164) / 74; (opt.stop ? moveStop : moveDot)(p(), u, v); draw();
    });
    var up = function (e) { if (!d || e.pointerId !== d.id) return; var m = d.moved; d = null; el.classList.remove('held'); if (m) { show(); setTimeout(function () { el._drag = false; }, 60); } };
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
  }
  function mk(d) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'bend'; d.el = b; b.addEventListener('focus', function () { active = d; show(); });
    drag(b, function () { return d; }, { press: function () { b.focus({ preventScroll: true }); active = d; show(); } });
    b.addEventListener('touchend', function (e) { if (e.cancelable) e.preventDefault(); });
    b.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.altKey || e.metaKey || e.ctrlKey) return; var m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (m) { e.preventDefault(); nudge(d, m, e.shiftKey); } });
    layer.appendChild(b);
  }
  function mount() { layer.innerHTML = ''; active = null; st().dots.forEach(mk); draw(); show(); }
  function init(h) {
    hooks = h; tabs = [].slice.call(document.querySelectorAll('.curve a')); var cv = document.querySelector('.curve'); states = { d: fresh('d'), p: fresh('p') };
    layer = document.createElement('div'); layer.className = 'bends'; layer.setAttribute('role', 'group'); layer.setAttribute('aria-label', 'Shaping circles. Optional, only for play.'); cv.appendChild(layer);
    bar = document.createElement('div'); bar.className = 'visually-hidden pathhelp'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Change the path. Optional, only for play.');
    bar.innerHTML = '<p>To reshape the path, use Shift and the arrow keys on a stop, or the arrow keys on a circle. Refresh the page to restore it.</p><p role="status"></p>';
    cv.after(bar); said = bar.querySelector('[role=status]');
    tabs.forEach(function (a, n) {
      var i = N - 1 - n; drag(a.querySelector('.knob'), function () { return st().stops[i]; }, { stop: true });
      a.addEventListener('click', function (e) { if (a.querySelector('.knob')._drag) { e.preventDefault(); e.stopPropagation(); } else { active = null; show(); } });
      a.addEventListener('focus', function () { active = null; show(); });
      a.addEventListener('keydown', function (e) { var m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (e.shiftKey && m && !e.altKey && !e.metaKey && !e.ctrlKey) { e.preventDefault(); e.stopPropagation(); nudge(st().stops[i], m); } });
      new MutationObserver(show).observe(a, { attributes: true, attributeFilter: ['aria-selected'] });
    });
    matchMedia('(max-width: 560px)').addEventListener('change', mount); mount();
  }
  return { init: init, draw: draw };
})();
