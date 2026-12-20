import type { SceneId, SolidId } from "../data/types";

export type V3 = [number, number, number];

export interface Hot {
  id: string;
  pos: V3;
  r: number;
  name: string;
  note: string;
  color: string;
  /** short label (shown when labels are ON) */
  short?: string;
  /** label anchor (defaults to pos) */
  lp?: V3;
}

export type Cmd =
  | { k: "sphere"; p: V3; r: number; c: string; a?: number; glow?: boolean }
  | { k: "poly"; pts: V3[]; c: string; w?: number; a?: number; fill?: string; fa?: number; close?: boolean };

export interface SceneOut {
  cmds: Cmd[];
  hots: Hot[];
}

export interface View {
  yaw: number;
  pitch: number;
  zoom: number;
}

export interface SceneDef {
  id: SceneId;
  title: string;
  icon: string;
  blurb: string;
  extent: number;
  view: View;
  build: (time: number, solid: SolidId) => SceneOut;
}

/* ---------------- helpers ---------------- */
function circle(r: number, y = 0, n = 48, cx = 0, cz = 0): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)]);
  }
  return pts;
}

function segs(pts: V3[], closed: boolean, c: string, w = 1, a = 1): Cmd[] {
  const out: Cmd[] = [];
  const n = pts.length;
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) out.push({ k: "poly", pts: [pts[i], pts[(i + 1) % n]], c, w, a });
  return out;
}

function line(a: V3, b: V3, c: string, w = 1.5, al = 1): Cmd {
  return { k: "poly", pts: [a, b], c, w, a: al };
}

function rnd(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/* ---------------- 1. Solar System ---------------- */
const PLANETS = [
  { id: "mercury", name: "बुध (Mercury)", s: "बुध", a: 0.55, r: 0.045, c: "#b9b2a8", note: "सूर्य का सबसे निकटतम और सबसे छोटा ग्रह। इसका कोई उपग्रह नहीं है। दिन बहुत गर्म, रातें बहुत ठंडी। परिक्रमा: ~88 दिन।" },
  { id: "venus", name: "शुक्र (Venus)", s: "शुक्र", a: 0.8, r: 0.075, c: "#e8c070", note: "सबसे गर्म ग्रह (घने CO₂ वायुमंडल के कारण ग्रीनहाउस प्रभाव)। सबसे चमकीला – 'भोर का तारा'। यह अन्य ग्रहों के विपरीत दिशा में घूर्णन करता है।" },
  { id: "earth", name: "पृथ्वी (Earth)", s: "पृथ्वी", a: 1.05, r: 0.08, c: "#3b82f6", note: "जीवन वाला एकमात्र ज्ञात ग्रह। सतह का लगभग 71% भाग जल। एक उपग्रह – चंद्रमा। 'नीला ग्रह'। परिक्रमा: 365¼ दिन।" },
  { id: "mars", name: "मंगल (Mars)", s: "मंगल", a: 1.3, r: 0.06, c: "#ef4444", note: "लाल ग्रह – आयरन ऑक्साइड (जंग) के कारण लाल। दो उपग्रह: फोबोस और डीमोस। सूर्य से चौथा ग्रह।" },
  { id: "jupiter", name: "बृहस्पति (Jupiter)", s: "बृहस्पति", a: 1.75, r: 0.2, c: "#d6a77a", note: "सबसे बड़ा ग्रह। इसमें 'ग्रेट रेड स्पॉट' नामक विशाल तूफ़ान है। सबसे कम समय (~10 घंटे) में अपनी धुरी पर घूमता है।" },
  { id: "saturn", name: "शनि (Saturn)", s: "शनि", a: 2.15, r: 0.17, c: "#e8d28a", note: "सुंदर वलयों (rings) वाला ग्रह। इसका औसत घनत्व जल से कम है। दूसरा सबसे बड़ा ग्रह।" },
  { id: "uranus", name: "अरुण (Uranus)", s: "अरुण", a: 2.5, r: 0.12, c: "#7dd3fc", note: "बर्फीला दानव; अपनी धुरी पर लगभग लेटा हुआ (~98° झुकाव) घूमता है। मीथेन के कारण हरा-नीला दिखता है।" },
  { id: "neptune", name: "वरुण (Neptune)", s: "वरुण", a: 2.85, r: 0.12, c: "#4f6cf0", note: "सूर्य से सबसे दूर का ग्रह। यहाँ सौरमंडल की सबसे तेज़ हवाएँ चलती हैं। परिक्रमा में ~165 वर्ष लगते हैं।" },
];

function buildSolar(time: number): SceneOut {
  const cmds: Cmd[] = [];
  const hots: Hot[] = [];
  PLANETS.forEach((p) => cmds.push(...segs(circle(p.a, 0, 72), true, "#8aa0ff", 1, 0.28)));
  cmds.push({ k: "sphere", p: [0, 0, 0], r: 0.3, c: "#ffb300", glow: true });
  hots.push({
    id: "sun",
    pos: [0, 0, 0],
    r: 0.3,
    name: "सूर्य (Sun)",
    short: "सूर्य",
    color: "#ffb300",
    note: "हमारा तारा – सौरमंडल का केंद्र; कुल द्रव्यमान का ~99.8% इसी में है। सतह का ताप ~5500°C। ऊर्जा नाभिकीय संलयन (H → He) से मिलती है।",
  });
  PLANETS.forEach((p, i) => {
    const ang = i * 0.9 + time * (0.55 / Math.pow(p.a, 1.5));
    const pos: V3 = [p.a * Math.cos(ang), 0, p.a * Math.sin(ang)];
    cmds.push({ k: "sphere", p: pos, r: p.r, c: p.c });
    if (p.id === "saturn") {
      const ring = circle(p.r * 1.9, 0, 40, pos[0], pos[2]);
      cmds.push(...segs(ring, true, "#f3e2a9", 2, 0.9));
      cmds.push(...segs(circle(p.r * 1.55, 0, 40, pos[0], pos[2]), true, "#d9c27a", 1.5, 0.8));
    }
    if (p.id === "earth") {
      const ma = time * 3;
      cmds.push({ k: "sphere", p: [pos[0] + 0.16 * Math.cos(ma), 0.02, pos[2] + 0.16 * Math.sin(ma)], r: 0.022, c: "#d4d4d4" });
    }
    hots.push({ id: p.id, pos, r: Math.max(p.r * 1.5, 0.13), name: p.name, short: p.s, note: p.note, color: p.c });
  });
  return { cmds, hots };
}

/* ---------------- 2. Earth Layers ---------------- */
const EARTH_PTS: V3[] = (() => {
  const r = rnd(77);
  const pts: V3[] = [];
  for (let i = 0; i < 90; i++) {
    const u = r() * 2 - 1;
    const t = r() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    pts.push([1.0 * s * Math.cos(t), 1.0 * u, 1.0 * s * Math.sin(t)]);
  }
  return pts;
})();

function buildEarth(): SceneOut {
  const cmds: Cmd[] = [];
  cmds.push({ k: "sphere", p: [0, 0, 0], r: 1.0, c: "#2f7d4f", a: 0.3 });
  cmds.push({ k: "sphere", p: [0, 0, 0], r: 0.93, c: "#e2662a", a: 0.8 });
  cmds.push({ k: "sphere", p: [0, 0, 0], r: 0.55, c: "#ffb300", a: 0.92 });
  cmds.push({ k: "sphere", p: [0, 0, 0], r: 0.2, c: "#fff2b3" });
  for (let i = -2; i <= 2; i++) {
    const lat = (i * Math.PI) / 6;
    cmds.push(...segs(circle(Math.cos(lat), Math.sin(lat), 48), true, "#9be7b0", 1, 0.35));
  }
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI;
    const pts: V3[] = [];
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      pts.push([Math.cos(t) * Math.cos(a), Math.sin(t), Math.cos(t) * Math.sin(a)]);
    }
    cmds.push(...segs(pts, true, "#9be7b0", 1, 0.3));
  }
  EARTH_PTS.forEach((p) => cmds.push({ k: "sphere", p, r: 0.028, c: "#4ade80", a: 0.9 }));
  const hots: Hot[] = [
    { id: "crust", pos: [0, 0, 0], r: 1.0, lp: [0.72, 0.72, 0], short: "भू-पर्पटी", color: "#4ade80", name: "भू-पर्पटी (Crust)", note: "सबसे ऊपरी, ठोस और सबसे पतली परत (5–70 km)। महाद्वीप और महासागर इसी पर हैं। इसी में जीवन है।" },
    { id: "mantle", pos: [0, 0, 0], r: 0.93, lp: [0.7, -0.28, 0], short: "मैंटल", color: "#fb923c", name: "मैंटल (Mantle)", note: "लगभग 2900 km मोटी, अर्ध-ठोस/पिघली चट्टानों की परत – पृथ्वी के आयतन का सबसे बड़ा भाग। यहाँ की संवहन धाराएँ भूकंप व ज्वालामुखी का कारण बनती हैं।" },
    { id: "outer", pos: [0, 0, 0], r: 0.55, lp: [0.18, -0.4, 0], short: "बाह्य क्रोड", color: "#fbbf24", name: "बाह्य क्रोड (Outer Core)", note: "द्रव अवस्था में लोहा व निकल। इसकी गति से पृथ्वी का चुंबकीय क्षेत्र बनता है। (भूकंप की S-तरंगें द्रव में नहीं जा पातीं।)" },
    { id: "inner", pos: [0, 0, 0], r: 0.2, lp: [0.06, 0.0, 0], short: "आंतरिक क्रोड", color: "#fff2b3", name: "आंतरिक क्रोड (Inner Core)", note: "सबसे भीतरी परत – लोहा-निकल, अत्यधिक दाब के कारण ठोस, तापमान ~5000°C+। त्रिज्या लगभग 1220 km।" },
  ];
  return { cmds, hots };
}

/* ---------------- 3. Flame Zones ---------------- */
function teardrop(t: number) {
  return Math.sin(Math.PI * Math.pow(t, 0.55));
}

function revolve(h0: number, h1: number, rmax: number, time: number, c: string, a: number, ph: number): Cmd[] {
  const cmds: Cmd[] = [];
  const rings = 12;
  const segsN = 16;
  const sway = (t: number) => 0.035 * t * Math.sin(time * 3 + ph);
  const R = (t: number) => rmax * teardrop(t) * (1 + 0.05 * Math.sin(time * 9 + t * 7 + ph));
  for (let i = 1; i <= rings; i++) {
    const t = i / (rings + 1);
    const y = h0 + (h1 - h0) * t;
    const r = R(t);
    const pts: V3[] = [];
    for (let k = 0; k < segsN; k++) {
      const an = (k / segsN) * Math.PI * 2;
      pts.push([r * Math.cos(an) + sway(t), y, r * Math.sin(an)]);
    }
    cmds.push({ k: "poly", pts, c, w: 1.2, a, close: true });
  }
  for (let k = 0; k < segsN; k += 2) {
    const an = (k / segsN) * Math.PI * 2;
    const pts: V3[] = [[0, h0, 0]];
    for (let i = 1; i <= rings; i++) {
      const t = i / (rings + 1);
      pts.push([R(t) * Math.cos(an) + sway(t), h0 + (h1 - h0) * t, R(t) * Math.sin(an)]);
    }
    pts.push([sway(1), h1, 0]);
    cmds.push({ k: "poly", pts, c, w: 1, a: a * 0.8 });
  }
  return cmds;
}

function buildFlame(time: number): SceneOut {
  const cmds: Cmd[] = [];
  cmds.push({ k: "sphere", p: [0, 0.2, 0], r: 0.75, c: "#ffb300", a: 0.18, glow: true });
  // candle
  const top = circle(0.24, -0.45, 24);
  const bot = circle(0.24, -1.5, 24);
  cmds.push({ k: "poly", pts: top, c: "#fff1c7", w: 2, a: 1, close: true, fill: "#f6e3a8", fa: 0.5 });
  cmds.push({ k: "poly", pts: bot, c: "#fff1c7", w: 2, a: 0.8, close: true });
  for (let i = 0; i < 24; i += 3) cmds.push(line(top[i], bot[i], "#fff1c7", 1.4, 0.7));
  // wick
  cmds.push(line([0, -0.45, 0], [0, -0.05, 0], "#222", 3, 1));
  cmds.push(...revolve(-0.4, 1.25, 0.46, time, "#4aa8ff", 0.7, 0));
  cmds.push(...revolve(-0.32, 0.95, 0.32, time, "#ffd54a", 0.85, 1.3));
  cmds.push(...revolve(-0.3, 0.32, 0.14, time, "#8b5a2b", 0.95, 2.6));
  const hots: Hot[] = [
    { id: "outer", pos: [0, 0.4, 0], r: 0.62, lp: [0.5, 0.9, 0], short: "बाहरी नीला क्षेत्र", color: "#4aa8ff", name: "बाहरी क्षेत्र – नीला (अदीप्त)", note: "यहाँ ऑक्सीजन भरपूर मिलती है, पूर्ण दहन होता है, धुआँ/कालिख नहीं बनती। यह लौ का सबसे गर्म भाग (~1400°C) है। स्वर्णकार सोना पिघलाने में इसी भाग का प्रयोग करते हैं।" },
    { id: "mid", pos: [0, 0.2, 0], r: 0.38, lp: [0.3, 0.35, 0], short: "मध्य पीला क्षेत्र", color: "#ffd54a", name: "मध्य क्षेत्र – पीला (दीप्त)", note: "यहाँ ऑक्सीजन कम होने से अपूर्ण दहन होता है। गर्म, अदग्ध कार्बन कण चमकते हैं जिससे लौ पीली दिखती है। मध्यम गर्म क्षेत्र।" },
    { id: "inner", pos: [0, -0.08, 0], r: 0.17, lp: [0.14, -0.08, 0], short: "भीतरी काला क्षेत्र", color: "#c08a52", name: "भीतरी क्षेत्र – काला (अदग्ध)", note: "बत्ती के पास का भाग, जहाँ मोम की वाष्प बिना जले रहती है। यहाँ दहन नहीं होता, अतः यह सबसे कम गर्म क्षेत्र है।" },
    { id: "wax", pos: [0, -0.95, 0], r: 0.5, lp: [0.26, -0.95, 0], short: "मोमबत्ती/बत्ती", color: "#fff1c7", name: "मोम और बत्ती", note: "पिघला मोम बत्ती में केशिकात्व (capillary action) से ऊपर चढ़ता है, वाष्प बनता है और जलता है। जलने वाला पदार्थ = मोम की वाष्प, ठोस मोम नहीं।" },
  ];
  return { cmds, hots };
}

/* ---------------- 4. Geometric Solids ---------------- */
function boxSolid(hx: number, hy: number, hz: number, name: string, dim: boolean): SceneOut {
  const V: V3[] = [];
  for (const x of [-hx, hx]) for (const y of [-hy, hy]) for (const z of [-hz, hz]) V.push([x, y, z]);
  const cmds: Cmd[] = [];
  const faces: number[][] = [
    [0, 1, 3, 2],
    [4, 5, 7, 6],
    [0, 1, 5, 4],
    [2, 3, 7, 6],
    [0, 2, 6, 4],
    [1, 3, 7, 5],
  ];
  faces.forEach((f) => cmds.push({ k: "poly", pts: f.map((i) => V[i]), c: "#7dd3fc", w: 0, a: 0, close: true, fill: "#38bdf8", fa: 0.1 }));
  for (let i = 0; i < 8; i++)
    for (let j = i + 1; j < 8; j++) {
      let d = 0;
      for (let k = 0; k < 3; k++) if (V[i][k] !== V[j][k]) d++;
      if (d === 1) cmds.push(line(V[i], V[j], "#7dd3fc", 2.2, 0.95));
    }
  const letters = "ABCDEFGH";
  const hots: Hot[] = V.map((p, i) => ({
    id: "v" + i,
    pos: p,
    r: 0.14,
    short: letters[i],
    color: "#fde68a",
    name: `शीर्ष ${letters[i]} (Vertex)`,
    note: `${name} के 8 शीर्षों में से एक। हर शीर्ष पर 3 किनारे मिलते हैं।`,
  }));
  hots.push({ id: "face", pos: [0, 0, hz], r: 0.3, short: "फलक", color: "#93c5fd", name: "फलक (Face)", note: `${name} में 6 आयताकार/वर्गाकार फलक होते हैं। आमने-सामने के फलक बराबर होते हैं।` });
  hots.push({ id: "edge", pos: [0, hy, hz], r: 0.12, short: "किनारा", color: "#a7f3d0", name: "किनारा (Edge)", note: "दो फलकों के मिलने की रेखा। कुल 12 किनारे होते हैं।" });
  hots.push({
    id: "diag",
    pos: [0, 0, 0],
    r: 0.12,
    short: "विकर्ण केंद्र",
    color: "#f9a8d4",
    name: "आंतरिक विकर्ण (Space Diagonal)",
    note: dim ? "विकर्ण = √(l² + b² + h²)। चारों विकर्ण केंद्र पर मिलते हैं।" : "घन का विकर्ण = a√3। यदि a = 5 cm तो विकर्ण = 5√3 cm।",
  });
  cmds.push(line(V[0], V[7], "#f9a8d4", 1.2, 0.55));
  return { cmds, hots };
}

function buildSolid(solid: SolidId): SceneOut {
  if (solid === "cube") return boxSolid(0.85, 0.85, 0.85, "घन", false);
  if (solid === "cuboid") return boxSolid(1.05, 0.6, 0.8, "घनाभ", true);
  const cmds: Cmd[] = [];
  const hots: Hot[] = [];
  if (solid === "cylinder") {
    const r = 0.8;
    const h = 0.95;
    const top = circle(r, h, 40);
    const bot = circle(r, -h, 40);
    cmds.push({ k: "poly", pts: bot, c: "#7dd3fc", w: 2.2, a: 0.95, close: true, fill: "#38bdf8", fa: 0.12 });
    for (let i = 0; i < 40; i += 4) cmds.push(line(top[i], bot[i], "#7dd3fc", 1.4, 0.55));
    cmds.push({ k: "poly", pts: top, c: "#7dd3fc", w: 2.2, a: 0.95, close: true, fill: "#38bdf8", fa: 0.18 });
    cmds.push(line([0, h, 0], [r, h, 0], "#fb923c", 3, 1));
    cmds.push(line([0, -h, 0], [0, h, 0], "#34d399", 3, 1));
    cmds.push({ k: "sphere", p: [0, h, 0], r: 0.04, c: "#fde68a" });
    cmds.push({ k: "sphere", p: [0, -h, 0], r: 0.04, c: "#fde68a" });
    hots.push(
      { id: "top", pos: [0, h, 0], r: 0.2, short: "ऊपरी आधार", color: "#fde68a", name: "ऊपरी वृत्ताकार आधार", note: "क्षेत्रफल = πr²। बेलन में दो समान वृत्ताकार आधार होते हैं।" },
      { id: "bot", pos: [0, -h, 0], r: 0.2, short: "निचला आधार", color: "#fde68a", name: "निचला वृत्ताकार आधार", note: "TSA = वक्र पृष्ठ + 2 आधार = 2πrh + 2πr² = 2πr(r + h)।" },
      { id: "rad", pos: [r / 2, h, 0], r: 0.14, short: "त्रिज्या r", color: "#fb923c", name: "त्रिज्या (r)", note: "आधार के केंद्र से परिधि तक की दूरी (नारंगी रेखा)। व्यास = 2r।" },
      { id: "hgt", pos: [0, 0, 0], r: 0.16, short: "ऊँचाई h", color: "#34d399", name: "ऊँचाई (h) / अक्ष", note: "दोनों आधारों के केंद्रों के बीच की लंबवत् दूरी (हरी रेखा)। आयतन = πr²h।" },
      { id: "curved", pos: [r, 0, 0], r: 0.2, short: "वक्र पृष्ठ", color: "#93c5fd", name: "वक्र पृष्ठ (Curved Surface)", note: "इसे खोलने पर आयत (2πr × h) बनता है ⇒ CSA = 2πrh। बेलन में 2 वक्र किनारे, 0 शीर्ष होते हैं।" },
    );
  } else {
    const r = 0.9;
    const yb = -0.5;
    const ya = 0.7;
    const base = circle(r, yb, 40);
    cmds.push({ k: "poly", pts: base, c: "#7dd3fc", w: 2.2, a: 0.95, close: true, fill: "#38bdf8", fa: 0.15 });
    for (let i = 0; i < 40; i += 4) cmds.push(line([0, ya, 0], base[i], "#7dd3fc", 1.4, 0.6));
    cmds.push(line([0, yb, 0], [r, yb, 0], "#fb923c", 3, 1));
    cmds.push(line([0, yb, 0], [0, ya, 0], "#34d399", 3, 1));
    cmds.push(line([0, ya, 0], [r, yb, 0], "#f472b6", 3, 1));
    cmds.push({ k: "sphere", p: [0, ya, 0], r: 0.05, c: "#fde68a" });
    hots.push(
      { id: "apex", pos: [0, ya, 0], r: 0.18, short: "शीर्ष", color: "#fde68a", name: "शीर्ष (Apex)", note: "शंकु में केवल 1 शीर्ष, 1 समतल फलक (आधार) और 1 वक्र पृष्ठ होता है।" },
      { id: "rad", pos: [r / 2, yb, 0], r: 0.14, short: "त्रिज्या r", color: "#fb923c", name: "आधार की त्रिज्या (r)", note: "नारंगी रेखा। इस मॉडल में r : h : l = 3 : 4 : 5 (r = 3, h = 4 ⇒ l = 5)।" },
      { id: "hgt", pos: [0, 0.1, 0], r: 0.15, short: "ऊँचाई h", color: "#34d399", name: "ऊँचाई (h)", note: "शीर्ष से आधार के केंद्र तक लंबवत् दूरी (हरी रेखा)। आयतन = ⅓ × πr²h (बेलन का एक-तिहाई)।" },
      { id: "slant", pos: [r / 2, 0.1, 0], r: 0.15, short: "तिर्यक ऊँचाई l", color: "#f472b6", name: "तिर्यक ऊँचाई (l)", note: "शीर्ष से आधार की परिधि के किसी बिंदु तक की दूरी (गुलाबी रेखा)। l = √(r² + h²); वक्र पृष्ठ = πrl।" },
      { id: "base", pos: [0, yb, 0], r: 0.2, short: "आधार", color: "#93c5fd", name: "वृत्ताकार आधार", note: "आधार का क्षेत्रफल = πr²। संपूर्ण पृष्ठ = πrl + πr² = πr(l + r)।" },
    );
  }
  return { cmds, hots };
}

export const SCENES: SceneDef[] = [
  { id: "solar", title: "सौरमंडल", icon: "🪐", extent: 3.2, view: { yaw: 0.4, pitch: 0.55, zoom: 1 }, blurb: "ग्रहों की कक्षाएँ घूमती दिख रही हैं (पैमाना वास्तविक नहीं)। किसी ग्रह पर टैप करें।", build: (t) => buildSolar(t) },
  { id: "earth", title: "पृथ्वी की परतें", icon: "🌍", extent: 1.25, view: { yaw: 0.5, pitch: 0.35, zoom: 1 }, blurb: "पारदर्शी परतें – बीच के गोलों पर टैप कर परत पहचानें (या नीचे के बटन दबाएँ)।", build: () => buildEarth() },
  { id: "flame", title: "लौ के क्षेत्र", icon: "🕯️", extent: 1.7, view: { yaw: 0.3, pitch: 0.18, zoom: 1 }, blurb: "मोमबत्ती की लौ के तीन क्षेत्र – नीला, पीला और काला। प्रत्येक पर टैप करें।", build: (t) => buildFlame(t) },
  { id: "solids", title: "ज्यामितीय ठोस", icon: "🧊", extent: 1.6, view: { yaw: 0.6, pitch: 0.45, zoom: 1 }, blurb: "घन, घनाभ, बेलन और शंकु – शीर्ष, किनारे, त्रिज्या, ऊँचाई पर टैप कर सूत्र समझें।", build: (_t, s) => buildSolid(s) },
];

export const SOLID_INFO: Record<SolidId, { name: string; icon: string; counts: string; vol: string; csa: string; tsa: string; extra: string }> = {
  cube: { name: "घन (Cube)", icon: "🧊", counts: "शीर्ष V = 8, फलक F = 6, किनारे E = 12", vol: "a³", csa: "4a²", tsa: "6a²", extra: "विकर्ण = a√3; यूलर: V − E + F = 2" },
  cuboid: { name: "घनाभ (Cuboid)", icon: "📦", counts: "शीर्ष V = 8, फलक F = 6, किनारे E = 12", vol: "l × b × h", csa: "2h(l + b)", tsa: "2(lb + bh + hl)", extra: "विकर्ण = √(l² + b² + h²)" },
  cylinder: { name: "बेलन (Cylinder)", icon: "🥫", counts: "2 समतल फलक + 1 वक्र पृष्ठ, 0 शीर्ष", vol: "πr²h", csa: "2πrh", tsa: "2πr(r + h)", extra: "π = 22/7 या 3.14" },
  cone: { name: "शंकु (Cone)", icon: "🔺", counts: "1 शीर्ष, 1 समतल फलक, 1 वक्र पृष्ठ", vol: "⅓πr²h", csa: "πrl", tsa: "πr(r + l)", extra: "l = √(r² + h²); 3-4-5 त्रिक" },
};

/* ---------------- projection & render ---------------- */
const D = 9;

function tr(p: V3, v: View): V3 {
  const cy = Math.cos(v.yaw);
  const sy = Math.sin(v.yaw);
  const cp = Math.cos(v.pitch);
  const sp = Math.sin(v.pitch);
  const x1 = p[0] * cy + p[2] * sy;
  const z1 = -p[0] * sy + p[2] * cy;
  const y1 = p[1] * cp - z1 * sp;
  const z2 = p[1] * sp + z1 * cp;
  return [x1, y1, z2];
}

export interface Proj {
  x: number;
  y: number;
  z: number;
  f: number;
}

export function makeProjector(w: number, h: number, extent: number, v: View) {
  const s = (Math.min(w, h) / 2 / extent) * v.zoom * 0.92;
  const cx = w / 2;
  const cy = h / 2;
  const fn = (p: V3): Proj => {
    const [x, y, z] = tr(p, v);
    const f = D / (D - z);
    return { x: cx + x * s * f, y: cy - y * s * f, z, f };
  };
  return { s, fn };
}

function hexRgb(c: string): [number, number, number] {
  const h = c.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(c: string, t: number): string {
  const [r, g, b] = hexRgb(c);
  const k = t >= 0 ? 255 : 0;
  const a = Math.abs(t);
  return `rgb(${Math.round(r + (k - r) * a)},${Math.round(g + (k - g) * a)},${Math.round(b + (k - b) * a)})`;
}

export function hitTest(hots: Hot[], x: number, y: number, w: number, h: number, extent: number, v: View): Hot | null {
  const { s, fn } = makeProjector(w, h, extent, v);
  let best: Hot | null = null;
  let bestR = Infinity;
  for (const ht of hots) {
    const p = fn(ht.pos);
    const pr = Math.max(ht.r * s * p.f, 16);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d <= pr) {
      const score = ht.r - (ht.id === "sun" ? 0 : 0);
      if (score < bestR) {
        bestR = score;
        best = ht;
      }
    }
  }
  return best;
}

export function renderScene(
  g: CanvasRenderingContext2D,
  w: number,
  h: number,
  out: SceneOut,
  v: View,
  extent: number,
  opts: { labels: boolean; sel: string | null; time: number },
) {
  const { s, fn } = makeProjector(w, h, extent, v);
  type Item = { z: number; draw: () => void };
  const items: Item[] = [];

  for (const c of out.cmds) {
    if (c.k === "sphere") {
      const p = fn(c.p);
      const pr = c.r * s * p.f;
      items.push({
        z: p.z,
        draw: () => {
          if (c.glow) {
            const gr = g.createRadialGradient(p.x, p.y, pr * 0.2, p.x, p.y, pr * 2.4);
            gr.addColorStop(0, mix(c.c, 0.2));
            gr.addColorStop(1, "rgba(255,170,0,0)");
            g.globalAlpha = c.a ?? 0.55;
            g.fillStyle = gr;
            g.beginPath();
            g.arc(p.x, p.y, pr * 2.4, 0, Math.PI * 2);
            g.fill();
            if (c.a !== undefined) return;
          }
          const gr = g.createRadialGradient(p.x - pr * 0.35, p.y - pr * 0.35, pr * 0.05, p.x, p.y, pr);
          gr.addColorStop(0, mix(c.c, 0.55));
          gr.addColorStop(0.55, c.c);
          gr.addColorStop(1, mix(c.c, -0.45));
          g.globalAlpha = c.a ?? 1;
          g.fillStyle = gr;
          g.beginPath();
          g.arc(p.x, p.y, pr, 0, Math.PI * 2);
          g.fill();
        },
      });
    } else {
      const ps = c.pts.map(fn);
      const z = ps.reduce((a, b) => a + b.z, 0) / ps.length;
      items.push({
        z,
        draw: () => {
          g.beginPath();
          ps.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
          if (c.close) g.closePath();
          if (c.fill) {
            g.globalAlpha = c.fa ?? 0.15;
            g.fillStyle = c.fill;
            g.fill();
          }
          if ((c.w ?? 1) > 0) {
            g.globalAlpha = c.a ?? 1;
            g.strokeStyle = c.c;
            g.lineWidth = c.w ?? 1;
            g.lineCap = "round";
            g.lineJoin = "round";
            g.stroke();
          }
        },
      });
    }
  }
  items.sort((a, b) => a.z - b.z);
  for (const it of items) it.draw();
  g.globalAlpha = 1;

  // selection ring
  if (opts.sel) {
    const ht = out.hots.find((x) => x.id === opts.sel);
    if (ht) {
      const p = fn(ht.pos);
      const pr = Math.max(ht.r * s * p.f, 12) + 4 + 2 * Math.sin(opts.time * 6);
      g.save();
      g.strokeStyle = ht.color;
      g.lineWidth = 2;
      g.setLineDash([6, 5]);
      g.beginPath();
      g.arc(p.x, p.y, pr, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  // labels
  if (opts.labels) {
    g.font = "600 12px 'Noto Sans Devanagari', 'Segoe UI', sans-serif";
    g.textBaseline = "middle";
    for (const ht of out.hots) {
      if (!ht.short) continue;
      const p = fn(ht.lp ?? ht.pos);
      const off = ht.lp ? 6 : Math.max(ht.r * s * p.f, 6) + 6;
      const tx = p.x + off;
      const tw = g.measureText(ht.short).width;
      g.fillStyle = "rgba(5,10,40,0.72)";
      g.beginPath();
      g.roundRect(tx - 4, p.y - 10, tw + 8, 20, 6);
      g.fill();
      g.strokeStyle = ht.color;
      g.lineWidth = 1;
      g.globalAlpha = 0.8;
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = "#fff";
      g.fillText(ht.short, tx, p.y + 0.5);
      g.fillStyle = ht.color;
      g.beginPath();
      g.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
}
