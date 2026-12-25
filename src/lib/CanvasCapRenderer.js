// Canvas 2D software rendering of the same Three.js scene when WebGL is unavailable.
// Projects the actual GLB triangles, with a depth buffer, lighting and decal textures.
// No external dependencies; camera and OrbitControls remain unchanged.
class CanvasCapRenderer {
  constructor() {
    this.domElement = document.createElement("canvas");
    this.ctx = this.domElement.getContext("2d", { alpha: true });
    if (!this.ctx) throw new Error("Canvas 2D unavailable");
    this.last = "";
    this.textures = new WeakMap();
    this.outputColorSpace = "";
    this.toneMapping = 0;
    this.toneMappingExposure = 1;
  }

  setSize(width, height) {
    const scale = Math.min(1, 900 / Math.max(width, height));
    this.domElement.width = Math.max(1, Math.round(width * scale));
    this.domElement.height = Math.max(1, Math.round(height * scale));
    this.domElement.style.width = width + "px";
    this.domElement.style.height = height + "px";
    this.frame = this.ctx.createImageData(this.domElement.width, this.domElement.height);
    this.depth = new Float32Array(this.domElement.width * this.domElement.height);
    this.last = "";
  }
  setPixelRatio(_ratio) {}
  setClearColor(_color, _alpha) {}
  dispose() { this.last = ""; }

  getTexture(map) {
    if (!map || !map.image) return null;
    if (this.textures.has(map)) return this.textures.get(map);
    const img = map.image;
    const c = document.createElement("canvas");
    c.width = img.width; c.height = img.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const result = { width: c.width, height: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data };
    this.textures.set(map, result);
    return result;
  }

  render(scene, camera) {
    if (!this.frame) return;
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    const meshes = [];
    scene.traverseVisible(obj => {
      if (obj.isMesh && obj.geometry && obj.geometry.attributes.position && obj.material &&
          !Array.isArray(obj.material) && obj.material.visible !== false) meshes.push(obj);
    });
    const v = camera.matrixWorldInverse.elements;
    const p = camera.projectionMatrix.elements;
    const key = Array.from(v).map(x => x.toFixed(5)).join(",") + "|" + Array.from(p).join(",") +
      meshes.map(m => m.id + ":" + m.geometry.id + ":" + m.material.color?.getHex() + ":" +
      (m.material.map?.uuid || "") + ":" + m.matrixWorld.elements.join(",")).join("|");
    if (key === this.last) return;
    const w = this.domElement.width, h = this.domElement.height;
    const rgba = this.frame.data, depth = this.depth;
    rgba.fill(0); depth.fill(Infinity);

    // Paint solid meshes first, then the logo decal with a small depth bias.
    meshes.sort((a, b) => (a.name === "UploadedFrontLogo" ? 1 : 0) - (b.name === "UploadedFrontLogo" ? 1 : 0));
    for (const mesh of meshes) {
      const geo = mesh.geometry, pos = geo.attributes.position, normal = geo.attributes.normal, uv = geo.attributes.uv;
      const mat = mesh.material, model = mesh.matrixWorld.elements;
      const decal = mesh.name === "UploadedFrontLogo";
      const tex = decal && uv ? this.getTexture(mat.map) : null;
      const hex = mat.color?.getHex() ?? 0xffffff;
      const red = (hex >> 16) & 255, green = (hex >> 8) & 255, blue = hex & 255;
      const sx = new Float32Array(pos.count), sy = new Float32Array(pos.count), sz = new Float32Array(pos.count);
      const invW = new Float32Array(pos.count), light = new Float32Array(pos.count);
      for (let j = 0; j < pos.count; j++) {
        const x = pos.getX(j), y = pos.getY(j), z = pos.getZ(j);
        const wx = model[0]*x + model[4]*y + model[8]*z + model[12];
        const wy = model[1]*x + model[5]*y + model[9]*z + model[13];
        const wz = model[2]*x + model[6]*y + model[10]*z + model[14];
        const vx = v[0]*wx + v[4]*wy + v[8]*wz + v[12];
        const vy = v[1]*wx + v[5]*wy + v[9]*wz + v[13];
        const vz = v[2]*wx + v[6]*wy + v[10]*wz + v[14];
        const cw = p[3]*vx + p[7]*vy + p[11]*vz + p[15];
        if (cw <= .05) { invW[j] = 0; continue; }
        invW[j] = 1/cw;
        sx[j] = ((p[0]*vx + p[4]*vy + p[8]*vz + p[12])/cw + 1)*w/2;
        sy[j] = (1 - (p[1]*vx + p[5]*vy + p[9]*vz + p[13])/cw)*h/2;
        sz[j] = (p[2]*vx + p[6]*vy + p[10]*vz + p[14])/cw;
        let brightness = .8;
        if (normal) {
          const nx = normal.getX(j), ny = normal.getY(j), nz = normal.getZ(j);
          const ax = model[0]*nx + model[4]*ny + model[8]*nz;
          const ay = model[1]*nx + model[5]*ny + model[9]*nz;
          const az = model[2]*nx + model[6]*ny + model[10]*nz;
          const len = Math.hypot(ax, ay, az) || 1;
          brightness = .48 + .65*Math.max(0, (ax*.42+ay*.65+az*.63)/len) +
            .22*Math.max(0, (-ax*.65+ay*.42-az*.63)/len);
        }
        light[j] = brightness;
      }
      const ids = geo.index;
      const count = ids ? ids.count : pos.count;
      for (let i = 0; i + 2 < count; i += 3) {
        const a = ids ? ids.getX(i) : i, b = ids ? ids.getX(i+1) : i+1, c = ids ? ids.getX(i+2) : i+2;
        if (!invW[a] || !invW[b] || !invW[c]) continue;
        const x0 = sx[a], y0 = sy[a], x1 = sx[b], y1 = sy[b], x2 = sx[c], y2 = sy[c];
        const den = (y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);
        if (Math.abs(den) < .0001) continue;
        // Front-facing triangles of an ordinary Three.js mesh have negative area in screen coordinates.
        if (!decal && mat.side !== 2 && den > 0) continue;
        const minX = Math.max(0, Math.floor(Math.min(x0,x1,x2))), maxX = Math.min(w-1, Math.ceil(Math.max(x0,x1,x2)));
        const minY = Math.max(0, Math.floor(Math.min(y0,y1,y2))), maxY = Math.min(h-1, Math.ceil(Math.max(y0,y1,y2)));
        const la = light[a], lb = light[b], lc = light[c];
        const ua = tex ? uv.getX(a)*invW[a] : 0, ub = tex ? uv.getX(b)*invW[b] : 0, uc = tex ? uv.getX(c)*invW[c] : 0;
        const va = tex ? uv.getY(a)*invW[a] : 0, vb = tex ? uv.getY(b)*invW[b] : 0, vc = tex ? uv.getY(c)*invW[c] : 0;
        for (let yy = minY; yy <= maxY; yy++) for (let xx = minX; xx <= maxX; xx++) {
          const k0 = ((y1-y2)*(xx+.5-x2)+(x2-x1)*(yy+.5-y2))/den;
          const k1 = ((y2-y0)*(xx+.5-x2)+(x0-x2)*(yy+.5-y2))/den;
          const k2 = 1-k0-k1;
          if (k0 < 0 || k1 < 0 || k2 < 0) continue;
          const z = k0*sz[a]+k1*sz[b]+k2*sz[c] - (decal ? .00015 : 0);
          const pixel = yy*w+xx;
          if (z < -1 || z > 1 || z >= depth[pixel]) continue;
          const off = pixel*4;
          if (tex) {
            const iw = k0*invW[a]+k1*invW[b]+k2*invW[c];
            const u = (k0*ua+k1*ub+k2*uc)/iw;
            const vv = (k0*va+k1*vb+k2*vc)/iw;
            const tx = Math.max(0,Math.min(tex.width-1,Math.round(u*(tex.width-1))));
            const ty = Math.max(0,Math.min(tex.height-1,Math.round((1-vv)*(tex.height-1))));
            const ti = (ty*tex.width+tx)*4, alpha = tex.data[ti+3]/255;
            if (alpha < .01) continue;
            rgba[off] = tex.data[ti]*alpha + rgba[off]*(1-alpha);
            rgba[off+1] = tex.data[ti+1]*alpha + rgba[off+1]*(1-alpha);
            rgba[off+2] = tex.data[ti+2]*alpha + rgba[off+2]*(1-alpha);
            rgba[off+3] = Math.round(255*(alpha+(rgba[off+3]/255)*(1-alpha)));
          } else {
            const shade = k0*la+k1*lb+k2*lc;
            rgba[off] = Math.min(255, red*shade + 20*Math.max(0,shade-.45));
            rgba[off+1] = Math.min(255, green*shade + 20*Math.max(0,shade-.45));
            rgba[off+2] = Math.min(255, blue*shade + 20*Math.max(0,shade-.45));
            rgba[off+3] = 255;
            depth[pixel] = z;
          }
        }
      }
    }
    this.ctx.putImageData(this.frame, 0, 0);
    this.last = key;
  }
}

export { CanvasCapRenderer };
