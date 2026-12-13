import { mochi, MochiInstance, MochiOptions } from '../src/index';

declare global {
  interface Window {
    mochiDesktop: {
      on(channel: 'config', cb: (o: MochiOptions) => void): void;
      on(channel: 'move' | 'click', cb: (x: number, y: number) => void): void;
      on(channel: 'type', cb: () => void): void;
      ready(): void;
    };
  }
}

// The window is click-through, so the page never sees the mouse itself.
// The main process watches the real cursor and tells us where it is.
let cat: MochiInstance | undefined;
const bridge = window.mochiDesktop;

bridge.on('config', (options) => {
  if (cat) cat.update(options);
  else cat = mochi({ ...options, listen: false });
});
bridge.on('move', (x, y) => cat && cat.move(x, y));
bridge.on('click', (x, y) => cat && cat.click(x, y));
bridge.on('type', () => cat && cat.type());
bridge.ready();
