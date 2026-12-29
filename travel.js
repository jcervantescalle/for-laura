// Trips between worlds, drawn in characters with motion blur. I love you Laura
"use strict";
let travelling = false;
function travel(kind, dest) {
  if (travelling) return;
  travelling = true;
  const cv = document.createElement("canvas"), g = cv.getContext("2d");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100dvh;z-index:20";
  const W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  document.body.appendChild(cv);
  const flowers = ["flower", "butterfly", "bird"].includes(kind), fine = flowers ? 1 : 3;   // the flower trips keep their original look
  const cell = flowers ? Math.max(5, Math.sqrt(W * H / 15000)) : Math.max(4.5, Math.sqrt(W * H / 26000)), cols = Math.ceil(W / cell), rows = Math.ceil(H / (cell * 1.4));
  const small = document.createElement("canvas"); small.width = cols * fine; small.height = rows * fine;
  const s = small.getContext("2d");
  const screen = document.createElement("canvas"); screen.width = cv.width; screen.height = cv.height;
  const gpu = typeof AsciiGL === "function" ? AsciiGL(screen, flowers) : null;
  if (gpu) gpu.size(cols, rows, fine);
  const U = Math.min(W / 260, H / 560), rand = (a, b = 0) => b + Math.random() * (a - b), clamp = x => Math.max(0, Math.min(1, x));
  const oval = (x, y, rx, ry, c, rot = 0) => { s.fillStyle = c; s.beginPath(); s.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, 7); s.fill(); };
  const poly = (c, p) => { s.fillStyle = c; s.beginPath(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.fill(); };
  const stars = Array.from({ length: 130 }, () => [rand(W), rand(H), rand(1.6, .4)]);
  const smoke = [];
  const world = kind === "moon" ? MOON.sphere() : dest && PLANETS[dest] ? RT.planet(Math.min(230, Math.max(W, H) * .3), PLANETS[dest], 0, AIR[dest]) : null;

  const box = (c, x, y, w, h) => { s.fillStyle = c; s.fillRect(x, y, w, h); };
  const shade = (x, w, a, b, c) => { const gr = s.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, b); gr.addColorStop(.35, a); gr.addColorStop(1, c); return gr; };
  const fire = [];
  function burn(x, y, width, blue, n) {                     // thousands of glowing particles
    for (let i = 0; i < n; i++) fire.push({ x: x + rand(width, -width) * .5 * U, y, vx: rand(1.3, -1.3) * U, vy: rand(13, 7) * U, age: 0, life: rand(24, 10), r: rand(width * .5, width * .2) * U, blue });
  }
  function drawFire() {
    for (let i = fire.length - 1; i >= 0; i--) {
      const p = fire[i];
      if (++p.age >= p.life) { fire.splice(i, 1); continue; }
      p.x += p.vx + rand(1.4, -1.4) * U; p.y += p.vy;
    }
    // red smoke-fire first, then orange, yellow and the white-hot core on top
    for (const [from, to, red, blue, size] of [[.55, 1, "rgba(190,30,0,.55)", "rgba(30,60,220,.5)", 1.25], [.3, .55, "rgba(255,85,0,.9)", "rgba(50,120,255,.85)", 1], [.12, .3, "rgb(255,175,0)", "rgb(90,185,255)", .75], [0, .12, "rgb(255,245,160)", "rgb(220,245,255)", .5]])
      for (const p of fire) { const k = p.age / p.life; if (k >= from && k < to) oval(p.x, p.y, p.r * size * (1 - k * .4), p.r * size * (1.5 - k * .6), p.blue ? blue : red); }
  }
  function glow(x, y, r, rgb, a) {
    const gr = s.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    s.fillStyle = gr; s.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function solidBooster(x, y, turn) {
    s.save(); s.translate(x, y); s.rotate(turn);
    const white = shade(0, 22 * U, "#ffffff", "#c9ced8", "#6d7484");
    s.fillStyle = white; s.fillRect(-11 * U, -80 * U, 22 * U, 178 * U);
    poly(white, [[-11 * U, -80 * U], [0, -116 * U], [11 * U, -80 * U]]);
    for (const k of [-70, -20, 30, 78]) box("#2d313c", -11 * U, k * U, 22 * U, 4 * U);
    poly("#565c6a", [[-9 * U, 98 * U], [9 * U, 98 * U], [15 * U, 112 * U], [-15 * U, 112 * U]]);
    s.restore();
  }
  function tank(x, y, turn) {
    s.save(); s.translate(x, y); s.rotate(turn);
    const orange = shade(0, 50 * U, "#ff9a3c", "#c4621c", "#6e3008");
    s.fillStyle = orange; s.fillRect(-25 * U, -105 * U, 50 * U, 195 * U);
    s.beginPath(); s.moveTo(-25 * U, -105 * U); s.quadraticCurveTo(-22 * U, -150 * U, 0, -168 * U); s.quadraticCurveTo(22 * U, -150 * U, 25 * U, -105 * U); s.fill();
    oval(0, 90 * U, 25 * U, 10 * U, orange);
    for (const k of [-60, 0, 62]) box("#8a3f0c", -25 * U, k * U, 50 * U, 4 * U);
    s.restore();
  }
  function orbiter(x, y, turn) {
    s.save(); s.translate(x, y); s.rotate(turn);
    const white = shade(0, 36 * U, "#ffffff", "#d5dae4", "#7c8496");
    for (const k of [-1, 1]) {
      poly("#dfe3ec", [[k * 14 * U, -5 * U], [k * 28 * U, 30 * U], [k * 74 * U, 80 * U], [k * 74 * U, 95 * U], [k * 14 * U, 92 * U]]);
      poly("#20232c", [[k * 14 * U, -5 * U], [k * 28 * U, 30 * U], [k * 74 * U, 80 * U], [k * 64 * U, 80 * U], [k * 22 * U, 34 * U]]);
      oval(k * 16 * U, 82 * U, 9 * U, 20 * U, "#c3c9d6");
    }
    s.fillStyle = white; s.fillRect(-17 * U, -62 * U, 34 * U, 158 * U);
    s.beginPath(); s.moveTo(-17 * U, -62 * U); s.quadraticCurveTo(-15 * U, -100 * U, 0, -106 * U); s.quadraticCurveTo(15 * U, -100 * U, 17 * U, -62 * U); s.fill();
    oval(0, -100 * U, 8 * U, 8 * U, "#15171d");
    for (const k of [-1, 1]) poly("#0d1630", [[k * 2 * U, -82 * U], [k * 14 * U, -74 * U], [k * 12 * U, -66 * U], [k * 2 * U, -70 * U]]);
    box("#8d95a8", -1.5 * U, -50 * U, 3 * U, 120 * U);
    poly("#b9bfcd", [[-4 * U, 40 * U], [4 * U, 40 * U], [5 * U, 100 * U], [-5 * U, 100 * U]]);
    for (const [ex, ey] of [[-11, 100], [11, 100], [0, 94]]) poly("#4a505e", [[(ex - 5) * U, ey * U], [(ex + 5) * U, ey * U], [(ex + 8) * U, (ey + 13) * U], [(ex - 8) * U, (ey + 13) * U]]);
    s.restore();
  }
  function falcon(x, y, first) {                             // a white rocket with a crew capsule on top
    const white = shade(x, 30 * U, "#ffffff", "#cfd4de", "#6f7688");
    if (first) {
      box(white, x - 15 * U, y - 20 * U, 30 * U, 130 * U); box("#1c1f27", x - 15 * U, y - 34 * U, 30 * U, 14 * U);
      for (const k of [-1, 1]) { box("#8d94a4", x + (k > 0 ? 15 : -27) * U, y - 34 * U, 12 * U, 8 * U);
        poly("#20242e", [[x + k * 15 * U, y + 70 * U], [x + k * 27 * U, y + 116 * U], [x + k * 15 * U, y + 108 * U]]); }
      box("#3c414d", x - 12 * U, y + 110 * U, 24 * U, 8 * U);
    }
    box(white, x - 15 * U, y - 92 * U, 30 * U, 58 * U);
    dragon(x, y - 106 * U, 1);
  }
  function dragon(x, y, k) {                                  // the capsule and its trunk
    const u = U * k, white = shade(x, 34 * u, "#ffffff", "#d0d5df", "#737a8c");
    box("#e8ebf2", x - 15 * u, y - 4 * u, 30 * u, 22 * u); box("#152850", x - 15 * u, y - 4 * u, 13 * u, 22 * u);
    poly(white, [[x - 17 * u, y - 4 * u], [x - 9 * u, y - 34 * u], [x + 9 * u, y - 34 * u], [x + 17 * u, y - 4 * u]]);
    oval(x, y - 34 * u, 9 * u, 6 * u, white);
    for (const i of [-1, 1]) oval(x + i * 6 * u, y - 18 * u, 2.6 * u, 3.4 * u, "#0d1630");
  }
  function astronaut(x, y, k, step) {
    const u = U * k, white = shade(x, 30 * u, "#ffffff", "#dde2ec", "#8b93a8");
    box("#7d869c", x - 17 * u, y - 46 * u, 11 * u, 30 * u);
    for (const i of [-1, 1]) { const swing = Math.sin(step) * i * 8 * u;
      s.strokeStyle = "#e4e8f0"; s.lineWidth = 9 * u; s.lineCap = "round";
      s.beginPath(); s.moveTo(x, y - 20 * u); s.lineTo(x + swing, y); s.stroke();
      s.beginPath(); s.moveTo(x, y - 38 * u); s.lineTo(x + i * 14 * u - swing * .5, y - 24 * u); s.stroke();
      oval(x + swing + 3 * u, y + 2 * u, 7 * u, 4 * u, "#444a58"); }
    oval(x, y - 32 * u, 12 * u, 18 * u, white); box("#e8702a", x - 6 * u, y - 34 * u, 12 * u, 5 * u);
    oval(x, y - 56 * u, 14 * u, 13 * u, white); oval(x + 3 * u, y - 56 * u, 9 * u, 8 * u, "#20355f"); oval(x + 6 * u, y - 59 * u, 2.5 * u, 2.5 * u, "#bfe4ff");
  }
  function tower(x, ground, h, t) {
    s.strokeStyle = "#a4432e"; s.lineWidth = 4 * U;
    for (const k of [0, 30]) { s.beginPath(); s.moveTo(x + k * U, ground); s.lineTo(x + k * U, ground - h); s.stroke(); }
    for (let y = 0; y < h - 20 * U; y += 26 * U) { s.beginPath(); s.moveTo(x, ground - y); s.lineTo(x + 30 * U, ground - y - 26 * U); s.moveTo(x + 30 * U, ground - y); s.lineTo(x, ground - y - 26 * U); s.stroke(); }
    if (Math.sin(t * 8) > 0) glow(x + 15 * U, ground - h, 16 * U, "255,60,40", 1);
    for (const k of [-1, 1]) { glow(W / 2 + k * 110 * U, ground, 60 * U, "255,240,200", .5); }
  }
  function earth(cy, r) {
    const gr = s.createRadialGradient(W / 2 - r * .2, cy - r * .9, r * .1, W / 2, cy, r);
    gr.addColorStop(0, "#6fd0ff"); gr.addColorStop(.6, "#1c62c8"); gr.addColorStop(1, "#06204d");
    glow(W / 2, cy, r * 1.08, "120,200,255", .55); oval(W / 2, cy, r, r, gr);
    for (let i = 0; i < 40; i++) { const a = -2.6 + (i * .618 % 1) * 2.1, d = r * (.72 + (i * .37 % 1) * .26);
      oval(W / 2 + Math.cos(a) * d, cy + Math.sin(a) * d, (10 + i % 6 * 6) * U, (3 + i % 4 * 2) * U, i % 3 ? "rgba(255,255,255,.65)" : "#3f8f55", a + 1.57); }
  }
  function smokePuffs(x, y, lift, make) {
    if (make) for (let i = 0; i < 5; i++) smoke.push({ x: x + rand(36, -36) * U, y, vx: rand(7, -7) * U, r: rand(20, 8) * U, age: 0 });
    for (let i = smoke.length - 1; i >= 0; i--) { const p = smoke[i]; p.age++; p.x += p.vx; p.r += .9 * U; p.y += lift;
      if (p.age > 70) { smoke.splice(i, 1); continue; }
      oval(p.x, p.y, p.r, p.r * .75, `rgba(215,210,215,${.42 * (1 - p.age / 70)})`); oval(p.x - p.r * .2, p.y - p.r * .2, p.r * .5, p.r * .4, `rgba(255,140,50,${.45 * (1 - p.age / 25)})`); }
  }
  function label(x, y, text, color) {                       // plain lettering, written crisply on top
    g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.fillStyle = color; g.font = `bold ${13 * U}px Courier New, monospace`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 0); g.restore();
  }
  function starfield(speed) {
    s.strokeStyle = "#dfe6ff";
    for (const p of stars) {
      p[1] += p[2] * speed; if (p[1] > H) { p[1] -= H; p[0] = rand(W); }
      s.lineWidth = p[2] * cell * .35; s.beginPath(); s.moveTo(p[0], p[1]); s.lineTo(p[0], p[1] - Math.max(cell * .35, p[2] * speed * 2.5)); s.stroke();
    }
  }
  function launch(t) {                                      // the space shuttle
    const up = clamp((t - 1.8) / 2.6), space = clamp((t - 2.6) / 2), arrive = clamp((t - 5.8) / 2.1);
    const sky = [40 * (1 - space), 105 * (1 - space), 195 * (1 - space) + 10].map(v => v | 0);
    box(`rgba(${sky},${t < 1.8 ? 1 : .5})`, 0, 0, W, H);                  // leftover frames make the motion blur
    if (space > 0) { s.globalAlpha = space; starfield(t > 5.8 ? 26 * (1 - arrive * .5) : 3 + up * 16); s.globalAlpha = 1; }
    const shake = t > 1 && t < 3.4 ? rand(3.5, -3.5) * U : 0;
    let x = W / 2 + shake, y = H * .62 - up * up * H * .1, scale = 1;
    const ground = H * .62 + 116 * U + up * up * H * 1.6, solid = t < 4.3, tanked = t < 5.4;
    if (ground < H + 320 * U) {
      box("#1d5c30", 0, ground, W, H); box("#8b93a5", W / 2 - 95 * U, ground - 8 * U, 190 * U, 20 * U);
      tower(W / 2 - 108 * U, ground, 270 * U, t);
    }
    if (t > .9 && t < 3.8) smokePuffs(W / 2, Math.min(ground, y + 200 * U), up * 11 + .4, true); else smokePuffs(0, 0, up * 11, false);
    if (arrive > 0 && world) {
      const r = (40 + arrive * arrive * 170) * U, py = H * (.18 + arrive * .24);
      s.drawImage(world, W / 2 - r * 1.14, py - r * 1.14, r * 2.28, r * 2.28);
      y = H * .62 - arrive * (H * .62 - py); scale = 1 - arrive * .85;
    }
    if (t > 1) {
      if (solid) { glow(x, y + 150 * U, 140 * U, "255,110,0", .45); for (const k of [-1, 1]) burn(x + k * 36 * U, y + 112 * U, 24, false, 9); }
      burn(x, y + 108 * U * scale, (solid ? 20 : 15) * scale, true, solid ? 4 : 6);
    }
    drawFire();
    const sep = clamp((t - 4.3) / 1.1), drop = clamp((t - 5.4) / 1);
    if (tanked || drop < 1) tank(x, y + drop * drop * 420 * U, drop * .9);
    if (solid || sep < 1) for (const k of [-1, 1]) solidBooster(x + k * (36 + sep * 130) * U, y + sep * sep * 380 * U, k * sep * 1.6);
    s.save(); s.translate(x, y); s.scale(scale, scale); orbiter(0, 0, 0); s.restore();
    return { text: t < .5 ? "3" : t < .9 ? "2" : t < 1.3 ? "1" : t < 3 ? "liftoff!" : t < 4.3 ? "climbing..." : t < 5.4 ? "booster separation" : t < 5.8 ? "tank separation" : "arriving...",
      labels: scale > .8 ? [[x, y + 30 * U, "NASA", "#14181f"]] : [] };
  }
  function proxima(t) {                                     // astronaut, rocket, space station, warp
    const labels = [];
    if (t < 5.4) {
      const up = clamp((t - 3) / 2.2);
      box(`rgba(${18 * (1 - up)},${28 * (1 - up)},${70 * (1 - up) + 8},${t < 3 ? 1 : .5})`, 0, 0, W, H);
      starfield(.3 + up * 14);
      const ground = H * .76 + up * up * H * 1.5, x = W / 2, y = H * .76 - 118 * U - up * up * H * .2;
      if (ground < H + 300 * U) { box("#2b3340", 0, ground, W, H); box("#8b93a5", x - 60 * U, ground - 6 * U, 120 * U, 16 * U); tower(x - 80 * U, ground, 250 * U, t);
        if (t < 2.6) box("#c9ced9", x - 62 * U, ground - 28 * U, 48 * U, 7 * U); }
      if (t > 2.8) { smokePuffs(x, Math.min(ground, y + 190 * U), up * 11 + .4, t < 4.4); glow(x, y + 150 * U, 100 * U, "255,110,0", .45); burn(x, y + 116 * U, 24, false, 12); }
      drawFire(); falcon(x, y, true);
      labels.push([x, y + 40 * U, "SpaceX", "#14181f"]);
      if (t < 2.6) { const k = clamp(t / 2.2); astronaut(x + (1 - k) * 110 * U - 4 * U, ground - 10 * U, 1.15 * (1 - clamp((t - 2.2) / .4) * .8), t * 9); }
      return { text: t < 2.6 ? "boarding..." : "liftoff!", labels };
    }
    if (t < 9.6) {                                            // the International Space Station
      const k = clamp((t - 5.4) / 2.8), out = clamp((t - 8.4) / 1.2), sy = H * .34, sx = W / 2;
      box("#02030c", 0, 0, W, H); starfield(.15); earth(H * 1.45, H * .72);
      box("#c9ced8", sx - 125 * U, sy - 4 * U, 250 * U, 8 * U);
      for (let i = -12; i < 12; i++) box("#6d7486", sx + i * 10.4 * U, sy - 4 * U, 2 * U, 8 * U);
      for (const i of [-118, -88, 62, 92]) for (const v of [-66, 8]) {
        box("#d99a2b", sx + i * U, sy + v * U, 26 * U, 58 * U);
        for (let n = 1; n < 6; n++) box("#4a2f10", sx + i * U, sy + (v + n * 10) * U, 26 * U, 2 * U);
        box("#f4d58a", sx + (i + 12) * U, sy + v * U, 2 * U, 58 * U);
      }
      for (const i of [-44, 24]) box("#eef1f6", sx + i * U, sy - 48 * U, 20 * U, 42 * U);
      const hull = shade(sx, 34 * U, "#ffffff", "#c6ccd8", "#697082");
      box(hull, sx - 17 * U, sy - 34 * U, 34 * U, 92 * U); for (const v of [-20, 8, 36]) box("#7d8598", sx - 17 * U, sy + v * U, 34 * U, 3 * U);
      for (const i of [-1, 1]) { box("#e8ebf2", sx + (i > 0 ? 17 : -47) * U, sy + 14 * U, 30 * U, 20 * U); oval(sx + i * 32 * U, sy + 24 * U, 4 * U, 4 * U, "#152850"); }
      box("#8d95a8", sx - 8 * U, sy + 58 * U, 16 * U, 9 * U);
      const dy = H * .8 + (sy + 102 * U - H * .8) * k * k * (3 - 2 * k);
      if (k < 1) for (const i of [-1, 1]) if (Math.random() < .45) oval(sx + i * rand(26, 17) * U, dy - rand(20, 0) * U, 4 * U, 2 * U, "#cfe8ff");
      dragon(sx, dy, 1.15);
      if (t > 8.4) { const a = out * 2.4; astronaut(sx + 30 * U + Math.sin(a) * 45 * U, sy + 90 * U + out * 30 * U, .75, t * 3);
        s.strokeStyle = "#ffd23f"; s.lineWidth = 2 * U; s.beginPath(); s.moveTo(sx, sy + 62 * U); s.quadraticCurveTo(sx + 50 * U, sy + 40 * U, sx + 30 * U + Math.sin(a) * 45 * U, sy + 60 * U + out * 30 * U); s.stroke(); }
      return { text: t < 8.2 ? "approaching the ISS..." : t < 8.6 ? "docked!" : "a quick hello at the station", labels };
    }
    const k = clamp((t - 9.6) / 2.6), cx = W / 2, cy = H * .46;               // warp to the red star
    box("rgba(3,0,12,.28)", 0, 0, W, H);
    for (let i = 0; i < 90; i++) { const a = i * 2.39996, d = ((i * .618 % 1) + k * (2 + i % 3)) % 1, far = Math.hypot(W, H) * .62;
      s.strokeStyle = `hsl(${i % 3 ? 220 : 15},90%,${55 + d * 40}%)`; s.lineWidth = cell * (.5 + d);
      s.beginPath(); s.moveTo(cx + Math.cos(a) * d * far, cy + Math.sin(a) * d * far); s.lineTo(cx + Math.cos(a) * d * d * far * 1.6, cy + Math.sin(a) * d * d * far * 1.6); s.stroke(); }
    glow(cx, cy, (30 + k * k * 420) * U, "255,70,30", .95); glow(cx, cy, (12 + k * k * 170) * U, "255,225,160", 1);
    return { text: "to Proxima Centauri...", labels };
  }
  function toMoon(t) {                                      // the real moon swells until it fills the view
    const k = clamp(t / 3), e = k * k * (3 - 2 * k), cx = W * (.8 - .3 * e), cy = H * (.13 + .37 * e), r = 22 + Math.pow(k, 2.6) * Math.hypot(W, H) * .6;
    box(`rgba(0,0,6,${t < .4 ? .25 : 1})`, 0, 0, W, H);
    s.lineCap = "round";
    for (let i = 0; i < 150; i++) {                        // stars rushing past
      const a = i * 2.39996, d = ((i * 37 % 101) / 101 + k * 1.4) % 1, far = Math.max(W, H) * .8, from = Math.max(0, d - .012 - k * .05 * d);
      s.strokeStyle = `rgba(225,232,255,${d})`; s.lineWidth = .8 + d * 1.6;
      s.beginPath(); s.moveTo(W / 2 + Math.cos(a) * from * far, H / 2 + Math.sin(a) * from * far); s.lineTo(W / 2 + Math.cos(a) * d * far, H / 2 + Math.sin(a) * d * far); s.stroke();
    }
    s.imageSmoothingQuality = "high"; s.drawImage(world, cx - r, cy - r, r * 2, r * 2);
    return { text: "flying to the moon...", labels: [] };
  }
  function butterfly(x, y, size, hue, flap) {
    for (const k of [-1, 1]) { oval(x + k * size * flap * .6, y - size * .25, size * flap * .65, size * .45, `hsl(${hue},95%,62%)`, k * -.5);
      oval(x + k * size * flap * .4, y + size * .35, size * flap * .4, size * .32, `hsl(${hue + 30},95%,70%)`, k * .5); }
    oval(x, y, size * .08, size * .55, "#f4e6c8");
  }
  function dive(t, k) {                                     // flower, butterfly or bird
    s.fillStyle = `rgba(2,0,12,${t < .1 ? .6 : .3})`; s.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, big = Math.hypot(W, H);
    if (kind === "flower") {
      for (let ring = 0; ring < 4; ring++) {
        const r = big * Math.pow(clamp(k * 1.5 - ring * .16), 1.7);
        for (let i = 0; i < 10; i++) { const a = i * .628 + t * (ring % 2 ? 1.4 : -1.1) + ring;
          oval(cx + Math.cos(a) * r * .55, cy + Math.sin(a) * r * .55, r * .48, r * .17, `hsl(${[330, 285, 25, 48][ring]},95%,${52 + (i % 2) * 14}%)`, a); }
        oval(cx, cy, r * .14, r * .14, "#ffd23f");
      }
    } else if (kind === "butterfly") {
      for (let i = 0; i < 44; i++) { const u = clamp(k * 1.7 - (i % 11) * .06);
        if (u > 0) butterfly(-80 + u * (W + 160) + Math.sin(i * 7) * 60, (i * .618 % 1) * H + Math.sin(t * 6 + i) * 30 - u * 60, (20 + (i % 5) * 12 + u * 40) * U, (i * 47) % 360, .25 + .75 * Math.abs(Math.sin(t * 13 + i))); }
    } else {                                                // hummingbird rushing past
      const x = -150 * U + k * (W + 300 * U), y = cy + Math.sin(k * 6) * 60 * U;
      for (let w = 0; w < 4; w++) oval(x - 10 * U, y - 45 * U, 22 * U, 75 * U, "rgba(150,230,255,.45)", Math.sin(t * 40 + w) * .9);
      poly("#1f9d78", [[x - 130 * U, y + 30 * U], [x - 40 * U, y - 10 * U], [x - 30 * U, y + 20 * U]]);
      oval(x, y, 62 * U, 34 * U, "#2fd39a", -.25); oval(x + 52 * U, y - 24 * U, 30 * U, 28 * U, "#1fb58a"); oval(x + 46 * U, y - 4 * U, 22 * U, 17 * U, "#ff3f7a");
      oval(x + 62 * U, y - 30 * U, 6 * U, 6 * U, "#fff"); poly("#e8d9b0", [[x + 78 * U, y - 26 * U], [x + 150 * U, y - 16 * U], [x + 78 * U, y - 17 * U]]);
      for (let i = 0; i < 40; i++) oval((i * 97 + t * 900) % W, (i * .618 % 1) * H, 30, 2, `hsl(${150 + i % 5 * 20},90%,65%)`);
    }
  }

  const length = kind === "rocket" ? 8.1 : kind === "proxima" ? 12.2 : kind === "moon" ? 3.1 : 2.4, start = performance.now();
  const long = length > 3;
  if (typeof whoosh === "function") {
    if (kind === "rocket") setTimeout(whoosh, 900);
    if (kind === "proxima") { setTimeout(whoosh, 2800); setTimeout(whoosh, 9400); }
  }
  let done = false;
  const arrive = () => { if (!done) { done = true; location.href = dest; } };
  if (long) setTimeout(() => cv.addEventListener("click", arrive), 700);
  function frame(now) {
    if (!cv.isConnected) return;
    const t = (now - start) / 1000;
    s.setTransform(cols * fine / W, 0, 0, rows * fine / H, 0, 0);
    const info = kind === "rocket" ? launch(t) : kind === "proxima" ? proxima(t) : kind === "moon" ? toMoon(t) : (dive(t, clamp(t / length)), null);
    if (gpu) { gpu.draw(small); g.drawImage(screen, 0, 0, W, H); }
    else { g.imageSmoothingEnabled = !flowers; g.drawImage(small, 0, 0, W, H); }
    if (info) {
      for (const l of info.labels) label(...l);
      g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "italic 24px Georgia, serif"; g.shadowColor = "#000"; g.shadowBlur = 8;
      g.fillText(info.text, W / 2, H * .08, W - 20); g.font = "13px Georgia, serif"; g.fillText("tap to skip", W / 2, H - 16); g.shadowBlur = 0;
    }
    if (t < length) requestAnimationFrame(frame); else arrive();
  }
  requestAnimationFrame(frame);
}
addEventListener("pageshow", e => {                        // coming back with the back button
  if (!e.persisted) return;
  travelling = false; document.querySelectorAll("canvas[style*='z-index']").forEach(c => c.remove());
});
