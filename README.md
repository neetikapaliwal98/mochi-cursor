# 🐱 mochi-cursor

A tiny fluffy Himalayan cat called **Mochi** who lives on your website and follows your cursor, like a little digital pet. She is calm on purpose and only reacts to four things: she **falls asleep** when you leave her alone, **runs to wherever you click**, **gives hearts when you click her**, and **sits on your text field** while you type.

![mochi-cursor demo](docs/demo.gif)
<!-- Swap docs/demo.gif for your own screen recording any time -->

- **One self-contained file**: about 120 KB gzipped with her artwork inlined, no image requests, zero dependencies, vanilla JS
- Cute squash-and-stretch hops, a little turn-around when she changes direction, and a small pop when her pose changes
- One fixed overlay with `pointer-events: none`, so Mochi never blocks a click
- Works with a mouse, a pen and touch screens
- Respects `prefers-reduced-motion`, pauses in hidden tabs, handles resize
- ESM, UMD (script tag) and TypeScript types

> **Live demo:** _add your link here after you deploy the demo (see "Demo page" below)_

## Install

```bash
npm install mochi-cursor
```

## Use it

```js
import { mochi } from "mochi-cursor";

mochi(); // that's it
```

With options:

```js
mochi({
  size: 3,
  speed: 1,
  sleepAfter: 6000,
  sitOnTyping: true,
  hoodieColor: "#c9b6ff",
});
```

### No build step (script tag)

```html
<script src="https://unpkg.com/mochi-cursor"></script>
<script>
  MochiCursor.mochi();
</script>
```

### Stop her, or change her

```js
const cat = mochi();

cat.update({ hoodieColor: "#ffb3cf", size: 4 }); // change any option while she runs
cat.state;                                       // "idle" | "run" | "sleep" | "pet" | "sit"
cat.destroy();                                   // remove Mochi and every listener for good
```

## Options

| Option         | Type      | Default       | What it does                                                        |
| -------------- | --------- | ------------- | ------------------------------------------------------------------- |
| `size`         | `number`  | `3`           | Size multiplier. Mochi is about 37 x `size` pixels tall (3 is roughly 114 px). |
| `speed`        | `number`  | `1`           | Walking speed multiplier.                                           |
| `sleepAfter`   | `number`  | `6000`        | Milliseconds without any mouse, click or key before Mochi falls asleep.           |
| `sitOnTyping`  | `boolean` | `true`        | Walk over and sit on your text field while you type. Set `false` to turn the joke off. |
| `hoodieColor`  | `string`  | `"#c9b6ff"`   | Colour of her little hoodie (any hex colour). Only the purple parts of the artwork are recoloured.                       |
| `zIndex`       | `number`  | `2147483000`  | CSS `z-index` of the overlay.                                       |
| `listen`       | `boolean` | `true`        | Listen to the page's mouse, touch and keys. Set `false` to drive her yourself with `cat.move(x, y)`, `cat.click(x, y)` and `cat.type()` (the desktop app does this). |

## What Mochi does

1. **Idle** (curious): she sits and breathes. Moving the mouse around does nothing, she just keeps cosy.
2. **Sleep**: if you don't touch the mouse, click or type for about 6 seconds she curls up on her cushion with floating "z z". Any movement wakes her.
3. **Run** (excited): click anywhere that isn't her and she runs over to the spot, then settles down.
4. **Pet** (love): click on her and little hearts float up while she purrs.
5. **Sit on your keyboard** (working): when you type she walks over and sits on the text field you're typing in with her laptop and glasses, or on the bottom of the screen if no field is focused. Turn it off with `sitOnTyping: false`.

**On a phone or tablet** a tap is a click: tap anywhere and she runs there, tap her for hearts.

**Reduced motion:** with `prefers-reduced-motion: reduce` she stops trotting, tail-swishing and bouncing. She simply appears at the spot you click instead of running there.

## The artwork

All 12 poses live in `assets/mochi/` as transparent WebP files, plus the little heart, "zz" and "!!" icons in `assets/fx/`. They were cut from `assets/source-sheet.png` with `scripts/cut-sheet.py`.

```bash
python scripts/cut-sheet.py assets/source-sheet.png   # re-cut the poses
node scripts/build-sprites.mjs                        # inline them into src/sprites-data.ts
```

## Mochi on your desktop

The `desktop/` folder is a tiny Windows tray app that puts the same Mochi over your whole screen, on top of every app. She sleeps when you leave the mouse alone, runs to wherever you click, and gives hearts when you click her. Clicks still go through to whatever is underneath.

```bash
cd desktop
npm install
npm start          # run her
npm run dist       # build an installer in desktop/dist
```

Right-click the tray icon for size, hoodie colour, sleep time, "sit on my typing" and "start with Windows". `Ctrl+Alt+M` calls her to your cursor.

## Demo page

A cosy-room demo lives in `demo/` (Vite). It has a big `npm install mochi-cursor` title, a text box to test the "sits on your typing" joke, and a film mode.

```bash
npm install
npm run dev          # open the printed local URL
npm run build:demo   # static site in demo-dist/, ready for GitHub Pages or Netlify
```

Press **F** on the demo page for film mode: the layout locks to a 16:9 frame, the controls hide and the browser goes fullscreen, perfect for screen recording. Press **Esc** to leave.

## VS Code extension

Want Mochi in your editor? The `vscode/` folder is a VS Code extension that puts her in the bottom panel. She reacts when you type in any file and sits on your code. See [`vscode/README.md`](vscode/README.md) for install and publish steps.

## Develop

```bash
npm install
npm run check   # typecheck + build + size check (fails over 10 KB gzipped)
```

## Releasing

1. `npm run check`
2. `npm publish --dry-run` and look at the file list. It should only contain `dist`, `README.md` and `LICENSE`.
3. `npm publish`
4. Tag the release: `git tag v0.1.0 && git push --tags`

## Also by me

🌸 [sakura-rain](https://github.com/neetikapaliwal98/sakura-rain): falling sakura petals for any website.

❄️ [snowdust](https://github.com/neetikapaliwal98/snowdust): turn any website into a snow globe.

## License

MIT

---

Made with 🤍 by [@nikkilogsoff](https://www.instagram.com/nikkilogsoff/) on Instagram
