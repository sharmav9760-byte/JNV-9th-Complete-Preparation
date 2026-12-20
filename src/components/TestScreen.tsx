import { useEffect, useMemo, useRef, useState } from "react";
import { QUESTIONS, SUBJECTS, TOTAL_Q } from "../data";
import { Session } from "../lib/session";
import { sfx } from "../lib/sfx";
import { InstructionBox, LETTERS, LabModal, MotivationBanner, QuestionBody, SoundToggle, SubjectBadge, TagBadge, fmtClock } from "./shared";

interface Props {
  session: Session;
  update: (fn: (s: Session) => Session) => void;
  muted: boolean;
  onToggleSound: () => void;
  onSubmit: () => void;
  onRestart: () => void;
  toast: string | null;
}

export default function TestScreen({ session, update, muted, onToggleSound, onSubmit, onRestart, toast }: Props) {
  const { cur, answers, marked, visited, remaining } = session;
  const q = QUESTIONS[cur];
  const [show3d, setShow3d] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const first = useRef(true);

  const attempted = useMemo(() => answers.filter((a) => a >= 0).length, [answers]);
  const markedCount = useMemo(() => marked.filter(Boolean).length, [marked]);
  const pct = Math.round((attempted / TOTAL_Q) * 100);
  const low = remaining <= 600;

  const go = (i: number) => {
    if (i < 0 || i >= TOTAL_Q || i === cur) return;
    sfx.nav();
    update((s) => {
      const v = s.visited.slice();
      v[i] = true;
      return { ...s, cur: i, visited: v };
    });
  };

  const choose = (o: number) => {
    sfx.select();
    update((s) => {
      const a = s.answers.slice();
      a[s.cur] = o;
      return { ...s, answers: a };
    });
  };

  const clear = () => {
    if (answers[cur] < 0) return;
    sfx.clear();
    update((s) => {
      const a = s.answers.slice();
      a[s.cur] = -1;
      return { ...s, answers: a };
    });
  };

  const toggleMark = () => {
    sfx.mark();
    update((s) => {
      const m = s.marked.slice();
      m[s.cur] = !m[s.cur];
      return { ...s, marked: m };
    });
  };

  // scroll question into view on navigation
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [cur]);

  // warnings at 10 / 5 / 1 minutes left
  useEffect(() => {
    if (remaining === 600 || remaining === 300 || remaining === 60) sfx.warn();
  }, [remaining]);

  // keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowRight") go(cur + 1);
      else if (e.key === "ArrowLeft") go(cur - 1);
      else if (/^[a-dA-D]$/.test(e.key)) choose("abcd".indexOf(e.key.toLowerCase()));
      else if (/^[1-4]$/.test(e.key)) choose(Number(e.key) - 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const sel = answers[cur];

  const stateOf = (i: number) => {
    const ans = answers[i] >= 0;
    const mk = marked[i];
    if (mk && ans) return "bg-violet-600 border-violet-300 text-white";
    if (mk) return "bg-violet-500/80 border-violet-300 text-white";
    if (ans) return "bg-emerald-500 border-emerald-300 text-slate-900";
    if (visited[i]) return "bg-rose-500/80 border-rose-300 text-white";
    return "bg-slate-700/70 border-slate-500 text-slate-200";
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#17227a_0%,#0b1033_50%,#050718_100%)] pb-16">
      {/* sticky header */}
      <div className="sticky top-0 z-30 bg-[#0a0f33]/95 backdrop-blur border-b border-white/15 shadow-lg">
        <div className="max-w-5xl mx-auto px-3 py-2 flex items-center gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs text-slate-300 leading-none">विद्यार्थी</div>
            <div className="font-extrabold text-amber-200 truncate text-sm sm:text-base">🎓 {session.name}</div>
          </div>
          <div className={`px-3 py-1.5 rounded-xl border font-mono font-black text-base sm:text-xl tracking-wider ${low ? "border-rose-400 text-rose-100 anim-warn" : "border-sky-300/60 text-sky-100 bg-sky-500/10"}`}>
            ⏱ {fmtClock(remaining)}
          </div>
          <SoundToggle muted={muted} onToggle={onToggleSound} />
          <button onClick={onSubmit} className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 text-slate-900 font-black text-xs sm:text-sm active:scale-95 shadow">
            ✅ जमा करें
          </button>
        </div>
        <div className="max-w-5xl mx-auto px-3 pb-2">
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-200 mb-1 font-semibold">
            <span>
              ✍️ हल किए: <b className="text-emerald-300">{attempted}</b>/{TOTAL_Q}
            </span>
            <span>
              🚩 पुनर्विचार: <b className="text-violet-300">{markedCount}</b>
            </span>
            <span>
              ⏳ शेष: <b className="text-rose-300">{TOTAL_Q - attempted}</b>
            </span>
            <span className="text-amber-200">{pct}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-lime-300 to-amber-300 transition-all duration-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3 pt-3 space-y-3">
        <MotivationBanner />
        <InstructionBox defaultOpen={cur === 0} />

        {toast && <div className="rounded-xl bg-amber-400 text-slate-900 font-bold text-center py-2 anim-pop">{toast}</div>}

        {/* question card */}
        <div ref={cardRef} className="scroll-mt-32 rounded-3xl glass p-4 sm:p-6 shadow-2xl anim-slide" key={cur}>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-900 font-black text-sm">
              प्रश्न {q.id} / {TOTAL_Q}
            </span>
            <SubjectBadge q={q} />
            <TagBadge q={q} />
            <span className="text-xs text-slate-300">📚 {q.t}</span>
            {marked[cur] && <span className="px-2 py-0.5 rounded-full bg-violet-500 text-white text-xs font-bold">🚩 पुनर्विचार</span>}
          </div>

          <QuestionBody q={q} />

          {q.model && (
            <button
              onClick={() => {
                sfx.click();
                setShow3d(true);
              }}
              className="mt-3 w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-900 font-black active:scale-95 anim-glow"
            >
              🧊 3D मॉडल देखें / घुमाकर जाँचें
            </button>
          )}

          <div className="mt-4 grid gap-2.5">
            {q.o.map((opt, i) => {
              const on = sel === i;
              return (
                <button
                  key={i}
                  onClick={() => choose(i)}
                  className={`flex items-start gap-3 text-left rounded-2xl border-2 px-3 py-3 transition active:scale-[0.99] ${
                    on ? "bg-amber-400/20 border-amber-300 shadow-[0_0_18px_rgba(251,191,36,0.35)]" : "bg-slate-900/50 border-white/15 hover:border-sky-300/70 hover:bg-white/10"
                  }`}
                >
                  <span className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-black text-sm ${on ? "bg-amber-300 text-slate-900" : "bg-white/15 text-white"}`}>{LETTERS[i]}</span>
                  <span className="text-[15px] sm:text-base leading-relaxed pt-0.5 text-slate-50">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* navigation */}
          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button onClick={() => go(cur - 1)} disabled={cur === 0} className="py-2.5 rounded-xl bg-slate-700 text-white font-bold disabled:opacity-40 active:scale-95">
              ◀ पिछला
            </button>
            <button onClick={toggleMark} className={`py-2.5 rounded-xl font-bold active:scale-95 ${marked[cur] ? "bg-violet-300 text-slate-900" : "bg-violet-600 text-white"}`}>
              🚩 {marked[cur] ? "निशान हटाएँ" : "पुनर्विचार"}
            </button>
            <button onClick={clear} disabled={sel < 0} className="py-2.5 rounded-xl bg-rose-600 text-white font-bold disabled:opacity-40 active:scale-95">
              🗑 उत्तर हटाएँ
            </button>
            <button
              onClick={() => (cur === TOTAL_Q - 1 ? onSubmit() : go(cur + 1))}
              className="py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-indigo-500 text-white font-black active:scale-95"
            >
              {cur === TOTAL_Q - 1 ? "✅ जमा करें" : "अगला ▶"}
            </button>
          </div>
        </div>

        {/* palette */}
        <div className="rounded-3xl glass p-4 sm:p-5">
          <div className="font-extrabold text-amber-200 text-base sm:text-lg mb-2">🎛️ प्रश्न पैलेट (Question Palette)</div>
          <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] sm:text-xs mb-3 text-slate-200">
            <Legend c="bg-emerald-500" t="उत्तर दिया" />
            <Legend c="bg-rose-500/80" t="देखा, उत्तर नहीं" />
            <Legend c="bg-slate-700" t="नहीं देखा" />
            <Legend c="bg-violet-500" t="पुनर्विचार" />
            <Legend c="bg-violet-600 ring-2 ring-emerald-300" t="पुनर्विचार + उत्तर" />
            <Legend c="bg-transparent ring-2 ring-amber-300" t="वर्तमान" />
          </div>
          {SUBJECTS.map((s) => {
            const qs = QUESTIONS.filter((x) => x.sub === s.id);
            return (
              <div key={s.id} className="mb-3">
                <div className="text-xs sm:text-sm font-bold mb-1.5" style={{ color: s.color }}>
                  {s.icon} {s.name} (Q{qs[0].id}–Q{qs[qs.length - 1].id})
                </div>
                <div className="grid grid-cols-7 sm:grid-cols-10 gap-1.5">
                  {qs.map((x) => {
                    const i = x.id - 1;
                    return (
                      <button
                        key={x.id}
                        onClick={() => go(i)}
                        className={`relative h-9 sm:h-10 rounded-lg border text-sm font-bold transition active:scale-90 ${stateOf(i)} ${
                          i === cur ? "ring-2 ring-amber-300 ring-offset-2 ring-offset-[#0b1033] scale-105" : ""
                        } ${marked[i] && answers[i] >= 0 ? "ring-2 ring-emerald-300" : ""}`}
                      >
                        {x.id}
                        {x.model && <span className="absolute -top-1 -right-1 text-[9px]">🧊</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <div className="mt-2 flex flex-wrap gap-2">
            <button onClick={onSubmit} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 text-slate-900 font-black active:scale-95">
              ✅ टेस्ट जमा करें
            </button>
            <button onClick={onRestart} className="px-4 py-2.5 rounded-xl border border-rose-400/70 text-rose-200 font-bold hover:bg-rose-500/20 active:scale-95">
              🔄 टेस्ट पुनः आरंभ करें
            </button>
          </div>
        </div>
      </div>

      {show3d && <LabModal q={q} onClose={() => setShow3d(false)} right={<span className="font-mono text-xs sm:text-sm px-2 py-1 rounded-lg bg-sky-500/20 text-sky-100">⏱ {fmtClock(remaining)}</span>} />}
    </div>
  );
}

function Legend({ c, t }: { c: string; t: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={`inline-block w-3.5 h-3.5 rounded ${c}`} />
      {t}
    </span>
  );
}
