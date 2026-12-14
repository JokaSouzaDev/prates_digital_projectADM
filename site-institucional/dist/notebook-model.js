// The hinge is the origin for the lid. All other dimensions are in millimetres.
export const material = {
  alloy: 0,
  edge: 1,
  rubber: 2,
  bezel: 3,
  display: 4,
  mark: 5,
  key: 6,
  legend: 7,
  speaker: 8,
  trackpad: 9,
  lens: 10,
  port: 11,
  charge: 12,
  cap: 13,
};

const rows = [
  ['esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', '⏻'],
  ['~', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '−', '=', ['⌫', 2]],
  [['tab', 1.5], 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', ['|', 1.5]],
  [['caps', 1.75], 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç', '~', ['enter', 2.25]],
  [['shift', 2.25], 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', ['shift', 2.75]],
  ['ctrl', 'fn', 'alt', [' ', 6], 'alt', 'ctrl', '←', '↓', '↑', '→'],
];
export const labels = rows.flatMap((row) => row.map((key) => (Array.isArray(key) ? key[0] : key)));

export function buildNotebook() {
  const vertices = [];
  const indices = [];
  const stride = 10;
  let lid = 0;
  let socket = 0;
  const m = material;

  function vertex(x, y, z, nx, ny, nz, finish, u = 0, v = 0) {
    if (socket) {
      // The port faces point out of the left or right rail.
      vertices.push(socket * (162 + y), x - 4.65, z, socket * ny, nx, nz, finish, u, v, lid);
    } else {
      vertices.push(x, y, z, nx, ny, nz, finish, u, v, lid);
    }
  }

  // Each cross section is a filleted rectangle. Adjacent rings form a continuous bevel.
  function ring(x, y, z, w, d, r, finish, slope, segments, uv) {
    const start = vertices.length / stride;
    const vertical = Math.sin(slope);
    const radial = Math.cos(slope);
    for (let i = 0; i < 4; i++) {
      const cx = (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r);
      const cz = (i < 2 ? 1 : -1) * (d / 2 - r);
      for (let k = 0; k <= segments; k++) {
        const angle = ((i + k / segments) * Math.PI) / 2;
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const sx = cx + dx * r,
          sz = cz + dz * r;
        const u = uv ? uv[0] + (sx / w + 0.5) * uv[2] : 0;
        const v = uv ? uv[1] + (sz / d + 0.5) * uv[3] : 0;
        vertex(x + sx, y, z + sz, dx * radial, vertical, dz * radial, finish, u, v);
      }
    }
    return start;
  }

  function face(x, y, z, w, d, r, finish, uv, down = false, segments = 8) {
    const start = ring(x, y, z, w, d, r, finish, down ? -Math.PI / 2 : Math.PI / 2, segments, uv);
    for (let i = 1; i < 4 * (segments + 1) - 1; i++) indices.push(start, start + i, start + i + 1);
  }

  function body(x, y, z, w, h, d, r, bevel, finish, segments = 8) {
    const size = 4 * (segments + 1);
    let previous;
    for (const [index, angle] of [-90, -55, -24, 0, 0, 24, 55, 90].entries()) {
      const slope = (angle * Math.PI) / 180;
      const inset = bevel * (1 - Math.cos(slope));
      const upper = index >= 4;
      const level = y + (upper ? h - bevel : bevel) + bevel * Math.sin(slope);
      const start = ring(
        x,
        level,
        z,
        w - 2 * inset,
        d - 2 * inset,
        Math.max(0.001, r - inset),
        finish,
        slope,
        segments,
      );
      if (previous !== undefined) {
        for (let i = 0; i < size; i++) {
          const j = (i + 1) % size;
          indices.push(previous + i, previous + j, start + i, previous + j, start + j, start + i);
        }
      }
      if (Math.abs(angle) === 90) {
        for (let i = 1; i < size - 1; i++) indices.push(start, start + i, start + i + 1);
      }
      previous = start;
    }
  }

  // Main chassis, bottom seam and milled upper deck.
  body(0, -10.4, 0, 323.5, 2.5, 199, 10.5, 1.2, m.alloy, 14);
  body(0, -8.12, 0, 323.4, 0.52, 199.4, 10, 0.22, m.rubber);
  body(0, -7.79, 0, 324, 7.8, 200, 10, 1.55, m.alloy, 16);
  body(0, -0.7, 0, 322.9, 0.72, 198.9, 9.5, 0.34, m.edge, 14);
  face(0, 0.045, 0, 321.6, 197.6, 9, m.alloy, null, false, 14);
  body(0, -0.82, 98.75, 75, 1.04, 2.4, 1, 0.43, m.rubber);
  for (const side of [-1, 1]) {
    body(side * 112, 0.09, -96, 46, 3.1, 6, 2.2, 1.5, m.bezel);
    body(side * 112, 0.1, -96, 42, 3.22, 6.2, 2.3, 1.55, m.edge);
    face(side * 147, 0.1, -29, 11.6, 105, 2, m.speaker);
    socket = side;
    for (const z of side < 0 ? [-72, -56, -37] : [-72, -46]) {
      const width = z === -37 ? 4.05 : 9.7;
      face(0, 0.07, z, 4.05, width, 1.98, m.edge);
      face(0, 0.15, z, 3.2, width - 0.7, 1.56, m.port);
      if (width > 5) face(0, 0.2, z, 0.74, width - 3, 0.36, m.alloy);
    }
    if (side < 0) face(0, 0.14, -82, 1.25, 1.25, 0.62, m.charge);
    socket = 0;
  }

  // Keyboard well, individually bevelled caps and an atlas for the typography.
  face(0, 0.13, -29, 272, 110, 5, m.rubber);
  let label = 0;
  rows.forEach((row, i) => {
    const units = row.reduce((total, k) => total + (Array.isArray(k) ? k[1] : 1), 0);
    const pitch = 269 / units;
    const z = i === 0 ? -76.25 : -60.7 + (i - 1) * 19;
    let x = -134.5;
    for (const key of row) {
      const width = pitch * (Array.isArray(key) ? key[1] : 1);
      const mid = x + width / 2,
        depth = i === 0 ? 11.1 : 16.65;
      body(mid, 0.17, z, width - 1.85, 1.64, depth, 2.15, 0.76, m.key, 3);
      const size = i === 0 ? 9 : 13;
      const tile = [(label % 16) / 16, Math.floor(label / 16) / 16, 1 / 16, 1 / 16];
      face(mid, 1.86, z, size, size, 0.1, m.legend, tile, false, 1);
      if (key === 'F' || key === 'J') face(mid, 1.87, z + 5.6, 3.8, 0.51, 0.23, m.edge);
      x += width;
      label++;
    }
  });
  face(0, 0.11, 61, 129, 61.5, 4.5, m.edge);
  face(0, 0.15, 61, 128.4, 60.9, 4.2, m.rubber);
  face(0, 0.18, 61, 127.5, 60, 3.8, m.trackpad);
  lid = 1;
  body(0, -1.7, 97.7, 324, 5.42, 199.4, 10, 2.1, m.cap, 16);
  face(0, 3.78, 97.7, 73, 15.5, 0.01, m.mark, [0, 0, 1, 1], false, 1);
  body(0, -2.15, 97.7, 322, 0.75, 197.5, 9.5, 0.33, m.rubber, 12);
  face(0, -2.19, 97.7, 320.5, 196.4, 9, m.bezel, null, true, 14);
  face(0, -2.26, 100, 312, 175.5, 4.35, m.display, [0, 1, 1, -1], true, 12);
  face(0, -2.28, 191.5, 4.9, 4.9, 2.45, m.port, null, true);
  face(0, -2.32, 191.5, 2.8, 2.8, 1.4, m.lens, null, true);
  face(-4.5, -2.29, 191.5, 1, 1, 0.5, m.rubber, null, true);
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices) };
}
