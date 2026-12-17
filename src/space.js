// Animated space background: twinkling stars and orbiting planets.
// It reacts to scrolling: planets and stars drift with parallax, and scroll
// speed (up or down) pushes the orbits so the scene feels connected to the page.
export function initSpace(canvas, { reduceMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let w = 0;
  let h = 0;
  let dpr = 1;
  const stars = [];
  const planets = [
    { r: 46, orbitX: 0.34, orbitY: 0.2, speed: 0.045, phase: 0.6, depth: 0.55, hue: [182, 156, 255], ring: true },
    { r: 22, orbitX: 0.22, orbitY: 0.14, speed: -0.07, phase: 2.4, depth: 0.8, hue: [94, 227, 154], ring: false },
    { r: 64, orbitX: 0.46, orbitY: 0.26, speed: 0.025, phase: 4.1, depth: 0.35, hue: [139, 92, 246], ring: false },
    { r: 14, orbitX: 0.14, orbitY: 0.1, speed: 0.12, phase: 1.3, depth: 1, hue: [255, 190, 120], ring: false },
  ];

  let smoothScroll = window.scrollY;
  let velocity = 0; // smoothed scroll velocity (px per frame, signed)
  let spin = 0; // extra orbit angle that accumulates while scrolling
  let raf = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = Math.round(Math.min(220, (w * h) / 9000));
    stars.length = 0;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        z: 0.15 + Math.random() * 0.85,
        tw: Math.random() * Math.PI * 2,
        s: 0.4 + Math.random() * 1.2,
      });
    }
  }

  function drawPlanet(p, x, y) {
    const [r, g, b] = p.hue;
    ctx.save();
    ctx.translate(x, y);
    if (p.ring) {
      ctx.save();
      ctx.rotate(-0.35);
      ctx.strokeStyle = `rgba(${r},${g},${b},0.35)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.9, p.r * 0.5, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const grad = ctx.createRadialGradient(-p.r * 0.35, -p.r * 0.4, p.r * 0.1, 0, 0, p.r);
    grad.addColorStop(0, `rgba(${Math.min(255, r + 60)},${Math.min(255, g + 60)},${Math.min(255, b + 60)},0.95)`);
    grad.addColorStop(0.6, `rgba(${r},${g},${b},0.75)`);
    grad.addColorStop(1, `rgba(${(r * 0.25) | 0},${(g * 0.25) | 0},${(b * 0.25) | 0},0.9)`);
    ctx.fillStyle = grad;
    ctx.shadowColor = `rgba(${r},${g},${b},0.45)`;
    ctx.shadowBlur = p.r * 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (p.ring) {
      ctx.save();
      ctx.rotate(-0.35);
      ctx.strokeStyle = `rgba(${r},${g},${b},0.55)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r * 1.9, p.r * 0.5, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function frame(now, still = false) {
    const delta = window.scrollY - smoothScroll;
    smoothScroll += delta * 0.12;
    velocity += (delta * 0.35 - velocity) * 0.12;
    spin += velocity * 0.0016;

    const t = now / 1000;
    ctx.clearRect(0, 0, w, h);

    // Stars: slow vertical drift, parallax with scroll, twinkle.
    for (const s of stars) {
      let y = (s.y - smoothScroll * 0.18 * s.z + (still ? 0 : t * 4 * s.z)) % h;
      if (y < 0) y += h;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.4 + s.tw);
      ctx.globalAlpha = (0.25 + 0.6 * s.z) * tw;
      ctx.fillStyle = '#ecebf3';
      ctx.beginPath();
      ctx.arc(s.x, y, s.s * s.z, 0, Math.PI * 2);
      ctx.fill();
      // Short streaks while scrolling fast, in the direction of travel.
      if (Math.abs(velocity) > 6) {
        ctx.globalAlpha *= 0.5;
        ctx.fillRect(s.x - 0.4, y, 0.8, -Math.sign(velocity) * Math.min(Math.abs(velocity) * s.z, 40));
      }
    }
    ctx.globalAlpha = 1;

    // Planets: elliptical orbits around a center that moves with the page.
    const cx = w * 0.7;
    const cy = h * 0.42 - smoothScroll * 0.06;
    for (const p of planets) {
      const ang = p.phase + (still ? 0 : t * p.speed) + spin * (0.6 + p.depth);
      const oy = cy - smoothScroll * 0.22 * p.depth;
      const px = cx + Math.cos(ang) * w * p.orbitX;
      const py = oy + Math.sin(ang) * h * p.orbitY;
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, oy, w * p.orbitX, h * p.orbitY, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (py > -150 && py < h + 150) drawPlanet(p, px, py);
    }
  }

  function loop(now) {
    frame(now);
    raf = requestAnimationFrame(loop);
  }

  resize();
  window.addEventListener('resize', () => {
    resize();
    if (reduceMotion) frame(performance.now(), true);
  });
  if (reduceMotion) {
    frame(performance.now(), true);
    window.addEventListener('scroll', () => frame(performance.now(), true), { passive: true });
    return;
  }
  raf = requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) raf = requestAnimationFrame(loop);
  });
}
