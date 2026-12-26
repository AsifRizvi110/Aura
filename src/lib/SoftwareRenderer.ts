import * as T from "three";

// Small depth-buffered renderer for the product meshes. No GPU context required.
export class SoftwareRenderer {
  domElement = document.createElement("canvas");
  private ctx = this.domElement.getContext("2d")!;
  private textures = new WeakMap<HTMLCanvasElement, ImageData>();
  private last = "";
  setSize(w: number, h: number) {
    const scale = Math.min(1.5, 920 / Math.max(w, h));
    this.domElement.width = Math.max(1, w * scale);
    this.domElement.height = Math.max(1, h * scale);
    Object.assign(this.domElement.style, { width: "100%", height: "100%" });
    this.last = "";
  }
  dispose() {
    this.textures = new WeakMap();
  }
  render(scene: T.Scene, camera: T.Camera) {
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const meshes: T.Mesh<
      T.BufferGeometry,
      T.MeshStandardMaterial | T.MeshBasicMaterial
    >[] = [];
    scene.traverseVisible((o) => {
      if (o instanceof T.Mesh) meshes.push(o);
    });
    const key = [
      camera.matrixWorld.elements,
      camera.projectionMatrix.elements,
      ...meshes.map((m) => [
        m.id,
        m.matrixWorld.elements,
        m.material.color?.getHex(),
        m.material.map?.id,
      ]),
    ].join("/");
    if (this.last === key) return;
    this.last = key;
    const { width: w, height: h } = this.domElement;
    const frame = this.ctx.createImageData(w, h),
      pixels = frame.data;
    const depth = new Float32Array(w * h).fill(Infinity);
    const projection = new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    for (const mesh of meshes) {
      const g = mesh.geometry,
        mat = mesh.material;
      if (!g.attributes.normal) g.computeVertexNormals();
      const { position, normal, uv } = g.attributes;
      const map = mat.map?.image as HTMLCanvasElement;
      let tex = this.textures.get(map);
      if (map?.getContext && !tex) {
        tex = map.getContext("2d")!.getImageData(0, 0, map.width, map.height);
        this.textures.set(map, tex);
      }
      const col = mat.color.clone().convertLinearToSRGB();
      const transform = projection.clone().multiply(mesh.matrixWorld);
      const normals = new T.Matrix3().getNormalMatrix(
        new T.Matrix4().multiplyMatrices(
          camera.matrixWorldInverse,
          mesh.matrixWorld,
        ),
      );
      const point = new T.Vector3(),
        n = new T.Vector3();
      const vertices = new Float32Array(position.count * 7);
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(transform);
        n.fromBufferAttribute(normal, i).applyNormalMatrix(normals);
        const j = i * 7;
        vertices[j] = ((1 + point.x) * w) / 2;
        vertices[j + 1] = ((1 - point.y) * h) / 2;
        vertices[j + 2] = point.z;
        vertices[j + 3] = uv?.getX(i) || 0;
        vertices[j + 4] = 1 - (uv?.getY(i) || 0);
        vertices[j + 5] =
          0.51 +
          0.56 * Math.max(0, -0.54 * n.x + 0.62 * n.y + 0.57 * n.z) +
          0.19 * Math.max(0, n.x);
        const shine = mat.userData.shine ?? 0.35;
        vertices[j + 6] =
          shine *
          (105 *
            Math.pow(Math.max(0, -0.35 * n.x + 0.31 * n.y + 0.884 * n.z), 19) +
            115 *
              Math.pow(Math.max(0, 0.83 * n.x + 0.1 * n.y + 0.547 * n.z), 15) +
            58 * Math.pow(1 - Math.abs(n.z), 3));
      }
      const v = vertices,
        idx = g.index?.array;
      for (let i = 0; i < (idx?.length ?? position.count); i += 3) {
        const a = (idx ? idx[i] : i) * 7,
          b = (idx ? idx[i + 1] : i + 1) * 7,
          c = (idx ? idx[i + 2] : i + 2) * 7;
        const x0 = v[a],
          y0 = v[a + 1],
          x1 = v[b],
          y1 = v[b + 1],
          x2 = v[c],
          y2 = v[c + 1];
        const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
        if (Math.abs(area) < 1e-7) continue;
        const left = Math.max(0, Math.ceil(Math.min(x0, x1, x2))),
          right = Math.min(w - 1, Math.max(x0, x1, x2));
        const bottom = Math.min(h - 1, Math.max(y0, y1, y2));
        for (
          let y = Math.max(0, Math.ceil(Math.min(y0, y1, y2)));
          y <= bottom;
          y++
        ) {
          for (let x = left; x <= right; x++) {
            const B = ((x - x0) * (y2 - y0) - (y - y0) * (x2 - x0)) / area,
              C = ((y - y0) * (x1 - x0) - (x - x0) * (y1 - y0)) / area,
              A = 1 - B - C;
            if (A < -0.00001 || B < -0.00001 || C < -0.00001) continue;
            const at = y * w + x,
              z =
                A * v[a + 2] +
                B * v[b + 2] +
                C * v[c + 2] -
                (mat.polygonOffset ? 0.00015 : 0);
            if (z > depth[at] || z > 1 || z < -1) continue;
            let r = 255,
              gc = 255,
              blue = 255,
              alpha = 1;
            if (tex) {
              const u = A * v[a + 3] + B * v[b + 3] + C * v[c + 3],
                t = A * v[a + 4] + B * v[b + 4] + C * v[c + 4];
              const p =
                4 *
                (Math.min(
                  tex.width - 1,
                  Math.max(0, Math.floor(u * tex.width)),
                ) +
                  tex.width *
                    Math.min(
                      tex.height - 1,
                      Math.max(0, Math.floor(t * tex.height)),
                    ));
              r = tex.data[p];
              gc = tex.data[p + 1];
              blue = tex.data[p + 2];
              alpha = tex.data[p + 3] / 255;
              if (!alpha) continue;
            }
            const light =
              mat instanceof T.MeshBasicMaterial
                ? 1
                : A * v[a + 5] + B * v[b + 5] + C * v[c + 5];
            const glint =
              mat instanceof T.MeshBasicMaterial
                ? 0
                : A * v[a + 6] + B * v[b + 6] + C * v[c + 6];
            depth[at] = z;
            const k = at * 4;
            pixels[k] =
              (r * col.r * light + glint) * alpha + pixels[k] * (1 - alpha);
            pixels[k + 1] =
              (gc * col.g * light + glint) * alpha +
              pixels[k + 1] * (1 - alpha);
            pixels[k + 2] =
              (blue * col.b * light + glint) * alpha +
              pixels[k + 2] * (1 - alpha);
            pixels[k + 3] = 255;
          }
        }
      }
    }
    this.ctx.putImageData(frame, 0, 0);
  }
}
