// Offline Web Audio API sound-effects engine (no external audio files)
type Note = { f: number; t: number; d: number; type?: OscillatorType; v?: number };

let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem("jnv9_muted") === "1";
  } catch {
    return false;
  }
})();

function getCtx(): AudioContext | null {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
    } catch {
      return null;
    }
  }
  return ctx;
}

export function isMuted() {
  return muted;
}

export function setMuted(m: boolean) {
  muted = m;
  try {
    localStorage.setItem("jnv9_muted", m ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** true if the audio context is running (autoplay allowed) */
export function audioReady() {
  return !!ctx && ctx.state === "running";
}

/** true if sound can start right now without a user gesture */
export function canAutoplay() {
  const c = getCtx();
  return !!c && c.state === "running";
}

export function unlock(): Promise<void> {
  const c = getCtx();
  if (!c) return Promise.resolve();
  if (c.state === "suspended") return c.resume().catch(() => undefined);
  return Promise.resolve();
}

function play(notes: Note[], force = false) {
  if (muted && !force) return;
  const c = getCtx();
  if (!c) return;
  const go = () => {
    const now = c.currentTime;
    const master = c.createGain();
    master.gain.value = 0.9;
    master.connect(c.destination);
    notes.forEach((n) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = n.type ?? "sine";
      o.frequency.value = n.f;
      const v = n.v ?? 0.18;
      const st = now + n.t;
      g.gain.setValueAtTime(0.0001, st);
      g.gain.exponentialRampToValueAtTime(v, st + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, st + n.d);
      o.connect(g);
      g.connect(master);
      o.start(st);
      o.stop(st + n.d + 0.05);
    });
  };
  if (c.state === "suspended") {
    c.resume().then(go).catch(() => undefined);
  } else go();
}

const N = {
  C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G4: 392, E4: 329.63, C4: 261.63, B5: 987.77,
};

export const sfx = {
  welcome() {
    play([
      { f: N.C5, t: 0, d: 0.7 },
      { f: N.E5, t: 0.14, d: 0.7 },
      { f: N.G5, t: 0.28, d: 0.8 },
      { f: N.C6, t: 0.42, d: 1.2, v: 0.2 },
      { f: N.E6, t: 0.42, d: 1.2, v: 0.07, type: "triangle" },
    ]);
  },
  click() {
    play([{ f: 660, t: 0, d: 0.09, type: "triangle", v: 0.1 }]);
  },
  select() {
    play([
      { f: N.E5, t: 0, d: 0.12, type: "triangle", v: 0.14 },
      { f: N.A5, t: 0.07, d: 0.16, type: "triangle", v: 0.12 },
    ]);
  },
  clear() {
    play([{ f: 300, t: 0, d: 0.14, type: "sawtooth", v: 0.06 }]);
  },
  mark() {
    play([
      { f: N.G5, t: 0, d: 0.1, v: 0.12 },
      { f: N.C6, t: 0.08, d: 0.18, v: 0.12 },
    ]);
  },
  nav() {
    play([{ f: 520, t: 0, d: 0.07, type: "triangle", v: 0.07 }]);
  },
  warn() {
    play([
      { f: 880, t: 0, d: 0.18, type: "square", v: 0.07 },
      { f: 660, t: 0.22, d: 0.22, type: "square", v: 0.07 },
    ]);
  },
  submit() {
    play([
      { f: N.G4, t: 0, d: 0.25 },
      { f: N.C5, t: 0.15, d: 0.3 },
      { f: N.E5, t: 0.3, d: 0.3 },
      { f: N.G5, t: 0.45, d: 0.4 },
    ]);
  },
  fanfare() {
    play([
      { f: N.C5, t: 0, d: 0.25 },
      { f: N.C5, t: 0.18, d: 0.25 },
      { f: N.C5, t: 0.36, d: 0.25 },
      { f: N.G5, t: 0.54, d: 0.55 },
      { f: N.E5, t: 0.9, d: 0.25 },
      { f: N.G5, t: 1.1, d: 0.25 },
      { f: N.C6, t: 1.3, d: 1.2, v: 0.22 },
      { f: N.E6, t: 1.3, d: 1.2, v: 0.08, type: "triangle" },
    ]);
  },
  soft() {
    play([
      { f: N.E4, t: 0, d: 0.4, v: 0.14 },
      { f: N.G4, t: 0.2, d: 0.6, v: 0.14 },
    ]);
  },
  /** plays regardless of the mute toggle — used for the toggle confirmation */
  on() {
    play([{ f: N.A5, t: 0, d: 0.2, v: 0.14 }], true);
  },
};
