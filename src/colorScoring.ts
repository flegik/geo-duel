export type HexColor = `#${string}`;
export type HsvColor = {h: number; s: number; v: number};
type Lab = [number, number, number];

export function isHexColor(value: unknown): value is HexColor {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
}

function rgb(hex: HexColor) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
}

export function hexToHsv(hex: HexColor): HsvColor {
  const [r, g, b] = rgb(hex);
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  let h = 0;
  if (chroma) {
    if (max === r) h = (g - b) / chroma;
    else if (max === g) h = (b - r) / chroma + 2;
    else h = (r - g) / chroma + 4;
  }
  return {h: (h * 60 + 360) % 360, s: max ? chroma / max * 100 : 0, v: max * 100};
}

export function hsvToHex({h, s, v}: HsvColor): HexColor {
  const value = v / 100;
  const chroma = value * s / 100;
  const sector = (h % 360) / 60;
  const middle = chroma * (1 - Math.abs(sector % 2 - 1));
  const channels = [[chroma, middle, 0], [middle, chroma, 0], [0, chroma, middle],
    [0, middle, chroma], [middle, 0, chroma], [chroma, 0, middle]][Math.floor(sector)];
  const hex = channels.map(c => Math.round((c + value - chroma) * 255).toString(16).padStart(2, '0')).join('');
  return ('#' + hex).toUpperCase() as HexColor;
}

export function hexToLab(hex: HexColor): Lab {
  const [r, g, b] = rgb(hex).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const f = (t: number) => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.0721750 * b);
  const z = f((0.0193339 * r + 0.1191920 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

const radians = (angle: number) => angle * Math.PI / 180;
const hue = (b: number, a: number) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360;
const chromaRatio = (c: number) => Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7));

// CIEDE2000 with standard viewing weights. See Sharma, Wu and Dalal (2005).
export function deltaE2000([l1, a1, b1]: Lab, [l2, a2, b2]: Lab) {
  const cMean = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const g = 0.5 * (1 - chromaRatio(cMean));
  const ap1 = a1 * (1 + g), ap2 = a2 * (1 + g);
  const c1 = Math.hypot(ap1, b1), c2 = Math.hypot(ap2, b2);
  const h1 = hue(b1, ap1), h2 = hue(b2, ap2);
  const bothChromatic = c1 * c2 !== 0;
  let dh = bothChromatic ? h2 - h1 : 0;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  let hMean = bothChromatic ? (h1 + h2) / 2 : h1 + h2;
  if (bothChromatic && Math.abs(h1 - h2) > 180) hMean += hMean < 180 ? 180 : -180;
  const lMean = (l1 + l2) / 2, cpMean = (c1 + c2) / 2;
  const t = 1 - 0.17 * Math.cos(radians(hMean - 30))
    + 0.24 * Math.cos(radians(2 * hMean)) + 0.32 * Math.cos(radians(3 * hMean + 6))
    - 0.20 * Math.cos(radians(4 * hMean - 63));
  const sl = 1 + 0.015 * (lMean - 50) ** 2 / Math.sqrt(20 + (lMean - 50) ** 2);
  const sc = 1 + 0.045 * cpMean, sh = 1 + 0.015 * cpMean * t;
  const rt = -2 * chromaRatio(cpMean) * Math.sin(radians(60 * Math.exp(-(((hMean - 275) / 25) ** 2))));
  const dL = (l2 - l1) / sl, dC = (c2 - c1) / sc;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(radians(dh / 2)) / sh;
  return Math.sqrt(Math.max(0, dL ** 2 + dC ** 2 + dH ** 2 + rt * dC * dH));
}

export function colorDistance(a: HexColor, b: HexColor) {
  return deltaE2000(hexToLab(a), hexToLab(b));
}

// Display hundredths while reserving exactly 20 for an identical RGB value.
export function colorScore(guess: HexColor, target: HexColor) {
  if (guess.toUpperCase() === target.toUpperCase()) return 20;
  return Math.min(19.99, Math.max(0, Math.round((20 - colorDistance(guess, target) / 2) * 100) / 100));
}
