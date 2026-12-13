# Mochi on your desktop

Mochi lives over your whole screen, on top of every app, from the Windows tray.

- **Sleeps** when you don't touch the mouse for a while
- **Runs** to wherever you click
- **Hearts** when you click on her
- **Sits on your typing** (off by default, turn it on in the tray menu; key presses are only counted, never recorded)

Clicks pass through her window to the app underneath, so she never gets in the way.

```bash
npm install
npm start        # run her
npm run dist     # installer + portable .exe in dist/
```

Tray menu: size, hoodie colour, sleep time, sit on typing, start with Windows, hide, quit.
`Ctrl+Alt+M` (or a click on the tray icon) calls her to your cursor. If the optional global click hook (`uiohook-napi`) can't be installed, that shortcut is how you call her.

Uses the same engine as the npm package (`../src/index.ts`).
