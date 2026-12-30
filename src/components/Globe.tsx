import { Minus, Plus, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import * as T from "three";
import Cap from "three-conic-polygon-geometry";
import shapes from "../assets/au-states.json";
import places from "../assets/au-postcodes.json";
import earthUrl from "../assets/earth.webp";
import reliefUrl from "../assets/earth-relief.webp";
import waterUrl from "../assets/earth-water.webp";

export interface Spot { postcode: string; state: string; n: number }
export interface StateStat { name: string; orders: number; tip: string }
interface Props { states: StateStat[]; spots: Spot[]; picked: string; onPick(state: string): void; onFail(): void; mobile: boolean }

const R = 100, HOME = { lon: 135, lat: -39, dist: 292 }, FAR = 480, NEAR = 175;
const LABEL: Record<string, [number, number]> = { WA: [122, -25.5], NT: [133.4, -19.5], SA: [135.2, -29.8], QLD: [144.6, -22.8], NSW: [146.2, -32], VIC: [142.6, -36.9], TAS: [146.6, -43.6], ACT: [155.2, -36.6] };
const rad = Math.PI / 180;
const at = (lon: number, lat: number, r: number) => { const p = (90 - lat) * rad, t = (90 - lon) * rad; return new T.Vector3(r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t)); };
const LOW = new T.Color("#16614c"), HIGH = new T.Color("#74f7c8"), PICKED = new T.Color("#ffffff");

/** Nearby postcodes share one bar, so the cities read as towers and not as a blur. */
function towers(spots: Spot[]) {
  const m = new Map<string, { lat: number; lon: number; n: number; state: string }>();
  for (const s of spots) {
    const p = (places as unknown as Record<string, [number, number]>)[s.postcode];
    if (!p) continue;
    const k = `${s.state}:${Math.round(p[0] / 0.8)}:${Math.round(p[1] / 0.9)}`, c = m.get(k) ?? { lat: 0, lon: 0, n: 0, state: s.state };
    c.lat = (c.lat * c.n + p[0] * s.n) / (c.n + s.n); c.lon = (c.lon * c.n + p[1] * s.n) / (c.n + s.n); c.n += s.n; m.set(k, c);
  }
  return [...m.values()];
}

export default function Globe(props: Props) {
  const box = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  const api = useRef<{ sync(): void; zoom(k: number): void; home(): void } | null>(null);
  live.current = props;

  useEffect(() => {
    const el = box.current!;
    let gl: T.WebGLRenderer;
    try { gl = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { live.current.onFail(); return; }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    gl.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.insertBefore(gl.domElement, el.firstChild);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1, 2000), sun = new T.DirectionalLight("#fff4e2", 2.5);
    scene.add(new T.AmbientLight("#cfe2ff", 1.5), sun);

    const load = new T.TextureLoader(), aniso = gl.capabilities.getMaxAnisotropy();
    const tex = (url: string, color = false) => { const t = load.load(url, () => wake()); t.anisotropy = aniso; if (color) t.colorSpace = T.SRGBColorSpace; return t; };
    const earth = new T.Mesh(new T.SphereGeometry(R, 128, 96), new T.MeshPhongMaterial({ map: tex(earthUrl, true), bumpMap: tex(reliefUrl), bumpScale: 5, specularMap: tex(waterUrl), specular: new T.Color("#41617c"), shininess: 16 }));
    earth.rotation.y = -Math.PI / 2;
    scene.add(earth);
    // The thin blue edge of the air, brightest on the sunny side.
    const air = new T.Mesh(new T.SphereGeometry(R * 1.022, 96, 64), new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: "varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.); n = normalize(normalMatrix*normal); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }",
      fragmentShader: "varying vec3 n; varying vec3 v; void main(){ float d = max(dot(n,v),0.); float rim = (1.-smoothstep(.12,.6,d))*smoothstep(0.,.16,d); float lit = .45+.55*smoothstep(-.6,.7,dot(n,normalize(vec3(-.5,.6,.6)))); gl_FragColor = vec4(.5,.76,1., rim*lit*.55); }",
    }));
    scene.add(air);

    const land = Object.entries(shapes as unknown as Record<string, number[][][][]>).map(([name, polys]) => {
      const g = new T.Group(), low = name === "ACT" ? R + 1 : R - 0.5, top = R + (name === "ACT" ? 1.7 : 1.1);
      const cap = new T.MeshPhongMaterial({ shininess: 40, specular: new T.Color("#2b5c4b"), transparent: true, opacity: 0.9 }), side = new T.MeshPhongMaterial({ side: T.DoubleSide }), edge = new T.LineBasicMaterial({ color: "#eafff6", transparent: true, opacity: 0.75 });
      for (const poly of polys) {
        const m = new T.Mesh(new Cap(poly, low, top, false, true, true, 2) as unknown as T.BufferGeometry, [side, cap]);
        m.userData.state = name; g.add(m);
        for (const ring of poly) g.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(ring.map(([x, y]) => at(x, y, top + 0.08))), edge));
      }
      scene.add(g);
      const tag = document.createElement("button");
      tag.type = "button"; tag.className = "g-tag"; tag.onclick = () => live.current.onPick(name); tag.onpointerenter = () => { hover = name; paint(); }; tag.onpointerleave = () => { hover = ""; paint(); };
      tags.current!.appendChild(tag);
      return { name, g, cap, side, edge, tag, pos: at(...LABEL[name], R + 2.4), lift: 1, want: 1 };
    });

    const barGeo = new T.CylinderGeometry(0.62, 0.62, 1, 24).translate(0, 0.5, 0);
    let bars: { mesh: T.Mesh<T.BufferGeometry, T.MeshPhongMaterial>; h: number; state: string }[] = [];
    let hover = "", grow = calm ? 1 : 0, spotsWere: Spot[] | null = null;
    const start = () => (live.current.mobile ? { ...HOME, dist: 236 } : HOME);
    const now = calm ? { ...start() } : { lon: 40, lat: 12, dist: FAR }, goal = { ...start() };
    let intro = calm ? 1 : 0, last = 0, frame = 0, dead = false, w = 1, h = 1;

    const paint = () => {
      const { states, picked, spots } = live.current, most = Math.max(1, ...states.map((s) => s.orders));
      for (const s of land) {
        const st = states.find((x) => x.name === s.name), n = st?.orders ?? 0, on = picked === s.name, hot = hover === s.name;
        const c = LOW.clone().lerp(HIGH, Math.pow(n / most, 0.6)); if (hot && !on) c.lerp(PICKED, 0.25);
        if (!n) c.set("#3c6660"); if (on) c.set("#c9ffe9");
        s.cap.color.copy(c); s.cap.emissive.copy(c).multiplyScalar(0.12); s.side.color.copy(c).multiplyScalar(0.45); s.cap.opacity = picked && !on ? 0.55 : 0.9; s.edge.opacity = on || hot ? 1 : 0.65;
        s.want = on ? 1.02 : hot ? 1.009 : 1;
        s.tag.innerHTML = ""; const b = document.createElement("b"); b.textContent = s.name; s.tag.appendChild(b); if (!live.current.mobile) s.tag.appendChild(document.createTextNode(String(n)));
        s.tag.setAttribute("aria-pressed", String(on)); s.tag.title = st?.tip ?? `${s.name}: no orders`; s.tag.hidden = !n;
      }
      if (spots !== spotsWere) {
        spotsWere = spots;
        for (const b of bars) { scene.remove(b.mesh); b.mesh.material.dispose(); }
        const t = towers(spots), top = Math.max(1, ...t.map((x) => x.n));
        bars = t.map((x) => {
          const mesh = new T.Mesh<T.BufferGeometry, T.MeshPhongMaterial>(barGeo, new T.MeshPhongMaterial({ color: "#ffc15e", specular: new T.Color("#8a6a3a"), shininess: 60, transparent: true }));
          const p = at(x.lon, x.lat, R + 1); mesh.position.copy(p); mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p.clone().normalize());
          scene.add(mesh); return { mesh, h: 1.5 + 17 * Math.pow(x.n / top, 0.6), state: x.state };
        });
      }
      for (const b of bars) b.mesh.material.opacity = picked && b.state !== picked ? 0.25 : 1;
      wake();
    };

    const v = new T.Vector3();
    const draw = (t: number) => {
      frame = 0; if (dead) return;
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
      let busy = false;
      if (intro < 1) { intro = Math.min(1, intro + dt / 2.4); busy = true; }
      const e = intro < 1 ? 1 - Math.pow(1 - dt, 1.2 + intro * 5) : calm ? 1 : 1 - Math.exp(-dt * 6);
      for (const k of ["lon", "lat", "dist"] as const) { const d = goal[k] - now[k]; if (Math.abs(d) > 0.01) { now[k] += d * e; busy = true; } else now[k] = goal[k]; }
      if (intro > 0.45 && grow < 1) { grow = Math.min(1, grow + dt / 0.9); busy = true; }
      const g = 1 - Math.pow(1 - grow, 3);
      for (const s of land) { const d = s.want - s.lift; if (Math.abs(d) > 1e-4) { s.lift += d * (calm ? 1 : 1 - Math.exp(-dt * 10)); busy = true; } else s.lift = s.want; s.g.scale.setScalar(s.lift); }
      for (const b of bars) { const l = land.find((x) => x.name === b.state)?.lift ?? 1; b.mesh.scale.set(1, Math.max(0.001, b.h * g), 1); b.mesh.position.setLength((R + 1) * l); }
      cam.position.copy(at(now.lon, now.lat, now.dist)); cam.lookAt(0, 0, 0);
      sun.position.copy(cam.position).applyAxisAngle(new T.Vector3(0, 1, 0), -0.75).add(new T.Vector3(0, now.dist * 0.75, 0));
      gl.render(scene, cam);
      const eye = cam.position.clone().normalize();
      for (const s of land) {
        const seen = s.pos.clone().normalize().dot(eye) > 0.55 && intro > 0.6;
        v.copy(s.pos).multiplyScalar(s.lift).project(cam);
        s.tag.style.transform = `translate(-50%,-50%) translate(${((v.x + 1) / 2) * w}px,${((1 - v.y) / 2) * h}px)`; s.tag.style.opacity = seen ? "1" : "0"; s.tag.style.pointerEvents = seen ? "" : "none";
      }
      if (busy) wake(); else last = 0;
    };
    function wake() { if (!frame && !dead) frame = requestAnimationFrame(draw); }

    const size = () => {
      w = el.clientWidth || 1; h = el.clientHeight || 1; gl.setSize(w, h); cam.aspect = w / h; cam.fov = w < h * 1.15 ? 44 : 36;
      // Leave room for the panels on both sides of the globe.
      const l = parseFloat(getComputedStyle(el).getPropertyValue("--left")) || 0, r = parseFloat(getComputedStyle(el).getPropertyValue("--right")) || 0;
      if (l || r) cam.setViewOffset(w, h, (r - l) / 2, h * -0.05, w, h); else cam.setViewOffset(w, h, 0, h * -0.06, w, h);
      cam.updateProjectionMatrix(); wake();
    };
    const ro = new ResizeObserver(size); ro.observe(el);

    const ray = new T.Raycaster(), hit = (e: PointerEvent) => {
      const b = gl.domElement.getBoundingClientRect();
      ray.setFromCamera(new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam);
      return (ray.intersectObjects([earth, ...land.map((s) => s.g)], true).find((x) => !(x.object instanceof T.LineLoop))?.object.userData.state as string) ?? "";
    };
    const c = gl.domElement, down = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0;
    c.onpointerdown = (e) => { down.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (down.size === 1) moved = 0; pinch = 0; c.setPointerCapture(e.pointerId); };
    c.onpointermove = (e) => {
      const p = down.get(e.pointerId);
      if (!p) { if (e.pointerType === "mouse") { const s = hit(e); c.style.cursor = s ? "pointer" : "grab"; if (s !== hover) { hover = s; paint(); } } return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (down.size === 2) { const [a, b] = [...down.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) { intro = 1; goal.dist = T.MathUtils.clamp(R + ((goal.dist - R) * pinch) / d, NEAR, FAR); } pinch = d; wake(); return; }
      if (moved > 4) { intro = 1; const k = ((goal.dist - R) / h) * 0.42; goal.lon -= dx * k; goal.lat = T.MathUtils.clamp(goal.lat + dy * k, -75, 75); c.style.cursor = "grabbing"; wake(); }
    };
    const up = (e: PointerEvent) => { const tap = down.delete(e.pointerId) && moved <= 6 && e.type === "pointerup"; c.style.cursor = "grab"; if (tap) { const s = hit(e); if (s && live.current.states.some((x) => x.name === s && x.orders)) live.current.onPick(s); } };
    c.onpointerup = up; c.onpointercancel = up; c.onpointerleave = () => { if (hover) { hover = ""; paint(); } };
    // The wheel zooms until it reaches the end, then scrolls the page as usual. A trackpad pinch arrives as ctrl + wheel.
    const wheel = (e: WheelEvent) => {
      const dy = e.deltaY * (e.deltaMode === 1 ? 32 : 1), to = T.MathUtils.clamp(R + (goal.dist - R) * Math.exp(T.MathUtils.clamp(dy, -120, 120) * (e.ctrlKey ? 0.012 : 0.0022)), NEAR, FAR);
      if (Math.abs(to - goal.dist) < 0.5 && !e.ctrlKey) return;
      e.preventDefault(); intro = 1; goal.dist = to; wake();
    };
    c.addEventListener("wheel", wheel, { passive: false });
    // One finger may still scroll the page; two fingers belong to the globe.
    const two = (e: TouchEvent) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); };
    c.addEventListener("touchstart", two, { passive: false }); c.addEventListener("touchmove", two, { passive: false });
    const lost = (e: Event) => { e.preventDefault(); live.current.onFail(); };
    c.addEventListener("webglcontextlost", lost);

    let was = "";
    api.current = {
      sync() {
        const { picked } = live.current;
        if (picked !== was) { was = picked; const l = LABEL[picked]; Object.assign(goal, l ? { lon: Math.min(l[0], 149), lat: l[1] - 5, dist: live.current.mobile ? 205 : 228 } : start()); }
        paint();
      },
      zoom(k) { intro = 1; goal.dist = T.MathUtils.clamp(R + (goal.dist - R) * k, NEAR, FAR); wake(); },
      home() { intro = 1; const turn = Math.round((goal.lon - HOME.lon) / 360) * 360; now.lon -= turn; Object.assign(goal, start()); wake(); },
    };
    size(); api.current.sync();
    return () => {
      dead = true; cancelAnimationFrame(frame); ro.disconnect(); api.current = null; tags.current?.replaceChildren(); c.removeEventListener("webglcontextlost", lost);
      scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); for (const x of [m.material ?? []].flat()) { for (const k of ["map", "bumpMap", "specularMap"]) (x as unknown as Record<string, T.Texture | undefined>)[k]?.dispose(); x.dispose(); } });
      gl.dispose(); c.remove();
    };
  }, []);
  useEffect(() => api.current?.sync(), [props.states, props.spots, props.picked]);

  const tags = useRef<HTMLDivElement>(null);
  return (
    <div className="globe" ref={box}>
      <div ref={tags} className="g-tags" />
      <div className="g-tools"><button aria-label="Zoom in" title="Zoom in" onClick={() => api.current?.zoom(0.78)}><Plus size={17} /></button><button aria-label="Zoom out" title="Zoom out" onClick={() => api.current?.zoom(1.28)}><Minus size={17} /></button><button aria-label="Back to Australia" title="Back to Australia" onClick={() => api.current?.home()}><RotateCcw size={15} /></button></div>
    </div>
  );
}
