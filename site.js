// Draws the flow-visualization hero: a curved spectral-element mesh, streamlines
// around a cylinder, and a drifting von Karman vortex street in a cool-to-warm map.
{
  const NS = 'http://www.w3.org/2000/svg';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gll = [-1, -0.6547, 0, 0.6547, 1];

  function setup(svg) {
    let vort = [], geo = null, t0 = performance.now();

    function draw() {
      const W = svg.clientWidth, H = svg.clientHeight;
      if (!W || !H) return;
      const cx = W * 0.15, cy = H * 0.5, R = Math.min(H * 0.085, W * 0.055);
      const a = R * 4.3, h = R * 1.2;
      geo = { W, H, cx, cy, R, a, h };
      const nx = W < 520 ? 7 : 11, ny = W < 520 ? 5 : 7;
      const bend = (x, y) => [x + 7 * Math.sin(y / H * Math.PI * 2 + x / W * 3),
                              y + 6 * Math.sin(x / W * Math.PI * 2.4 + y / H * 2)];
      const line = pts => 'M' + pts.map(p => bend(p[0], p[1]).map(v => v.toFixed(1)).join(' ')).join('L');
      let mesh = '';
      for (let i = 0; i <= nx; i++) { const x = i * W / nx; mesh += `<path d="${line(Array.from({length: 25}, (_, k) => [x, k * H / 24]))}"/>`; }
      for (let j = 0; j <= ny; j++) { const y = j * H / ny; mesh += `<path d="${line(Array.from({length: 25}, (_, k) => [k * W / 24, y]))}"/>`; }
      // one element shows its high-order (p=4) Gauss-Lobatto nodes
      const ei = nx - 3, ej = 1, x0 = ei * W / nx, y0 = ej * H / ny, dx = W / nx, dy = H / ny;
      let nodes = '';
      for (const s of gll) for (const r of gll) {
        const [px, py] = bend(x0 + (s + 1) / 2 * dx, y0 + (r + 1) / 2 * dy);
        nodes += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6"/>`;
      }
      // streamlines bent around the cylinder (potential-flow style)
      let stream = '';
      for (let j = 1; j < 12; j++) {
        const yb = j * H / 12; let d = '';
        for (let k = 0; k <= 60; k++) {
          const x = k * W / 60, ry = yb - cy, r2 = (x - cx) ** 2 + ry ** 2;
          const y = yb + R * R * ry / Math.max(r2, R * R) * (x < cx ? 1 : 0.6);
          d += (k ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
        }
        stream += `<path d="${d}"/>`;
      }
      svg.innerHTML = `<defs>
        <radialGradient id="vp"><stop offset="0" stop-color="#ff5a3c" stop-opacity=".95"/><stop offset=".45" stop-color="#d1352b" stop-opacity=".55"/><stop offset="1" stop-color="#b40426" stop-opacity="0"/></radialGradient>
        <radialGradient id="vn"><stop offset="0" stop-color="#6f8cff" stop-opacity=".95"/><stop offset=".45" stop-color="#4a63d6" stop-opacity=".55"/><stop offset="1" stop-color="#3b4cc0" stop-opacity="0"/></radialGradient>
        <radialGradient id="cyl" cx=".35" cy=".3"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9aa6d6"/></radialGradient>
      </defs>
      <g fill="none" stroke="#ffffff" stroke-opacity=".09" stroke-width="1">${mesh}</g>
      <g fill="none" stroke="#cfd8ff" stroke-opacity=".18" stroke-width="1.2">${stream}</g>
      <g id="vs"></g>
      <g fill="#ffd2cb">${nodes}</g>
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#cyl)" stroke="#ffffff" stroke-opacity=".6"/>`;
      const g = svg.querySelector('#vs');
      const n = Math.ceil((W - cx) / (a / 2)) + 3;
      vort = Array.from({length: n}, (_, i) => {
        const e = document.createElementNS(NS, 'ellipse');
        e.setAttribute('fill', i % 2 ? 'url(#vn)' : 'url(#vp)');
        g.appendChild(e); return e;
      });
      if (reduce) step(0);
    }

    function step(now) {
      if (!geo) { if (!reduce) requestAnimationFrame(step); return; }
      const { W, cx, cy, R, a, h } = geo;
      const shift = reduce ? a * 0.3 : ((now - t0) / 1000 * R * 0.9) % a;
      vort.forEach((e, i) => {
        const x = cx + R * 1.6 + (i - 2) * a / 2 + shift;
        const dist = Math.max(0, x - cx - R);
        const grow = Math.min(1, dist / (a * 0.9));
        const rr = R * (0.55 + 0.6 * grow + dist / W * 0.6);
        const y = cy + (i % 2 ? h : -h) * (0.4 + 0.6 * grow);
        e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1));
        e.setAttribute('rx', (rr * 1.25).toFixed(1)); e.setAttribute('ry', rr.toFixed(1));
        e.setAttribute('opacity', (dist < 1 ? 0 : Math.min(1, grow * 1.4) * Math.max(0, 1 - (x - W * 0.8) / (W * 0.3))).toFixed(2));
      });
      if (!reduce) requestAnimationFrame(step);
    }

    const ro = new ResizeObserver(draw);
    ro.observe(svg);
    if (!reduce) requestAnimationFrame(step);
  }

  document.querySelectorAll('svg[data-flow]').forEach(setup);
  // Movie of the week: changes every Sunday at 00:00 Israel time, cycling through the list
  const motw = document.getElementById('motw');
  if (motw) {
    const movies = [
      ['hero-cylinder', 'Large eddy simulation of the turbulent wake behind a circular cylinder, with vortex structures colored by velocity.'],
      ['uq-scramjet', 'UQ scramjet: hydrogen-fueled combustor at an equivalence ratio of 0.8, with fuel plumes in blue and the flame colored by temperature.', 1],
      ['combustor', 'Rotating detonation engine: temperature and numerical schlieren in an annular detonation combustor.'],
      ['jet-impingement', 'Supersonic jet impinging on a curved wall, computed with GPU-accelerated compressible LES.'],
      ['golf-ball', 'Why golf balls have dimples: smooth and dimpled spheres side by side.'],
      ['compression-ramp', 'Cavity scramjet: shocks and turbulent combustion in a cavity-stabilized scramjet.'],
      ['reacting-layer', 'Unwrapped rotating detonation engine: the temperature field and detonation front in 2D.'],
      ['hydrofoil-les', 'Transonic shock buffet: LES of shock buffeting over an airfoil.'],
      ['jet-flat-vs-concave', 'Flat wall versus concave wall: curvature changes how the Mach disk of an impinging jet oscillates.'],
      ['underexpanded-jet', 'Underexpanded jet: shock diamonds and vortex rings at the start of a supersonic jet.'],
      ['rotor-hover', 'Rotor in hover: LES with an actuator line model of a five-bladed rotor wake.'],
      ['airfoil-stall', 'Airfoil at high angle of attack: separated flow and vortex shedding.'],
      ['bluff-body-wake', 'Wake of a cylinder aligned with the flow.'],
      ['race-car', 'Race car aerodynamics: vortex structures around an open-wheel race car and driver.'],
      ['quadcopter', 'Quadcopter in hover: tip vortices and wake from four rotors.'],
      ['delta-wing-lbm', 'NASA High Alpha Research Vehicle (HARV) at high angle of attack, simulated with the lattice Boltzmann method and three levels of grid refinement.'],
      ['multirotor-acoustics', 'Multirotor acoustics: rotor wake vortices and the radiated acoustic pressure.']
    ];
    let day;
    try {
      const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
      day = Date.UTC(+p[0], +p[1] - 1, +p[2]) / 864e5;
    } catch (e) { day = Math.floor(Date.now() / 864e5); }
    const week = Math.floor((day - 3) / 7); // 1970-01-04 was a Sunday
    const m = movies[((week % movies.length) + movies.length) % movies.length];
    if (m[0] !== 'hero-cylinder') {
      motw.poster = 'media/' + m[0] + '.jpg';
      motw.querySelector('source').src = 'media/' + m[0] + '.mp4';
      motw.load();
    }
    if (m[2]) motw.classList.add('wide');
    motw.setAttribute('aria-label', m[1]);
    const cap = document.getElementById('motw-cap');
    if (cap) cap.textContent = m[1];
  }

  // play muted loops only while visible
  const vids = document.querySelectorAll('video[data-loop]');
  if (reduce) vids.forEach(v => { v.removeAttribute('autoplay'); v.controls = true; });
  else {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { rootMargin: '100px' });
    vids.forEach(v => io.observe(v));
  }
  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
}
