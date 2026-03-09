import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { renderMarkdown } from './renderer';
import { buildHTML } from './template';

export async function exportToHTML(doc: vscode.TextDocument): Promise<void> {
  const source = doc.getText();
  const { html, toc, wordCount, readingTime, hasMermaid, hasMath } = renderMarkdown(source);
  const fileName = path.basename(doc.uri.fsPath, path.extname(doc.uri.fsPath));
  const theme = vscode.workspace.getConfiguration('markdownWebPreview').get<string>('theme', 'auto');

  const fullHTML = buildHTML({
    body: html,
    toc,
    title: fileName,
    theme,
    filePath: doc.uri.fsPath,
    standalone: true,
    wordCount,
    readingTime,
    hasMermaid,
    hasMath,
  });

  const defaultUri = vscode.Uri.file(
    path.join(path.dirname(doc.uri.fsPath), `${fileName}.html`)
  );

  const target = await vscode.window.showSaveDialog({
    defaultUri,
    filters: { 'HTML Files': ['html'] },
  });

  if (!target) {
    return;
  }

  fs.writeFileSync(target.fsPath, fullHTML, 'utf-8');
  vscode.window.showInformationMessage(`Exported to ${target.fsPath}`);
}
