import { useState } from "react";
import { Q, SUBJECTS, TAG_LABEL } from "../data";
import Lab from "./Lab";

export const pad = (n: number) => String(n).padStart(2, "0");

export function fmtClock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function fmtHindi(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const parts: string[] = [];
  if (h) parts.push(`${h} घंटे`);
  if (m || h) parts.push(`${m} मिनट`);
  parts.push(`${r} सेकंड`);
  return parts.join(" ");
}

export const LETTERS = ["A", "B", "C", "D"] as const;

/* ---------------- Sound toggle ---------------- */
export function SoundToggle({ muted, onToggle }: { muted: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      aria-label="ध्वनि चालू/बंद"
      className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-bold border transition active:scale-95 ${
        muted ? "bg-slate-800/80 border-slate-500 text-slate-300" : "bg-emerald-400/90 border-emerald-200 text-slate-900"
      }`}
    >
      {muted ? "🔇 ध्वनि बंद" : "🔊 ध्वनि चालू"}
    </button>
  );
}

/* ---------------- Motivational marquee banner ---------------- */
const MOTIVATION = [
  "🔥 जो ठान लिया, वो कर दिखाना है — नवोदय की सीट पक्की करनी है!",
  "🌟 आज का एक-एक प्रश्न कल की सफलता की नींव है!",
  "💪 मेहनत इतनी खामोशी से करो कि सफलता शोर मचा दे!",
  "🎯 लक्ष्य केवल JNV — ध्यान केवल अभ्यास पर!",
  "🚀 हार मत मानो — हर गलती एक नया सबक है!",
];

export function MotivationBanner() {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-300/50 bg-gradient-to-r from-orange-600/80 via-rose-600/80 to-fuchsia-700/80 anim-glow">
      <div className="py-2.5 text-sm sm:text-base font-extrabold text-white">
        <div className="anim-marquee">
          {MOTIVATION.map((m, i) => (
            <span key={i} className="mx-8">
              {m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Instruction box ---------------- */
export function InstructionBox({ defaultOpen = true }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border-2 border-yellow-300/70 bg-yellow-400/10 p-3 sm:p-4">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between text-left">
        <span className="font-extrabold text-yellow-200 text-sm sm:text-base">📝 महत्वपूर्ण निर्देश (Instructions)</span>
        <span className="text-yellow-100 text-xs">{open ? "▲ छिपाएँ" : "▼ देखें"}</span>
      </button>
      {open && (
        <ul className="mt-2 space-y-1.5 text-xs sm:text-sm text-yellow-50/95 leading-relaxed list-none">
          <li>✅ <b>सबमिट करने के बाद</b> अपने सभी उत्तरों का सही उत्तरों से <b>ध्यानपूर्वक मिलान करें</b>।</li>
          <li>📒 <b>अपनी कॉपी में</b> महत्वपूर्ण अवधारणाएँ (Concepts), सूत्र (Formulas) और अपनी गलतियाँ ज़रूर लिखें — बार-बार दोहराएँ।</li>
          <li>⏱️ कुल समय 150 मिनट (2.5 घंटे); समय समाप्त होते ही टेस्ट अपने-आप जमा हो जाएगा।</li>
          <li>🎯 प्रत्येक सही उत्तर पर 1 अंक; <b>नकारात्मक अंकन नहीं</b> — इसलिए कोई प्रश्न खाली न छोड़ें।</li>
          <li>🧊 "3D मॉडल आधारित प्रश्न" में 🧊 बटन दबाकर मॉडल को घुमाकर देखें, फिर उत्तर दें।</li>
          <li>💾 आपका सत्र अपने-आप सुरक्षित होता है — गलती से रिफ्रेश/बैक होने पर वहीं से जारी रहेगा।</li>
        </ul>
      )}
    </div>
  );
}

/* ---------------- Question body (passage / match / text) ---------------- */
export function QuestionBody({ q }: { q: Q }) {
  return (
    <div>
      {q.passage && (
        <div className="mb-3 rounded-xl bg-indigo-500/15 border border-indigo-300/40 p-3 text-sm sm:text-[15px] leading-relaxed text-indigo-50">
          <div className="font-bold text-indigo-200 mb-1">📄 {q.sub === "eng" ? "Read the passage and answer (अपठित गद्यांश)" : "गद्यांश पढ़कर प्रश्न का उत्तर दीजिए"}</div>
          {q.passage}
        </div>
      )}
      <div className="text-base sm:text-lg font-semibold leading-relaxed pre-line text-white">{q.q}</div>
      {q.match && (
        <div className="mt-3 overflow-hidden rounded-xl border border-white/20">
          <div className="grid grid-cols-2 bg-white/10 text-center text-xs sm:text-sm font-extrabold text-amber-200">
            <div className="py-1.5 border-r border-white/15">कॉलम I</div>
            <div className="py-1.5">कॉलम II</div>
          </div>
          {q.match.l.map((l, i) => (
            <div key={i} className="grid grid-cols-2 text-sm sm:text-base border-t border-white/10">
              <div className="px-3 py-1.5 border-r border-white/10">{l}</div>
              <div className="px-3 py-1.5">{q.match!.r[i]}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function SubjectBadge({ q }: { q: Q }) {
  const s = SUBJECTS.find((x) => x.id === q.sub)!;
  return (
    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold text-slate-900" style={{ background: s.color }}>
      {s.icon} {s.name}
    </span>
  );
}

export function TagBadge({ q }: { q: Q }) {
  if (!q.tag) return null;
  const is3d = q.tag === "3d";
  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
        is3d ? "bg-cyan-400/20 border-cyan-300 text-cyan-100 anim-glow" : "bg-white/10 border-white/25 text-slate-100"
      }`}
    >
      {is3d ? "🧊 " : "🏷️ "}
      {TAG_LABEL[q.tag]}
    </span>
  );
}

/* ---------------- Lab modal used inside test / review ---------------- */
export function LabModal({ q, onClose, right }: { q: Q; onClose: () => void; right?: React.ReactNode }) {
  if (!q.model) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-3xl max-h-[95vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0b1033] border border-cyan-300/40 p-3 sm:p-5 anim-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="font-extrabold text-cyan-200 text-sm sm:text-base">🧊 3D मॉडल – प्रश्न {q.id}</div>
          <div className="flex items-center gap-2">
            {right}
            <button onClick={onClose} className="px-3 py-1.5 rounded-xl bg-rose-500 text-white font-bold text-sm active:scale-95">
              ✕ बंद करें
            </button>
          </div>
        </div>
        <div className="mb-2 text-xs sm:text-sm text-slate-200 pre-line rounded-lg bg-white/5 p-2">{q.q}</div>
        <Lab compact initialScene={q.model.scene} initialSolid={q.model.solid} />
      </div>
    </div>
  );
}
