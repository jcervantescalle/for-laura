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

  // textures take UV coordinates from 0 to 1
  const tex = {
    bands: cols => (u, v) => ramp(cols, (v * 2.3 + fbm(u * 14, v * 9) * .35) % 1),
    rock: cols => (u, v) => ramp(cols, fbm(u * 18, v * 12) * 1.5 - .25),
    earth: () => (u, v) => { const land = fbm(u * 9, v * 7), cloud = fbm(u * 16 + 9, v * 14);
      return mix(land > .53 ? [60, 140, 75] : [30, 95, 200], [245, 250, 255], (cloud - .55) * 4); },
    glass: () => (u, v) => (u * 16 % 1 < .06 || v * 9 % 1 < .07) ? [235, 240, 245] : mix([90, 160, 185], [190, 235, 245], fbm(u * 6, v * 6)),
    yarn: c => (u, v) => mix(c, [255, 255, 255], Math.sin(u * 60 + v * 45) * Math.sin(v * 22) > .35 ? .55 : 0),
    snow: () => (u, v) => mix([150, 200, 255], [250, 253, 255], fbm(u * 20, v * 14) * (v * 20 % 1 < .1 ? .4 : 1.2)),
  };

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
      for (const B of balls) { const t = hitSphere(cam, d, B); if (t > 0 && t < best && (!B.dome || cam[1] + d[1] * t > 0)) { best = t; ball = B; } }
      if (ball) {
        const P = [cam[0] + d[0] * best, cam[1] + d[1] * best, cam[2] + d[2] * best];
        const n = norm([P[0] - ball.c[0], P[1] - ball.c[1], P[2] - ball.c[2]]), [u, v] = uvOf(n);
        const dif = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
        const R = [2 * dif * n[0] - L[0], 2 * dif * n[1] - L[1], 2 * dif * n[2] - L[2]], v3 = norm(d);
        const spec = Math.pow(Math.max(0, -(R[0] * v3[0] + R[1] * v3[1] + R[2] * v3[2])), 24) * (ball.shine || .25);
        col = ball.tex(u, v).map(c => c * (.22 + .95 * dif) + 255 * spec);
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

  // one lit, UV-mapped planet as a sprite
  function planet(r, texture, spin = 0) {
    const n = Math.ceil(r * 2), c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"), img = g.createImageData(n, n), L = norm([-.6, .6, .55]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const nx = (x + .5) / r - 1, ny = 1 - (y + .5) / r, q = nx * nx + ny * ny;
      if (q > 1) continue;
      const nz = Math.sqrt(1 - q), [u, v] = uvOf([nx, ny, nz]), dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      img.data.set([...texture((u + spin) % 1, v).map(k => k * (.15 + 1.05 * dif)), 255 * Math.min(1, (1 - q) * r / 2)], (y * n + x) * 4);
    }
    g.putImageData(img, 0, 0);
    return c;
  }
  return { render, planet, tex, fbm };
})();
const PLANETS = {
  "cats.html": RT.tex.bands([[160, 110, 85], [238, 220, 190], [180, 105, 70], [245, 232, 208], [190, 130, 100]]),
  "mars.html": RT.tex.rock([[105, 35, 20], [215, 90, 45], [245, 160, 110]]),
  "neptune.html": RT.tex.bands([[35, 80, 210], [70, 135, 245], [170, 215, 255], [45, 95, 225]]),
  "moon.html": RT.tex.rock([[120, 122, 132], [225, 226, 230], [255, 255, 250]]),
};
