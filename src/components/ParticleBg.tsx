import { useEffect, useRef } from "react";

/** Glowing drifting particles that gently react to the pointer */
export default function ParticleBg({ count = 70 }: { count?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    let w = 0;
    let h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const colors = ["#ffd36e", "#7dd3fc", "#c4b5fd", "#86efac", "#fda4af"];
    const ps = Array.from({ length: count }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1 + Math.random() * 3,
      vx: (Math.random() - 0.5) * 0.02,
      vy: -0.01 - Math.random() * 0.04,
      c: colors[Math.floor(Math.random() * colors.length)],
      ph: Math.random() * 6.28,
    }));
    const mouse = { x: -1, y: -1 };
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    };
    resize();
    window.addEventListener("resize", resize);
    const mv = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    window.addEventListener("pointermove", mv);
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.x += p.vx * dt * 6;
        p.y += p.vy * dt * 6;
        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;
        let px = p.x * w;
        let py = p.y * h;
        const dx = px - mouse.x;
        const dy = py - mouse.y;
        const d = Math.hypot(dx, dy);
        if (d < 120) {
          px += (dx / d) * (120 - d) * 0.35;
          py += (dy / d) * (120 - d) * 0.35;
        }
        const tw = 0.5 + 0.5 * Math.sin(now / 600 + p.ph);
        const gr = g.createRadialGradient(px, py, 0, px, py, p.r * 5);
        gr.addColorStop(0, p.c);
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.globalAlpha = 0.25 + 0.55 * tw;
        g.fillStyle = gr;
        g.beginPath();
        g.arc(px, py, p.r * 5, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", mv);
    };
  }, [count]);

  return <canvas ref={ref} className="absolute inset-0 w-full h-full pointer-events-none" />;
}
