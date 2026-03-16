import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as cp from 'child_process';
import * as vscode from 'vscode';
import { renderMarkdown } from './renderer';
import { buildHTML, buildFolderHTML } from './template';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.ico': 'image/x-icon', '.pdf': 'application/pdf',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf',
};

interface ConnectedClient {
  res: http.ServerResponse;
}

export class PreviewServer implements vscode.Disposable {
  private httpServer: http.Server | undefined;
  private port = 0;
  private clients: ConnectedClient[] = [];
  private context: vscode.ExtensionContext;
  private trackedDocs = new Map<string, string>();
  private fileDirs = new Map<string, string>();
  private trackedFolders = new Map<string, string[]>();

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
  }

  async openInBrowser(doc: vscode.TextDocument): Promise<void> {
    if (!this.httpServer) {
      await this.startServer();
    }

    const filePath = doc.uri.fsPath;
    this.trackedDocs.set(filePath, doc.getText());
    this.fileDirs.set(filePath, path.dirname(filePath));

    const url = `http://localhost:${this.port}/?file=${encodeURIComponent(filePath)}`;
    openInSystemBrowser(url);
    vscode.window.showInformationMessage(`Markdown preview opened at ${url}`);
  }

  async openFolderInBrowser(folderPath: string, filePaths: string[]): Promise<void> {
    if (!this.httpServer) {
      await this.startServer();
    }

    for (const fp of filePaths) {
      const content = fs.readFileSync(fp, 'utf-8');
      this.trackedDocs.set(fp, content);
      this.fileDirs.set(fp, path.dirname(fp));
    }

    this.trackedFolders.set(folderPath, filePaths);

    const url = `http://localhost:${this.port}/folder?dir=${encodeURIComponent(folderPath)}`;
    openInSystemBrowser(url);
    vscode.window.showInformationMessage(`Folder preview opened at ${url}`);
  }

  notifyChange(doc: vscode.TextDocument): void {
    const filePath = doc.uri.fsPath;
    if (!this.trackedDocs.has(filePath)) {
      return;
    }
    this.trackedDocs.set(filePath, doc.getText());
    this.sendSSE('reload', filePath);
  }

  private sendSSE(event: string, data: string): void {
    const payload = `event: ${event}\ndata: ${data}\n\n`;
    this.clients = this.clients.filter((c) => {
      try {
        c.res.write(payload);
        return true;
      } catch {
        return false;
      }
    });
  }

  private async startServer(): Promise<void> {
    const config = vscode.workspace.getConfiguration('markdownWebPreview');
    const preferredPort = config.get<number>('port', 0);

    return new Promise((resolve, reject) => {
      this.httpServer = http.createServer((req, res) => this.handleRequest(req, res));

      this.httpServer.listen(preferredPort, '127.0.0.1', () => {
        const addr = this.httpServer!.address();
        if (addr && typeof addr !== 'string') {
          this.port = addr.port;
        }
        resolve();
      });

      this.httpServer.on('error', reject);
    });
  }

  private handleRequest(req: http.IncomingMessage, res: http.ServerResponse): void {
    const url = new URL(req.url || '/', `http://localhost:${this.port}`);

    if (url.pathname === '/events') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
        'Access-Control-Allow-Origin': '*',
      });
      res.write(':ok\n\n');
      this.clients.push({ res });
      req.on('close', () => {
        this.clients = this.clients.filter((c) => c.res !== res);
      });
      return;
    }

    if (url.pathname === '/api/render') {
      const filePath = url.searchParams.get('file');
      if (!filePath || !this.trackedDocs.has(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const source = this.trackedDocs.get(filePath)!;
      const result = renderMarkdown(source);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(result));
      return;
    }

    if (url.pathname === '/folder') {
      const dir = url.searchParams.get('dir');
      if (!dir || !this.trackedFolders.has(dir)) {
        res.writeHead(400);
        res.end('Missing or unknown folder parameter.');
        return;
      }
      const filePaths = this.trackedFolders.get(dir)!;
      const folderName = dir.split(/[\\/]/).pop() || 'Folder';
      const theme = vscode.workspace.getConfiguration('markdownWebPreview').get<string>('theme', 'auto');

      let hasMermaid = false;
      let hasMath = false;
      for (const fp of filePaths) {
        const src = this.trackedDocs.get(fp) || '';
        if (!hasMermaid && /```mermaid/i.test(src)) { hasMermaid = true; }
        if (!hasMath && (/\$\$.+?\$\$/s.test(src) || /`\$.+?\$`/.test(src) || /```(?:math|latex|katex)/i.test(src))) { hasMath = true; }
      }

      const files = filePaths.map((fp) => ({
        abs: fp,
        rel: path.relative(dir, fp).replace(/\\/g, '/'),
      }));

      const fullHTML = buildFolderHTML({ folderName, folderPath: dir, files, theme, hasMermaid, hasMath });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fullHTML);
      return;
    }

    if (url.pathname === '/') {
      const filePath = url.searchParams.get('file');
      if (!filePath || !this.trackedDocs.has(filePath)) {
        res.writeHead(400);
        res.end('Missing or unknown file parameter.');
        return;
      }
      const source = this.trackedDocs.get(filePath)!;
      const { html, toc, wordCount, readingTime, hasMermaid, hasMath } = renderMarkdown(source);
      const theme = vscode.workspace.getConfiguration('markdownWebPreview').get<string>('theme', 'auto');
      const fileName = filePath.split(/[\\/]/).pop() || 'Untitled';
      const fullHTML = buildHTML({ body: html, toc, title: fileName, theme, filePath, wordCount, readingTime, hasMermaid, hasMath });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(fullHTML);
      return;
    }

    this.serveStaticFile(url, res);
  }

  private serveStaticFile(url: URL, res: http.ServerResponse): void {
    const filePath = url.searchParams.get('file');
    const dir = filePath ? this.fileDirs.get(filePath) : undefined;
    const baseDir = dir || [...this.fileDirs.values()][0];
    if (!baseDir) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }

    const requestedPath = decodeURIComponent(url.pathname);
    const resolved = path.resolve(baseDir, requestedPath.slice(1));
    if (!resolved.startsWith(baseDir)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    fs.stat(resolved, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(resolved).toLowerCase();
      const mime = MIME_TYPES[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-cache' });
      fs.createReadStream(resolved).pipe(res);
    });
  }

  dispose(): void {
    this.clients.forEach((c) => {
      try { c.res.end(); } catch { /* ignore */ }
    });
    this.httpServer?.close();
  }
}

function openInSystemBrowser(url: string): void {
  const platform = process.platform;
  let cmd: string;
  if (platform === 'darwin') {
    cmd = `open "${url}"`;
  } else if (platform === 'win32') {
    cmd = `start "" "${url}"`;
  } else {
    cmd = `xdg-open "${url}"`;
  }
  cp.exec(cmd, (err) => {
    if (err) {
      vscode.window.showErrorMessage(`Failed to open browser: ${err.message}`);
    }
  });
}
