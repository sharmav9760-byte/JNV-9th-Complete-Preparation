import { useEffect, useRef } from "react";

/** Celebratory confetti burst + falling pieces (auto stops) */
export default function Confetti({ intensity = 1 }: { intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#fbbf24", "#f472b6", "#60a5fa", "#34d399", "#c084fc", "#fb7185", "#fde68a"];
    const n = Math.round(140 * intensity);
    const ps = Array.from({ length: n }, (_, i) => {
      const fromBurst = i % 2 === 0;
      return {
        x: fromBurst ? w / 2 : Math.random() * w,
        y: fromBurst ? h * 0.35 : -20 - Math.random() * h * 0.5,
        vx: fromBurst ? (Math.random() - 0.5) * 900 : (Math.random() - 0.5) * 60,
        vy: fromBurst ? -300 - Math.random() * 600 : 80 + Math.random() * 120,
        s: 5 + Math.random() * 7,
        c: colors[i % colors.length],
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 10,
      };
    });
    let raf = 0;
    const start = performance.now();
    let last = start;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.04);
      last = now;
      const el = (now - start) / 1000;
      g.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.vy += 520 * dt;
        p.vx *= 0.995;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.rot);
        g.globalAlpha = Math.max(0, Math.min(1, 1 - (el - 5) / 2));
        g.fillStyle = p.c;
        g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        g.restore();
      }
      if (el < 7) raf = requestAnimationFrame(loop);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [intensity]);

  return <canvas ref={ref} className="fixed inset-0 w-full h-full pointer-events-none z-[60]" />;
}
