import * as T from "three";

export type Design = {
  color: string;
  finish: string;
  logo: HTMLImageElement | null;
  placement: string;
  size: number;
};
type Ring = [number, number, number, number?, number?]; // elevation, width radius, depth radius, offsets
function surface(rows: Ring[], amount: number) {
  const geo = new T.BufferGeometry(),
    positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  const count = 112;
  for (let j = 0; j < rows.length; j++) {
    const [y, w, d, cx = 0, cz = 0] = rows[j];
    for (let i = 0; i <= count; i++) {
      const angle = (i / count - 0.5) * Math.PI * 2;
      const sin = Math.sin(angle),
        cos = Math.cos(angle);
      const elbow = Math.exp(-(((y + 0.43) * 3.9) ** 2));
      const waist = Math.exp(-(((y + 0.92) * 4.3) ** 2));
      const wrinkle =
        Math.abs(cx) > 0.8
          ? (0.017 * elbow + 0.009 * waist) *
              Math.sin(31 * y + sin * 3.4 + cos * 2.2 + cx) +
            0.008 * Math.sin(y * 12 + angle * 3)
          : waist * 0.011 * Math.sin(y * 26 + sin * 3 + cos * 4);
      const bend =
        wrinkle +
        amount *
          (0.011 * Math.cos(angle * 9 + 3 * y) +
            0.007 * Math.sin(angle * 15 - 5 * y) +
            0.005 * Math.sin(y * 19 + sin * 6) * Math.pow(Math.abs(sin), 3));
      positions.push(
        cx + (w + bend) * sin,
        y,
        cz + (d + bend) * cos * (1 + 0.26 * sin * sin),
      );
      uv.push(
        i / count,
        (y - rows.at(-1)![0]) / (rows[0][0] - rows.at(-1)![0]),
      );
      if (i && j) {
        const k = j * (count + 1) + i;
        indices.push(k - count - 2, k - 1, k, k - count - 2, k, k - count - 1);
      }
    }
  }
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}
function hide(design: Design, body = false, rib = false) {
  const { color, logo, placement, size, finish } = design;
  const canvas = document.createElement("canvas");
  const W = (canvas.width = body ? 3072 : 640),
    H = (canvas.height = body ? 1536 : 768);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  const noise = ctx.getImageData(0, 0, W, H);
  let seed = 184;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    let v =
      (seed / 4294967296 - 0.5) *
      (finish === "Pebbled" ? 35 : finish === "Suede" ? 24 : 13);
    if (rib) v += Math.cos((i * 0.25 * Math.PI) / 4) * 9 - 12;
    for (let j = 0; j < 3; j++) noise.data[i + j] += v;
  }
  ctx.putImageData(noise, 0, 0);
  if (!body && !rib) {
    ctx.strokeStyle = "#0008";
    ctx.lineWidth = 3;
    ctx.strokeRect(141, 0, 358, H);
    ctx.strokeRect(0, 9, W, H - 18);
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "#fff5";
    ctx.lineWidth = 1;
    ctx.strokeRect(145, 0, 350, H);
    ctx.strokeRect(0, 13, W, H - 26);
  }
  if (body) {
    ctx.translate(W / 2, 0);
    function line(
      x: number,
      y: number,
      u: number,
      v: number,
      width: number,
      ink: string,
      dash: number[] = [],
    ) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
    }
    function seam(x: number, y: number, u: number, v: number) {
      line(x, y, u, v, 6, "#0007");
      line(x + 3, y + 4, u + 3, v + 4, 2, "#fff5", [6, 5]);
    }
    function zipper(x: number, y: number, u: number, v: number) {
      line(x, y, u, v, 29, "#000a");
      line(x, y, u, v, 12, "#655744");
      line(x, y, u, v, 11, "#eed4a4", [3, 4]);
      line(x - 3, y, u - 3, v, 3, "#fff7", [3, 4]);
      ctx.fillStyle = "#c9a66c";
      ctx.fillRect(x - 10, y, 20, 24);
      ctx.fillStyle = "#ffe1a6";
      ctx.fillRect(x - 6, y + 10, 12, 47);
      ctx.fillStyle = "#493927";
      ctx.fillRect(x - 3, y + 41, 6, 11);
    }
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.scale(s, 1);
      seam(0, 209, 411, 270);
      seam(411, 270, 545, 710);
      seam(545, 710, 406, 1536);
      seam(1060, 0, 1090, 305);
      seam(1090, 305, 1536, 305);
      seam(1090, 305, 1010, 1536);
      seam(26, 0, 26, H);
      seam(280, 865, 452, 1285);
      seam(238, 884, 407, 1309);
      zipper(259, 873, 430, 1297);
      if (s === -1) {
        seam(96, 482, 345, 482);
        zipper(96, 498, 345, 498);
      }
      ctx.restore();
    }
    seam(-1536, 1482, 1536, 1482);
    zipper(0, 0, 0, H);
    if (logo) {
      const back = placement === "Back",
        side = placement === "Right chest" ? -1 : 1;
      const scale =
        ((back ? 655 : 225) * size) / 100 / Math.max(logo.width, logo.height);
      const w = logo.width * scale,
        h = logo.height * scale;
      for (const x of back ? [-1536, 1536] : [side * 205]) {
        ctx.drawImage(
          logo,
          x - w / 2,
          (back ? 677 : side < 0 ? 670 : 486) - h / 2,
          w,
          h,
        );
      }
    }
  }
  const material = new T.MeshStandardMaterial({
    map: new T.CanvasTexture(canvas),
    side: T.DoubleSide,
  });
  material.userData.shine = rib
    ? 0.21
    : finish === "Suede"
      ? 0.23
      : finish === "Pebbled"
        ? 0.5
        : 0.7;
  return material;
}
export function jacket(design: Design) {
  const group = new T.Group();
  const main = hide(design, true),
    sleeve = hide(design),
    knit = hide(design, false, true);
  const lining = new T.MeshStandardMaterial({
    color: 0x151518,
    side: T.DoubleSide,
  });
  function add(rings: Ring[], material: T.Material, folds = 0) {
    group.add(new T.Mesh(surface(rings, folds), material));
  }
  const body: Ring[] = [
    [1.14, 0.43, 0.36],
    [1.09, 0.63, 0.39],
    [1.02, 0.86, 0.41],
    [0.94, 0.97, 0.42],
    [0.79, 1, 0.45],
    [0.55, 0.99, 0.49],
    [0.32, 0.956, 0.505],
    [0.17, 0.915, 0.49],
  ];
  for (let i = 1; i <= 38; i++) {
    const f = i / 38,
      y = 0.17 - f * 1.32;
    const rip = 0.006 * Math.sin(19 * y) * f * f;
    body.push([y, 0.915 - 0.097 * f + rip, 0.485 - 0.061 * f + rip]);
  }
  body.push([-1.19, 0.773, 0.399]);
  add(body, main, 0.61);
  add(
    [
      [-1.175, 0.79, 0.41],
      [-1.21, 0.795, 0.415],
      [-1.35, 0.776, 0.39],
      [-1.37, 0.75, 0.38],
      [-1.38, 0.001, 0.001],
    ],
    knit,
  );
  add(
    [
      [1.405, 0.412, 0.322],
      [1.39, 0.45, 0.356],
      [1.18, 0.476, 0.39],
      [1.12, 0.447, 0.38],
      [1.095, 0.409, 0.366],
    ],
    sleeve,
  );
  add(
    [
      [1.404, 0.411, 0.323],
      [1.1, 0.38, 0.304],
      [1.07, 0.001, 0.001],
    ],
    lining,
  );
  for (const side of [-1, 1]) {
    const arm: Ring[] = [
      [1.012, 0.01, 0.01, 0.823 * side],
      [0.995, 0.111, 0.19, 0.867 * side],
      [0.936, 0.214, 0.295, 0.907 * side],
      [0.84, 0.27, 0.345, 0.95 * side],
      [0.685, 0.289, 0.358, 0.99 * side],
    ];
    for (let i = 1; i <= 64; i++) {
      const f = i / 64,
        y = 0.685 - 1.887 * f;
      const fold =
        (0.002 + 0.005 * Math.exp(-Math.pow((f - 0.54) * 10, 2)) + 0.004 * f) *
        Math.sin(f * 34);
      arm.push([
        y,
        0.292 - 0.082 * f + fold,
        0.354 - 0.122 * f + fold,
        side * (0.99 + 0.34 * f + 0.058 * Math.sin(f * Math.PI)),
        -0.084 * Math.sin(f * Math.PI) + 0.129 * f * f,
      ]);
    }
    add(arm, sleeve, 0.55);
    add(
      [
        [-1.184, 0.192, 0.218, side * 1.33, 0.125],
        [-1.225, 0.191, 0.211, side * 1.335, 0.14],
        [-1.39, 0.172, 0.2, side * 1.345, 0.17],
        [-1.402, 0.001, 0.001, side * 1.345, 0.17],
      ],
      knit,
    );
  }
  const brass = new T.MeshStandardMaterial({ color: 0xedc079 });
  for (const side of [-1, 1]) {
    const rail = new T.Mesh(new T.BoxGeometry(0.018, 0.29, 0.027), brass);
    rail.position.set(side * 0.014, 1.248, 0.38);
    rail.rotation.x = -0.14;
    group.add(rail);
  }
  const pull = new T.Mesh(new T.BoxGeometry(0.05, 0.134, 0.033), brass);
  pull.position.set(0.012, 1.287, 0.412);
  pull.rotation.z = 0.16;
  group.add(pull);
  return group;
}
