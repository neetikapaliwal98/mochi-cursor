import { FX, POSES } from './sprites-data';

export type MochiState = 'idle' | 'run' | 'sleep' | 'pet' | 'sit';

export interface MochiOptions {
  /** Size multiplier. Mochi is about 37 x size pixels tall. Default 3. */
  size?: number;
  /** Walking speed multiplier. Default 1. */
  speed?: number;
  /** Milliseconds of nothing (no mouse, click or key) before Mochi falls asleep. Default 6000. */
  sleepAfter?: number;
  /** Walk over and sit on your text field while you type. Default true. */
  sitOnTyping?: boolean;
  /** Colour of her little hoodie (any hex colour). Default "#c9b6ff" (lavender). */
  hoodieColor?: string;
  /** CSS z-index of the overlay. Default 2147483000. */
  zIndex?: number;
  /** Listen to the page's mouse, touch and keyboard. Turn off to feed her yourself with move(), click() and type(). Default true. */
  listen?: boolean;
}

export interface MochiInstance {
  /** Remove Mochi and every listener for good. */
  destroy(): void;
  /** Change any option while she is running. */
  update(options: MochiOptions): void;
  /** Tell her where the pointer is (only needed when listen is false). */
  move(x: number, y: number): void;
  /** A click at x, y. On her: hearts. Anywhere else: she runs over. */
  click(x: number, y: number): void;
  /** A key was pressed (she sits on your typing). */
  type(): void;
  /** What Mochi is doing right now. */
  readonly state: MochiState;
}

const DEFAULTS: Required<MochiOptions> = {
  size: 3,
  speed: 1,
  sleepAfter: 6000,
  sitOnTyping: true,
  hoodieColor: '#c9b6ff',
  zIndex: 2147483000,
  listen: true,
};

const NOT_TEXT = /^(checkbox|radio|button|submit|range|color|file|image|reset)$/;
const isField = (e: Element | null): e is HTMLElement =>
  !!e &&
  (e.tagName === 'TEXTAREA' ||
    (e.tagName === 'INPUT' && !NOT_TEXT.test((e as HTMLInputElement).type)) ||
    (e as HTMLElement).isContentEditable);

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

// hex -> [hue 0..360, saturation 0..1, value 0..1]
const hsv = (r: number, g: number, b: number) => {
  const mx = Math.max(r, g, b);
  const d = mx - Math.min(r, g, b);
  const h = d === 0 ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx / 255];
};
const fromHsv = (h: number, s: number, v: number) => {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255;
  };
  return [f(5), f(3), f(1)];
};
const parseHex = (c: string) => {
  let h = String(c).replace('#', '');
  if (h.length === 3) h = h.replace(/./g, '$&$&');
  const n = parseInt(h, 16);
  return isNaN(n) ? null : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

// The hoodie in the artwork is lavender (hue ~279). To change its colour we
// shift only the purple pixels, so fur, eyes and the laptop keep their colours.
const HOODIE_HUE = 279;
function recolor(src: string, hex: string, done: (url: string) => void) {
  const rgb = parseHex(hex);
  if (!rgb) return;
  const [th, ts, tv] = hsv(rgb[0], rgb[1], rgb[2]);
  const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height);
    const p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      const [h, s, v] = hsv(p[i], p[i + 1], p[i + 2]);
      if (h < 252 || h > 306 || s < 0.08) continue;
      const o = fromHsv((h - HOODIE_HUE + th + 360) % 360, clamp(s * (ts / 0.29), 0, 1), clamp(v * (0.35 + 0.65 * tv), 0, 1));
      p[i] = o[0];
      p[i + 1] = o[1];
      p[i + 2] = o[2];
    }
    g.putImageData(d, 0, 0);
    done(c.toDataURL());
  };
  img.src = src;
}

export function mochi(options: MochiOptions = {}): MochiInstance {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { destroy() {}, update() {}, move() {}, click() {}, type() {}, state: 'idle' };
  }

  const o: Required<MochiOptions> = { ...DEFAULTS, ...options };
  const mql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  let reduced = !!mql && mql.matches;
  const onMql = () => (reduced = !!mql && mql.matches);
  mql && mql.addEventListener && mql.addEventListener('change', onMql);

  // ---- DOM: one fixed overlay that never takes a click ----
  const root = document.createElement('div');
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('data-mochi-cursor', '');
  const box = document.createElement('div'); // moves around the screen
  const rig = document.createElement('div'); // squashes, hops and flips
  box.appendChild(rig);
  root.appendChild(box);
  document.body.appendChild(root);

  const imgs: Record<string, HTMLImageElement> = {};
  Object.keys(POSES).forEach((name) => {
    const im = document.createElement('img');
    im.src = POSES[name].src;
    im.alt = '';
    im.draggable = false;
    imgs[name] = im;
    rig.appendChild(im);
  });

  let S = o.size;
  const K = () => (S * 37) / 210; // screen px per artwork px
  const layout = () => {
    S = Math.max(0.5, o.size);
    root.style.cssText = `position:fixed;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:${o.zIndex}`;
    box.style.cssText = `position:absolute;left:0;top:0;width:${42 * S}px;height:${42 * S}px;will-change:transform`;
    rig.style.cssText = 'position:absolute;inset:0;transform-origin:50% 100%;will-change:transform';
    Object.keys(imgs).forEach((n) => {
      const p = POSES[n];
      const w = p.w * K();
      imgs[n].style.cssText = `position:absolute;bottom:0;left:${(42 * S - w) / 2}px;width:${w}px;height:${p.h * K()}px;display:block;max-width:none;user-select:none;-webkit-user-drag:none;visibility:${n === shown ? 'visible' : 'hidden'}`;
    });
  };
  let shown = 'curious';
  layout();

  const paint = () => {
    if (o.hoodieColor.toLowerCase() === DEFAULTS.hoodieColor) {
      Object.keys(imgs).forEach((n) => (imgs[n].src = POSES[n].src));
    } else {
      Object.keys(imgs).forEach((n) => recolor(POSES[n].src, o.hoodieColor, (url) => (imgs[n].src = url)));
    }
  };
  if (o.hoodieColor.toLowerCase() !== DEFAULTS.hoodieColor) paint();

  // ---- state ----
  // Calm on purpose: she only reacts to four things.
  //   nothing for a while -> sleeps        click on her -> hearts
  //   click anywhere else -> runs there    typing       -> sits on your code
  let now = performance.now();
  let last = now;
  let x = innerWidth / 2;
  let y = innerHeight - 22 * S;
  let face = 1;
  let fs = 1; // smoothed facing, so she visibly turns around
  let st: MochiState = 'idle';
  let lastAct = now;
  let petT = 0;
  let petUntil = 0;
  let sleepT = 0;
  let clock = 0;
  let typeUntil = 0;
  let bounceUntil = 0;
  let popAt = 0;
  let goal: { x: number; y: number } | null = null;
  let raf = 0;
  let tf = '';
  let rf = '';

  // floating hearts and "z z" (cut from the same artwork)
  const puff = (name: string, widthS: number, px: number, py: number, dx: number, dy: number, ms: number) => {
    const f = FX[name];
    const w = widthS * S;
    const i = document.createElement('img');
    i.src = f.src;
    i.alt = '';
    i.style.cssText = `position:absolute;left:${px - w / 2}px;top:${py}px;width:${w}px;height:${(w * f.h) / f.w}px;opacity:0;max-width:none`;
    root.appendChild(i);
    if (i.animate) {
      const a = i.animate(
        reduced
          ? [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }]
          : [
              { opacity: 0, transform: 'translate(0,0) scale(.5)' },
              { opacity: 1, transform: `translate(${dx * 0.3}px,${dy * 0.3}px) scale(1.12)`, offset: 0.22 },
              { opacity: 1, transform: `translate(${dx * 0.7}px,${dy * 0.7}px) scale(1)`, offset: 0.7 },
              { opacity: 0, transform: `translate(${dx}px,${dy}px) scale(.95)` },
            ],
        { duration: reduced ? 900 : ms, easing: 'ease-out' },
      );
      a.onfinish = () => i.remove();
    } else setTimeout(() => i.remove(), ms);
  };
  const heart = () =>
    puff('heart', 7 + Math.random() * 4, x + face * 3 * S + (Math.random() - 0.5) * 16 * S, y - 22 * S, (Math.random() - 0.5) * 10 * S, -18 * S, 1300);

  // ---- input (the same four methods serve the page, VS Code and the desktop app) ----
  const wake = () => {
    if (st === 'sleep') st = 'idle';
  };
  const api = {
    move(_px: number, _py: number) {
      lastAct = performance.now();
      wake();
    },
    click(px: number, py: number) {
      const t = performance.now();
      lastAct = t;
      if (Math.hypot(px - x, py - (y + 2 * S)) < 17 * S) {
        // a click on her: pet her
        wake();
        goal = null;
        if (st !== 'pet') heart();
        st = 'pet';
        petT = 0;
        petUntil = t + 2400;
      } else if (!(o.sitOnTyping && t < typeUntil)) {
        // a click anywhere else: she runs over to it
        wake();
        goal = { x: px, y: py };
      }
    },
    type() {
      if (!o.sitOnTyping) return;
      const t = performance.now();
      typeUntil = t + 1800;
      bounceUntil = t + 110;
      lastAct = t;
      wake();
    },
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') api.move(e.clientX, e.clientY);
  };
  const onDown = (e: PointerEvent) => api.click(e.clientX, e.clientY);
  const onKey = (e: KeyboardEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) api.type();
  };
  const onVis = () => {
    cancelAnimationFrame(raf);
    if (!document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  const listen = () => {
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('keydown', onKey, true);
  };
  const unlisten = () => {
    document.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerdown', onDown);
    document.removeEventListener('keydown', onKey, true);
  };
  if (o.listen) listen();
  document.addEventListener('visibilitychange', onVis);

  // ---- movement ----
  const walk = (gx: number, gy: number, stop: number, k: number, dt: number) => {
    const dx = gx - x;
    const dy = gy - y;
    const d = Math.hypot(dx, dy);
    if (d <= stop) return false;
    if (Math.abs(dx) > 2 * S) face = dx > 0 ? 1 : -1;
    if (reduced) {
      x = gx - (dx / d) * stop;
      y = gy - (dy / d) * stop;
      return false;
    }
    const vmax = 120 * S * o.speed * k;
    const v = Math.min(vmax, (d - stop) * 5 + 50 * S);
    const step = Math.min(v * dt, d - stop);
    x += (dx / d) * step;
    y += (dy / d) * step;
    clock += dt * (4 + (8 * v) / vmax);
    return true;
  };

  const typeSpot = () => {
    const a = document.activeElement as HTMLElement | null;
    let tx = innerWidth / 2;
    let ty = innerHeight - 21 * S;
    if (isField(a)) {
      const r = a.getBoundingClientRect();
      tx = clamp(r.left + r.width * 0.8, r.left + 12 * S, r.right - 12 * S);
      ty = r.top - 18 * S;
      if (ty - 21 * S < 0) ty = r.bottom - 20 * S;
    }
    return { x: clamp(tx, 21 * S, innerWidth - 21 * S), y: clamp(ty, 21 * S, innerHeight - 21 * S) };
  };

  // ---- the loop ----
  function tick(t: number) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = now = t;
    const T = reduced ? 0 : t / 1000;
    let hop = 0; // lift, in S
    let rot = 0; // tilt in degrees
    let sx = 1;
    let sy = 1;
    let emo = 'curious';

    if (o.sitOnTyping && t < typeUntil) {
      const g = typeSpot();
      st = walk(g.x, g.y, 3, 1.7, dt) ? 'run' : 'sit';
      goal = null;
      lastAct = t;
    } else if (st === 'pet') {
      lastAct = t;
      if (t > petUntil) st = 'idle';
    } else if (st === 'sleep') {
      // asleep until a move, a click or a key
    } else if (goal) {
      lastAct = t;
      const going = walk(goal.x, goal.y, 12 * S, 1, dt);
      st = going ? 'run' : 'idle';
      if (!going) goal = null;
    } else {
      st = 'idle';
      if (t - lastAct > o.sleepAfter) {
        st = 'sleep';
        sleepT = 0.6;
      }
    }

    // one pose per state, plus a little body language
    const breathe = Math.sin(T * 2.4);
    if (st === 'run') {
      const ph = clock * (Math.PI / 3);
      const s = Math.abs(Math.sin(ph));
      emo = 'excited';
      hop = s * 2.4;
      rot = Math.sin(ph) * 4;
      sy = 1 - (1 - s) * 0.045 + s * 0.02;
      sx = 1 + (1 - s) * 0.035 - s * 0.012;
    } else if (st === 'sit') {
      emo = 'working';
      hop = t < bounceUntil ? 1.3 : 0;
      sy = 1 + breathe * 0.012;
    } else if (st === 'pet') {
      petT += dt;
      if (petT > 0.42) {
        petT = 0;
        heart();
      }
      emo = 'love';
      rot = Math.sin(T * 38) * 1.4;
      sy = 1 + Math.sin(T * 30) * 0.018 + Math.sin(T * 4) * 0.02;
      sx = 1 - Math.sin(T * 30) * 0.01;
    } else if (st === 'sleep') {
      sleepT += dt;
      if (sleepT > 1.7) {
        sleepT = 0;
        puff('zzz', 13, x + face * -3 * S, y - 20 * S, 7 * S, -15 * S, 2200);
      }
      emo = 'sleeping';
      sy = 1 + Math.sin(T * 1.6) * 0.025;
      sx = 1 - Math.sin(T * 1.6) * 0.008;
    } else {
      sy = 1 + breathe * 0.016;
      sx = 1 - breathe * 0.007;
      rot = Math.sin(T * 0.9) * 0.9;
    }
    if (reduced) {
      hop = rot = 0;
      sx = sy = 1;
    }
    face = face || 1;

    if (emo !== shown) {
      imgs[shown].style.visibility = 'hidden';
      imgs[emo].style.visibility = 'visible';
      shown = emo;
      popAt = t;
    }
    // a tiny "pop" whenever the pose changes
    const pop = reduced ? 0 : Math.max(0, 1 - (t - popAt) / 200) * 0.07;
    fs += clamp(face - fs, -dt * 11, dt * 11);
    if (reduced) fs = face;

    x = clamp(x, 21 * S, Math.max(21 * S, innerWidth - 21 * S));
    y = clamp(y, 21 * S, Math.max(21 * S, innerHeight - 21 * S));
    const tr = `translate3d(${Math.round(x - 21 * S)}px,${Math.round(y - 21 * S - hop * S)}px,0)`;
    if (tr !== tf) box.style.transform = tf = tr;
    const rg = `rotate(${rot.toFixed(2)}deg) scale(${(fs * sx * (1 + pop)).toFixed(3)},${(sy * (1 + pop)).toFixed(3)})`;
    if (rg !== rf) rig.style.transform = rf = rg;
  }

  raf = requestAnimationFrame(tick);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      unlisten();
      document.removeEventListener('visibilitychange', onVis);
      mql && mql.removeEventListener && mql.removeEventListener('change', onMql);
      root.remove();
    },
    update(next: MochiOptions) {
      const hoodie = o.hoodieColor;
      Object.assign(o, next);
      if (next.size !== undefined || next.zIndex !== undefined) layout();
      if (next.hoodieColor !== undefined && next.hoodieColor !== hoodie) paint();
      if (next.sitOnTyping === false) typeUntil = 0;
      if (next.listen !== undefined) {
        unlisten();
        if (o.listen) listen();
      }
    },
    move: api.move,
    click: api.click,
    type: api.type,
    get state() {
      return st;
    },
  };
}
