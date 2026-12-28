// Snowy mountains: three 3D heightfield ranges with displaced ridges, detail normal maps,
// ambient occlusion, soft moon shadows and haze, finished with a fine ASCII grain.
function paintMountains(W, H) {
  const hash = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * s + (c - a) * t + (a - b - c + d) * s * t;
  };
  const ridged = (x, y, octaves) => {             // sharp crests with gullies running off them
    let sum = 0, amp = .5, weight = 1;
    for (let o = 0; o < octaves; o++) {
      let n = 1 - Math.abs(noise(x, y) * 2 - 1); n *= n * weight;
      weight = Math.min(1, n * 2); sum += n * amp; amp *= .5;
      const nx = x * 1.62 - y * 1.18 + 7.3; y = x * 1.18 + y * 1.62 + 3.1; x = nx;
    }
    return sum;
  };
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  const step = Math.max(1, W / 1100), horizon = H * .6;
  const cols = Math.ceil(W / step), rows = Math.ceil(horizon / step) + 1;
  const img = new ImageData(cols, rows), top = new Float32Array(cols).fill(H);
  const freq = Math.max(3.2, Math.min(7, 2.4 * H / W + 2));    // a few peaks even on a narrow phone
  const L = [.72, .52, -.46];                                  // moonlight from the upper right
  const haze = [82, 76, 132];
  // far to near: distance, peak height, noise seed, haze
  for (const [z0, amp, seed, fog] of [[3, .34, 11.3, .34], [2, .25, 47.9, .2], [1.2, .15, 83.1, .08]]) {
    const depth = .55;
    const height = (u, v, octaves) => {
      const e = 1 - ((v - 1) / depth) ** 2;
      if (e <= 0) return 0;
      const wu = u * freq + seed + noise(u * 9, v * 9) * .35, wv = v * freq * .8 + noise(u * 9 + 5, v * 9) * .35;   // displacement
      const massif = .55 + .75 * noise(u * freq * .55 + seed, seed);
      return amp * Math.sqrt(e) * massif * (.12 + 1.05 * ridged(wu, wv, octaves));
    };
    for (let c = 0; c < cols; c++) {
      const su = (c * step - W / 2) / H;                       // screen direction
      let low = rows, prev = null;
      for (let k = 0; k <= 220; k++) {
        const v = 1 - depth + 2 * depth * k / 220, u = su * v;
        const h = height(u, v, 7);
        const sy = (horizon - h / v * H) / step;
        if (sy >= low) { prev = null; continue; }
        const e = .006;
        const gx = (height(u + e, v, 7) - h) / e, gz = (height(u, v + e, 7) - h) / e;
        const bx = (noise(u * 190, v * 190) - .5) * .9, bz = (noise(u * 190 + 31, v * 190) - .5) * .9;   // normal map
        let nx = -gx + bx, ny = 1, nz = -gz + bz; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        const r = .035;                                        // ambient occlusion: hollows see less sky
        const around = (height(u + r, v, 5) + height(u - r, v, 5) + height(u, v + r, 5) + height(u, v - r, 5)) / 4;
        const ao = clamp(1 - (around - h) * 17) * (.6 + .4 * smooth(0, amp * .7, h));
        let lit = clamp(nx * L[0] + ny * L[1] + nz * L[2]);
        for (let s = 1; s <= 5 && lit > 0; s++) {              // soft shadow toward the moon
          const d = .014 * s * s;
          lit *= 1 - clamp((height(u + L[0] * d, v + L[2] * d, 4) - h - L[1] * d * .8) * 40);
        }
        const patch = noise(u * 55, v * 55) * .5 + noise(u * 21, v * 21) * .5;
        const snow = smooth(.22, .46, ny + (patch - .5) * .55 + (h / amp - .5) * .5) * smooth(amp * .12, amp * .42, h + (patch - .5) * amp * .3);
        const strata = .75 + .5 * noise(u * 14, h * 260);
        const rock = [(22 + 100 * lit) * strata, (22 + 88 * lit) * strata, (44 + 100 * lit) * strata];
        const white = mix([72, 92, 158], [240, 244, 255], Math.pow(lit, .75));
        let col = mix(rock, white, snow);
        const shade = .42 + .58 * ao;
        col = mix([col[0] * shade, col[1] * shade, col[2] * Math.min(1, shade + .08)], haze, fog + (1 - smooth(0, amp * .55, h)) * .42);
        const from = Math.max(0, Math.floor(sy));
        for (let y = from; y < Math.min(low, rows); y++) {
          const t = prev && low > sy ? (y - sy) / (low - sy) : 0, p = (y * cols + c) * 4;
          const shadeCol = prev ? mix(col, prev, clamp(t)) : col;
          // rock and snow texture down each face, so steep slopes don't smear
          const q = (noise(c * step * .11 + y * step * .07, y * step * .22 + seed) - .5) * .26 + (noise(c * step * .4, y * step * .4) - .5) * .14;
          const tex = 1 + q * (1 - fog);
          img.data[p] = shadeCol[0] * tex; img.data[p + 1] = shadeCol[1] * tex; img.data[p + 2] = shadeCol[2] * tex; img.data[p + 3] = 255;
        }
        low = from; prev = col;
        top[c] = Math.min(top[c], sy * step);
      }
    }
  }
  const small = document.createElement("canvas"); small.width = cols; small.height = rows;
  small.getContext("2d").putImageData(img, 0, 0);
  const D = Math.min(devicePixelRatio || 1, 2);
  const out = document.createElement("canvas"); out.width = W * D; out.height = H * D;
  const g = out.getContext("2d"); g.scale(D, D);
  g.drawImage(small, 0, 0, cols * step, rows * step);
  // ASCII grain, coloured by the render underneath
  const ramp = ".:-=+*x#%@";
  g.font = "bold 7px Courier New, monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let y = 3; y < rows * step; y += 6)
    for (let x = 2; x < W; x += 5) {
      const p = ((y / step | 0) * cols + (x / step | 0)) * 4;
      if (!img.data[p + 3]) continue;
      const r = img.data[p], gr = img.data[p + 1], b = img.data[p + 2], lum = (r + gr + b) / 765;
      g.fillStyle = `rgb(${r * 1.2 + 14},${gr * 1.2 + 14},${b * 1.2 + 18})`;
      g.fillText(ramp[Math.min(9, lum * 11 | 0)], x, y);
    }
  return { canvas: out, skyline: px => top[Math.max(0, Math.min(cols - 1, px / step | 0))] };
}
