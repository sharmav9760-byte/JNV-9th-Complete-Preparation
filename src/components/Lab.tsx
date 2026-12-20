import { useCallback, useEffect, useRef, useState } from "react";
import { SceneId, SolidId } from "../data/types";
import { Hot, SCENES, SOLID_INFO, SceneOut, View, hitTest, renderScene } from "../lib/scenes";
import { sfx } from "../lib/sfx";

interface Props {
  initialScene?: SceneId;
  initialSolid?: SolidId;
  /** compact = used inside the test modal (only the requested scene) */
  compact?: boolean;
}

const STARS = Array.from({ length: 70 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return { x: a - Math.floor(a), y: b - Math.floor(b), r: 0.4 + ((i * 37) % 10) / 12 };
});

export default function Lab({ initialScene = "solar", initialSolid = "cube", compact = false }: Props) {
  const [sceneId, setSceneId] = useState<SceneId>(initialScene);
  const [solid, setSolid] = useState<SolidId>(initialSolid);
  const [labels, setLabels] = useState(true);
  const [auto, setAuto] = useState(true);
  const [sel, setSel] = useState<string | null>(null);
  const [hots, setHots] = useState<Hot[]>([]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const def = SCENES.find((s) => s.id === sceneId)!;

  const view = useRef<View>({ ...def.view });
  const state = useRef({ sceneId, solid, labels, auto, sel, time: 0 });
  const outRef = useRef<SceneOut>({ cmds: [], hots: [] });
  const size = useRef({ w: 300, h: 300, dpr: 1 });

  state.current.sceneId = sceneId;
  state.current.solid = solid;
  state.current.labels = labels;
  state.current.auto = auto;
  state.current.sel = sel;

  // reset the view when scene changes
  useEffect(() => {
    view.current = { ...SCENES.find((s) => s.id === sceneId)!.view };
    setSel(null);
    const o = SCENES.find((s) => s.id === sceneId)!.build(0, solid);
    setHots(o.hots);
  }, [sceneId, solid]);

  // render loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const st = state.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const g = canvas.getContext("2d");
        if (g) {
          const { w, h, dpr } = size.current;
          if (st.auto) {
            st.time += dt;
            if (!dragging.current) view.current.yaw += dt * (st.sceneId === "solar" ? 0.06 : 0.35);
          }
          const sd = SCENES.find((s) => s.id === st.sceneId)!;
          const out = sd.build(st.time, st.solid);
          outRef.current = out;
          g.setTransform(dpr, 0, 0, dpr, 0, 0);
          g.clearRect(0, 0, w, h);
          g.fillStyle = "#fff";
          for (const s of STARS) {
            g.globalAlpha = 0.25 + s.r * 0.25;
            g.beginPath();
            g.arc(((s.x * w + view.current.yaw * 18) % w + w) % w, s.y * h, s.r, 0, Math.PI * 2);
            g.fill();
          }
          g.globalAlpha = 1;
          renderScene(g, w, h, out, view.current, sd.extent, { labels: st.labels, sel: st.sel, time: now / 1000 });
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // resize
  useEffect(() => {
    const el = wrapRef.current;
    const canvas = canvasRef.current;
    if (!el || !canvas) return;
    const fit = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = el.clientWidth;
      const h = el.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      size.current = { w, h, dpr };
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // pointer interaction
  const dragging = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const pinch = useRef(0);

  const onDown = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    dragging.current = true;
    if (pointers.current.size === 1) moved.current = 0;
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y);
      moved.current = 99;
    }
  };
  const onMove = (e: React.PointerEvent) => {
    const p = pointers.current.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      moved.current += Math.abs(dx) + Math.abs(dy);
      view.current.yaw += dx * 0.008;
      view.current.pitch = Math.max(-1.4, Math.min(1.4, view.current.pitch + dy * 0.008));
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch.current > 0) zoomBy(d / pinch.current);
      pinch.current = d;
    }
  };
  const onUp = (e: React.PointerEvent) => {
    const wasOne = pointers.current.size === 1;
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) dragging.current = false;
    if (wasOne && moved.current < 7) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const { w, h } = size.current;
      const hit = hitTest(outRef.current.hots, e.clientX - rect.left, e.clientY - rect.top, w, h, def.extent, view.current);
      setSel(hit ? hit.id : null);
      if (hit) sfx.click();
    }
  };

  const zoomBy = useCallback((f: number) => {
    view.current.zoom = Math.max(0.5, Math.min(3.2, view.current.zoom * f));
  }, []);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.1 : 0.9);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy]);

  const selHot = hots.find((h) => h.id === sel);
  const info = SOLID_INFO[solid];

  return (
    <div className="w-full">
      {!compact && (
        <div className="flex flex-wrap gap-2 mb-3">
          {SCENES.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                sfx.click();
                setSceneId(s.id);
              }}
              className={`px-3 py-2 rounded-xl text-sm font-bold transition border ${
                sceneId === s.id ? "bg-amber-400 text-slate-900 border-amber-300 shadow-lg" : "glass text-slate-200 hover:bg-white/15"
              }`}
            >
              {s.icon} {s.title}
            </button>
          ))}
        </div>
      )}

      {sceneId === "solids" && (
        <div className="flex flex-wrap gap-2 mb-3">
          {(Object.keys(SOLID_INFO) as SolidId[]).map((k) => (
            <button
              key={k}
              onClick={() => {
                sfx.click();
                setSolid(k);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                solid === k ? "bg-sky-400 text-slate-900 border-sky-200" : "glass text-slate-200 hover:bg-white/15"
              }`}
            >
              {SOLID_INFO[k].icon} {SOLID_INFO[k].name}
            </button>
          ))}
        </div>
      )}

      <p className="text-xs sm:text-sm text-sky-200/90 mb-2">{def.blurb}</p>

      <div
        ref={wrapRef}
        className={`relative w-full overflow-hidden rounded-2xl border border-white/15 select-none ${compact ? "h-[300px] sm:h-[360px]" : "h-[360px] sm:h-[500px]"}`}
        style={{ background: "radial-gradient(ellipse at center, #14206b 0%, #080d33 60%, #04061c 100%)", touchAction: "none", cursor: "grab" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        <div className="absolute top-2 right-2 flex flex-col gap-1.5" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <CtlBtn title="ज़ूम इन" onClick={() => zoomBy(1.2)}>＋</CtlBtn>
          <CtlBtn title="ज़ूम आउट" onClick={() => zoomBy(0.83)}>－</CtlBtn>
          <CtlBtn title="रीसेट" onClick={() => (view.current = { ...def.view })}>↺</CtlBtn>
        </div>
        <div className="absolute bottom-2 left-2 flex gap-1.5" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <button
            onClick={() => setLabels((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${labels ? "bg-emerald-400 text-slate-900 border-emerald-200" : "bg-slate-800/80 text-slate-200 border-white/20"}`}
          >
            🏷️ लेबल {labels ? "चालू" : "बंद"}
          </button>
          <button
            onClick={() => setAuto((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${auto ? "bg-indigo-400 text-slate-900 border-indigo-200" : "bg-slate-800/80 text-slate-200 border-white/20"}`}
          >
            {auto ? "⏸ रोकें" : "▶ घुमाएँ"}
          </button>
        </div>
        <div className="absolute bottom-2 right-2 text-[10px] sm:text-xs text-white/60 pointer-events-none">खींचें = घुमाएँ · पिंच/स्क्रॉल = ज़ूम · टैप = जानकारी</div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {hots
          .filter((h) => !h.id.startsWith("v"))
          .map((h) => (
            <button
              key={h.id}
              onClick={() => {
                sfx.click();
                setSel(h.id === sel ? null : h.id);
              }}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${sel === h.id ? "text-slate-900" : "text-slate-100 glass hover:bg-white/15"}`}
              style={sel === h.id ? { background: h.color, borderColor: h.color } : { borderColor: h.color + "88" }}
            >
              {h.short ?? h.name}
            </button>
          ))}
      </div>

      <div className="mt-3 rounded-2xl glass p-3 sm:p-4 min-h-[84px] anim-pop" key={sel ?? "none"}>
        {selHot ? (
          <>
            <div className="font-extrabold text-base sm:text-lg" style={{ color: selHot.color }}>
              🔎 {selHot.name}
            </div>
            <p className="text-sm sm:text-base text-slate-100 mt-1 leading-relaxed">{selHot.note}</p>
          </>
        ) : (
          <p className="text-sm text-slate-300">👆 किसी ग्रह / परत / भाग पर टैप करें – यहाँ उसकी जानकारी (नोट्स) दिखेगी।</p>
        )}
      </div>

      {sceneId === "solids" && (
        <div className="mt-3 rounded-2xl p-3 sm:p-4 border border-sky-400/30 bg-sky-500/10">
          <div className="font-extrabold text-sky-200 mb-2">
            {info.icon} {info.name} – सूत्र कार्ड
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-sm">
            <Formula label="आयतन" v={info.vol} />
            <Formula label="वक्र/पार्श्व पृष्ठ" v={info.csa} />
            <Formula label="संपूर्ण पृष्ठ" v={info.tsa} />
            <Formula label="विशेष" v={info.extra} small />
          </div>
          <div className="text-xs text-sky-100/80 mt-2">{info.counts}</div>
        </div>
      )}
    </div>
  );
}

function CtlBtn({ children, onClick, title }: { children: React.ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className="w-9 h-9 rounded-xl bg-slate-900/70 border border-white/25 text-white text-lg font-bold hover:bg-slate-700 active:scale-95 transition"
    >
      {children}
    </button>
  );
}

function Formula({ label, v, small }: { label: string; v: string; small?: boolean }) {
  return (
    <div className="rounded-xl bg-slate-900/50 border border-white/10 p-2">
      <div className="text-[11px] text-slate-300">{label}</div>
      <div className={`font-bold text-amber-200 ${small ? "text-xs" : "text-base"}`}>{v}</div>
    </div>
  );
}
