import { buildNotebook } from './notebook-model.js';
import { markings } from './notebook-artwork.js';
import { vertexSource, fragmentSource } from './notebook-shading.js';

const radians = Math.PI / 180;
const uhd = 3840;
const maxPixels = uhd * 2160;

function programFor(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexSource],
    [gl.FRAGMENT_SHADER, fragmentSource],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl
      .getAttachedShaders(program)
      .map((s) => gl.getShaderInfoLog(s))
      .join(' ');
    throw new Error(info || gl.getProgramInfoLog(program));
  }
  gl.useProgram(program);
  return program;
}

function uploadModel(gl) {
  const { vertices, indices } = buildNotebook();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  let offset = 0;
  [3, 3, 1, 2, 1].forEach((size, index) => {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 40, offset);
    offset += 4 * size;
  });
  return indices.length;
}

function sampler(gl, program, unit, name) {
  const texture = gl.createTexture();
  const filter = gl.getExtension('EXT_texture_filter_anisotropic');
  gl.uniform1i(gl.getUniformLocation(program, name), unit);
  return (artwork) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (filter && name === 'atlas') {
      const samples = Math.min(8, gl.getParameter(filter.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
      gl.texParameterf(gl.TEXTURE_2D, filter.TEXTURE_MAX_ANISOTROPY_EXT, samples);
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artwork);
    gl.generateMipmap(gl.TEXTURE_2D);
    artwork.width = artwork.height = 1;
  };
}

export async function createRenderer(canvas, panel) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, depth: true });
  if (!gl) return null;
  const program = programFor(gl);
  const maxSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const modelCount = uploadModel(gl);
  const uniforms = {};
  for (const name of ['hinge', 'view', 'target', 'focus', 'center', 'progress']) {
    uniforms[name] = gl.getUniformLocation(program, name);
  }
  const uploadDetails = sampler(gl, program, 0, 'atlas');

  const logo = new Image();
  logo.src = '/apple.svg';
  await logo.decode();
  uploadDetails(markings(logo));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);

  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(
      window.devicePixelRatio || 1,
      Math.sqrt(maxPixels / (width * height)),
      maxSize / width,
      maxSize / height,
    );
    const pixelsX = Math.round(width * ratio),
      pixelsY = Math.round(height * ratio);
    if (canvas.width !== pixelsX || canvas.height !== pixelsY) {
      canvas.width = pixelsX;
      canvas.height = pixelsY;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    }
  }

  function draw(p, motion, turn, ease) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const visibleHeight = Math.min(h, canvas.parentElement.clientHeight);
    // The physical turn and lid opening finish before the browser interaction.

    const opening = ease(motion, 0.05, 0.51);
    const align = ease(motion, 0.52, 0.94);
    const closeUp = ease(p, 0.39, 0.62);
    const yaw = (-26 + turn * 360 + align * 26) * radians;
    const elevation = (30 - 12 * opening - 17.9 * align) * radians;
    const hinge = (2 + 103 * opening - 14.9 * align) * radians;
    const c = Math.cos(yaw),
      s = Math.sin(yaw),
      u = Math.cos(elevation),
      v = Math.sin(elevation);
    // Reserve room for the caption and controls until the camera moves into the screen.
    const foldedWidth = Math.min(w * 0.736, visibleHeight * 1.18);
    const movingWidth = Math.min(w * 0.681, visibleHeight * 0.729);
    const deskWidth = Math.min(w * 0.71, visibleHeight * 0.95);
    const screenWidth = Math.min(w * 0.973, visibleHeight * 1.43);
    const lerp = (a, b, t) => a + (b - a) * t;
    let width = lerp(foldedWidth, movingWidth, ease(motion, 0.07, 0.25));
    width = lerp(width, deskWidth, ease(motion, 0.46, 0.67));
    width = lerp(width, screenWidth, closeUp);
    const zoom = ease(p, 0.904, 0.986);
    // Keep the left-hand headline in frame when the display fills a portrait viewport.
    width = lerp(width, Math.min(2.08 * w, Math.max(w * 1.07, visibleHeight * 1.81)), zoom);
    const pivotX = -Math.min(77, Math.max(0, 156 - (162 * w) / width));
    const scale = width / 324;
    const pivotY = lerp(5, 76, opening) + 29 * align;
    const pivotZ = -98 * align;
    const centerY = visibleHeight * lerp(0.425, 0.5, closeUp);

    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uniforms.view, false, [c, -s * v, s * u, 0, u, v, -s, -c * v, c * u]);
    gl.uniform3f(uniforms.target, pivotX, pivotY, pivotZ);
    gl.uniform2f(uniforms.focus, (2 * 685 * scale) / w, (2 * 685 * scale) / h);
    gl.uniform1f(uniforms.center, 1 - (2 * centerY) / h);
    gl.uniform1f(uniforms.hinge, hinge);
    gl.uniform1f(uniforms.progress, motion);
    gl.drawElements(gl.TRIANGLES, modelCount, gl.UNSIGNED_INT, 0);

    // Project the HTML display with the same view, hinge and perspective as the mesh.
    // Keeping type live lets the browser rasterize the query at device resolution.
    if (p < 0.27) return;
    function project(x, z) {
      x -= pivotX;
      const y = -2.26 * Math.cos(hinge) + z * Math.sin(hinge) + 4.22 - pivotY;
      const depth = 2.26 * Math.sin(hinge) + z * Math.cos(hinge) - 97.7 - pivotZ;
      const forward = s * x + c * depth;
      const q = 1 - (u * forward + v * y) / 685;
      return [(w / 2) * q + scale * (c * x - s * depth), centerY * q - scale * (u * y - v * forward), q];
    }
    const origin = project(-156, 193.6);
    const across = project(156, 193.6).map((value, i) => (value - origin[i]) / panel.offsetWidth);
    const down = project(-156, 6.4).map((value, i) => (value - origin[i]) / panel.offsetHeight);
    const matrix = [
      across[0],
      across[1],
      0,
      across[2],
      down[0],
      down[1],
      0,
      down[2],
      0,
      0,
      1,
      0,
      origin[0],
      origin[1],
      0,
      origin[2],
    ];
    panel.style.transform = 'matrix3d(' + matrix.join(',') + ')';
  }
  return { resize, draw };
}
