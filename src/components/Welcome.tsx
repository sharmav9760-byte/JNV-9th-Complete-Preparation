import { useEffect, useRef, useState } from "react";
import ParticleBg from "./ParticleBg";
import { InstructionBox, MotivationBanner, SoundToggle } from "./shared";
import { SUBJECTS } from "../data";
import { canAutoplay, sfx, unlock } from "../lib/sfx";

interface Props {
  muted: boolean;
  onToggleSound: () => void;
  onStart: (name: string) => void;
  onLab: () => void;
  defaultName: string;
}

export default function Welcome({ muted, onToggleSound, onStart, onLab, defaultName }: Props) {
  const [name, setName] = useState(defaultName);
  const [err, setErr] = useState(false);
  const pending = useRef(false);

  // welcome chime: autoplay if allowed, otherwise on first tap/click/key
  useEffect(() => {
    let done = false;
    if (canAutoplay()) {
      sfx.welcome();
      done = true;
    } else {
      pending.current = true;
    }
    const first = () => {
      if (done) return;
      done = true;
      unlock().then(() => sfx.welcome());
      cleanup();
    };
    const cleanup = () => {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    };
    // creating the context early lets us detect if autoplay worked
    unlock().then(() => {
      if (!done && canAutoplay()) {
        done = true;
        sfx.welcome();
        cleanup();
      }
    });
    window.addEventListener("pointerdown", first);
    window.addEventListener("keydown", first);
    return cleanup;
  }, []);

  const submit = () => {
    const n = name.trim();
    if (n.length < 2) {
      setErr(true);
      sfx.warn();
      return;
    }
    sfx.submit();
    onStart(n);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(ellipse_at_top,#1b2a8a_0%,#0b1033_55%,#050718_100%)]">
      <ParticleBg />

      {/* top bar */}
      <div className="relative z-10 flex items-center justify-between px-3 sm:px-6 py-3">
        <div className="text-sm sm:text-base font-extrabold text-amber-200">🎓 JNVST कक्षा 9 · Lateral Entry</div>
        <SoundToggle muted={muted} onToggle={onToggleSound} />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-3 sm:px-6 pb-12">
        {/* orbital hero */}
        <div className="relative mx-auto mt-2 h-60 w-60 sm:h-72 sm:w-72 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-sky-300/40 anim-spin-slow">
            <span className="absolute -top-2 left-1/2 w-4 h-4 rounded-full bg-sky-300 shadow-[0_0_18px_#7dd3fc]" />
          </div>
          <div className="absolute inset-6 rounded-full border border-amber-300/40 anim-spin-rev">
            <span className="absolute -bottom-2 left-1/2 w-4 h-4 rounded-full bg-amber-300 shadow-[0_0_18px_#fcd34d]" />
          </div>
          <div className="absolute inset-12 rounded-full border border-fuchsia-300/40 anim-spin-slow" style={{ animationDuration: "14s" }}>
            <span className="absolute top-1/2 -right-2 w-3.5 h-3.5 rounded-full bg-fuchsia-300 shadow-[0_0_16px_#f0abfc]" />
          </div>
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,200,80,0.25),transparent_65%)] anim-float" />
          <div className="relative text-6xl sm:text-7xl anim-float drop-shadow-[0_0_20px_rgba(255,200,80,0.9)]">🎓</div>
        </div>

        <h1 className="text-center text-3xl sm:text-5xl font-black leading-tight shimmer-text anim-slide">स्वागत है! नवोदय का सपना अब और करीब!</h1>
        <p className="text-center mt-2 text-sky-100/90 text-sm sm:text-lg anim-slide" style={{ animationDelay: "0.15s" }}>
          नवोदय विद्यालय कक्षा 9 (पार्श्व प्रवेश) · पूर्ण मॉक टेस्ट — 100 प्रश्न · 150 मिनट
        </p>

        <div className="mt-5">
          <MotivationBanner />
        </div>

        {/* name card */}
        <div className="mt-6 rounded-3xl glass p-4 sm:p-6 shadow-2xl anim-slide" style={{ animationDelay: "0.25s" }}>
          <label htmlFor="nm" className="block font-extrabold text-amber-200 text-base sm:text-lg mb-2">
            ✍️ अपना नाम लिखें (Enter Your Name)
          </label>
          <input
            id="nm"
            value={name}
            maxLength={40}
            autoComplete="name"
            onChange={(e) => {
              setName(e.target.value);
              setErr(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            placeholder="जैसे: राहुल कुमार"
            className={`w-full rounded-2xl bg-slate-900/70 border-2 px-4 py-3 text-lg font-semibold text-white placeholder:text-slate-500 outline-none focus:border-amber-300 transition ${
              err ? "border-rose-400" : "border-white/20"
            }`}
          />
          {err && <p className="mt-1 text-rose-300 text-sm font-semibold">⚠️ कृपया टेस्ट शुरू करने से पहले अपना नाम (कम से कम 2 अक्षर) लिखें।</p>}
          <button
            onClick={submit}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 py-3.5 text-lg sm:text-xl font-black text-white shadow-[0_0_30px_rgba(251,146,60,0.55)] hover:scale-[1.02] active:scale-95 transition anim-glow"
          >
            🚀 पूर्ण मॉक टेस्ट शुरू करें (Start Mock Test)
          </button>
          <button onClick={onLab} className="mt-3 w-full rounded-2xl border border-cyan-300/50 bg-cyan-400/10 py-2.5 font-bold text-cyan-100 hover:bg-cyan-400/20 active:scale-95 transition">
            🧊 पहले 3D कॉन्सेप्ट लैब देखें (Interactive 3D Lab)
          </button>
        </div>

        {/* blueprint */}
        <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {SUBJECTS.map((s) => (
            <div key={s.id} className="rounded-2xl glass p-3 text-center">
              <div className="text-3xl">{s.icon}</div>
              <div className="font-extrabold mt-1" style={{ color: s.color }}>
                {s.name}
              </div>
              <div className="text-xs text-slate-300">{s.en}</div>
              <div className="text-xl font-black text-white mt-1">{s.count} प्रश्न</div>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs sm:text-sm">
          {["कुल 100 अंक", "⏱ 150 मिनट", "OMR-शैली 4 विकल्प (A–D)", "कोई नकारात्मक अंकन नहीं", "कक्षा 8 स्तर के पाठ्यक्रम पर आधारित"].map((t) => (
            <span key={t} className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-slate-100 font-semibold">
              {t}
            </span>
          ))}
        </div>

        <div className="mt-6">
          <InstructionBox />
        </div>
      </div>
    </div>
  );
}
