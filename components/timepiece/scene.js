import * as surface from "./textures";

// A house concept watch built entirely from code: no brand's design, no
// downloaded model. Units are roughly "case radius = 1.1" (a 40 mm watch).

export const DIALS = [
  { key: "blue", label: "午夜藍", color: "#1d3a66", ink: "#eef1f4" },
  { key: "black", label: "墨黑", color: "#1a1c1f", ink: "#eef1f4" },
  { key: "green", label: "松綠", color: "#1c4a3a", ink: "#eef1f4" },
  { key: "silver", label: "銀白", color: "#d6d8da", ink: "#1b2430" },
];

export const STRAPS = [
  { key: "steel", label: "精鋼鍊帶" },
  { key: "leather", label: "皮革錶帶" },
  { key: "rubber", label: "橡膠錶帶" },
];

// Front to back. `lift` is how far each layer floats from the case when the
// watch is fully taken apart.
export const LAYERS = [
  { key: "crystal", lift: 2.5, title: "藍寶石水晶鏡面", spec: "莫氏硬度 9 · 雙面防眩光鍍膜" },
  { key: "bezel", lift: 1.95, title: "錶圈", spec: "316L 不鏽鋼 · 鏡面拋光" },
  { key: "hands", lift: 1.45, title: "指針", spec: "鑽石切割 · Super-LumiNova 夜光" },
  { key: "dial", lift: 0.95, title: "錶盤", spec: "太陽放射紋 · 立體鑲貼時標" },
  { key: "case", lift: 0, title: "錶殼", spec: "316L 不鏽鋼 · 直徑 40 毫米" },
  { key: "train", lift: -0.85, title: "主夾板與輪系", spec: "珍珠圓紋打磨 · 發條盒至擒縱輪" },
  { key: "bridges", lift: -1.5, title: "夾板與擺輪", spec: "日內瓦波紋 · 藍鋼螺絲 · 每小時 28,800 次" },
  { key: "rotor", lift: -2.05, title: "自動盤", spec: "雙向上鏈 · 22K 金配重" },
  { key: "back", lift: -2.6, title: "背透底蓋", spec: "藍寶石水晶 · 旋入式" },
];

const TAU = Math.PI * 2;
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const x = clamp01((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const mix = (a, b, k) => a + (b - a) * k;

// A dark photo studio with a few softboxes. Polished steel only looks like
// steel when it has something dark and something bright to reflect.
function studio(T) {
  const scene = new T.Scene();
  const box = new T.BoxGeometry(1, 1, 1);
  const shell = new T.SphereGeometry(30, 32, 16);
  const made = [box, shell];
  const walls = new T.MeshBasicMaterial({ color: 0x4b4e55, side: T.BackSide });
  made.push(walls);
  scene.add(new T.Mesh(shell, walls));
  const panel = (color, power, position, scale) => {
    const m = new T.MeshBasicMaterial({ color });
    m.color.multiplyScalar(power);
    made.push(m);
    const mesh = new T.Mesh(box, m);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    scene.add(mesh);
  };
  panel(0xffffff, 7, [0, 14, 3], [18, 0.2, 12]);
  panel(0xffffff, 12, [-14, 3, 5], [0.2, 10, 3]);
  panel(0xfff0d8, 9, [14, 1, 3], [0.2, 7, 5]);
  panel(0xeaf0ff, 3.2, [3, 7, 16], [9, 5, 0.2]);
  panel(0xffffff, 1.0, [0, 0, 20], [16, 14, 0.2]);
  panel(0xffffff, 2.4, [-7, -5, 16], [5, 6, 0.2]);
  panel(0xffffff, 1.6, [0, -14, 0], [20, 0.2, 20]);
  return { scene, dispose: () => made.forEach((item) => item.dispose()) };
}

export function createWatch(T, extras, canvasEl, fontFamily) {
  const { RoundedBoxGeometry } = extras;

  const renderer = new T.WebGLRenderer({ canvas: canvasEl, antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;

  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  const room = studio(T);
  const envTexture = pmrem.fromScene(room.scene, 0.03).texture;
  room.dispose();
  scene.environment = envTexture;

  const camera = new T.PerspectiveCamera(30, 1, 0.1, 100);
  const zoomCamera = new T.PerspectiveCamera(30, 1, 0.1, 100);

  const key = new T.DirectionalLight(0xffffff, 1.4);
  key.position.set(2.5, 4, 6);
  const fill = new T.DirectionalLight(0xbfd4ff, 0.5);
  fill.position.set(-4, -1, 3);
  const glint = new T.PointLight(0xffffff, 3.5, 14);
  glint.position.set(0, 0, 3.5);
  scene.add(key, fill, glint);

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const disposables = [];
  const texture = (source, { color = true, repeat = false } = {}) => {
    const t = new T.CanvasTexture(source);
    if (color) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
    disposables.push(t);
    return t;
  };

  // Materials register their daylight reflection strength so the lume mode
  // can dim the room around the watch.
  const lit = [];
  const material = (Type, options, envIntensity = 1) => {
    // The reflection strength of a material only applies to its own map.
    const m = new Type({ ...options, envMap: envTexture, envMapIntensity: envIntensity });
    lit.push([m, envIntensity]);
    disposables.push(m);
    return m;
  };

  const steelPolished = material(T.MeshStandardMaterial, { color: 0xd9dcdf, metalness: 1, roughness: 0.07, side: T.DoubleSide }, 1.15);
  const steelSatin = material(T.MeshStandardMaterial, { color: 0xd6d9dc, metalness: 1, roughness: 0.16 }, 1.1);
  const steelBrushed = material(T.MeshStandardMaterial, { color: 0xcfd2d6, metalness: 1, roughness: 0.32, side: T.DoubleSide });
  const rhodium = material(T.MeshStandardMaterial, { color: 0xd3d6da, metalness: 1, roughness: 0.3 });
  const brass = material(T.MeshStandardMaterial, { color: 0xc9a455, metalness: 1, roughness: 0.28 });
  const gold = material(T.MeshStandardMaterial, { color: 0xd8b56a, metalness: 1, roughness: 0.2 });
  const blueSteel = material(T.MeshStandardMaterial, { color: 0x2443b8, metalness: 1, roughness: 0.18 }, 1.3);
  const ruby = material(T.MeshPhysicalMaterial, { color: 0x8f0d2c, metalness: 0, roughness: 0.12, clearcoat: 0.6 }, 0.5);
  const sapphire = material(T.MeshPhysicalMaterial, {
    color: 0x000000, metalness: 0, roughness: 0.03, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide,
  }, 0.6);

  const lumeGreen = new T.MeshStandardMaterial({ color: 0xeef3e4, roughness: 0.7, metalness: 0, emissive: 0x6dffb0, emissiveIntensity: 0 });
  const lumeBlue = new T.MeshStandardMaterial({ color: 0xeef3f2, roughness: 0.7, metalness: 0, emissive: 0x73dcff, emissiveIntensity: 0 });
  const glowTexture = texture(surface.glow());
  const glowGreen = new T.MeshBasicMaterial({ map: glowTexture, color: 0x6dffb0, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  const glowBlue = new T.MeshBasicMaterial({ map: glowTexture, color: 0x73dcff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
  disposables.push(lumeGreen, lumeBlue, glowGreen, glowBlue);

  const geometries = [];
  const mesh = (geometry, mat, parent, x = 0, y = 0, z = 0) => {
    geometries.push(geometry);
    const m = new T.Mesh(geometry, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // Profiles are given as [radius, height]; the lathe turns them about the
  // axis the watch faces along.
  const turned = (profile, segments = 128) => {
    const g = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), segments);
    g.rotateX(Math.PI / 2);
    return g;
  };
  const disc = (radius, thickness, segments = 64) => {
    const g = new T.CylinderGeometry(radius, radius, thickness, segments);
    g.rotateX(Math.PI / 2);
    return g;
  };
  const extrude = (shape, depth, bevel = 0.004) =>
    new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 48 });
  const sector = (r0, r1, fromDeg, toDeg) => {
    const a0 = (fromDeg * Math.PI) / 180;
    const a1 = (toDeg * Math.PI) / 180;
    const s = new T.Shape();
    s.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0);
    s.absarc(0, 0, r1, a0, a1, false);
    s.absarc(0, 0, r0, a1, a0, true);
    s.closePath();
    return s;
  };
  const polar = (r, deg) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r];

  const rig = new T.Group();
  const watch = new T.Group();
  rig.add(watch);
  scene.add(rig);
  const layer = Object.fromEntries(LAYERS.map((l) => [l.key, new T.Group()]));
  for (const l of LAYERS) watch.add(layer[l.key]);

  // ---- crystal ----
  const crystal = mesh(turned([[0, 0.2], [0.45, 0.197], [0.75, 0.186], [0.9, 0.172]], 96), sapphire, layer.crystal);
  crystal.renderOrder = 5;

  // ---- bezel ----
  mesh(turned([[0.9, 0.07], [0.9, 0.172], [0.935, 0.2], [0.99, 0.2], [1.075, 0.125], [1.075, 0.11], [0.93, 0.11], [0.93, 0.07], [0.9, 0.07]]), steelPolished, layer.bezel);

  // ---- dial ----
  const dialMaterial = material(T.MeshPhysicalMaterial, {
    color: DIALS[0].color, map: texture(surface.sunburst()), metalness: 0.6, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.12,
  }, 0.9);
  mesh(new T.CircleGeometry(0.905, 128), dialMaterial, layer.dial, 0, 0, 0.06);

  const sheenMaterial = new T.MeshBasicMaterial({ map: texture(surface.sheen()), transparent: true, opacity: 0.34, blending: T.AdditiveBlending, depthWrite: false });
  disposables.push(sheenMaterial);
  const sheenMesh = mesh(new T.CircleGeometry(0.9, 96), sheenMaterial, layer.dial, 0, 0, 0.0612);

  const printMaterial = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.6, metalness: 0 });
  disposables.push(printMaterial);
  mesh(new T.CircleGeometry(0.9, 96), printMaterial, layer.dial, 0, 0, 0.0625);
  let printTexture = null;
  const setPrint = (ink) => {
    if (printTexture) printTexture.dispose();
    printTexture = new T.CanvasTexture(surface.dialPrint(ink, fontFamily));
    printTexture.colorSpace = T.SRGBColorSpace;
    printTexture.anisotropy = maxAniso;
    printMaterial.map = printTexture;
    printMaterial.needsUpdate = true;
  };
  setPrint(DIALS[0].ink);

  const lumePart = (parent, width, height, x, y, z, rotation, mat, glowMat) => {
    const group = new T.Group();
    group.position.set(x, y, z);
    group.rotation.z = rotation;
    parent.add(group);
    mesh(new T.PlaneGeometry(width, height), mat, group, 0, 0, 0);
    const halo = mesh(new T.PlaneGeometry(width + 0.13, height + 0.13), glowMat, group, 0, 0, 0.002);
    halo.renderOrder = 4;
    return group;
  };

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const quarter = i % 3 === 0;
    const length = quarter ? 0.2 : 0.15;
    const radius = 0.86 - 0.06 - length / 2;
    const x = Math.sin(angle) * radius;
    const y = Math.cos(angle) * radius;
    const bars = i === 0 ? [-0.036, 0.036] : [0];
    for (const offset of bars) {
      const bx = x + Math.cos(angle) * offset;
      const by = y - Math.sin(angle) * offset;
      const bar = mesh(new RoundedBoxGeometry(0.05, length, 0.03, 2, 0.008), steelPolished, layer.dial, bx, by, 0.075);
      bar.rotation.z = -angle;
      lumePart(layer.dial, 0.026, length * 0.78, bx, by, 0.0906, -angle, lumeGreen, glowGreen);
    }
  }

  // ---- hands ----
  const handShape = (length, width, tail, tip) => {
    const s = new T.Shape();
    s.moveTo(-width / 2, -tail);
    s.lineTo(width / 2, -tail);
    s.lineTo(tip / 2, length);
    s.lineTo(-tip / 2, length);
    s.closePath();
    return s;
  };
  const hourHand = new T.Group();
  const minuteHand = new T.Group();
  const secondHand = new T.Group();
  layer.hands.add(hourHand, minuteHand, secondHand);
  mesh(extrude(handShape(0.5, 0.085, 0.12, 0.04), 0.012), steelPolished, hourHand, 0, 0, 0.098);
  lumePart(hourHand, 0.036, 0.3, 0, 0.3, 0.1185, 0, lumeBlue, glowBlue);
  mesh(extrude(handShape(0.76, 0.064, 0.14, 0.028), 0.012), steelPolished, minuteHand, 0, 0, 0.118);
  lumePart(minuteHand, 0.026, 0.48, 0, 0.44, 0.1385, 0, lumeBlue, glowBlue);
  mesh(new T.BoxGeometry(0.012, 1.06, 0.006), steelPolished, secondHand, 0, 0.29, 0.146);
  mesh(disc(0.05, 0.006, 32), steelPolished, secondHand, 0, -0.2, 0.146);
  lumePart(secondHand, 0.05, 0.05, 0, 0.6, 0.151, 0, lumeGreen, glowGreen);
  mesh(disc(0.045, 0.02, 32), steelPolished, layer.hands, 0, 0, 0.152);

  // ---- case, lugs, crown ----
  mesh(turned([[0.93, -0.16], [1.06, -0.16], [1.1, -0.11], [1.1, 0.07], [1.06, 0.11], [0.93, 0.11], [0.93, -0.16]]), steelBrushed, layer.case);
  const lugGeometry = () => {
    const g = new RoundedBoxGeometry(0.2, 0.56, 0.2, 5, 0.07);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const f = Math.min(1, Math.max(0, (p.getY(i) + 0.28) / 0.56));
      p.setX(i, p.getX(i) * (1 - 0.3 * f));
      p.setZ(i, p.getZ(i) * (1 - 0.45 * f) - 0.16 * f * f);
    }
    g.computeVertexNormals();
    return g;
  };
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const lug = mesh(lugGeometry(), steelBrushed, layer.case, sx * 0.62, sy * 1.02, -0.03);
      if (sy < 0) lug.rotation.z = Math.PI;
    }
  }
  const crown = mesh(new T.CylinderGeometry(0.115, 0.115, 0.17, 26), material(T.MeshStandardMaterial, { color: 0xd3d6da, metalness: 1, roughness: 0.25, flatShading: true }), layer.case, 1.2, 0, -0.02);
  crown.rotation.z = Math.PI / 2;
  const stem = mesh(new T.CylinderGeometry(0.06, 0.06, 0.08, 20), steelBrushed, layer.case, 1.1, 0, -0.02);
  stem.rotation.z = Math.PI / 2;

  // ---- straps ----
  const bandGeometry = () => {
    const length = 3.2;
    const g = new T.BoxGeometry(0.98, length, 0.1, 6, 40, 1);
    g.translate(0, length / 2, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const f = y / length;
      p.setX(i, p.getX(i) * (1 - 0.2 * f));
      p.setZ(i, p.getZ(i) * (1 - 0.35 * f) - 0.085 * y * y);
    }
    g.computeVertexNormals();
    return g;
  };
  const leatherMaterial = material(T.MeshStandardMaterial, { map: texture(surface.leather("#4a2d1c", "#cbb994")), color: 0xb9b2aa, roughness: 0.8, metalness: 0 }, 0.3);
  const rubberMaterial = material(T.MeshStandardMaterial, { map: texture(surface.rubber()), roughness: 0.55, metalness: 0 }, 0.6);
  // Each half of the strap is its own group so it can slide clear of the
  // case before the watch comes apart.
  const strapHalf = { 1: new T.Group(), [-1]: new T.Group() };
  const braceletHalf = { 1: new T.Group(), [-1]: new T.Group() };
  for (const side of [1, -1]) {
    layer.case.add(strapHalf[side]);
    strapHalf[side].add(braceletHalf[side]);
  }
  const bandTop = mesh(bandGeometry(), leatherMaterial, strapHalf[1], 0, 0.93, -0.06);
  const bandBottom = mesh(bandGeometry(), leatherMaterial, strapHalf[-1], 0, -0.93, -0.06);
  bandBottom.rotation.z = Math.PI;

  const linkCentre = new RoundedBoxGeometry(0.34, 0.245, 0.11, 4, 0.045);
  const linkOuter = new RoundedBoxGeometry(0.3, 0.245, 0.1, 4, 0.045);
  geometries.push(linkCentre, linkOuter);
  for (const side of [1, -1]) {
    for (let row = 0; row < 11; row++) {
      const taper = 1 - 0.012 * row;
      for (const [geo, mat, x, shift] of [[linkCentre, steelSatin, 0, 0.125], [linkOuter, steelBrushed, -0.325 * taper, 0], [linkOuter, steelBrushed, 0.325 * taper, 0]]) {
        const d = 0.1 + row * 0.25 + shift;
        const link = new T.Mesh(geo, mat);
        link.position.set(x, side * (0.98 + d), -0.06 - 0.085 * d * d);
        link.rotation.x = -side * Math.atan(0.17 * d);
        link.scale.x = taper;
        braceletHalf[side].add(link);
      }
    }
  }

  // ---- movement: main plate and going train ----
  const perlageTexture = texture(surface.perlage(), { repeat: true });
  perlageTexture.repeat.set(3, 3);
  const plateMaterial = material(T.MeshStandardMaterial, { color: 0xb4b7bc, map: perlageTexture, metalness: 1, roughness: 0.38 });
  mesh(disc(0.915, 0.03, 96), [rhodium, plateMaterial, plateMaterial], layer.train, 0, 0, 0.02);

  const gearShape = (teeth, outer, root) => {
    const s = new T.Shape();
    const n = teeth * 4;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const r = i % 4 < 2 ? outer : root;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * TAU;
      const hole = new T.Path();
      hole.absarc(Math.cos(a) * root * 0.56, Math.sin(a) * root * 0.56, root * 0.22, 0, TAU, true);
      s.holes.push(hole);
    }
    return s;
  };
  const gears = [];
  const gear = (teeth, radius, at, speed, mat = brass) => {
    const g = mesh(extrude(gearShape(teeth, radius, radius * 0.9), 0.012, 0), mat, layer.train, at[0], at[1], -0.02);
    mesh(disc(radius * 0.16, 0.03, 20), steelPolished, g, 0, 0, 0.004);
    gears.push([g, speed]);
    return g;
  };
  const barrelAt = polar(0.5, 210);
  const thirdAt = polar(0.42, 100);
  const fourthAt = polar(0.5, 50);
  const escapeAt = polar(0.52, 350);
  const balanceAt = polar(0.5, 310);
  mesh(disc(0.25, 0.05, 48), brass, layer.train, barrelAt[0], barrelAt[1], -0.032);
  gear(40, 0.28, barrelAt, 0.04);
  gear(32, 0.23, [0, 0], -0.11);
  gear(28, 0.2, thirdAt, 0.26);
  gear(24, 0.17, fourthAt, -0.6);
  const escapeWheel = gear(15, 0.1, escapeAt, 0, steelPolished);

  // ---- movement: bridges, jewels, screws, balance ----
  const stripes = texture(surface.genevaStripes(), { repeat: true });
  stripes.repeat.set(2.4, 2.4);
  stripes.rotation = 0.5;
  const bridgeMaterial = material(T.MeshStandardMaterial, { color: 0xa4a8ae, map: stripes, metalness: 1, roughness: 0.42 });
  for (const [from, to, r0] of [[25, 150, 0.14], [160, 262, 0.14], [301, 319, 0.44]]) {
    mesh(extrude(sector(r0, 0.88, from, to), 0.03, 0.006), bridgeMaterial, layer.bridges, 0, 0, -0.1);
  }
  const jewel = ([x, y]) => {
    const ring = mesh(new T.TorusGeometry(0.045, 0.011, 10, 28), gold, layer.bridges, x, y, -0.108);
    ring.renderOrder = 1;
    mesh(disc(0.034, 0.014, 20), ruby, layer.bridges, x, y, -0.108);
  };
  [thirdAt, fourthAt, barrelAt, balanceAt, [0.02, 0.17]].forEach(jewel);
  const screw = ([x, y], turn) => {
    const head = mesh(disc(0.038, 0.016, 24), blueSteel, layer.bridges, x, y, -0.112);
    const slot = mesh(new T.BoxGeometry(0.07, 0.009, 0.004), material(T.MeshStandardMaterial, { color: 0x0a1030, metalness: 1, roughness: 0.5 }, 0.3), head, 0, 0, -0.008);
    slot.rotation.z = turn;
  };
  [[polar(0.78, 36), 0.4], [polar(0.78, 139), 1.3], [polar(0.3, 88), 2.2], [polar(0.78, 171), 0.9], [polar(0.78, 251), 1.9], [polar(0.8, 310), 0.2]].forEach(([at, turn]) => screw(at, turn));

  const balance = new T.Group();
  balance.position.set(balanceAt[0], balanceAt[1], -0.042);
  layer.bridges.add(balance);
  mesh(new T.TorusGeometry(0.19, 0.02, 12, 72), gold, balance);
  const spoke = mesh(new T.BoxGeometry(0.38, 0.026, 0.012), gold, balance);
  spoke.rotation.z = 0.3;
  const spiral = [];
  for (let i = 0; i <= 260; i++) {
    const a = (i / 260) * TAU * 7;
    const r = 0.02 + 0.105 * (i / 260);
    spiral.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, -0.016));
  }
  const springGeometry = new T.BufferGeometry().setFromPoints(spiral);
  const springMaterial = new T.LineBasicMaterial({ color: 0x5c79d6 });
  geometries.push(springGeometry);
  disposables.push(springMaterial);
  const hairspring = new T.Line(springGeometry, springMaterial);
  balance.add(hairspring);

  // ---- rotor ----
  const rotor = new T.Group();
  layer.rotor.add(rotor);
  mesh(extrude(sector(0.6, 0.86, 0, 180), 0.03, 0.006), gold, rotor, 0, 0, -0.15);
  mesh(extrude(sector(0.1, 0.61, 0, 180), 0.012, 0.003), bridgeMaterial, rotor, 0, 0, -0.138);
  mesh(disc(0.12, 0.022, 40), rhodium, rotor, 0, 0, -0.134);
  mesh(disc(0.05, 0.012, 24), blueSteel, rotor, 0, 0, -0.149);

  // ---- case back ----
  mesh(turned([[0.8, -0.2], [1.02, -0.2], [1.05, -0.17], [1.05, -0.16], [0.8, -0.16], [0.8, -0.2]]), steelPolished, layer.back);
  const backGlass = mesh(new T.CircleGeometry(0.8, 96), sapphire, layer.back, 0, 0, -0.188);
  backGlass.renderOrder = 5;

  // ---- loupe ----
  const loupeRadius = 118;
  const loupeZoom = 3.2;
  const loupeTarget = new T.WebGLRenderTarget(640, 640, { type: T.HalfFloatType, samples: 4 });
  const overlay = new T.Scene();
  const overlayCamera = new T.OrthographicCamera(0, 1, 0, 1, -10, 10);
  const loupe = new T.Group();
  overlay.add(loupe);
  const lensMaterial = new T.MeshBasicMaterial({ map: loupeTarget.texture, side: T.DoubleSide });
  const rimMaterial = new T.MeshBasicMaterial({ color: 0xc2a468, side: T.DoubleSide });
  const rimShade = new T.MeshBasicMaterial({ color: 0x0a0f18, side: T.DoubleSide, transparent: true, opacity: 0.55 });
  disposables.push(lensMaterial, rimMaterial, rimShade);
  const lens = mesh(new T.CircleGeometry(loupeRadius, 96), lensMaterial, loupe);
  lens.scale.y = -1;
  mesh(new T.RingGeometry(loupeRadius, loupeRadius + 7, 96), rimMaterial, loupe, 0, 0, 1);
  mesh(new T.RingGeometry(loupeRadius + 7, loupeRadius + 9, 96), rimShade, loupe, 0, 0, 1);

  // ---- state ----
  const view = { width: 1, height: 1, portrait: false, distance: 8.6 };
  const live = { night: 0, rotor: 9.5, pointerX: 0, pointerY: 0, last: 0 };
  const dayBackground = new T.Color(0xe9e5dc);
  const nightBackground = new T.Color(0x06090e);
  const background = new T.Color(0xe9e5dc);
  scene.background = background;
  let strapKey = "";
  let dialKey = "";

  function setSize(width, height) {
    view.width = width;
    view.height = height;
    view.portrait = width / height < 0.9;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const halfFov = Math.tan((15 * Math.PI) / 180);
    view.distance = Math.max(8.6, 2.75 / (2 * halfFov * camera.aspect));
    camera.position.set(0, 0, view.distance);
    camera.updateProjectionMatrix();
    overlayCamera.right = width;
    overlayCamera.bottom = height;
    overlayCamera.updateProjectionMatrix();
  }

  function frame(state) {
    const t = performance.now() / 1000;
    const dt = Math.min(0.25, live.last ? t - live.last : 0.016);
    live.last = t;
    // Easing that covers the same ground per second at any frame rate.
    const ease = (rate) => 1 - Math.exp(-dt * rate);
    const p = clamp01(state.progress);

    if (state.dial !== dialKey) {
      dialKey = state.dial;
      const dial = DIALS.find((d) => d.key === dialKey) || DIALS[0];
      dialMaterial.color.set(dial.color);
      setPrint(dial.ink);
    }
    if (state.strap !== strapKey) {
      strapKey = state.strap;
      braceletHalf[1].visible = braceletHalf[-1].visible = strapKey === "steel";
      bandTop.visible = bandBottom.visible = strapKey !== "steel";
      bandTop.material = bandBottom.material = strapKey === "rubber" ? rubberMaterial : leatherMaterial;
    }

    // Day to lume.
    live.night += ((state.night ? 1 : 0) - live.night) * ease(4.5);
    const night = live.night;
    background.copy(dayBackground).lerp(nightBackground, night);
    const ambient = mix(1, 0.03, night);
    for (const [m, base] of lit) m.envMapIntensity = base * ambient;
    scene.environmentIntensity = ambient;
    key.intensity = mix(1.4, 0.03, night);
    fill.intensity = mix(0.5, 0.1, night);
    glint.intensity = mix(3.5, 0.2, night);
    lumeGreen.emissiveIntensity = lumeBlue.emissiveIntensity = night * 1.15;
    glowGreen.opacity = glowBlue.opacity = night * 0.85;
    sheenMaterial.opacity = 0.34 * (1 - night);

    // Local time, with the seconds hand advancing eight times a second.
    const now = new Date();
    const seconds = now.getSeconds() + Math.floor(now.getMilliseconds() / 125) / 8;
    const minutes = now.getMinutes() + seconds / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    secondHand.rotation.z = -(seconds / 60) * TAU;
    minuteHand.rotation.z = -(minutes / 60) * TAU;
    hourHand.rotation.z = -(hours / 12) * TAU;

    // Movement.
    for (const [g, speed] of gears) g.rotation.z = t * speed;
    escapeWheel.rotation.z = -Math.floor(t * 8) * (TAU / 30);
    balance.rotation.z = Math.sin(t * TAU * 4) * 2.3;
    hairspring.scale.setScalar(1 + Math.sin(t * TAU * 4) * 0.05);

    // Pointer: tilt in the hand, and a point of light that follows.
    const idleX = Math.sin(t * 0.5) * 0.25;
    const idleY = Math.cos(t * 0.37) * 0.2;
    const px = state.pointerActive ? state.pointerX : idleX;
    const py = state.pointerActive ? state.pointerY : idleY;
    live.pointerX += (px - live.pointerX) * ease(4);
    live.pointerY += (py - live.pointerY) * ease(4);
    watch.rotation.y = live.pointerX * 0.2;
    watch.rotation.x = live.pointerY * 0.16;
    glint.position.set(live.pointerX * 3.2, -live.pointerY * 3.2, 3.4);
    sheenMesh.rotation.z = 0.6 - live.pointerX * 1.5 + live.pointerY * 1.1;
    // Comes to rest clear of the balance wheel once the watch is turned over.
    live.rotor += (1.5 + live.pointerX * 0.9 + (1 - p) * 8 - live.rotor) * ease(2.5);
    rotor.rotation.z = live.rotor;

    // Scroll: apart, back together, then turned over.
    const apart = smooth(0.14, 0.46, p) * (1 - smooth(0.66, 0.8, p));
    const over = smooth(0.68, 0.88, p);
    // The movement's flat plates face the key light square-on once turned.
    key.intensity *= 1 - 0.55 * over;
    for (const l of LAYERS) layer[l.key].position.z = l.lift * apart;
    const strapOff = smooth(0.1, 0.24, p) * (1 - smooth(0.72, 0.84, p));
    strapHalf[1].position.y = strapOff * 15;
    strapHalf[-1].position.y = -strapOff * 15;
    const swing = 0.98 * apart;
    rig.rotation.set(view.portrait ? -swing : 0, (view.portrait ? 0 : -swing) + Math.PI * over, 0);
    const heroShift = 1 - smooth(0.04, 0.2, p) + smooth(0.8, 0.92, p);
    const visibleHalfWidth = Math.tan((15 * Math.PI) / 180) * view.distance * camera.aspect;
    rig.position.x = view.portrait ? 0 : Math.min(1.45, visibleHalfWidth * 0.42) * heroShift;
    rig.position.y = view.portrait ? -0.35 * heroShift : 0;
    const spread = view.portrait ? 0.56 : Math.min(1, (visibleHalfWidth * 2) / 7.4) * 0.92;
    rig.scale.setScalar(mix(view.portrait ? 0.82 : 1, spread, apart));

    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    renderer.render(scene, camera);

    if (state.loupe) {
      const half = loupeRadius / loupeZoom;
      zoomCamera.copy(camera);
      zoomCamera.setViewOffset(view.width, view.height, state.loupeX - half, state.loupeY - half, half * 2, half * 2);
      zoomCamera.updateProjectionMatrix();
      renderer.setRenderTarget(loupeTarget);
      renderer.render(scene, zoomCamera);
      renderer.setRenderTarget(null);
      loupe.position.set(state.loupeX, state.loupeY, 0);
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(overlay, overlayCamera);
      renderer.autoClear = true;
    }
  }

  function dispose() {
    for (const g of geometries) g.dispose();
    for (const d of disposables) d.dispose();
    if (printTexture) printTexture.dispose();
    loupeTarget.dispose();
    envTexture.dispose();
    pmrem.dispose();
    renderer.dispose();
  }

  return { setSize, frame, dispose };
}
