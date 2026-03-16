import * as vscode from 'vscode';
import { PreviewServer } from './server';
import { renderMarkdown } from './renderer';
import { exportToHTML } from './exporter';

let server: PreviewServer | undefined;

export function activate(context: vscode.ExtensionContext) {
  const outputChannel = vscode.window.createOutputChannel('Markdown Web Preview');
  outputChannel.appendLine('Activating Markdown Web Preview...');

  try {
    server = new PreviewServer(context);
  } catch (err) {
    outputChannel.appendLine(`Failed to create server: ${err}`);
    vscode.window.showErrorMessage(`Markdown Web Preview failed to activate: ${err}`);
    return;
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('markdownWebPreview.openInBrowser', async (uri?: vscode.Uri) => {
      if (uri) {
        const doc = await vscode.workspace.openTextDocument(uri);
        server!.openInBrowser(doc);
        return;
      }
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.document.languageId !== 'markdown') {
        vscode.window.showWarningMessage('Open a Markdown file first.');
        return;
      }
      server!.openInBrowser(editor.document);
    }),

    vscode.commands.registerCommand('markdownWebPreview.openFolderInBrowser', async (uri?: vscode.Uri) => {
      if (!uri) {
        vscode.window.showWarningMessage('Right-click a folder in the Explorer to use this command.');
        return;
      }

      const pattern = new vscode.RelativePattern(uri, '**/*.md');
      const files = await vscode.workspace.findFiles(pattern);

      if (files.length === 0) {
        vscode.window.showWarningMessage('No Markdown files found in this folder.');
        return;
      }

      await server!.openFolderInBrowser(uri.fsPath, files.map(f => f.fsPath));
    }),

    vscode.commands.registerCommand('markdownWebPreview.exportHTML', async (uri?: vscode.Uri) => {
      if (uri) {
        const doc = await vscode.workspace.openTextDocument(uri);
        await exportToHTML(doc);
        return;
      }
      const editor = vscode.window.activeTextEditor;
      if (!editor || editor.document.languageId !== 'markdown') {
        vscode.window.showWarningMessage('Open a Markdown file first.');
        return;
      }
      await exportToHTML(editor.document);
    }),

    vscode.workspace.onDidSaveTextDocument((doc) => {
      if (doc.languageId === 'markdown') {
        server?.notifyChange(doc);
      }
    }),

    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.languageId === 'markdown') {
        server?.notifyChange(e.document);
      }
    })
  );
}

export function deactivate() {
  server?.dispose();
}
