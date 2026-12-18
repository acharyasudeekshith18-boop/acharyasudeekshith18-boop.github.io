import * as THREE from 'three';
import { FontLoader } from './FontLoader.js';
import { TextGeometry } from './TextGeometry.js';

/* ------------------------------------------------------------------
   Sudeekshith T S — cinematic intro
   Comic panels -> monitor fly-in -> corridor of pictures ->
   name cut through a metal plate on red -> walk-in, logo lockup.
   Everything is a pure function of time, so it can be seeked.
------------------------------------------------------------------- */

const NAME = 'SUDEEKSHITH';
const PORTFOLIO = 'PORTFOLIO';
const JOB = 'BCA STUDENT';

const RED = 0xd4121a;
const BG = 0x0a0908;

const T = {
  panelStart: 0.65,
  panelDur: 1.34,
  monDur: 2.15,
  corDur: 2.45,
  titleDur: 3.05,
  walkDur: 3.05,
  hold: 1.5,
};
T.monStart = T.panelStart + 6 * T.panelDur;
T.corStart = T.monStart + T.monDur;
T.walkStart = T.corStart + T.corDur + T.titleDur;
T.end = T.walkStart + T.walkDur + T.hold;

const PANELS = [
  { key: 'eyes', word: null },
  { key: 'phones', word: null },
  { key: 'hands', word: 'CLACK!', x: 62, y: 26, rot: -7 },
  { key: 'coffee', word: 'THUD!', x: 34, y: 62, rot: 5 },
  { key: 'cables', word: 'ZAP!', x: 50, y: 34, rot: -4 },
  { key: 'ship', word: 'SHIP!', x: 64, y: 58, rot: 7 },
];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIn = (t) => Math.pow(clamp(t), 3);
const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

const IMG = (n) => new URL(`./${n}`, import.meta.url).href;

/* ---------------- environment map (for the metal) ---------------- */
function envTexture(renderer) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#d9d2c6');
  g.addColorStop(0.30, '#8e8478');
  g.addColorStop(0.48, '#e8dfd1');
  g.addColorStop(0.56, '#4a3f39');
  g.addColorStop(0.74, '#241715');
  g.addColorStop(1, '#0b0707');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  // a warm key light band
  const rg = x.createRadialGradient(300, 210, 10, 300, 210, 260);
  rg.addColorStop(0, 'rgba(255,240,214,1)');
  rg.addColorStop(1, 'rgba(255,240,214,0)');
  x.fillStyle = rg; x.fillRect(0, 0, 1024, 512);
  // red bounce
  const rr = x.createRadialGradient(820, 330, 20, 820, 330, 320);
  rr.addColorStop(0, 'rgba(212,18,26,.95)');
  rr.addColorStop(1, 'rgba(212,18,26,0)');
  x.fillStyle = rr; x.fillRect(0, 0, 1024, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose(); tex.dispose();
  return env;
}

/* ---------------- brushed metal colour map ---------------- */
function brushedMetal() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#f3ede2');
  g.addColorStop(0.18, '#cfc7b9');
  g.addColorStop(0.34, '#f7f2e9');
  g.addColorStop(0.55, '#b3ab9d');
  g.addColorStop(0.72, '#e6dfd2');
  g.addColorStop(0.88, '#9a9285');
  g.addColorStop(1, '#d8d1c4');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  // fine horizontal brushing
  for (let i = 0; i < 2200; i++) {
    const y = Math.random() * 512;
    const a = 0.02 + Math.random() * 0.06;
    x.strokeStyle = Math.random() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(60,50,44,${a})`;
    x.lineWidth = Math.random() * 1.4;
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(1024, y + (Math.random() - 0.5) * 2);
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}

/* ---------------- brushed roughness map ---------------- */
function brushedRoughness() {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 512;
  const x = c.getContext('2d');
  for (let i = 0; i < 512; i++) {
    const v = 150 + Math.random() * 70;
    x.fillStyle = `rgb(${v},${v},${v})`;
    x.fillRect(0, i, 8, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 6);
  return t;
}

/* ---------------- corridor wall of pictures ---------------- */
function wallTexture(images) {
  const c = document.createElement('canvas');
  c.width = 1536; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#080607';
  x.fillRect(0, 0, 1536, 512);
  // soft red haze so the walls glow like the reference
  const g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(70,6,9,.5)');
  g.addColorStop(0.5, 'rgba(24,4,5,.55)');
  g.addColorStop(1, 'rgba(6,4,4,.95)');
  x.fillStyle = g; x.fillRect(0, 0, 1536, 512);
  const cols = 4, rows = 2;
  const pw = 1536 / cols, ph = 512 / rows;
  let i = 0;
  for (let r = 0; r < rows; r++) {
    for (let cc = 0; cc < cols; cc++) {
      const img = images[i % images.length]; i++;
      const pad = 16;
      const w = pw - pad * 2, h = ph - pad * 2;
      const ar = img.width / img.height;
      let dw = w, dh = w / ar;
      if (dh > h) { dh = h; dw = h * ar; }
      const dx = cc * pw + (pw - dw) / 2, dy = r * ph + (ph - dh) / 2;
      x.save();
      x.shadowColor = 'rgba(255,170,80,.5)'; x.shadowBlur = 26;
      x.strokeStyle = '#c9bda9'; x.lineWidth = 3;
      x.strokeRect(dx - 3, dy - 3, dw + 6, dh + 6);
      x.restore();
      x.drawImage(img, dx, dy, dw, dh);
      x.fillStyle = 'rgba(10,6,6,.25)';
      x.fillRect(dx, dy, dw, dh);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.repeat.set(2.2, 1);
  return t;
}

/* ---------------- soft shadow blob ---------------- */
function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 8, 128, 128, 124);
  g.addColorStop(0, 'rgba(0,0,0,.85)');
  g.addColorStop(0.55, 'rgba(0,0,0,.42)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

/* ================================================================= */
export class Intro {
  constructor(canvas) {
    this.canvas = canvas;
    this.clockStart = null;
    this.t = 0;
    this.playing = false;
    this.finished = false;
    this.mouse = new THREE.Vector2(0, 0);
    this.mouseSmooth = new THREE.Vector2(0, 0);
  }

  async load() {
    const loader = new THREE.TextureLoader();
    const load = (u) => new Promise((res) => loader.load(u, (t) => res(t), undefined, () => res(null)));

    const [fontData, ...tex] = await Promise.all([
      new FontLoader().loadAsync(new URL('./helvetiker_bold.typeface.json', import.meta.url).href),
      load(IMG('panel-eyes.webp')), load(IMG('panel-phones.webp')), load(IMG('panel-hands.webp')),
      load(IMG('panel-coffee.webp')), load(IMG('panel-cables.webp')), load(IMG('panel-ship.webp')),
      load(IMG('panel-monitor.webp')), load(IMG('portrait-cutout.webp')), load(IMG('comic-me.webp')),
    ]);

    this.font = fontData;
    this.texPanels = tex.slice(0, 6);
    this.texMonitor = tex[6];
    this.texWalker = tex[7];
    this.texComic = tex[8];
    [...this.texPanels, this.texMonitor, this.texWalker, this.texComic].forEach((t) => {
      if (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; }
    });

    this.images = [...this.texPanels, this.texComic].filter(Boolean).map((t) => t.image);
    this.build();
  }

  build() {
    const renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setClearColor(BG, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    this.renderer = renderer;

    const scene = new THREE.Scene();
    this.scene = scene;

    const camera = new THREE.PerspectiveCamera(40, 1, 0.04, 240);
    this.camera = camera;

    const env = envTexture(renderer);
    scene.environment = env;

    this.resize();

    /* ---------- lights ---------- */
    const amb = new THREE.AmbientLight(0x6b5550, 1.9);
    scene.add(amb);

    const key = new THREE.SpotLight(0xfff2dc, 90, 90, Math.PI / 5, 0.6, 1.4);
    key.position.set(-9, 12, 16);
    key.target.position.set(0, 0, -1);
    scene.add(key, key.target);
    this.key = key;

    const fill = new THREE.DirectionalLight(0xfff4e6, 1.5);
    fill.position.set(6, 8, 22);
    scene.add(fill);

    const rim = new THREE.PointLight(RED, 260, 90, 2);
    rim.position.set(9, -3, -7);
    scene.add(rim);

    const sweep = new THREE.SpotLight(0xffffff, 0, 120, Math.PI / 7, 0.35, 1.2);
    sweep.position.set(-20, 6, 12);
    sweep.target.position.set(0, 0, 0);
    scene.add(sweep, sweep.target);
    this.sweep = sweep;

    /* ---------- stage A: comic panels ---------- */
    this.panelGroup = new THREE.Group();
    scene.add(this.panelGroup);
    const PW = 12.8, PH = 7.2;
    this.panelSize = { w: PW, h: PH };
    this.panelMeshes = this.texPanels.map((tex) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(PW, PH),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, toneMapped: true })
      );
      m.position.z = 0;
      m.visible = false;
      this.panelGroup.add(m);
      return m;
    });

    /* ---------- stage B: monitor ---------- */
    this.monitor = new THREE.Mesh(
      new THREE.PlaneGeometry(PW, PH),
      new THREE.MeshBasicMaterial({ map: this.texMonitor, transparent: true, opacity: 0 })
    );
    this.monitor.visible = false;
    scene.add(this.monitor);

    /* ---------- name plate ---------- */
    this.buildPlate();
    this.buildCorridor();

    /* ---------- backdrop ---------- */
    this.backdropMat = new THREE.MeshBasicMaterial({ color: BG });
    const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(160, 96), this.backdropMat);
    backdrop.position.set(0, 0, -13);
    scene.add(backdrop);

    /* ---------- walker ---------- */
    const wAr = this.texWalker ? this.texWalker.image.width / this.texWalker.image.height : 0.57;
    const wH = 13.2, wW = wH * wAr;
    this.walker = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.PlaneGeometry(wW, wH),
      new THREE.MeshBasicMaterial({ map: this.texWalker, transparent: true, alphaTest: 0.02, toneMapped: false })
    );
    body.position.y = wH / 2 - 6.4;
    this.walker.add(body);
    this.walkerBody = body;

    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(wW * 1.9, wH * 1.15),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false })
    );
    sh.position.set(0.55, -1.4, -0.06);
    sh.scale.set(1, 0.9, 1);
    this.walker.add(sh);
    this.walker.visible = false;
    this.walker.position.z = 1.75;
    scene.add(this.walker);

    this.ready = true;
  }

  buildPlate() {
    const font = this.font;
    const SIZE = 4.0;
    const shapes = font.generateShapes(NAME, SIZE);

    // bounds of the word
    const box = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    shapes.forEach((s) => {
      s.getPoints(8).forEach((p) => {
        box.minX = Math.min(box.minX, p.x); box.maxX = Math.max(box.maxX, p.x);
        box.minY = Math.min(box.minY, p.y); box.maxY = Math.max(box.maxY, p.y);
      });
    });
    this.nameBox = box;
    const cx = (box.minX + box.maxX) / 2;
    const cy = (box.minY + box.maxY) / 2;
    this.cx = cx; this.cy = cy;

    const padX = 1.5, padY = 1.35;
    const plateShape = new THREE.Shape();
    plateShape.moveTo(box.minX - padX, box.minY - padY);
    plateShape.lineTo(box.maxX + padX, box.minY - padY);
    plateShape.lineTo(box.maxX + padX, box.maxY + padY);
    plateShape.lineTo(box.minX - padX, box.maxY + padY);
    plateShape.closePath();

    // letter silhouettes become the holes
    shapes.forEach((s) => {
      const hole = new THREE.Path();
      hole.curves = s.curves.slice();
      plateShape.holes.push(hole);
    });

    const depth = 1.9;
    const geo = new THREE.ExtrudeGeometry(plateShape, {
      depth, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 10,
    });
    geo.translate(-cx, -cy, -depth);

    const rough = brushedRoughness();
    const metal = new THREE.MeshStandardMaterial({
      color: 0xffffff, map: brushedMetal(), metalness: 0.55, roughness: 0.42,
      roughnessMap: rough, envMapIntensity: 0.75,
    });
    const sideMetal = new THREE.MeshStandardMaterial({ color: 0x6b5f55, metalness: 1.0, roughness: 0.42, envMapIntensity: 1.0 });

    const plate = new THREE.Mesh(geo, [metal, sideMetal]);
    this.plate = plate;
    this.plateMetal = metal;

    const group = new THREE.Group();
    group.add(plate);

    // PORTFOLIO, in solid metal, under the name
    const pfGeo = new TextGeometry(PORTFOLIO, {
      font, size: 1.32, depth: 0.12, curveSegments: 8, bevelEnabled: true,
      bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1,
    });
    pfGeo.computeBoundingBox();
    const pfMetal = metal.clone(); pfMetal.metalness = 0.45; pfMetal.envMapIntensity = 1.1;
    const pf = new THREE.Mesh(pfGeo, pfMetal);
    const pfb = pfGeo.boundingBox;
    pf.position.set(-(pfb.max.x + pfb.min.x) / 2, box.minY - padY - 2.45, 0.55);
    group.add(pf);
    this.portfolio = pf;

    // real extent of the lockup (name plate + PORTFOLIO), used for framing
    const lbox = new THREE.Box3().setFromObject(group);
    this.plateW = lbox.max.x - lbox.min.x;
    this.plateH = lbox.max.y - lbox.min.y;
    this.plateCenterY = (lbox.max.y + lbox.min.y) / 2;

    // job title (swings open later)
    const jtGeo = new TextGeometry(JOB, {
      font, size: 0.62, depth: 0.06, curveSegments: 6, bevelEnabled: true,
      bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1,
    });
    jtGeo.computeBoundingBox();
    const jtMetal = metal.clone(); jtMetal.color.setHex(0xffffff); jtMetal.metalness = 0.45; jtMetal.roughness = 0.3; jtMetal.envMapIntensity = 1.1;
    const jt = new THREE.Mesh(jtGeo, jtMetal);
    const jtb = jtGeo.boundingBox;
    jt.position.set(-(jtb.max.x + jtb.min.x) / 2, this.plateCenterY - 0.1, 1.4);
    jt.scale.x = 0.001;
    jt.visible = false;
    this.scene.add(jt);
    this.jobTitle = jt;
    this.jobTitleW = jtb.max.x - jtb.min.x;
    this.jtCenterX = -(jtb.max.x + jtb.min.x) / 2;

    this.lockup = group;
    this.scene.add(group);

    // the colour that shows through the cut letters
    this.holeBackMat = new THREE.MeshBasicMaterial({ color: BG });
    const holeBack = new THREE.Mesh(new THREE.PlaneGeometry(this.plateW + 6, this.plateH + 6), this.holeBackMat);
    holeBack.position.set(0, this.plateCenterY, -1.95);
    this.scene.add(holeBack);
    this.holeBack = holeBack;

    // flush fill inside each cut letter: same material as the backing, so it takes
    // the same colour, but it sits in the front face where it cannot shift away
    // from the letter shape as the camera moves.
    const fillGeo = new THREE.ShapeGeometry(shapes, 10);
    fillGeo.translate(-cx, -cy, 0);
    const fill = new THREE.Mesh(fillGeo, this.holeBackMat);
    fill.position.z = -0.06;
    group.add(fill);
    this.holeFill = fill;

    // the flight: down the corridor, then crane up and back to read the name
    const yc = this.plateCenterY;
    this.flightA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.10, 27),
      new THREE.Vector3(0, 0.16, 18),
      new THREE.Vector3(0, 0.26, 11.5),
      new THREE.Vector3(0, 0.36, 8.2),
    ], false, 'catmullrom', 0.5);
    this.flightB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.36, 8.2),
      new THREE.Vector3(-1.25, 2.70, 8.7),
      new THREE.Vector3(-1.60, 5.60, 13.5),
      new THREE.Vector3(-0.85, 4.30, 21.5),
      new THREE.Vector3(0, yc * 0.2, 34),
    ], false, 'catmullrom', 0.5);

    // the D hole is the tunnel entrance
    const dShape = shapes.find((s) => {
      const p = s.getPoints(4);
      const w = Math.max(...p.map((q) => q.x)) - Math.min(...p.map((q) => q.x));
      const h = Math.max(...p.map((q) => q.y)) - Math.min(...p.map((q) => q.y));
      return h > (box.maxY - box.minY) * 0.8 && w < (box.maxX - box.minX) * 0.2;
    });
    const dPts = (dShape || shapes[2]).getPoints(4);
    this.tunnelX = dPts.reduce((a, p) => a + p.x, 0) / dPts.length - cx;
    this.tunnelShape = dShape || shapes[2];
  }

  buildCorridor() {
    const g = new THREE.Group();
    const LEN = 34, HALF = 3.5, H = 7.4, FLOOR = -2.7;
    const map = wallTexture(this.images);
    map.repeat.set(3, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map, emissive: 0xff8c3c, emissiveMap: map, emissiveIntensity: 0.2,
      roughness: 0.9, metalness: 0.05, transparent: true,
    });
    this.wallMat = wallMat;

    [-1, 1].forEach((sgn) => {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(LEN, H), wallMat);
      w.position.set(sgn * HALF, FLOOR + H / 2, LEN / 2);
      w.rotation.y = sgn > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(w);
    });

    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x14100f, metalness: 0.75, roughness: 0.22, transparent: true,
    });
    this.floorMat = floorMat;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, LEN), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, FLOOR, LEN / 2);
    g.add(floor);

    // low red glow strips at the skirting, like the reference's dark walls
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xd4121a, transparent: true, opacity: 0.55, toneMapped: false });
    this.stripMat = stripMat;
    [-1, 1].forEach((sgn) => {
      const st = new THREE.Mesh(new THREE.PlaneGeometry(LEN, 0.1), stripMat);
      st.position.set(sgn * (HALF - 0.02), FLOOR + 0.08, LEN / 2);
      st.rotation.y = sgn > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(st);
    });

    this.corridor = g;
    this.scene.add(g);
  }

  setCorridorOpacity(o) {
    if (!this.corridor) return;
    this.corridor.visible = o > 0.002;
    if (this.wallMat) this.wallMat.opacity = o;
    if (this.floorMat) this.floorMat.opacity = o;
    if (this.stripMat) this.stripMat.opacity = 0.55 * o;
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.portrait = (w / h) < 0.9;
    const dpr = Math.min(window.devicePixelRatio || 1, this.portrait ? 1.5 : (w < 700 ? 1.6 : 2));
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.vw = w; this.vh = h;
  }

  fitCover(w, h) {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const dH = (h / 2) / Math.tan(vFov / 2);
    const dW = (w / 2) / (Math.tan(vFov / 2) * this.camera.aspect);
    return Math.min(dH, dW);
  }

  fitDist(w, h, pad = 1.08) {
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const dH = (h / 2) / Math.tan(vFov / 2);
    const dW = (w / 2) / (Math.tan(vFov / 2) * this.camera.aspect);
    return Math.max(dH, dW) * pad;
  }

  /* ---------------- timeline ---------------- */
  setTime(t) {
    this.t = t;
    this.update();
  }

  update() {
    this.mouseSmooth.lerp(this.mouse, 0.09);
    const t = this.t;
    const cam = this.camera;
    const { w: PW, h: PH } = this.panelSize;
    const zFull = this.portrait ? this.fitDist(PW, PH, 1.02) : this.fitCover(PW, PH);
    const zClose = 1.75;

    // the corridor keeps its authored proportions at every aspect ratio
    if (this.corridor && this.corridor.scale.x !== 1) this.corridor.scale.setScalar(1);

    // reset visibility
    this.panelMeshes.forEach((m) => { m.visible = false; m.material.opacity = 0; });
    this.monitor.visible = false;
    this.monitor.material.opacity = 0;
    this.lockup.visible = false;
    this.setCorridorOpacity(0);
    this.walker.visible = false;
    this.backdropMat.color.setHex(BG);
    this.holeBackMat.color.setHex(BG);
    this.holeBack.visible = false;
    this.sweep.intensity = 0;
    this.flash = 0;
    this.word = null;
    this.finalOn = false;

    cam.position.set(0, 0, zFull);
    cam.lookAt(0, 0, 0);
    cam.rotation.z = 0;

    /* ----- A: comic panels ----- */
    if (t < T.monStart) {
      const i = clamp(Math.floor((t - T.panelStart) / T.panelDur), 0, 5);
      const p = clamp((t - T.panelStart - i * T.panelDur) / T.panelDur);
      const mesh = this.panelMeshes[i];
      if (mesh) {
        mesh.visible = true;
        const inA = smooth(p / 0.16);
        const outA = 1 - smooth((p - 0.84) / 0.16);
        mesh.material.opacity = Math.min(inA, outA);
        cam.position.z = lerp(zClose, zFull, easeOut(p * 1.06));
        // slow lateral drift so the pull-back has life
        cam.position.x = Math.sin(p * Math.PI * 0.8) * 0.12;
        cam.lookAt(cam.position.x * 0.3, 0, 0);
        cam.rotation.z = Math.sin(p * Math.PI) * 0.004;
      }
      // gold melt at each cut
      const b = (t - T.panelStart) / T.panelDur;
      const near = Math.abs(b - Math.round(b));
      this.flash = clamp(1 - near / 0.17) * (Math.round(b) >= 1 ? 0.8 : 0);
      const slot = Math.round(b);
      if (PANELS[i] && PANELS[i].word && p > 0.18 && p < 0.9) {
        this.word = { text: PANELS[i].word, k: clamp((p - 0.18) / 0.25) * clamp((0.92 - p) / 0.14), x: PANELS[i].x, y: PANELS[i].y, rot: PANELS[i].rot };
      }
    }

    /* ----- B: monitor fly-in ----- */
    else if (t < T.corStart) {
      const p = clamp((t - T.monStart) / T.monDur);
      this.monitor.visible = true;
      this.monitor.material.opacity = 1;
      cam.position.z = lerp(zFull * 1.04, 0.7, easeIn(p * 0.98));
      cam.position.y = lerp(0, 0.12, p);
      cam.lookAt(0, 0, 0);
      this.flash = smooth((p - 0.5) / 0.45);
    }

    /* ----- C+D: one continuous flight — corridor, then rise and back to the name ----- */
    else if (t < T.walkStart) {
      const p = clamp((t - T.corStart) / (T.walkStart - T.corStart));
      this.lockup.visible = true;
      this.holeBack.visible = true;
      this.corridor.visible = true;

      const fade = 1 - smooth((p - 0.34) / 0.2);
      this.setCorridorOpacity(fade);

      const zFit = this.fitDist(this.plateW, this.plateH, 1.16);
      const cy = this.plateCenterY;
      this.flightB.points[4].set(0, cy * 0.2, zFit);
      let pos;
      if (p < 0.5) pos = this.flightA.getPoint(easeOut(p / 0.5) * 0.999);
      else pos = this.flightB.getPoint(easeInOut((p - 0.5) / 0.5));
      cam.position.copy(pos);
      const tk = smooth(p / 0.7);
      cam.lookAt(0, lerp(0.3, cy, tk), lerp(0, -1.2, tk));
      cam.rotation.z = Math.sin(p * Math.PI * 1.5) * 0.012;

      // the far wall: gold light, dimming, then red behind the metal
      const gold = new THREE.Color(0xf0b64a);
      const dark = new THREE.Color(0x2b0a06);
      const red = new THREE.Color(RED);
      const c1 = gold.clone().lerp(dark, smooth(p / 0.46));
      this.backdropMat.color.copy(c1.lerp(red, smooth((p - 0.52) / 0.24)));
      this.holeBackMat.color.copy(this.backdropMat.color);

      // light sweep as the plate lands
      const sp = clamp((p - 0.62) / 0.34);
      this.sweep.intensity = (1 - sp) * 1100;
      this.sweep.position.x = lerp(-26, 28, easeOut(sp));
      this.sweep.position.y = 6;
      this.plateMetal.envMapIntensity = lerp(0.45, 1.05, smooth((p - 0.45) / 0.4));
      this.flash = 1 - smooth(p / 0.16);
    }

    /* ----- E: walk-in + lockup ----- */
    else {
      const p = clamp((t - T.walkStart) / T.walkDur);
      const zFit = this.fitDist(this.plateW, this.plateH, 1.16);
      this.lockup.visible = true;
      this.holeBack.visible = true;
      this.walker.visible = true;

      const visH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * 2 * zFit;
      const visW = visH * this.camera.aspect;
      const narrow = this.camera.aspect < 1.0;
      const wk = (visH * (narrow ? 0.29 : 0.5)) / 13.2;
      this.walker.scale.setScalar(wk);
      const walkP = easeOut(clamp(narrow ? (p - 0.26) / 0.58 : p / 0.72));
      this.walker.position.x = lerp(-visW * (narrow ? 0.62 : 0.72), visW * (narrow ? 0.18 : 0.185), walkP);
      this.walker.position.y = (narrow ? lerp(-visH * 0.30, -visH * 0.10, walkP) : 0)
        + Math.abs(Math.sin(walkP * 9)) * 0.06 * wk;
      this.walker.rotation.y = lerp(0.35, 0.06, walkP);

      // camera settles, mouse light
      const e = easeInOut(clamp(p / 0.5));
      cam.position.set(lerp(0, 0.25, e), this.plateCenterY * 0.2, zFit);
      cam.lookAt(0, this.plateCenterY, -1.2);
      this.backdropMat.color.setHex(RED);
      this.holeBackMat.color.setHex(RED);

      // name plate lifts to the top-left and becomes the logo
      const q = smooth((p - 0.55) / 0.35);
      const halfW = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * zFit * this.camera.aspect;
      const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * zFit;
      const logoS = Math.max(narrow ? 0.12 : 0.09, Math.min(0.56, (visW * (narrow ? 0.50 : 0.17)) / this.plateW));
      const targetX = -halfW + (this.plateW * logoS) / 2 + halfW * 0.05;
      const targetY = halfH - (this.plateH * 0.17) / 2 - halfH * 0.22;
      this.lockup.position.x = lerp(0, targetX, q);
      this.lockup.position.y = lerp(0, targetY, q);
      const s = lerp(1, logoS, q);
      this.lockup.scale.setScalar(s);

      // PORTFOLIO letters swing shut one by one
      this.portfolio.visible = q < 0.35;
      this.portfolio.scale.x = Math.max(0.001, 1 - smooth((p - 0.42) / 0.18));

      // job title swings open
      const halfW2 = visW / 2;
      let jtS;
      if (this.portrait) {
        // stacked under the plate and travelling with it as it becomes the logo,
        // its width read off the plate so it holds up at any phone size
        jtS = Math.max(1.0, Math.min(3.6, (this.plateW * logoS * 0.62) / this.jobTitleW));
        const plateLeft = lerp(-this.plateW * 0.5, targetX - this.plateW * logoS * 0.5, q);
        const plateBottom = lerp(this.plateCenterY - this.plateH * 0.5, targetY - this.plateH * logoS * 0.5, q);
        this.jobTitle.position.x = plateLeft + (this.jobTitleW * jtS) / 2;
        this.jobTitle.position.y = plateBottom - 0.62 * jtS * 1.15;
      } else {
        this.jobTitle.position.x = this.jtCenterX - halfW2 * 0.3;
        jtS = Math.max(0.8, Math.min(3.4, (visW / 46)));
        this.jobTitle.position.y = this.plateCenterY - 0.1;
      }
      this.jobTitle.scale.setScalar(jtS);
      const jq = smooth((p - 0.62) / 0.3);
      this.jobTitle.visible = jq > 0.001;
      this.jobTitle.scale.x = Math.max(0.001, jq) * jtS;

      this.sweep.intensity = 0;
      this.plateMetal.envMapIntensity = 1.05;

      this.finalOn = p > 0.72;
      this.flash = 0;
    }

    // mouse-follow light on the metal in the last stage
    const lightX = this.mouseSmooth.x * 10;
    const lightY = this.mouseSmooth.y * 5;
    if (t >= T.corStart) {
      this.key.position.x = -9 + lightX;
      this.key.position.y = 12 - lightY;
    } else {
      this.key.position.x = -9;
      this.key.position.y = 12;
    }

    this.renderer.render(this.scene, this.camera);
    this.afterFrame();
  }

  afterFrame() {
    // DOM overlays driven by the same clock
    if (this.onFrame) this.onFrame(this.t, this.flash, this.word, this.finalOn);
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    this.clockStart = performance.now() - this.t * 1000;
    const tick = () => {
      if (!this.playing) return;
      const t = (performance.now() - this.clockStart) / 1000;
      this.t = t;
      this.update();
      if (t >= T.end) { this.playing = false; this.onEnd && this.onEnd(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  stop() { this.playing = false; }

  onPointer(x, y) {
    this.mouse.set(x, y);
  }

  smoothMouse() {
    this.mouseSmooth.lerp(this.mouse, 0.08);
  }
}

export const TIMELINE = T;
export { easeOut, clamp, smooth };
