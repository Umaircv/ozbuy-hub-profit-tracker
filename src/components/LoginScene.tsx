import { useEffect, useRef } from "react";

/** The moving chart behind the sign-in card. It is only a drawing: no real numbers are shown before sign-in. */
export function LoginScene({ up }: { up: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rise = useRef(up);
  rise.current = up;
  useEffect(() => {
    const el = ref.current!, c = el.getContext("2d");
    if (!c) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, id = 0, pointer: number | null = null, at = 0.3, lift = 0;
    const start = performance.now();
    const draw = (now: number) => {
      const t = still ? 6 : (now - start) / 1000, grow = still ? 1 : 1 - (1 - Math.min(1, t / 1.6)) ** 3;
      at += ((pointer ?? 0.3 + 0.22 * Math.sin(t * 0.28)) - at) * (still ? 1 : 0.07);
      lift += ((rise.current ? 1 : 0) - lift) * 0.09;
      const y = (x: number) => h * (0.84 - 0.48 * x ** 2.3 + 0.032 * Math.sin(x * 9 + t * 0.55) + 0.02 * Math.sin(x * 17 - t * 0.4) - 0.045 * Math.exp(-(((x - at) / 0.09) ** 2)) - lift * 0.45 * (0.25 + x));
      c.clearRect(0, 0, w, h);
      const n = Math.max(12, Math.round(w / 34)), gap = w / n;
      for (let i = 0; i < n; i++) { // one slim bar per step, under the line
        const x = (i + 0.5) / n, top = y(x) + h * 0.05, near = Math.exp(-(((x - at) / 0.05) ** 2)), k = still ? 1 : 1 - (1 - Math.min(1, Math.max(0, (t - x * 0.8) / 0.9))) ** 3;
        c.fillStyle = `rgba(125,238,195,${0.075 + 0.3 * near})`;
        c.beginPath(); c.roundRect(i * gap + gap * 0.29, h - (h - top) * k, gap * 0.42, (h - top) * k + 20, 6); c.fill();
      }
      c.save(); c.beginPath(); c.rect(0, 0, w * grow, h); c.clip();
      c.beginPath(); for (let x = 0; x <= w + 6; x += 6) c.lineTo(x, y(x / w));
      c.strokeStyle = "#7deec3"; c.lineWidth = 3; c.lineJoin = "round"; c.stroke();
      c.lineTo(w, h); c.lineTo(0, h); c.closePath();
      const g = c.createLinearGradient(0, h * 0.3, 0, h); g.addColorStop(0, "rgba(95,224,176,.26)"); g.addColorStop(1, "rgba(95,224,176,0)"); c.fillStyle = g; c.fill();
      c.restore();
      if (grow > at) { const x = at * w, v = y(at); c.beginPath(); c.arc(x, v, 8, 0, 7); c.fillStyle = "#fff"; c.fill(); c.beginPath(); c.arc(x, v, 4.5, 0, 7); c.fillStyle = "#0e7a5b"; c.fill(); }
    };
    const loop = (now: number) => { draw(now); id = requestAnimationFrame(loop); };
    const ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio); w = el.clientWidth; h = el.clientHeight; el.width = w * d; el.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); draw(performance.now()); });
    ro.observe(el);
    const move = (e: PointerEvent) => { if (e.pointerType === "mouse") pointer = Math.min(1, e.clientX / Math.max(1, w)); }, leave = () => { pointer = null; };
    if (!still) { addEventListener("pointermove", move); document.addEventListener("pointerleave", leave); id = requestAnimationFrame(loop); }
    return () => { cancelAnimationFrame(id); ro.disconnect(); removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); };
  }, []);
  return <canvas className="l-scene" ref={ref} aria-hidden />;
}
