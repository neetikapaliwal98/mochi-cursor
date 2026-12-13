# 🐱 Mochi the Cat for VS Code

A tiny fluffy cat who lives in your VS Code panel. She naps when you leave her alone, **runs to wherever you click**, gives hearts when you click her, and **sits on your code while you type**.

![Mochi in VS Code](https://raw.githubusercontent.com/neetikapaliwal98/mochi-cursor/main/docs/demo.gif)
<!-- Swap for your own recording -->

Same Mochi as the [`mochi-cursor`](https://www.npmjs.com/package/mochi-cursor) npm package.

## Use it

Open the **Mochi** tab in the bottom panel (next to Terminal and Problems), or run **Mochi: Show Mochi** from the command palette (`Ctrl+Shift+P`).

- **Sleep**: don't touch the mouse or keyboard for ~6 seconds and she curls up with floating "z z"
- **Run**: click anywhere in her panel and she runs to that spot
- **Pet**: click on her and she gives you hearts
- **Sits on your code**: type in any editor and she walks to the bottom of her panel and sits there with her laptop, like a cat on a keyboard

Tip: drag the Mochi tab to the side bar or make the panel taller to give her more room.

## Settings

| Setting             | Default     | What it does                                  |
| ------------------- | ----------- | --------------------------------------------- |
| `mochi.size`        | `3`         | Size multiplier (about 37 x size px tall)     |
| `mochi.speed`       | `1`         | Walking speed multiplier                      |
| `mochi.sleepAfter`  | `6000`      | Milliseconds of stillness before she sleeps   |
| `mochi.sitOnTyping` | `true`      | Sit on your code when you type                |
| `mochi.hoodieColor` | `"#c9b6ff"` | Hoodie colour (any hex)                       |

Command **Mochi: Toggle sitting on your code while you type** switches the joke on and off.

## Develop

```bash
npm install
npm run build      # bundles the extension and the webview
```

Press **F5** in VS Code to launch a test window with Mochi installed.

```bash
npm run package    # makes mochi-vscode-0.3.0.vsix
code --install-extension mochi-vscode-0.3.0.vsix
```

## License

MIT

---

Made with 🤍 by [@nikkilogsoff](https://www.instagram.com/nikkilogsoff/) on Instagram
