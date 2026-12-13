import * as vscode from 'vscode';

const SECTION = 'mochi';

function readConfig() {
  const c = vscode.workspace.getConfiguration(SECTION);
  return {
    size: c.get<number>('size', 3),
    speed: c.get<number>('speed', 1),
    sleepAfter: c.get<number>('sleepAfter', 6000),
    sitOnTyping: c.get<boolean>('sitOnTyping', true),
    hoodieColor: c.get<string>('hoodieColor', '#c9b6ff'),
  };
}

class MochiView implements vscode.WebviewViewProvider {
  view?: vscode.WebviewView;
  constructor(private readonly ctx: vscode.ExtensionContext) {}

  resolveWebviewView(view: vscode.WebviewView) {
    this.view = view;
    const media = vscode.Uri.joinPath(this.ctx.extensionUri, 'media');
    view.webview.options = { enableScripts: true, localResourceRoots: [media] };
    const script = view.webview.asWebviewUri(vscode.Uri.joinPath(media, 'webview.js'));
    const nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
    const csp = [
      `default-src 'none'`,
      `img-src data:`,
      `style-src 'unsafe-inline'`,
      `script-src 'nonce-${nonce}'`,
    ].join('; ');
    view.webview.html = `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;overflow:hidden;background:transparent}</style></head><body><script nonce="${nonce}" src="${script}"></script></body></html>`;
    view.webview.onDidReceiveMessage((m) => {
      if (m && m.type === 'ready') this.post({ type: 'config', options: readConfig() });
    });
  }

  post(message: unknown) {
    this.view?.webview.postMessage(message);
  }
}

export function activate(ctx: vscode.ExtensionContext) {
  const provider = new MochiView(ctx);
  ctx.subscriptions.push(
    vscode.window.registerWebviewViewProvider('mochi.view', provider, { webviewOptions: { retainContextWhenHidden: true } }),

    vscode.commands.registerCommand('mochi.show', () => vscode.commands.executeCommand('mochi.view.focus')),

    vscode.commands.registerCommand('mochi.toggleSitOnTyping', async () => {
      const cfg = vscode.workspace.getConfiguration(SECTION);
      const next = !cfg.get<boolean>('sitOnTyping', true);
      await cfg.update('sitOnTyping', next, vscode.ConfigurationTarget.Global);
      vscode.window.setStatusBarMessage(next ? 'Mochi will sit on your code 🐱' : 'Mochi will leave your keyboard alone', 3000);
    }),

    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration(SECTION)) provider.post({ type: 'config', options: readConfig() });
    }),

    // every edit in a real file tells Mochi you're typing
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.contentChanges.length === 0) return;
      if (e.document.uri.scheme === 'output' || e.document.uri.scheme === 'vscode-terminal') return;
      provider.post({ type: 'typing' });
    }),
  );
}

export function deactivate() {}
