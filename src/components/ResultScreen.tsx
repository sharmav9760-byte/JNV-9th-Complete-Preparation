import { useEffect, useMemo, useState } from "react";
import { QUESTIONS, Q, SUBJECTS, Sub, TOTAL_Q } from "../data";
import { Result } from "../lib/session";
import { sfx } from "../lib/sfx";
import Confetti from "./Confetti";
import { InstructionBox, LETTERS, LabModal, QuestionBody, SoundToggle, SubjectBadge, TagBadge, fmtClock, fmtHindi } from "./shared";

interface Props {
  result: Result;
  fresh: boolean;
  muted: boolean;
  onToggleSound: () => void;
  onRestart: () => void;
  onLab: () => void;
}

type Filter = "all" | "wrong" | "skipped";

const TIPS: Record<Sub, string> = {
  math: "सूत्रों की सूची बनाकर रोज़ 15 प्रश्न हल करें; वर्ग-घन, प्रतिशत, लाभ-हानि और क्षेत्रमिति पर विशेष ध्यान दें।",
  sci: "NCERT कक्षा 8 की पंक्तियाँ पढ़ें; अपवाद (exceptions), मिलान-सारणी और कथन-कारण प्रश्नों के बिंदु कॉपी में लिखें।",
  hin: "संधि-समास, मुहावरे-लोकोक्तियाँ और शब्द-शुद्धि की रोज़ 10 पंक्तियाँ दोहराएँ; अपठित गद्यांश रोज़ एक हल करें।",
  eng: "Tenses, Voice, Narration के नियम एक पन्ने पर लिखें; रोज़ 10 नए शब्द (Synonyms/Antonyms) सीखें।",
};

export default function ResultScreen({ result, fresh, muted, onToggleSound, onRestart, onLab }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const [subF, setSubF] = useState<Sub | "all">("all");
  const [model, setModel] = useState<Q | null>(null);

  const st = useMemo(() => {
    const status = QUESTIONS.map((q, i) => (result.answers[i] < 0 ? "u" : result.answers[i] === q.a ? "c" : "w"));
    const correct = status.filter((s) => s === "c").length;
    const wrong = status.filter((s) => s === "w").length;
    const skipped = status.filter((s) => s === "u").length;
    const attempted = correct + wrong;
    const subs = SUBJECTS.map((s) => {
      const idx = QUESTIONS.map((q, i) => (q.sub === s.id ? i : -1)).filter((i) => i >= 0);
      const c = idx.filter((i) => status[i] === "c").length;
      const a = idx.filter((i) => status[i] !== "u").length;
      return { ...s, score: c, attempted: a, acc: a ? Math.round((c / a) * 100) : 0, pct: c / s.count };
    });
    const weakTopics: Record<string, number> = {};
    QUESTIONS.forEach((q, i) => {
      if (status[i] !== "c") weakTopics[q.t.replace(/\s*\(.*\)$/, "")] = (weakTopics[q.t.replace(/\s*\(.*\)$/, "")] ?? 0) + 1;
    });
    const topics = Object.entries(weakTopics)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const get = (id: Sub) => subs.find((s) => s.id === id)!.score;
    const merit = get("math") + get("sci") + Math.max(get("hin"), get("eng"));
    return { status, correct, wrong, skipped, attempted, subs, topics, merit, acc: attempted ? Math.round((correct / attempted) * 100) : 0 };
  }, [result]);

  const score = st.correct;
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (fresh) {
      const t = setTimeout(() => sfx.fanfare(), 500);
      return () => clearTimeout(t);
    }
  }, [fresh]);

  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const loop = (now: number) => {
      const p = Math.min(1, (now - t0) / 1600);
      setShown(Math.round(score * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const sorted = [...st.subs].sort((a, b) => b.pct - a.pct);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];

  const tier =
    score >= 85
      ? { e: "🏆", t: "शानदार! आप नवोदय की मेरिट के लिए पूरी तरह तैयार हैं।", c: "from-amber-400 to-yellow-300" }
      : score >= 70
        ? { e: "🥇", t: "बहुत बढ़िया! थोड़ी-सी और मेहनत से चयन पक्का है।", c: "from-emerald-400 to-teal-300" }
        : score >= 50
          ? { e: "👍", t: "अच्छा प्रयास! सही दिशा में हैं — कमज़ोर अध्यायों पर काम करें।", c: "from-sky-400 to-indigo-300" }
          : score >= 35
            ? { e: "💪", t: "शुरुआत अच्छी है! नियमित अभ्यास से अंक तेज़ी से बढ़ेंगे।", c: "from-orange-400 to-amber-300" }
            : { e: "🌱", t: "घबराएँ नहीं! हर टॉपर कभी यहीं से शुरू हुआ था — बुनियादी अवधारणाओं से दोबारा शुरुआत करें।", c: "from-rose-400 to-pink-300" };

  const list = QUESTIONS.filter((q, i) => {
    if (subF !== "all" && q.sub !== subF) return false;
    if (filter === "wrong") return st.status[i] === "w";
    if (filter === "skipped") return st.status[i] === "u";
    return true;
  });

  const circ = 2 * Math.PI * 54;

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#2a1b7a_0%,#0b1033_50%,#050718_100%)] pb-16">
      <Confetti intensity={0.4 + score / 80} />
      <div className="sticky top-0 z-30 bg-[#0a0f33]/95 backdrop-blur border-b border-white/15">
        <div className="max-w-5xl mx-auto px-3 py-2 flex items-center justify-between gap-2">
          <div className="font-extrabold text-amber-200 text-sm sm:text-base">📊 परिणाम · {result.name}</div>
          <SoundToggle muted={muted} onToggle={onToggleSound} />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-3 pt-4 space-y-4">
        {/* score hero */}
        <div className="rounded-3xl glass p-4 sm:p-6 text-center anim-pop">
          <div className="text-xs sm:text-sm text-slate-300">{result.auto ? "⏰ समय समाप्त – टेस्ट स्वतः जमा हुआ" : "✅ टेस्ट सफलतापूर्वक जमा हुआ"}</div>
          <h2 className="text-2xl sm:text-4xl font-black mt-1 shimmer-text">🎉 बधाई हो, {result.name}!</h2>
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-center gap-6">
            <div className="relative w-40 h-40 sm:w-48 sm:h-48">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="10" />
                <circle cx="60" cy="60" r="54" fill="none" stroke="url(#g1)" strokeWidth="10" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - shown / TOTAL_Q)} />
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fbbf24" />
                    <stop offset="100%" stopColor="#34d399" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl sm:text-5xl font-black text-white">{shown}</div>
                <div className="text-xs sm:text-sm text-slate-300">कुल प्राप्तांक / 100</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto sm:min-w-[320px]">
              <Stat icon="🎯" label="सटीकता (Accuracy)" value={`${st.acc}%`} c="text-amber-300" />
              <Stat icon="⏱️" label="हल करने में लिया गया समय (Time Taken)" value={fmtClock(result.timeTaken)} sub={fmtHindi(result.timeTaken)} c="text-sky-300" />
              <Stat icon="✅" label="सही" value={String(st.correct)} c="text-emerald-300" />
              <Stat icon="❌" label="गलत" value={String(st.wrong)} c="text-rose-300" />
              <Stat icon="⏭️" label="छोड़े गए" value={String(st.skipped)} c="text-slate-200" />
              <Stat icon="📈" label="प्रयास किए" value={`${st.attempted}/100`} c="text-violet-300" />
            </div>
          </div>
          <div className={`mt-4 rounded-2xl bg-gradient-to-r ${tier.c} text-slate-900 font-extrabold py-3 px-4 text-sm sm:text-lg`}>
            {tier.e} {tier.t}
          </div>
        </div>

        {/* subject table */}
        <div className="rounded-3xl glass p-4 sm:p-5">
          <div className="font-extrabold text-amber-200 text-lg mb-3">📚 विषयवार प्रदर्शन (Subject-wise Performance)</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm sm:text-base min-w-[480px]">
              <thead>
                <tr className="text-slate-300 text-xs sm:text-sm border-b border-white/20">
                  <th className="text-left py-2">विषय</th>
                  <th className="text-center">कुल प्रश्न</th>
                  <th className="text-center">प्रयास</th>
                  <th className="text-center">प्राप्तांक</th>
                  <th className="text-center">सटीकता</th>
                  <th className="text-left pl-3">प्रगति</th>
                </tr>
              </thead>
              <tbody>
                {st.subs.map((s) => (
                  <tr key={s.id} className="border-b border-white/10">
                    <td className="py-2.5 font-bold" style={{ color: s.color }}>
                      {s.icon} {s.name}
                    </td>
                    <td className="text-center">{s.count}</td>
                    <td className="text-center">{s.attempted}</td>
                    <td className="text-center font-black text-white">
                      {s.score}/{s.count}
                    </td>
                    <td className="text-center font-bold">{s.acc}%</td>
                    <td className="pl-3 w-32">
                      <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${Math.round(s.pct * 100)}%`, background: s.color }} />
                      </div>
                    </td>
                  </tr>
                ))}
                <tr className="font-black text-amber-200">
                  <td className="py-2.5">कुल</td>
                  <td className="text-center">100</td>
                  <td className="text-center">{st.attempted}</td>
                  <td className="text-center">{score}/100</td>
                  <td className="text-center">{st.acc}%</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-xs sm:text-sm text-sky-100/90 mt-3 rounded-xl bg-sky-500/10 border border-sky-300/30 p-2.5">
            ℹ️ NVS मेरिट सूची <b>गणित + विज्ञान + (हिंदी/अंग्रेज़ी में से अधिक अंक वाली भाषा)</b> के आधार पर बनती है। आपके मेरिट-आधार अंक: <b className="text-amber-200">{st.merit}/85</b>
          </p>
        </div>

        {/* feedback */}
        <div className="rounded-3xl glass p-4 sm:p-5 space-y-3">
          <div className="font-extrabold text-amber-200 text-lg">💬 आपके लिए व्यक्तिगत फीडबैक</div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-300/40 p-3">
              <div className="font-extrabold text-emerald-200">💪 सबसे मज़बूत विषय: {best.icon} {best.name}</div>
              <p className="text-sm text-emerald-50 mt-1">
                {best.score}/{best.count} अंक ({Math.round(best.pct * 100)}%)। शाबाश {result.name}! इसी लय को बनाए रखें और इस विषय में गति (speed) बढ़ाएँ ताकि बाकी विषयों को अधिक समय मिल सके।
              </p>
            </div>
            <div className="rounded-2xl bg-rose-500/15 border border-rose-300/40 p-3">
              <div className="font-extrabold text-rose-200">🎯 सुधार का क्षेत्र: {worst.icon} {worst.name}</div>
              <p className="text-sm text-rose-50 mt-1">
                {worst.score}/{worst.count} अंक ({Math.round(worst.pct * 100)}%)। {TIPS[worst.id]}
              </p>
            </div>
          </div>
          {st.topics.length > 0 && (
            <div className="rounded-2xl bg-white/5 border border-white/15 p-3">
              <div className="font-bold text-slate-100 mb-1.5">🧭 इन अध्यायों को पहले दोहराएँ (गलत/छोड़े गए प्रश्न सबसे अधिक):</div>
              <div className="flex flex-wrap gap-2">
                {st.topics.map(([t, n]) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-100 text-xs sm:text-sm font-semibold">
                    {t} · {n}
                  </span>
                ))}
              </div>
            </div>
          )}
          {st.skipped > 0 && (
            <p className="text-sm text-orange-100 rounded-xl bg-orange-500/15 border border-orange-300/40 p-2.5">
              ⚠️ आपने {st.skipped} प्रश्न छोड़ दिए। असली परीक्षा में <b>नकारात्मक अंकन नहीं</b> है — अंतिम 10 मिनट में अनुमान लगाकर सभी प्रश्न अवश्य भरें।
            </p>
          )}
          {st.wrong > st.correct && st.attempted > 0 && (
            <p className="text-sm text-sky-100 rounded-xl bg-sky-500/15 border border-sky-300/40 p-2.5">
              🧠 गलत उत्तर अधिक हैं — जल्दबाज़ी न करें; विकल्प काटने (elimination) की रणनीति अपनाएँ और अपवाद/ट्रैप वाले प्रश्नों में शब्द ध्यान से पढ़ें।
            </p>
          )}
          <p className="text-center font-black text-lg sm:text-xl shimmer-text pt-1">
            "{result.name}, आज की मेहनत ही कल की नवोदय की सीट है — रुकना नहीं, झुकना नहीं!" 🔥
          </p>
        </div>

        <InstructionBox defaultOpen />

        {/* review */}
        <div className="rounded-3xl glass p-4 sm:p-5">
          <div className="font-extrabold text-amber-200 text-lg mb-3">🔍 संपूर्ण 100 प्रश्न समीक्षा (Full Review)</div>
          <div className="flex flex-wrap gap-2 mb-2">
            <FBtn on={filter === "all"} onClick={() => setFilter("all")} c="bg-sky-400">
              📋 सभी प्रश्न (All 100)
            </FBtn>
            <FBtn on={filter === "wrong"} onClick={() => setFilter("wrong")} c="bg-rose-400">
              ❌ केवल गलत (Incorrect Only) · {st.wrong}
            </FBtn>
            <FBtn on={filter === "skipped"} onClick={() => setFilter("skipped")} c="bg-orange-300">
              ⏭️ छोड़े गए (Unattempted Only) · {st.skipped}
            </FBtn>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-3">
            <button onClick={() => setSubF("all")} className={`px-2.5 py-1 rounded-full text-xs font-bold border ${subF === "all" ? "bg-white text-slate-900" : "border-white/30 text-slate-200"}`}>
              सभी विषय
            </button>
            {SUBJECTS.map((s) => (
              <button key={s.id} onClick={() => setSubF(s.id)} className={`px-2.5 py-1 rounded-full text-xs font-bold border ${subF === s.id ? "text-slate-900" : "border-white/30 text-slate-200"}`} style={subF === s.id ? { background: s.color } : undefined}>
                {s.icon} {s.name}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-300 mb-2">दिखाए जा रहे प्रश्न: {list.length}</div>

          {list.length === 0 && (
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-300/40 p-6 text-center text-emerald-100 font-bold">🎉 इस फ़िल्टर में कोई प्रश्न नहीं है — बहुत बढ़िया!</div>
          )}

          <div className="space-y-4">
            {list.map((q) => (
              <ReviewCard key={q.id} q={q} chosen={result.answers[q.id - 1]} flagged={result.marked?.[q.id - 1]} onModel={() => setModel(q)} />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-center">
          <button
            onClick={() => {
              sfx.click();
              onRestart();
            }}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-rose-500 text-white font-black text-base active:scale-95 anim-glow"
          >
            🔁 नया मॉक टेस्ट दें
          </button>
          <button onClick={onLab} className="px-6 py-3 rounded-2xl border border-cyan-300/60 bg-cyan-400/10 text-cyan-100 font-bold active:scale-95">
            🧊 3D कॉन्सेप्ट लैब
          </button>
          <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="px-6 py-3 rounded-2xl border border-white/30 text-white font-bold active:scale-95">
            ⬆️ ऊपर जाएँ
          </button>
        </div>
      </div>

      {model && <LabModal q={model} onClose={() => setModel(null)} />}
    </div>
  );
}

function Stat({ icon, label, value, sub, c }: { icon: string; label: string; value: string; sub?: string; c: string }) {
  return (
    <div className="rounded-2xl bg-white/8 border border-white/15 p-2.5 text-left bg-white/5">
      <div className="text-[11px] sm:text-xs text-slate-300 leading-tight">
        {icon} {label}
      </div>
      <div className={`text-xl sm:text-2xl font-black ${c}`}>{value}</div>
      {sub && <div className="text-[11px] text-slate-300">{sub}</div>}
    </div>
  );
}

function FBtn({ on, onClick, c, children }: { on: boolean; onClick: () => void; c: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition active:scale-95 ${on ? `${c} text-slate-900 border-white/70 shadow-lg` : "border-white/25 text-slate-100 hover:bg-white/10"}`}>
      {children}
    </button>
  );
}

function ReviewCard({ q, chosen, flagged, onModel }: { q: Q; chosen: number; flagged?: boolean; onModel: () => void }) {
  const status = chosen < 0 ? "u" : chosen === q.a ? "c" : "w";
  const badge =
    status === "c"
      ? "bg-emerald-400 text-slate-900"
      : status === "w"
        ? "bg-rose-400 text-slate-900"
        : "bg-orange-300 text-slate-900";
  return (
    <div className={`rounded-2xl border-2 p-3 sm:p-4 ${status === "c" ? "border-emerald-400/50 bg-emerald-500/5" : status === "w" ? "border-rose-400/50 bg-rose-500/5" : "border-orange-300/50 bg-orange-400/5"}`}>
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-900 font-black text-sm">Q{q.id}</span>
        <SubjectBadge q={q} />
        <TagBadge q={q} />
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-black ${badge}`}>{status === "c" ? "✅ सही" : status === "w" ? "❌ गलत" : "⏭️ छोड़ा गया"}</span>
        {flagged && <span className="px-2 py-0.5 rounded-full bg-violet-500 text-white text-xs font-bold">🚩 पुनर्विचार</span>}
      </div>
      <QuestionBody q={q} />
      <div className="mt-3 grid gap-1.5">
        {q.o.map((o, i) => {
          const isC = i === q.a;
          const isW = i === chosen && !isC;
          return (
            <div
              key={i}
              className={`flex items-start gap-2.5 rounded-xl border px-2.5 py-2 text-sm sm:text-[15px] ${
                isC ? "bg-emerald-500/20 border-emerald-300" : isW ? "bg-rose-500/20 border-rose-300" : "bg-white/5 border-white/10"
              }`}
            >
              <span className={`shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${isC ? "bg-emerald-300 text-slate-900" : isW ? "bg-rose-300 text-slate-900" : "bg-white/15"}`}>{LETTERS[i]}</span>
              <span className="flex-1">{o}</span>
              {isC && <span className="text-xs font-bold text-emerald-200 whitespace-nowrap">✔ सही उत्तर</span>}
              {isW && <span className="text-xs font-bold text-rose-200 whitespace-nowrap">✘ आपका उत्तर</span>}
            </div>
          );
        })}
      </div>
      <div className="mt-2 text-xs sm:text-sm text-slate-200">
        आपका उत्तर: <b className={status === "c" ? "text-emerald-300" : status === "w" ? "text-rose-300" : "text-orange-200"}>{chosen < 0 ? "— (छोड़ा गया)" : `${LETTERS[chosen]}`}</b> &nbsp;|&nbsp; सही उत्तर: <b className="text-emerald-300">{LETTERS[q.a]}</b>
      </div>
      <div className="mt-2 rounded-xl bg-indigo-500/15 border border-indigo-300/40 p-2.5 text-sm sm:text-[15px] leading-relaxed text-indigo-50">
        <b className="text-amber-200">📘 व्याख्या (Step-by-step):</b> {q.e}
      </div>
      {q.model && (
        <button onClick={onModel} className="mt-2 px-3 py-1.5 rounded-lg bg-cyan-400 text-slate-900 font-bold text-sm active:scale-95">
          🧊 3D मॉडल देखें
        </button>
      )}
    </div>
  );
}
