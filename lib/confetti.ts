"use client";
/** A short confetti shower, drawn on a temporary full-screen canvas. Skipped when the device asks for reduced motion. */
export function confetti(count = 160) {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999";
  cv.width = window.innerWidth;
  cv.height = window.innerHeight;
  const cx = cv.getContext("2d");
  if (!cx) return;
  document.body.appendChild(cv);
  const colors = ["#e6b440", "#14573a", "#b3123b", "#ffffff", "#3b7ddd", "#8a5cd6"];
  let parts = Array.from({ length: count }, (_, i) => ({
    x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * 0.3,
    vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 3.5,
    r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.3,
    w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, c: colors[i % colors.length],
  }));
  const frame = () => {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => p.y < cv.height + 30);
    for (const p of parts) {
      p.x += p.vx + Math.sin(p.y / 30); p.y += p.vy; p.r += p.vr;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
    }
    if (parts.length) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}
