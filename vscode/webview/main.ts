import { mochi, MochiInstance, MochiOptions } from '../../src/index';

declare function acquireVsCodeApi(): { postMessage(m: unknown): void };
const vscode = acquireVsCodeApi();

let cat: MochiInstance | undefined;

window.addEventListener('message', (event) => {
  const m = event.data;
  if (!m) return;
  if (m.type === 'config') {
    const options = m.options as MochiOptions;
    if (cat) cat.update(options);
    else cat = mochi(options);
  } else if (m.type === 'typing') {
    // The engine listens for key presses. VS Code keeps the keyboard in the
    // editor, so the extension forwards "you typed" as a key event.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
  }
});

vscode.postMessage({ type: 'ready' });
