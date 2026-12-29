// GPU shaders: an optional scene shader, then an ASCII shader. I love you Laura
"use strict";
function AsciiGL(canvas, plain) {          // plain: symbols by brightness instead of love notes
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) return null;
  const VS = "attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }";
  const program = fs => {
    const pr = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(pr, sh);
    }
    gl.linkProgram(pr); return pr;
  };
  const ascii = program(`precision mediump float;
    uniform sampler2D scene, atlas; uniform vec2 grid, size; uniform float count, lines, plain, detail;
    void main(){
      vec2 cell = gl_FragCoord.xy / size * grid;
      vec3 c = texture2D(scene, (floor(cell) + .5) / grid).rgb;
      float lum = dot(c, vec3(.3,.59,.11));
      float row = grid.y - 1. - floor(cell.y);
      float n = floor(mod(floor(cell.x) + row * 23. + .5, count));
      if (plain > .5) n = floor(clamp(pow(lum, .8) * 17., 0., 15.));
      vec2 at = vec2(mod(n, 32.), floor((n + .5) / 32.));
      float m = texture2D(atlas, vec2((at.x + fract(cell.x)) / 32., 1. - (at.y + 1. - fract(cell.y)) / lines)).r;
      if (detail > 1.5) { c = texture2D(scene, gl_FragCoord.xy / size).rgb; lum = dot(c, vec3(.3,.59,.11)); }   // smooth outlines, letters on top
      vec3 back = c * mix(detail > 1.5 ? .66 : .55, .92, lum), front = min(c * (1.45 - .2 * lum) + .09 + .25 * max(lum - .75, 0.), 1.);
      gl_FragColor = vec4(lum < .025 ? vec3(0.) : mix(back, front, m), 1.);
    }`);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const texture = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  const text = plain ? " .:-=+*coaxkO#@" : LOVE, lines = Math.ceil(text.length / 32), letters = document.createElement("canvas");
  letters.width = 32 * 24; letters.height = lines * 36;
  const lg = letters.getContext("2d");
  lg.fillStyle = "#000"; lg.fillRect(0, 0, letters.width, letters.height);
  lg.fillStyle = "#fff"; lg.font = "bold 34px Courier New, monospace"; lg.textAlign = "center"; lg.textBaseline = "middle";
  [...text].forEach((ch, i) => lg.fillText(ch, (i % 32) * 24 + 12, (i / 32 | 0) * 36 + 19));
  const atlas = texture(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, letters);
  const source = texture(), fbo = gl.createFramebuffer();
  let grid = [1, 1], fine = 1, scene = null;
  const run = pr => {
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const p = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const toScreen = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(ascii);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, atlas);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, source);
    gl.uniform1i(gl.getUniformLocation(ascii, "scene"), 0); gl.uniform1i(gl.getUniformLocation(ascii, "atlas"), 1);
    gl.uniform2f(gl.getUniformLocation(ascii, "grid"), grid[0], grid[1]);
    gl.uniform2f(gl.getUniformLocation(ascii, "size"), canvas.width, canvas.height);
    gl.uniform1f(gl.getUniformLocation(ascii, "detail"), fine);
    gl.uniform1f(gl.getUniformLocation(ascii, "count"), text.length); gl.uniform1f(gl.getUniformLocation(ascii, "plain"), plain ? 1 : 0); gl.uniform1f(gl.getUniformLocation(ascii, "lines"), lines);
    run(ascii);
  };
  return {
    size(cols, rows, detail = 1) {                           // detail: picture pixels per letter
      grid = [cols, rows]; fine = detail;
      gl.bindTexture(gl.TEXTURE_2D, source);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols * detail, rows * detail, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    },
    draw(img) {                                              // a 2D canvas
      gl.bindTexture(gl.TEXTURE_2D, source);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      toScreen();
    },
    shader(fs) { scene = program(fs); },
    render(time) {                                           // the scene shader
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, source, 0);
      gl.viewport(0, 0, grid[0] * fine, grid[1] * fine);
      gl.useProgram(scene);
      gl.uniform1f(gl.getUniformLocation(scene, "time"), time);
      gl.uniform2f(gl.getUniformLocation(scene, "res"), grid[0] * fine, grid[1] * fine);
      gl.uniform1f(gl.getUniformLocation(scene, "aspect"), canvas.width / canvas.height);
      run(scene); toScreen();
    },
  };
}
