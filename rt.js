// A small ray tracer: UV-mapped textures, soft shadows and a denoiser. I love you Laura
"use strict";
const RT = (() => {
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
    return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
  };
  const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1, y * 2.1) * .28 + noise(x * 4.3, y * 4.3) * .17;
  const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const ramp = (cols, t) => { t = Math.max(0, Math.min(.999, t)) * (cols.length - 1); return mix(cols[t | 0], cols[(t | 0) + 1], t % 1); };

  // seamless 3D noise, so UV-mapped planets have no seams or pinched poles
  const h3 = (x, y, z) => { const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
  const n3 = (x, y, z) => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
    const l = (a, b, t) => a + (b - a) * t;
    return l(l(l(h3(i, j, k), h3(i + 1, j, k), u), l(h3(i, j + 1, k), h3(i + 1, j + 1, k), u), v),
      l(l(h3(i, j, k + 1), h3(i + 1, j, k + 1), u), l(h3(i, j + 1, k + 1), h3(i + 1, j + 1, k + 1), u), v), w);
  };
  const f3 = (p, s) => { let v = 0, a = .5; for (let i = 0; i < 5; i++) { v += a * n3(p[0] * s, p[1] * s, p[2] * s); s *= 2.07; a *= .5; } return v; };
  const xyz = (u, v) => [Math.cos((u - .5) * 6.2832) * Math.sin(v * 3.1416), Math.cos(v * 3.1416), Math.sin((u - .5) * 6.2832) * Math.sin(v * 3.1416)];
  const spot = (u, v, cu, cv, ru, rv) => Math.max(0, 1 - Math.hypot((u - cu) / ru, (v - cv) / rv));

  const tex = {
    jupiter: () => (u, v) => {
      const p = xyz(u, v), swirl = f3(p, 4) - .5, y = v + swirl * .07 + (f3(p, 11) - .5) * .025;
      let c = ramp([[150, 125, 110], [196, 160, 128], [236, 222, 198], [168, 110, 76], [240, 230, 208], [186, 128, 90], [244, 232, 210], [206, 168, 130], [238, 224, 200], [160, 112, 84], [226, 208, 180], [140, 122, 112]], y);
      c = mix(c, [120, 80, 60], (f3([p[0], p[1] * 9, p[2]], 3) - .55) * 2);
      const eye = spot(u + swirl * .02, v, .3, .64, .075, .05);
      return mix(c, [188, 80, 55], Math.min(1, eye * 2.5));
    },
    mars: () => (u, v) => {
      const p = xyz(u, v);
      let c = ramp([[120, 55, 35], [186, 92, 52], [214, 122, 70], [230, 160, 105]], f3(p, 2.5) * 1.6 - .3);
      c = mix(c, [85, 50, 42], (f3([p[0] + 5, p[1], p[2]], 2) - .5) * 5);      // dark plains
      c = mix(c, [110, 55, 38], (f3(p, 14) - .58) * 5);                          // craters
      c = mix(c, [90, 35, 22], spot(u, v + (f3(p, 6) - .5) * .08, .42, .52, .16, .012) * 3);   // great canyon
      return mix(c, [250, 248, 245], (Math.abs(v - .5) - .43 + (f3(p, 9) - .5) * .06) * 40);   // ice caps
    },
    neptune: () => (u, v) => {
      const p = xyz(u, v);
      let c = ramp([[40, 75, 180], [62, 112, 226], [74, 134, 240], [56, 100, 212], [38, 70, 172]], v + (f3(p, 3) - .5) * .06);
      c = mix(c, [225, 240, 255], (f3([p[0], p[1] * 7, p[2]], 2.6) - .6) * 6);   // high white clouds
      return mix(c, [22, 40, 115], Math.min(1, spot(u, v, .34, .6, .08, .05) * 2));
    },
    moon: () => (u, v) => {
      const p = xyz(u, v);
      let k = 150 + (f3(p, 6) - .5) * 130 - Math.max(0, f3(p, 1.7) - .48) * 320;
      const q = n3(p[0] * 9, p[1] * 9, p[2] * 9);
      if (q > .68) k += q < .73 ? 55 : -35;
      return [k, k, k * 1.03];
    },
    bands: cols => (u, v) => { const p = xyz(u, v); return ramp(cols, (v * 2.3 + f3(p, 4) * .7) % 1); },
    rock: cols => (u, v) => ramp(cols, f3(xyz(u, v), 5) * 1.7 - .35),
    earth: () => (u, v) => { const p = xyz(u, v), land = f3(p, 2.2), cloud = f3([p[0] + 3, p[1] * 2, p[2]], 3);
      return mix(land > .52 ? mix([45, 115, 55], [160, 140, 95], (f3(p, 6) - .45) * 4) : [18, 70, 165], [245, 250, 255], Math.max((cloud - .52) * 5, (Math.abs(v - .5) - .42) * 20)); },
    glass: () => (u, v) => (u * 16 % 1 < .06 || v * 9 % 1 < .07) ? [235, 240, 245] : mix([90, 160, 185], [190, 235, 245], fbm(u * 6, v * 6)),
    yarn: c => (u, v) => mix(c, [255, 255, 255], Math.sin(u * 60 + v * 45) * Math.sin(v * 22) > .35 ? .55 : 0),
    snow: () => (u, v) => mix([150, 200, 255], [250, 253, 255], fbm(u * 20, v * 14) * (v * 20 % 1 < .1 ? .4 : 1.2)),
  };

  // PBR: Cook-Torrance with a GGX highlight, energy conservation and filmic tone mapping
  const toLin = c => Math.pow(Math.max(0, c) / 255, 2.2), toSrgb = c => 255 * Math.pow(c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14), 1 / 2.2);
  function pbr(albedo, n, v, l, rough) {
    const h = [l[0] + v[0], l[1] + v[1], l[2] + v[2]], hl = Math.hypot(...h);
    const dot = (a, b) => Math.max(0, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]);
    const nl = dot(n, l), nv = dot(n, v) + 1e-4, nh = dot(n, h) / hl, vh = dot(v, h) / hl;
    const a = rough * rough, a2 = a * a, D = a2 / (Math.PI * Math.pow(nh * nh * (a2 - 1) + 1, 2));
    const k = (rough + 1) * (rough + 1) / 8, G = nl / (nl * (1 - k) + k) * (nv / (nv * (1 - k) + k));
    const F = .04 + .96 * Math.pow(1 - vh, 5), spec = D * G * F / (4 * nl * nv + 1e-4);
    return albedo.map(c => toSrgb((toLin(c) * (1 - F) / Math.PI + spec) * nl * 3.6 + toLin(c) * .025));
  }

  function hitSphere(o, d, S) {
    const x = o[0] - S.c[0], y = o[1] - S.c[1], z = o[2] - S.c[2];
    const a = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], b = x * d[0] + y * d[1] + z * d[2], c = x * x + y * y + z * z - S.r * S.r;
    const q = b * b - a * c;
    if (q < 0) return -1;
    const t = (-b - Math.sqrt(q)) / a;
    return t > .001 ? t : -1;
  }
  const norm = v => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
  const uvOf = n => [Math.atan2(n[2], n[0]) / (Math.PI * 2) + .5, Math.acos(Math.max(-1, Math.min(1, n[1]))) / Math.PI];

  // edge-preserving (bilateral) denoiser
  function denoise(buf, w, h) {
    const out = new Float32Array(buf.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 3; let r = 0, g = 0, b = 0, sum = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = (yy * w + xx) * 3, p = buf[j] - buf[i], q = buf[j + 1] - buf[i + 1], k = buf[j + 2] - buf[i + 2];
        const wt = Math.exp(-(dx * dx + dy * dy) / 5 - (p * p + q * q + k * k) / 1800);
        r += buf[j] * wt; g += buf[j + 1] * wt; b += buf[j + 2] * wt; sum += wt;
      }
      out[i] = r / sum; out[i + 1] = g / sum; out[i + 2] = b / sum;
    }
    return out;
  }

  // scene = { W, H, horizon, sun, sky:[colours], hills:[{h, col, seed}], ground:[colours], craters, balls:[] }
  function render(scene, w, h) {
    s = 7;
    const buf = new Float32Array(w * h * 3), L = norm(scene.sun), cam = [0, 1.6, 0], f = h, hy = scene.horizon * h;
    // place a ball using screen fractions: x, y of its centre (or of the ground it sits on), radius and depth
    const balls = scene.balls.map(b => {
      const z = b.on ? 1.6 * f / (b.y * h - hy) : b.z, r = b.r * z;
      return { ...b, r, c: [(b.x * w - w / 2) / f * z, b.on ? r * (b.dome ? 0 : .9) : 1.6 + (hy - b.y * h) / f * z, z] };
    });
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const d = [(px - w / 2) / f, (hy - py) / f, 1];
      let best = d[1] < 0 ? -cam[1] / d[1] : 1e9, ball = null, col;
      for (const B of balls) { if (B.on && !B.dome) continue;          // these only cast a shadow; planet.js paints them round
        const t = hitSphere(cam, d, B); if (t > 0 && t < best && (!B.dome || cam[1] + d[1] * t > 0)) { best = t; ball = B; } }
      if (ball) {
        const P = [cam[0] + d[0] * best, cam[1] + d[1] * best, cam[2] + d[2] * best];
        const n = norm([P[0] - ball.c[0], P[1] - ball.c[1], P[2] - ball.c[2]]), [u, v] = uvOf(n);
        const view = norm([-d[0], -d[1], -d[2]]), albedo = ball.tex(u, v);
        col = pbr(albedo, n, view, L, ball.shine > .5 ? .25 : .8).map((c, i) => c + albedo[i] * .12);
      } else if (d[1] < 0) {                                  // ground, with soft ray-traced shadows
        const x = d[0] * best, z = best, far = Math.min(1, z / 30);
        const bump = fbm(x * 1.3, z * 1.3), dx = fbm(x * 1.3 + .15, z * 1.3) - bump;
        col = ramp(scene.ground, bump * 1.4 - .2);
        let light = .9 - dx * 5 * Math.sign(L[0] || 1);
        if (scene.craters) {
          const cx = Math.floor(x / 1.7), cz = Math.floor(z / 1.7);
          if (hash(cx, cz) > .55) {
            const ox = x / 1.7 - cx - .5, oz = z / 1.7 - cz - .5, q = Math.hypot(ox, oz) / (.18 + hash(cz, cx) * .22);
            if (q < 1.25) light *= q < .85 ? .55 + .5 * Math.max(0, ox * Math.sign(L[0] || 1) * -3 + .3) : 1.35;
          }
        }
        let open = 0;
        for (let k = 0; k < 8; k++) {
          const j = [L[0] + (rnd() - .5) * .22, L[1] + (rnd() - .5) * .22, L[2] + (rnd() - .5) * .22];
          if (!balls.some(B => !B.sky && hitSphere([x, .001, z], j, B) > 0)) open++;
        }
        col = mix(col.map(c => c * light * (.4 + .6 * open / 8)), scene.sky[scene.sky.length - 2], far * far * .8);
      } else {                                                // sky and distant hills
        const up = d[1] / (scene.horizon || .5);
        col = ramp(scene.sky.slice().reverse().slice(1), up);
        for (const H of scene.hills) {
          const top = H.h * (.45 + fbm(d[0] * 2.6 + H.seed, H.seed));
          if (d[1] < top) col = mix(H.col, [255, 255, 255], (fbm(d[0] * 30, d[1] * 30 + H.seed) - .5) * .35 + (top - d[1] < .012 ? .25 : 0));
        }
      }
      buf.set(col, (py * w + px) * 3);
    }
    const clean = denoise(buf, w, h), c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d"), img = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++) img.data.set([clean[i * 3], clean[i * 3 + 1], clean[i * 3 + 2], 255], i * 4);
    g.putImageData(img, 0, 0);
    return c;
  }

  // one lit, UV-mapped planet with an atmosphere, as a sprite
  function planet(r, texture, spin = 0, air, sun = [-.65, .5, .58]) {
    const pad = air ? 1.14 : 1, n = Math.ceil(r * 2), c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"), img = g.createImageData(n, n), L = norm(sun);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const nx = ((x + .5) / r - 1) * pad, ny = (1 - (y + .5) / r) * pad, q = Math.hypot(nx, ny);
      const lit = Math.max(0, (nx * L[0] + ny * L[1]) / (q || 1) * .8 + .35);
      if (q > 1) {                                                   // glow of the atmosphere
        if (air) img.data.set([...air, 230 * lit * Math.pow(Math.max(0, 1 - (q - 1) / (pad - 1)), 2)], (y * n + x) * 4);
        continue;
      }
      const nz = Math.sqrt(1 - q * q), [u, v] = uvOf([nx, ny, nz]);
      let col = pbr(texture((u + spin) % 1, v), [nx, ny, nz], [0, 0, 1], L, .75);
      if (air) col = mix(col, air, Math.pow(1 - nz, 2.5) * lit);
      img.data.set([...col, 255 * Math.min(1, (1 - q) * r / 1.5 + (air ? 1 : 0))], (y * n + x) * 4);
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  return { render, planet, tex, fbm };
})();
const PLANETS = { "cats.html": RT.tex.jupiter(), "mars.html": RT.tex.mars(), "neptune.html": RT.tex.neptune(), "moon.html": RT.tex.moon() };
const AIR = { "cats.html": [235, 205, 170], "mars.html": [255, 150, 100], "neptune.html": [110, 190, 255] };
