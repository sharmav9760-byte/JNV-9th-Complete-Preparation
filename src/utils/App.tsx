import { useCallback, useEffect, useRef, useState } from "react";
import Welcome from "./components/Welcome";
import TestScreen from "./components/TestScreen";
import ResultScreen from "./components/ResultScreen";
import Lab from "./components/Lab";
import { SoundToggle } from "./components/shared";
import { EXAM_SECONDS, TOTAL_Q } from "./data";
import { Result, Session, clearResult, clearSession, lastName, loadResult, loadSession, newSession, saveResult, saveSession } from "./lib/session";
import { isMuted, setMuted as persistMuted, sfx, unlock } from "./lib/sfx";

type Screen = "welcome" | "test" | "result" | "lab";

export default function App() {
  const [session, setSession] = useState<Session | null>(() => loadSession());
  const [result, setResult] = useState<Result | null>(() => (loadSession() ? null : loadResult()));
  const [screen, setScreen] = useState<Screen>(() => (loadSession() ? "test" : loadResult() ? "result" : "welcome"));
  const [fresh, setFresh] = useState(false);
  const [muted, setMutedState] = useState(isMuted());
  const [modal, setModal] = useState<null | "submit" | "restart">(null);
  const [toast, setToast] = useState<string | null>(() => {
    const s = loadSession();
    return s ? `🔄 वापसी पर स्वागत है, ${s.name}! आप प्रश्न ${s.cur + 1} से जारी रख रहे हैं — शेष समय सुरक्षित है।` : null;
  });
  const [labFrom, setLabFrom] = useState<Screen>("welcome");

  const sessionRef = useRef(session);
  sessionRef.current = session;
  const endAt = useRef<number>(0);
  const finished = useRef(false);

  const showToast = useCallback((m: string) => {
    setToast(m);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------- persistence ---------- */
  useEffect(() => {
    if (session && screen === "test") saveSession(session);
  }, [session, screen]);

  const update = useCallback((fn: (s: Session) => Session) => {
    setSession((s) => (s ? fn(s) : s));
  }, []);

  /* ---------- submit ---------- */
  const finish = useCallback((auto: boolean) => {
    const s = sessionRef.current;
    if (!s || finished.current) return;
    finished.current = true;
    const taken = Math.min(EXAM_SECONDS, Math.max(0, EXAM_SECONDS - s.remaining));
    const r: Result = { name: s.name, answers: s.answers, marked: s.marked, timeTaken: taken, auto, at: Date.now() };
    saveResult(r);
    clearSession();
    setResult(r);
    setSession(null);
    setModal(null);
    setFresh(true);
    setScreen("result");
    sfx.submit();
    window.scrollTo({ top: 0 });
  }, []);

  /* ---------- timer (wall-clock based, survives throttled tabs) ---------- */
  const running = screen === "test" && !!session;
  useEffect(() => {
    if (!running) return;
    finished.current = false;
    endAt.current = Date.now() + (sessionRef.current?.remaining ?? EXAM_SECONDS) * 1000;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setSession((s) => (s && s.remaining !== rem ? { ...s, remaining: rem } : s));
      if (rem <= 0) finish(true);
    }, 400);
    return () => clearInterval(id);
  }, [running, finish]);

  /* ---------- accidental back / refresh protection ---------- */
  useEffect(() => {
    if (screen !== "test") return;
    history.pushState({ jnv: 1 }, "", location.href);
    const pop = () => {
      history.pushState({ jnv: 1 }, "", location.href);
      showToast("🔒 टेस्ट के दौरान 'बैक' बंद है — आपका सत्र सुरक्षित है। समाप्त करने के लिए 'जमा करें' दबाएँ।");
      sfx.warn();
    };
    const bu = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("popstate", pop);
    window.addEventListener("beforeunload", bu);
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("beforeunload", bu);
    };
  }, [screen, showToast]);

  /* ---------- actions ---------- */
  const toggleSound = () => {
    const m = !muted;
    persistMuted(m);
    setMutedState(m);
    if (!m) unlock().then(() => sfx.on());
  };

  const start = (name: string) => {
    clearResult();
    const s = newSession(name);
    setResult(null);
    setSession(s);
    saveSession(s);
    setFresh(false);
    setScreen("test");
    window.scrollTo({ top: 0 });
    setToast(`🚀 शुभकामनाएँ, ${name}! आपका 150 मिनट का टेस्ट शुरू हो गया है।`);
  };

  const restart = () => {
    clearSession();
    clearResult();
    finished.current = false;
    setSession(null);
    setResult(null);
    setModal(null);
    setScreen("welcome");
    window.scrollTo({ top: 0 });
  };

  const openLab = (from: Screen) => {
    sfx.click();
    setLabFrom(from);
    setScreen("lab");
    window.scrollTo({ top: 0 });
  };

  /* ---------- render ---------- */
  if (screen === "lab") {
    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#12206e_0%,#0b1033_55%,#050718_100%)] pb-12">
        <div className="sticky top-0 z-30 bg-[#0a0f33]/95 backdrop-blur border-b border-white/15">
          <div className="max-w-4xl mx-auto px-3 py-2 flex items-center justify-between gap-2">
            <button
              onClick={() => {
                sfx.click();
                setScreen(labFrom === "result" && !result ? "welcome" : labFrom);
              }}
              className="px-3 py-1.5 rounded-xl bg-amber-400 text-slate-900 font-black text-sm active:scale-95"
            >
              ← वापस
            </button>
            <div className="font-extrabold text-cyan-200 text-sm sm:text-lg">🧊 इंटरैक्टिव 3D कॉन्सेप्ट लैब</div>
            <SoundToggle muted={muted} onToggle={toggleSound} />
          </div>
        </div>
        <div className="max-w-4xl mx-auto px-3 pt-4">
          <Lab />
        </div>
      </div>
    );
  }

  if (screen === "test" && session) {
    const attempted = session.answers.filter((a) => a >= 0).length;
    const markedN = session.marked.filter(Boolean).length;
    return (
      <>
        <TestScreen
          session={session}
          update={update}
          muted={muted}
          onToggleSound={toggleSound}
          onSubmit={() => {
            sfx.click();
            setModal("submit");
          }}
          onRestart={() => {
            sfx.click();
            setModal("restart");
          }}
          toast={toast}
        />
        {modal === "submit" && (
          <Modal>
            <div className="text-2xl font-black text-amber-200 mb-2">📤 टेस्ट जमा करें?</div>
            <div className="grid grid-cols-3 gap-2 text-center my-3">
              <Box c="text-emerald-300" l="हल किए" v={attempted} />
              <Box c="text-rose-300" l="छोड़े गए" v={TOTAL_Q - attempted} />
              <Box c="text-violet-300" l="पुनर्विचार" v={markedN} />
            </div>
            {TOTAL_Q - attempted > 0 && <p className="text-sm text-orange-200 mb-2">⚠️ {TOTAL_Q - attempted} प्रश्न अभी बाकी हैं। नकारात्मक अंकन नहीं है — अनुमान लगाकर भी उत्तर दें!</p>}
            <p className="text-sm text-slate-200 mb-4">जमा करने के बाद उत्तर बदले नहीं जा सकेंगे। आपका शेष समय: <b>{Math.floor(session.remaining / 60)} मिनट</b></p>
            <div className="flex gap-2">
              <button onClick={() => setModal(null)} className="flex-1 py-3 rounded-xl bg-slate-700 text-white font-bold active:scale-95">
                ↩ वापस जाएँ
              </button>
              <button onClick={() => finish(false)} className="flex-1 py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-green-500 text-slate-900 font-black active:scale-95">
                ✅ हाँ, जमा करें
              </button>
            </div>
          </Modal>
        )}
        {modal === "restart" && (
          <Modal>
            <div className="text-2xl font-black text-rose-300 mb-2">🔄 टेस्ट पुनः आरंभ करें?</div>
            <p className="text-sm text-slate-200 mb-4">आपके सभी उत्तर, पुनर्विचार चिह्न और टाइमर मिट जाएँगे, और आप वेलकम स्क्रीन पर लौट जाएँगे। क्या आप निश्चित हैं?</p>
            <div className="flex gap-2">
              <button onClick={() => setModal(null)} className="flex-1 py-3 rounded-xl bg-slate-700 text-white font-bold active:scale-95">
                ✋ नहीं, जारी रखें
              </button>
              <button onClick={restart} className="flex-1 py-3 rounded-xl bg-rose-500 text-white font-black active:scale-95">
                हाँ, पुनः आरंभ
              </button>
            </div>
          </Modal>
        )}
      </>
    );
  }

  if (screen === "result" && result) {
    return <ResultScreen result={result} fresh={fresh} muted={muted} onToggleSound={toggleSound} onRestart={restart} onLab={() => openLab("result")} />;
  }

  return <Welcome muted={muted} onToggleSound={toggleSound} onStart={start} onLab={() => openLab("welcome")} defaultName={lastName()} />;
}

function Modal({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#0d1445] border border-white/25 p-5 shadow-2xl anim-pop">{children}</div>
    </div>
  );
}

function Box({ c, l, v }: { c: string; l: string; v: number }) {
  return (
    <div className="rounded-xl bg-white/8 border border-white/15 p-2 bg-white/5">
      <div className={`text-2xl font-black ${c}`}>{v}</div>
      <div className="text-xs text-slate-300">{l}</div>
    </div>
  );
}
