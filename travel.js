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
  const cell = Math.max(6, Math.round(Math.sqrt(W * H / 7000))), cols = Math.ceil(W / cell), rows = Math.ceil(H / (cell * 1.4));
  const small = document.createElement("canvas"); small.width = cols; small.height = rows;
  const s = small.getContext("2d", { willReadFrequently: true });
  const U = Math.min(W, H * .8) / 400, rand = (a, b = 0) => b + Math.random() * (a - b), clamp = x => Math.max(0, Math.min(1, x));
  const oval = (x, y, rx, ry, c, rot = 0) => { s.fillStyle = c; s.beginPath(); s.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, 7); s.fill(); };
  const poly = (c, p) => { s.fillStyle = c; s.beginPath(); p.forEach((q, i) => i ? s.lineTo(...q) : s.moveTo(...q)); s.fill(); };
  const stars = Array.from({ length: 130 }, () => [rand(W), rand(H), rand(1.6, .4)]);
  const smoke = [];
  const world = dest && PLANETS[dest] ? RT.planet(Math.min(300, Math.max(W, H) * .35), PLANETS[dest]) : null;

  function booster(x, y, turn) {
    s.save(); s.translate(x, y); s.rotate(turn);
    poly("#f4f6fa", [[-9 * U, -55 * U], [0, -78 * U], [9 * U, -55 * U], [9 * U, 66 * U], [-9 * U, 66 * U]]);
    s.fillStyle = "#3a3f4c"; s.fillRect(-9 * U, -20 * U, 18 * U, 6 * U); s.restore();
  }
  function flame(x, y, size) {
    for (const [len, w, c] of [[rand(150, 120), 17, "#ff5a14"], [rand(105, 85), 12, "#ffb020"], [rand(60, 45), 7, "#fff6c8"]])
      poly(c, [[x - w * U * size, y], [x, y + len * U * size], [x + w * U * size, y]]);
  }
  function rocket(x, y, sep, burning) {                    // an orange core, two white boosters, a white capsule
    if (burning) { flame(x, y + 78 * U, 1.1); if (sep < .01) for (const k of [-1, 1]) flame(x + k * 30 * U, y + 66 * U, .75); }
    for (const k of [-1, 1]) booster(x + k * (30 + sep * 120) * U, y + sep * sep * 260 * U, k * sep * 1.4);
    s.fillStyle = "#e0782a"; s.fillRect(x - 20 * U, y - 75 * U, 40 * U, 150 * U);
    s.fillStyle = "#b95a17"; s.fillRect(x + 6 * U, y - 75 * U, 14 * U, 150 * U);
    poly("#f4f6fa", [[x - 20 * U, y - 75 * U], [x - 13 * U, y - 115 * U], [x + 13 * U, y - 115 * U], [x + 20 * U, y - 75 * U]]);
    poly("#aab3c4", [[x - 13 * U, y - 115 * U], [x, y - 140 * U], [x + 13 * U, y - 115 * U]]);
    s.strokeStyle = "#f4f6fa"; s.lineWidth = 3 * U; s.beginPath(); s.moveTo(x, y - 140 * U); s.lineTo(x, y - 172 * U); s.stroke();
    for (const k of [-1, 1]) poly("#8a919f", [[x + k * 8 * U, y + 75 * U], [x + k * 18 * U, y + 90 * U], [x - k * 2 * U, y + 88 * U]]);
  }
  function label(x, y) {                                    // plain lettering, written crisply on top
    g.save(); g.translate(x, y); g.rotate(-Math.PI / 2); g.fillStyle = "#fff"; g.font = `bold ${22 * U}px Courier New, monospace`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("NASA", 0, 0); g.restore();
  }
  function starfield(speed) {
    s.strokeStyle = "#dfe6ff";
    for (const p of stars) {
      p[1] += p[2] * speed; if (p[1] > H) { p[1] -= H; p[0] = rand(W); }
      s.lineWidth = p[2] * cell * .7; s.beginPath(); s.moveTo(p[0], p[1]); s.lineTo(p[0], p[1] - Math.max(cell * .7, p[2] * speed * 2.5)); s.stroke();
    }
  }
  function launch(t) {                                      // returns where to write the lettering
    const up = clamp((t - 1.4) / 2.2), space = clamp((t - 2) / 1.6), arrive = clamp((t - 4.2) / 1.9);
    const sky = [40 * (1 - space), 110 * (1 - space), 200 * (1 - space) + 8].map(v => v | 0);
    s.fillStyle = `rgba(${sky},${t < 1.4 ? 1 : .42})`; s.fillRect(0, 0, W, H);      // leftover frames make the motion blur
    if (space > 0) { s.globalAlpha = space; starfield(t > 4.2 ? 26 * (1 - arrive * .5) : 4 + up * 18); s.globalAlpha = 1; }
    const shake = t > .7 && t < 2.6 ? rand(3, -3) : 0;
    let x = W / 2 + shake, y = H * .72 - up * up * H * .2, scale = 1;
    const ground = H * .72 + 92 * U + up * up * H * 1.4;
    if (ground < H + 200) {
      s.fillStyle = "#1f6b35"; s.fillRect(0, ground, W, H);
      s.fillStyle = "#8b93a5"; s.fillRect(x - 70 * U, ground - 8 * U, 140 * U, 16 * U); s.fillRect(x - 66 * U, ground - 200 * U, 10 * U, 200 * U);
      for (let k = 0; k < 6; k++) s.fillRect(x - 66 * U, ground - (30 + k * 32) * U, 30 * U, 4 * U);
    }
    if (t > .6 && t < 3) for (let i = 0; i < 4; i++) smoke.push({ x: x + rand(30, -30) * U, y: Math.min(ground, y + 150 * U), vx: rand(5, -5) * U, r: rand(20, 8) * U, age: 0 });
    for (const p of smoke) { p.age++; p.x += p.vx; p.r += .8 * U; p.y += up * 9; if (p.age < 60) oval(p.x, p.y, p.r, p.r * .8, `rgba(225,225,235,${.55 * (1 - p.age / 60)})`); }
    if (arrive > 0 && world) {
      const r = (30 + arrive * arrive * 190) * U, py = H * (.16 + arrive * .24);
      s.drawImage(world, W / 2 - r, py - r, r * 2, r * 2);
      y = H * .52 - arrive * (H * .52 - py); scale = 1 - arrive * .9;
    }
    s.save(); s.translate(x, y); s.scale(scale, scale); rocket(0, 0, clamp((t - 3.3) / .9), t > .7); s.restore();
    return { x, y: y - 8 * U * scale, scale, text: t < .5 ? "3" : t < .9 ? "2" : t < 1.3 ? "1" : t < 2.4 ? "liftoff!" : t < 4.2 ? "leaving Earth" : "arriving..." };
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

  const length = kind === "rocket" ? 6.3 : 2.4, start = performance.now();
  if (kind === "rocket" && typeof whoosh === "function") setTimeout(whoosh, 600);
  function frame(now) {
    if (!cv.isConnected) return;
    const t = (now - start) / 1000;
    s.setTransform(cols / W, 0, 0, rows / H, 0, 0);
    const info = kind === "rocket" ? launch(t) : (dive(t, clamp(t / length)), null);
    const px = s.getImageData(0, 0, cols, rows).data, ch = H / rows;
    g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
    g.font = `bold ${ch}px Courier New, monospace`; g.textBaseline = "top"; g.textAlign = "left";
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const i = (y * cols + x) * 4, r = px[i], gr = px[i + 1], b = px[i + 2], lum = (r * .3 + gr * .59 + b * .11) / 255;
      if (lum < .03) continue;
      g.fillStyle = `rgb(${r * .5 | 0},${gr * .5 | 0},${b * .5 | 0})`; g.fillRect(x * W / cols, y * ch, W / cols + .5, ch + .5);
      g.fillStyle = `rgb(${Math.min(255, r * 1.25 + 25)},${Math.min(255, gr * 1.25 + 25)},${Math.min(255, b * 1.25 + 25)})`;
      g.fillText(".:-=+*xoahk#&8@"[Math.min(14, lum * 17 | 0)], x * W / cols, y * ch);
    }
    if (info) {
      if (info.scale > .5) label(info.x, info.y);
      g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "italic 26px Georgia, serif"; g.shadowColor = "#000"; g.shadowBlur = 8;
      g.fillText(info.text, W / 2, H * .1); g.shadowBlur = 0;
    }
    if (t < length) requestAnimationFrame(frame); else location.href = dest;
  }
  requestAnimationFrame(frame);
}
addEventListener("pageshow", e => {                        // coming back with the back button
  if (!e.persisted) return;
  travelling = false; document.querySelectorAll("canvas[style*='z-index']").forEach(c => c.remove());
});
