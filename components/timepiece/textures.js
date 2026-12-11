// Procedural surface finishes, drawn once to canvases and used as textures.
// Every finish here is generic watchmaking decoration; nothing is copied from
// a particular brand's dial or movement.

function canvas(size, height = size) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = height;
  return c;
}

// Deterministic noise so the watch looks the same on every visit.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Sunray-brushed dial: thousands of hairline rays from the centre. Kept
// near-white so the material colour sets the dial colour.
export function sunburst() {
  const size = 1024;
  const c = canvas(size);
  const g = c.getContext("2d");
  const r = rng(31);
  g.fillStyle = "#b9b9b9";
  g.fillRect(0, 0, size, size);
  g.translate(size / 2, size / 2);
  for (let i = 0; i < 2600; i++) {
    const a = r() * Math.PI * 2;
    const light = r() > 0.5;
    g.strokeStyle = light ? `rgba(255,255,255,${0.04 + r() * 0.12})` : `rgba(0,0,0,${0.03 + r() * 0.1})`;
    g.lineWidth = 0.6 + r() * 1.6;
    g.beginPath();
    g.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
    g.lineTo(Math.cos(a) * size, Math.sin(a) * size);
    g.stroke();
  }
  const shade = g.createRadialGradient(0, 0, size * 0.1, 0, 0, size * 0.5);
  shade.addColorStop(0, "rgba(255,255,255,0.10)");
  shade.addColorStop(0.7, "rgba(0,0,0,0)");
  shade.addColorStop(1, "rgba(0,0,0,0.30)");
  g.fillStyle = shade;
  g.fillRect(-size / 2, -size / 2, size, size);
  return c;
}

// Two opposed bright wedges. Rotated against the tilt of the watch, this is
// the band of light that sweeps a sunray dial when it is turned in the hand.
export function sheen() {
  const size = 512;
  const c = canvas(size);
  const g = c.getContext("2d");
  if (!g.createConicGradient) return c;
  const grad = g.createConicGradient(0, size / 2, size / 2);
  const wedge = (at) => {
    grad.addColorStop(Math.max(0, at - 0.07), "rgba(255,255,255,0)");
    grad.addColorStop(at, "rgba(255,255,255,0.55)");
    grad.addColorStop(Math.min(1, at + 0.07), "rgba(255,255,255,0)");
  };
  wedge(0.12);
  wedge(0.62);
  g.fillStyle = grad;
  g.beginPath();
  g.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  g.fill();
  return c;
}

// Printed layer of the dial: minute track and lettering, on transparency.
export function dialPrint(ink, fontFamily) {
  const size = 1024;
  const c = canvas(size);
  const g = c.getContext("2d");
  const mid = size / 2;
  g.strokeStyle = ink;
  g.fillStyle = ink;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const major = i % 5 === 0;
    const outer = mid * 0.975;
    const inner = mid * (major ? 0.925 : 0.945);
    g.lineWidth = major ? 4 : 2;
    g.beginPath();
    g.moveTo(mid + Math.sin(a) * inner, mid - Math.cos(a) * inner);
    g.lineTo(mid + Math.sin(a) * outer, mid - Math.cos(a) * outer);
    g.stroke();
  }
  g.textAlign = "center";
  g.textBaseline = "middle";
  const spaced = (text, y, px, weight, gap) => {
    g.font = `${weight} ${px}px ${fontFamily}`;
    const widths = [...text].map((ch) => g.measureText(ch).width + gap);
    let x = mid - widths.reduce((a, b) => a + b, 0) / 2;
    [...text].forEach((ch, i) => {
      g.fillText(ch, x + widths[i] / 2, y);
      x += widths[i];
    });
  };
  spaced("FORMOSA31", mid - 150, 46, 500, 9);
  spaced("KAOHSIUNG", mid - 104, 19, 400, 7);
  spaced("AUTOMATIC", mid + 150, 21, 400, 8);
  spaced("28,800 A/h", mid + 182, 17, 400, 5);
  return c;
}

// Perlage: overlapping circular graining on the main plate.
export function perlage() {
  const size = 512;
  const c = canvas(size);
  const g = c.getContext("2d");
  g.fillStyle = "#9d9d9d";
  g.fillRect(0, 0, size, size);
  const step = 26;
  for (let y = -step; y < size + step; y += step) {
    for (let x = -step; x < size + step; x += step) {
      const ox = (Math.round(y / step) % 2) * (step / 2);
      const spot = g.createRadialGradient(x + ox - 5, y - 5, 1, x + ox, y, step * 0.72);
      spot.addColorStop(0, "rgba(255,255,255,0.55)");
      spot.addColorStop(0.6, "rgba(190,190,190,0.25)");
      spot.addColorStop(1, "rgba(60,60,60,0.35)");
      g.fillStyle = spot;
      g.beginPath();
      g.arc(x + ox, y, step * 0.72, 0, Math.PI * 2);
      g.fill();
    }
  }
  return c;
}

// Côtes de Genève: broad parallel waves across the bridges and rotor.
export function genevaStripes() {
  const size = 256;
  const c = canvas(size);
  const g = c.getContext("2d");
  const r = rng(7);
  const bands = 2;
  const w = size / bands;
  for (let b = 0; b < bands; b++) {
    const grad = g.createLinearGradient(b * w, 0, (b + 1) * w, 0);
    grad.addColorStop(0, "#6f6f6f");
    grad.addColorStop(0.18, "#b4b4b4");
    grad.addColorStop(0.55, "#f2f2f2");
    grad.addColorStop(0.92, "#a9a9a9");
    grad.addColorStop(1, "#6f6f6f");
    g.fillStyle = grad;
    g.fillRect(b * w, 0, w, size);
  }
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() * 0.07})`;
    const y = r() * size;
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(size, y + (r() - 0.5) * 6);
    g.stroke();
  }
  return c;
}

export function leather(base, stitch) {
  const c = canvas(256, 1024);
  const g = c.getContext("2d");
  const r = rng(11);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 240 : 0},${r() > 0.5 ? 220 : 0},${r() * 0.06})`;
    g.fillRect(r() * 256, r() * 1024, 1 + r() * 2.5, 1 + r() * 2.5);
  }
  g.strokeStyle = stitch;
  g.lineWidth = 5;
  g.lineCap = "round";
  g.setLineDash([20, 14]);
  for (const x of [26, 230]) {
    g.beginPath();
    g.moveTo(x, 10);
    g.lineTo(x, 1014);
    g.stroke();
  }
  return c;
}

export function rubber() {
  const c = canvas(256, 1024);
  const g = c.getContext("2d");
  g.fillStyle = "#1a1b1e";
  g.fillRect(0, 0, 256, 1024);
  for (let y = 0; y < 1024; y += 34) {
    const groove = g.createLinearGradient(0, y, 0, y + 12);
    groove.addColorStop(0, "rgba(0,0,0,0.55)");
    groove.addColorStop(1, "rgba(255,255,255,0.07)");
    g.fillStyle = groove;
    g.fillRect(34, y, 188, 12);
  }
  return c;
}

// Soft falloff used for the afterglow around luminous parts.
export function glow() {
  const size = 128;
  const c = canvas(size);
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, "rgba(255,255,255,0.9)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.35)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}
