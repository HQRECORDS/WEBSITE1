/* Tilted cards: vanilla take on React Bits' TiltedCard.
   Springy 3D tilt toward the pointer, lift on hover, moving glare + shadow,
   and a caption that trails the cursor and leans with its speed. */
(function () {
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var AMP = reduced ? 3.6 : 12, SCALE = 1.05, SMOOTH = 0.6;
  var OMEGA = 20 * Math.pow(0.2, SMOOTH), ZETA = 1 - 0.3 * SMOOTH;
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function spring(s, target, w, z, dt) { // semi-implicit Euler
    var a = w * w * (target - s.x) - 2 * z * w * s.v; s.v += a * dt; s.x += s.v * dt;
  }

  document.querySelectorAll('.tilt').forEach(function (card) {
    var body = card.querySelector('.tilt-body'), cap = card.querySelector('.tilt-caption');
    var rx = { x: 0, v: 0 }, ry = { x: 0, v: 0 }, lift = { x: 0, v: 0 }, op = { x: 0, v: 0 }, tip = { x: 0, v: 0 };
    var p = { nx: 0, ny: 0, x: 0, y: 0, vx: 0, inside: false, lastX: 0, lastT: 0 }, cx = 0, cy = 0;
    var raf = 0, last = 0;

    function track(e) {
      var r = card.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
      p.nx = clamp((x - r.width / 2) / (r.width / 2), -1, 1);
      p.ny = clamp((y - r.height / 2) / (r.height / 2), -1, 1);
      if (p.lastT) { var inst = (x - p.lastX) / Math.max(1, t - p.lastT) * 1000; p.vx = p.vx * 0.6 + inst * 0.4; }
      p.x = x; p.y = y; p.lastX = x; p.lastT = t;
    }
    function frame(t) {
      var dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      var steps = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / steps;
      for (var i = 0; i < steps; i++) {
        spring(rx, p.inside ? -p.ny * AMP : 0, OMEGA, ZETA, h);
        spring(ry, p.inside ? p.nx * AMP : 0, OMEGA, ZETA, h);
        spring(lift, p.inside ? 1 : 0, OMEGA, ZETA, h);
        spring(op, p.inside ? 1 : 0, 16, 1, h);
        spring(tip, reduced ? 0 : clamp(-p.vx * 0.012, -14, 14), 18, 0.62, h);
      }
      p.vx *= Math.exp(-dt / 0.08);
      var f = 1 - Math.exp(-dt / 0.035); cx += (p.x - cx) * f; cy += (p.y - cy) * f;

      var s = 1 + (SCALE - 1) * lift.x;
      body.style.transform = 'rotateX(' + rx.x.toFixed(3) + 'deg) rotateY(' + ry.x.toFixed(3) + 'deg) scale(' + s.toFixed(4) + ')';
      card.style.setProperty('--gx', (50 + ry.x / AMP * 40).toFixed(2) + '%');
      card.style.setProperty('--gy', (50 - rx.x / AMP * 40).toFixed(2) + '%');
      card.style.setProperty('--glare', (0.5 * lift.x).toFixed(3));
      card.style.setProperty('--sx', (-ry.x * 1.2).toFixed(2) + 'px');
      card.style.setProperty('--sy', (14 + rx.x * 1.2 + lift.x * 8).toFixed(2) + 'px');
      if (cap) {
        cap.style.opacity = clamp(op.x, 0, 1).toFixed(3);
        cap.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0) rotate(' + tip.x.toFixed(2) + 'deg)';
      }
      var settled = !p.inside && Math.abs(rx.x) < 0.001 && Math.abs(ry.x) < 0.001 && Math.abs(rx.v) < 0.01 && Math.abs(ry.v) < 0.01 && lift.x < 0.001 && op.x < 0.001;
      raf = settled ? 0 : requestAnimationFrame(frame);
    }
    function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }

    card.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'touch') return;
      p.inside = true; p.lastT = 0; track(e); cx = p.x; cy = p.y; wake();
    });
    card.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      if (!p.inside) { p.inside = true; cx = e.clientX - card.getBoundingClientRect().left; cy = e.clientY - card.getBoundingClientRect().top; }
      track(e); wake();
    });
    card.addEventListener('pointerleave', function () { p.inside = false; p.vx = 0; wake(); });
    card.addEventListener('focusin', function () { p.inside = true; p.nx = 0; p.ny = 0; wake(); });
    card.addEventListener('focusout', function () { p.inside = false; wake(); });
  });
})();
