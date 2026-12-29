// The moon, its surface, the lander and Laura's flag. I love you to the moon
"use strict";
const MOON = (() => {
  let seed = 5;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const hash = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
  };
  const fbm = (x, y, n = 4) => { let v = 0, a = .5; for (let i = 0; i < n; i++) { v += a * noise(x, y); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return v; };
  const unit = v => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // a crater: bowl inside, raised rim, gentle apron outside. d is the distance in crater radii
  const crater = d => d < 1 ? -1 + 1.28 * d * d * d : d < 1.9 ? .28 * ((1.9 - d) / .9) ** 2 : 0;

  // ---------- the whole moon, with its real seas and its best known craters ----------
  const SEAS = [[-.3, .52, .31], [.25, .44, .18], [.43, .15, .21], [.79, .29, .1], [-.66, .12, .27], [-.6, .36, .22], [-.55, -.4, .11], [-.24, -.34, .2], [-.4, -.12, .2], [.66, -.07, .14], [.48, -.26, .09], [.05, .2, .1], [0, .81, .1], [-.2, .84, .09], [.2, .8, .09]];
  const BRIGHT = [[-.12, -.68, .05, 1], [-.33, .17, .045, .6], [-.6, .14, .026, .45], [-.67, .4, .025, .5], [.84, -.14, .03, .35], [.55, .62, .03, .25]];   // Tycho, Copernicus, Kepler...
  let ball;
  function sphere() {
    if (ball) return ball;
    seed = 5;
    const r = innerWidth < 600 ? 230 : 320, n = r * 2, h = new Float32Array(n * n), sea = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + .5) / r - 1, v = 1 - (y + .5) / r;
      if (u * u + v * v > 1) continue;
      const wx = (fbm(u * 4 + 9, v * 4 + 9) - .47) * .3, wy = (fbm(u * 4 + 30, v * 4 + 5) - .47) * .3;
      let m = 0;
      for (const [a, b, q] of SEAS) m = Math.max(m, smooth(1.2, .8, Math.hypot(u + wx - a, v + wy - b) / q));
      sea[y * n + x] = m;
      h[y * n + x] = (fbm(u * 16, v * 16) - .5) * .02 * (1 - m * .8);
    }
    const stamp = (cx, cy, size, deep) => {
      const cz = Math.sqrt(Math.max(0, 1 - cx * cx - cy * cy)), R = size * 1.9;
      const m = sea[clamp(Math.floor((1 - cy) * r), 0, n - 1) * n + clamp(Math.floor((cx + 1) * r), 0, n - 1)], k = deep * size * .24 * (1 - m * .7);
      for (let y = Math.max(0, Math.floor((1 - cy - R) * r)); y < Math.min(n, (1 - cy + R) * r); y++)
        for (let x = Math.max(0, Math.floor((cx - R + 1) * r)); x < Math.min(n, (cx + R + 1) * r); x++) {
          const u = (x + .5) / r - 1, v = 1 - (y + .5) / r, q = u * u + v * v;
          if (q < 1) h[y * n + x] += crater(Math.hypot(u - cx, v - cy, Math.sqrt(1 - q) - cz) / size) * k;
        }
    };
    for (let i = 0; i < 1700; i++) {
      const z = rnd(), a = rnd() * 6.2832, k = Math.sqrt(1 - z * z);
      stamp(Math.cos(a) * k, Math.sin(a) * k, Math.min(.13, .011 * Math.pow(rnd() + .004, -.55)), .3 + rnd() * .7);
    }
    for (const [a, b, q] of BRIGHT) stamp(a, b, q, 1.3);
    const c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"), img = g.createImageData(n, n), L = unit([-.5, .36, .79]);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, u = (x + .5) / r - 1, v = 1 - (y + .5) / r, q = Math.hypot(u, v);
      if (q >= 1) continue;
      const z = Math.sqrt(1 - q * q), inside = q < .985;
      const gx = inside ? (h[i + 1] - h[i - 1]) * r / 2 : 0, gy = inside ? (h[i - n] - h[i + n]) * r / 2 : 0;
      const nn = unit([u - gx, v - gy, z]), nl = Math.max(0, dot(nn, L));
      let light = 2 * nl / (nl + z + .05);                             // moon dust scatters light back, so the disc looks flat and bright
      light *= smooth(0, .22, nl);
      let tone = .8 - .4 * sea[i] + (fbm(u * 26 + 50, v * 26) - .47) * .22;
      for (const [a, b, s, k] of BRIGHT) {                              // bright rays thrown out by young craters
        const dx = u - a, dy = v - b, d = Math.hypot(dx, dy) / s, w = Math.atan2(dy, dx);
        const ray = Math.pow(noise(w * 5 + a * 40 + 40, d * .15), 2.2) * 1.5;
        tone += k * (.3 * Math.exp(-d * .6) + .3 * ray * Math.exp(-d / 6) * smooth(.8, 2, d));
      }
      const w = 255 * Math.pow(clamp(tone * light * .98), .85);
      img.data.set([w, w * .985, w * .95, 255 * clamp((1 - q) * r / 1.4)], i * 4);
    }
    g.putImageData(img, 0, 0);
    return ball = c;
  }

  // ---------- the surface: a height map full of craters, seen from standing height ----------
  const SUN = unit([.78, .47, -.4]), EYE = 1.6;                        // right, up, away from us
  function tile(N, size, craters, small, big, rough) {                 // a patch of ground that repeats
    const h = new Float32Array(N * N), cell = size / N, wrap = v => ((v % N) + N) % N;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const u = x / N, v = y / N, w = (a, b) => fbm(a * 9 + 3, b * 9 + 8, 5);
      const s = smooth(.75, 1, u), t = smooth(.75, 1, v);               // blend the edges so it repeats without a seam
      h[y * N + x] = ((w(u, v) * (1 - s) + w(u - 1, v) * s) * (1 - t) + (w(u, v - 1) * (1 - s) + w(u - 1, v - 1) * s) * t) * rough;
    }
    for (let i = 0; i < craters; i++) {
      const R = Math.min(big, small * Math.pow(rnd() + .002, -.6)) / cell, cx = rnd() * N, cy = rnd() * N, deep = R * cell * .3 * (.25 + rnd() * .75);
      for (let y = Math.floor(cy - R * 1.9); y <= cy + R * 1.9; y++) for (let x = Math.floor(cx - R * 1.9); x <= cx + R * 1.9; x++) {
        const d = Math.hypot(x - cx, y - cy) / R;
        if (d < 1.9) h[wrap(y) * N + wrap(x)] += crater(d) * deep;
      }
    }
    const shade = new Float32Array(N * N), across = Math.hypot(SUN[0], SUN[2]), sx = SUN[0] / across, sz = SUN[2] / across, rise = SUN[1] / across * cell;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {           // walk toward the sun: is anything in the way?
      let lit = 1; const h0 = h[y * N + x];
      for (let k = 1; k < 22 && lit > 0; k++) lit = Math.min(lit, 1 - (h[wrap(Math.round(y + sz * k)) * N + wrap(Math.round(x + sx * k))] - h0 - rise * k) / (cell * (.5 + k * .06)));
      shade[y * N + x] = clamp(lit);
    }
    const out = new Float32Array(N * N * 4);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      out.set([h[i], (h[y * N + wrap(x + 1)] - h[y * N + wrap(x - 1)]) / (2 * cell), (h[wrap(y + 1) * N + x] - h[wrap(y - 1) * N + x]) / (2 * cell), shade[i]], i * 4);
    }
    return (x, z, into) => {                                           // height, slope x, slope z, sunlight
      const u = x / cell, v = z / cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
      const p = (wrap(j) * N + wrap(i)) * 4, q = (wrap(j) * N + wrap(i + 1)) * 4, r = (wrap(j + 1) * N + wrap(i)) * 4, s = (wrap(j + 1) * N + wrap(i + 1)) * 4;
      for (let k = 0; k < 4; k++) into[k] = (out[p + k] * (1 - a) + out[q + k] * a) * (1 - b) + (out[r + k] * (1 - a) + out[s + k] * a) * b;
    };
  }

  function surface(g, W, H, d) {
    seed = 77;
    const tall = W < H * .8, horizon = H * .56, landZ = Math.max(19, 9.4 / ((tall ? .5 : .6) * W / H)), landX = (tall ? .21 : .19) * W / H * landZ;
    const flagZ = tall ? 14 : 10.5, flagX = (tall ? -.42 : -.33) * W / H * flagZ;
    const project = (x, y, z) => [W / 2 + x / z * H, horizon + (EYE - y) / z * H];
    const N = W < 600 ? 512 : 768, wide = tile(N * .75, 44, 420, .32, 3.4, .5), near = tile(N, 6.3, 1300, .022, .34, .05);
    const A = [0, 0, 0, 0], B = [0, 0, 0, 0];
    const hill = (x, z) => { const k = smooth(48, 105, z); return k ? k * 30 * Math.pow(fbm(x * .013 + 4.2, z * .013 + 1.3, 5), 1.7) : 0; };
    const level = (x, z) => .1 + (.3 + .6 * smooth(4, 14, z)) * Math.min(smooth(2.5, 8, Math.hypot(x - landX, z - landZ)), smooth(.8, 3, Math.hypot(x - flagX, z - flagZ)));   // flat where we landed
    const height = (x, z) => { wide(x, z, A); return A[0] * level(x, z) - .25 + hill(x, z); };

    const q = Math.min(d, W < 600 ? 1.5 : 1000 / W), cols = Math.ceil(W * q), rows = Math.ceil(H * q), img = new ImageData(cols, rows);
    const zs = []; for (let z = 2.6; z < 170; z += Math.min(z > 45 ? .6 : 9, Math.max(.004, z * z / (EYE * H * q) * .75))) zs.push(z);
    for (let c = 0; c < cols; c++) {
      const su = (c / q - W / 2) / H; let low = rows;
      for (const z of zs) {
        const x = su * z; wide(x, z, A);
        const flat = level(x, z), far = z > 48 ? hill(x, z) : 0, y = A[0] * flat - .25 + far, sy = (horizon + (EYE - y) / z * H) * q;
        if (sy >= low) continue;
        near(x, z, B);
        const fade = 1 / (1 + z * .035);
        let gx = A[1] * flat + B[1] * fade, gz = A[2] * flat + B[2] * fade, sun = (1 - flat + flat * A[3]) * (1 - fade + fade * B[3]);
        if (far) {
          gx = gx * .3 + (hill(x + .7, z) - far) / .7; gz = gz * .3 + (hill(x, z + .7) - far) / .7;
          for (let k = 1; k < 5; k++) sun *= 1 - clamp((hill(x + SUN[0] * k * 3, z + SUN[2] * k * 3) - far - SUN[1] * k * 3) * .5);
        }
        const l = 1 / Math.hypot(gx, 1, gz), lit = Math.max(0, (-gx * SUN[0] + SUN[1] - gz * SUN[2]) * l) * sun;
        const grain = (hash(Math.floor(x * 140), Math.floor(z * 90)) - .5) * .13 * fade, dust = .84 + (fbm(x * .35 + 60, z * .35, 3) - .44) * .45 + grain;
        const w = 255 * Math.pow(clamp(dust * (lit * 1.12 + .035)), .8), from = Math.max(0, Math.floor(sy));
        for (let yy = from; yy < low; yy++) { const p = (yy * cols + c) * 4; img.data[p] = w; img.data[p + 1] = w * .985; img.data[p + 2] = w * .955; img.data[p + 3] = 255; }
        low = from;
      }
    }
    const ground = document.createElement("canvas"); ground.width = cols; ground.height = rows; ground.getContext("2d").putImageData(img, 0, 0);
    g.drawImage(ground, 0, 0, cols / q, rows / q);

    // everything that casts a shadow on the ground
    const shadow = faces => {
      const c = document.createElement("canvas"); c.width = Math.ceil(W); c.height = Math.ceil(H);
      const s = c.getContext("2d"); s.fillStyle = s.strokeStyle = "#050507"; s.lineWidth = 1;
      for (const f of faces) {
        s.beginPath();
        f.forEach(([x, y, z], i) => { const k = y / SUN[1], p = project(x - SUN[0] * k, 0, z - SUN[2] * k); i ? s.lineTo(...p) : s.moveTo(...p); });
        s.closePath(); s.fill(); s.stroke();
      }
      g.globalAlpha = .86; g.drawImage(c, 0, 0, Math.ceil(W), Math.ceil(H)); g.globalAlpha = 1;
    };
    // rocks
    const rocks = [];
    for (let i = 0; i < 60; i++) { const z = 3.4 + Math.pow(rnd(), 1.6) * 34, x = (rnd() - .5) * W / H * z * 1.1, r = Math.min(.02 + z * .016, .03 + Math.pow(rnd(), 4) * .6); if (Math.hypot(x - landX, z - landZ) > 6 && Math.hypot(x - flagX, z - flagZ) > 1.6) rocks.push([x, z, r]); }
    rocks.sort((a, b) => b[1] - a[1]);
    const rock = ([x, z, r]) => {                                       // a broken stone, one flat facet at a time
      const [px, py] = project(x, height(x, z), z), R = r / z * H, n = 9, rim = [], top = [];
      if (R < .7) return;
      g.fillStyle = "rgba(5,5,7,.72)"; g.beginPath(); g.ellipse(px - R * .55, py - R * .04, R * 1.05, R * .3, 0, 0, 7); g.fill();
      for (let i = 0; i < n; i++) {
        const a = i / n * 6.2832, k = .72 + rnd() * .4, up = Math.sin(a);
        rim.push([px + Math.cos(a) * k * R, py - R * .36 + up * k * R * (up > 0 ? .4 : .62)]);
        top.push([px + R * .08 + Math.cos(a) * k * R * .5, py - R * .55 + up * k * R * .3]);
      }
      const facet = (pts, w) => { g.fillStyle = g.strokeStyle = `rgb(${w | 0},${w * .985 | 0},${w * .95 | 0})`; g.lineWidth = .5; g.beginPath(); pts.forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); g.stroke(); };
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = (i + .5) / n * 6.2832; facet([rim[i], rim[j], top[j], top[i]], clamp(128 + Math.cos(a) * 95 - Math.sin(a) * 40 + (rnd() - .5) * 40, 52, 245)); }
      facet(top, 205 + rnd() * 30);
    };
    // boot prints from the lander to the flag
    const prints = () => {
      const steps = Math.min(34, Math.round(Math.hypot(landX - flagX - 2.5, landZ - flagZ - 4.7) / .42));
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1), bend = Math.sin(t * 3.1) * .9, side = i % 2 ? .16 : -.16;
        const z = landZ - 5.2 + (flagZ - .5 - landZ + 5.2) * t - bend * .8 + side * .5, x = landX - 1.4 + (flagX + 1.1 - landX + 1.4) * t + side;
        const [px, py] = project(x, height(x, z), z), w = .15 / z * H, tall = w * .42;
        g.fillStyle = "rgba(255,253,245,.35)"; g.beginPath(); g.ellipse(px - w * .18, py + tall * .3, w * 1.05, tall * 1.1, 0, 0, 7); g.fill();
        g.fillStyle = "rgba(20,20,22,.72)"; g.beginPath(); g.ellipse(px, py, w, tall, 0, 0, 7); g.fill();
      }
    };

    const ship = lander(landX, height(landX, landZ), landZ), cloth = flag(flagX, height(flagX, flagZ), flagZ);
    for (const k of rocks) if (k[1] > landZ) rock(k);
    shadow(ship.map(f => f.pts)); prints(); shadow(cloth.shadow);
    drawFaces(g, ship, project, H);
    for (const k of rocks) if (k[1] <= landZ && k[1] > flagZ) rock(k);
    cloth.draw(g, project, H);
    for (const k of rocks) if (k[1] <= flagZ) rock(k);
  }

  // ---------- the lunar module, built in 3D (metres) ----------
  function lander(X, Y, Z) {
    const faces = [], turn = .78, C = Math.cos(turn), S = Math.sin(turn);
    let part = 0;
    // local space: x right, y up, z toward its front door
    const place = ([x, y, z]) => [X + x * C + z * S, Y + y, Z - (z * C - x * S)];
    const solid = (list, look) => {
      part++;
      const all = list.flat(), mid = [0, 1, 2].map(k => all.reduce((s, p) => s + p[k], 0) / all.length);
      for (const f of list) {
        const [a, b, c] = f, u = [0, 1, 2].map(k => b[k] - a[k]), v = [0, 1, 2].map(k => c[k] - a[k]);
        let n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
        const m = [0, 1, 2].map(k => f.reduce((s, p) => s + p[k], 0) / f.length);
        if (dot(n, [m[0] - mid[0], m[1] - mid[1], m[2] - mid[2]]) < 0) n = n.map(t => -t);
        const N = [n[0] * C + n[2] * S, n[1], -(n[2] * C - n[0] * S)], pts = f.map(place), M = place(m);
        faces.push({ pts, n: N, mid: M, front: dot(N, [M[0], M[1] - EYE, M[2]]) < 0, part, look, depth: Math.hypot(...place(mid)) + (look.push || 0) });
      }
    };
    const loft = (a, b, look) => solid([a, b, ...a.map((p, i) => [p, a[(i + 1) % a.length], b[(i + 1) % a.length], b[i]])], look);
    const ring = (n, r, y, cx = 0, cz = 0, off = .5, sq = 1) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * 6.2832; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * sq]; });
    const box = (x0, x1, y0, y1, z0, z1, look) => loft([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], look);
    const rod = (a, b, r, look) => {
      const w = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), up = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
      const u = unit([w[1] * up[2] - w[2] * up[1], w[2] * up[0] - w[0] * up[2], w[0] * up[1] - w[1] * up[0]]), v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
      const hoop = p => Array.from({ length: 6 }, (_, i) => { const c = Math.cos(i * 1.0472) * r, s = Math.sin(i * 1.0472) * r; return [0, 1, 2].map(k => p[k] + u[k] * c + v[k] * s); });
      loft(hoop(a), hoop(b), look);
    };
    const gold = { col: [222, 158, 52], foil: 1 }, amber = { col: [178, 104, 34], foil: 1 }, black = { col: [38, 38, 44], foil: .4 }, metal = { col: [186, 190, 198] }, panel = { col: [192, 194, 198], seams: 1 }, darkPanel = { col: [96, 99, 108], seams: 1 };

    // engine bell and legs
    loft(ring(14, .78, .62), ring(14, .34, 1.6), { col: [70, 66, 66], push: .1 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), at = (out, y, side = 0) => [s * out + c * side, y, c * out - s * side], back = { ...gold, push: 0 };
      rod(at(2, 3.05), at(4.15, .3), .11, back); rod(at(3.2, 1.5), at(4.15, .3), .075, metal);
      for (const k of [-1, 1]) { rod(at(1.75, 1.65, k * .95), at(3.42, 1.22), .06, back); rod(at(2.0, 2.95, k * .8), at(2.75, 2.1), .045, back); }
      loft(ring(14, .3, .02, at(4.2, 0)[0], at(4.2, 0)[2]), ring(14, .48, .2, at(4.2, 0)[0], at(4.2, 0)[2]), amber);
      if (!i) {                                                          // the ladder, on the front leg
        for (const k of [-.24, .24]) rod([k, 2.95, 2.32], [k, .95, 3.86], .032, { ...metal, push: -.5 });
        for (let j = 0; j < 9; j++) { const t = j / 8; rod([-.24, 2.95 - t * 2, 2.32 + t * 1.54], [.24, 2.95 - t * 2, 2.32 + t * 1.54], .026, { ...metal, push: -.5 }); }
      }
    }
    // descent stage: eight sides wrapped in gold foil
    const eight = (y, r) => [[-.5, 1], [.5, 1], [1, .5], [1, -.5], [.5, -1], [-.5, -1], [-1, -.5], [-1, .5]].map(([x, z]) => [x * r, y, z * r]);
    const sides = (y0, y1, r, looks) => { const a = eight(y0, r), b = eight(y1, r); a.forEach((p, i) => { const j = (i + 1) % 8; solid([[p, a[j], b[j], b[i]], [[0, y0, 0], p, a[j]], [[0, y1, 0], b[i], b[j]]], { ...looks[i % looks.length], push: -.2 }); }); };
    sides(1.55, 2.9, 2.08, [gold, amber]); sides(2.9, 3.12, 2.14, [black]);
    box(-.5, .5, 3.12, 3.2, 1.3, 2.75, { ...metal, push: -.7 });          // the porch
    // ascent stage
    const face = z => [[-.62, 3.45], [.62, 3.45], [1.16, 4.05], [1.16, 4.85], [.72, 5.55], [-.72, 5.55], [-1.16, 4.85], [-1.16, 4.05]].map(([x, y]) => [x, y, z - Math.max(0, y - 4.3) * .28]);
    box(-1.1, 1.1, 3.2, 5.6, -1.9, -1, { ...darkPanel, push: .6 });       // equipment bay
    for (const k of [-1, 1]) loft(ring(10, .72, 3.35, k * 1.45, -.45), ring(10, .72, 4.95, k * 1.45, -.45), { ...(k > 0 ? panel : darkPanel), push: .1 });   // fuel tanks
    box(-1.42, 1.42, 3.3, 5.72, -1, .55, { ...panel, push: 0 });
    loft(face(.5), face(1.85), { ...panel, push: -.6, door: 1 });
    loft(ring(12, .46, 5.7, 0, -.2), ring(12, .42, 6.05, 0, -.2), { col: [120, 123, 130], push: -.1 });   // docking hatch
    for (const x of [-1, 1]) for (const z of [-1.15, .95]) {              // steering thrusters
      rod([x * 1.3, 4.6, z * .8], [x * 1.95, 4.6, z], .05, metal); box(x * 1.95 - .13, x * 1.95 + .13, 4.47, 4.73, z - .13, z + .13, { ...darkPanel, push: -.3 });
      for (const [a, b] of [[0, 1], [0, -1], [1, 0]]) rod([x * 1.95 + a * x * .13, 4.6 + b * .13, z], [x * 1.95 + a * x * .36, 4.6 + b * .36, z], .075, { col: [200, 196, 186], push: -.3 });
    }
    rod([.95, 5.6, -.4], [1.25, 6.75, -.4], .035, metal);                 // dishes and aerials
    loft(ring(14, .07, 6.72, 1.25, -.4), ring(14, .4, 6.92, 1.25, -.4), { col: [226, 226, 222], push: -.2 });
    rod([0, 5.5, 1.1], [0, 6.1, 1.35], .04, metal); loft(ring(12, .06, 6.05, 0, 1.4), ring(12, .3, 6.2, 0, 1.4), { col: [210, 208, 200], push: -.4 });
    for (const [x, z] of [[-1, -.7], [-.7, .3]]) rod([x, 5.7, z], [x * 1.25, 7, z], .018, metal);
    faces.forEach(f => f.place = place);
    return faces;
  }
  function drawFaces(g, faces, project, H) {
    seed = 31;
    for (const f of faces.filter(f => f.front).sort((a, b) => b.depth - a.depth || b.mid[2] - a.mid[2])) {
      const p = f.pts.map(q => project(...q)), { col, foil, seams, door } = f.look, up = f.n[1];
      const sun = Math.max(0, dot(f.n, SUN)), light = .2 + sun * 1.02 + Math.max(0, -up) * .16 + Math.max(0, -f.n[2]) * .12;   // sunlight, plus light bouncing off the dust
      const paint = (k, a = 1) => `rgba(${col.map(c => clamp(c * k, 0, 255) | 0)},${a})`;
      const xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const path = () => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); };
      const s = g.createLinearGradient(x1, y0, x0, y1); s.addColorStop(0, paint(light * 1.12)); s.addColorStop(1, paint(light * .84));
      path(); g.fillStyle = s; g.fill(); g.strokeStyle = s; g.lineWidth = .6; g.stroke();
      const area = (x1 - x0) * (y1 - y0);
      if (foil && area > 60) {                                           // crinkled foil: hundreds of tiny facets
        g.save(); path(); g.clip();
        const n = Math.min(420, area / 9), m = Math.max(1.5, Math.sqrt(area) * .09);
        for (let i = 0; i < n; i++) {
          const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), k = Math.pow(rnd(), 2.4);
          g.fillStyle = k > .72 ? `rgba(255,${225 + rnd() * 25 | 0},170,${(.25 + sun * .6) * foil})` : paint(light * (.45 + k * 1.3), .55);
          g.beginPath(); for (let j = 0; j < 3; j++) g.lineTo(x + (rnd() - .5) * m * 2.4, y + (rnd() - .5) * m * 1.6); g.fill();
        }
        g.restore();
      }
      if (seams && area > 300 && p.length === 4) {                       // panel lines
        g.strokeStyle = "rgba(15,16,20,.45)"; g.lineWidth = Math.max(.5, H / 1400);
        const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        for (const t of [.33, .68]) { g.beginPath(); g.moveTo(...mix(p[0], p[3], t)); g.lineTo(...mix(p[1], p[2], t)); g.stroke(); }
        g.beginPath(); g.moveTo(...mix(p[0], p[1], .5)); g.lineTo(...mix(p[3], p[2], .5)); g.stroke();
      }
      if (door && p.length === 8 && f.n[2] < 0) {                        // windows and the front hatch
        const at = (x, y) => project(...f.place([x, y, 1.86 - Math.max(0, y - 4.3) * .28]));
        const shape = (pts, fill, edge) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...at(...q)) : g.moveTo(...at(...q))); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = Math.max(.8, H / 900); g.stroke(); };
        for (const k of [-1, 1]) { shape([[k * .3, 5.14], [k * .74, 5.0], [k * .36, 4.62]], "#1a2230", "#8f939c"); }
        shape([[-.4, 3.5], [.4, 3.5], [.4, 4.28], [-.4, 4.28]], paint(light * .62), "#c9cbd1");
        shape([[.24, 3.86], [.31, 3.86], [.31, 3.95], [.24, 3.95]], "#e8e8ea", "rgba(0,0,0,0)");
        shape([[-.05, 4.42], [.05, 4.42], [.05, 5.4], [-.05, 5.4]], paint(light * .5), "rgba(0,0,0,0)");
      }
    }
  }

  // ---------- a red flag with one big white heart ----------
  function flag(X, Y, Z) {
    const wide = 2.15, tall = 1.4, top = Y + 3.25, n = 90;
    const wave = u => Math.sin(u * 8.5 + .6) * .11 * (.25 + u), at = (u, v) => [X + u * wide, top - v * tall - Math.sin(u * 7 + 1) * .035 * v - u * .03, Z + wave(u)];
    const pole = [[X - .03, Y, Z], [X + .03, Y, Z], [X + .03, top + .08, Z], [X - .03, top + .08, Z]];
    const shadow = [pole.map(p => [p[0], Math.max(0, p[1] - Y), p[2]])];
    for (let i = 0; i < 20; i++) shadow.push([at(i / 20, 0), at((i + 1) / 20, 0), at((i + 1) / 20, 1), at(i / 20, 1)].map(p => [p[0], p[1] - Y, p[2]]));
    const draw = (g, project, H) => {
      const cw = 860, ch = 560, c = document.createElement("canvas"); c.width = cw; c.height = ch;
      const f = c.getContext("2d");
      f.fillStyle = "#c4122f"; f.fillRect(0, 0, cw, ch);
      f.strokeStyle = "rgba(90,0,16,.55)"; f.lineWidth = 5; f.strokeRect(12, 12, cw - 24, ch - 24);          // hem
      f.translate(cw / 2, ch / 2 + 12); f.scale(12.4, -12.4); f.beginPath();                                  // the classic heart curve
      for (let t = 0; t < 6.2832; t += .02) f.lineTo(16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      f.closePath(); f.fillStyle = "#fffdf8"; f.fill();
      const bar = (a, b, w) => { const s = g.createLinearGradient(a[0] - w, a[1] - w, a[0] + w, a[1] + w); s.addColorStop(0, "#8d9097"); s.addColorStop(.6, "#ffffff"); s.addColorStop(1, "#a9acb3"); g.strokeStyle = s; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
      const w = .075 / Z * H;
      for (let i = 0; i < n; i++) {                                      // the cloth, one narrow fold at a time
        const u = i / n, v = (i + 1) / n, a = project(...at(u, 0)), b = project(...at(v, 0)), e = project(...at(u, 1));
        g.drawImage(c, u * cw, 0, cw / n, ch, a[0], a[1], b[0] - a[0] + .7, e[1] - a[1]);
        const slope = (wave(v) - wave(u)) * n / wide, k = clamp(.5 - slope * .75, 0, 1);
        g.fillStyle = k < .5 ? `rgba(25,0,14,${(.5 - k) * .8})` : `rgba(255,240,225,${(k - .5) * .42})`;
        g.fillRect(a[0], a[1], b[0] - a[0] + .7, e[1] - a[1]);
      }
      const foot = project(X, Y - .05, Z), tip = project(X, top + .1, Z);
      g.strokeStyle = "rgba(10,10,14,.7)"; g.lineWidth = w * 1.9; g.lineCap = "round"; g.beginPath(); g.moveTo(...foot); g.lineTo(...tip); g.stroke();
      bar(foot, tip, w); bar(project(X, top + .02, Z), project(X + wide, top - .02, Z), w * .7);
    };
    return { draw, shadow };
  }
  return { sphere, surface };
})();
