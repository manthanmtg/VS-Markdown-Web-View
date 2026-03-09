# Markdown Web Preview

A VS Code extension that opens your Markdown files in a real web browser with **live reload**, **GitHub-style rendering**, **syntax highlighting**, a **table of contents sidebar**, **dark/light theme toggle**, **copy-to-clipboard for code blocks**, **print/PDF support**, and **HTML export**.

---

## Features

| Feature | Description |
|---|---|
| **Browser Preview** | Opens the rendered Markdown in your default browser |
| **Live Reload** | Every keystroke in the editor updates the browser instantly |
| **GitHub-Style Theme** | Clean, familiar styling matching GitHub's Markdown rendering |
| **Dark / Light / Auto** | Toggle theme in-browser, or follow your OS preference |
| **Table of Contents** | Auto-generated sidebar TOC with scroll-spy highlighting |
| **Syntax Highlighting** | Code fences rendered with highlight.js (190+ languages) |
| **Mermaid Diagrams** | Flowcharts, sequence diagrams, gantt charts via ` ```mermaid ` blocks |
| **Math / LaTeX** | KaTeX rendering for inline `$...$` and block `$$...$$` formulas |
| **Emoji Shortcodes** | `:rocket:` → 🚀, `:tada:` → 🎉, and hundreds more |
| **Footnotes** | `[^1]` style footnotes with back-references |
| **Local Images** | Images referenced with relative paths (`./img.png`) render correctly |
| **Word Count** | Word count and estimated reading time shown in the toolbar |
| **Copy Code Button** | One-click copy on every code block |
| **Task Lists** | GitHub-style `- [x]` checkboxes render correctly |
| **Export to HTML** | Save a self-contained `.html` file from any Markdown |
| **Print / PDF** | Print-optimized stylesheet — use the browser's Print → Save as PDF |
| **Responsive** | Sidebar collapses on small screens |
| **Anchor Links** | Hover any heading to get a permalink |

---

## Usage

1. Open any `.md` file in VS Code.
2. Run the command **`Markdown: Open in Browser`** via:
   - Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`) → type "Markdown: Open in Browser"
   - Keyboard shortcut: `Cmd+Shift+M` (Mac) / `Ctrl+Shift+M` (Windows/Linux)
   - Editor title bar globe icon (appears for Markdown files)
   - Right-click context menu
3. Your browser opens with the rendered page. Edit your Markdown — the browser updates live.

### Export as HTML

Right-click in any Markdown file → **Markdown: Export as HTML** → choose save location.

---

## Extension Settings

| Setting | Type | Default | Description |
|---|---|---|---|
| `markdownWebPreview.port` | `number` | `0` | Port for the local server (`0` = auto-assign a free port) |
| `markdownWebPreview.theme` | `string` | `"auto"` | Default theme: `"light"`, `"dark"`, or `"auto"` (follow OS) |
| `markdownWebPreview.openOnSave` | `boolean` | `false` | Reserved for future use |

---

## Installation

### Option 1: Install from `.vsix` file (local install)

This is the easiest way to install the extension without publishing to the Marketplace.

```bash
# 1. Clone or download this repository
git clone <your-repo-url>
cd web_markdown_vsx

# 2. Install dependencies
npm install

# 3. Compile TypeScript
npm run compile

# 4. Package into a .vsix file
npx vsce package --skip-license
# This creates: markdown-web-preview-0.1.0.vsix

# 5. Install the .vsix into VS Code
code --install-extension markdown-web-preview-0.1.0.vsix
```

> **Tip:** If `npm run package` fails with a secret-scanning error, use `npx vsce package --skip-license` instead.

After installing, reload VS Code (`Cmd+Shift+P` → "Reload Window").

### Option 2: Run in development (Extension Development Host)

```bash
# 1. Open this folder in VS Code
code .

# 2. Install dependencies
npm install

# 3. Press F5 (or Run → Start Debugging)
#    This opens a new VS Code window with the extension loaded.

# 4. In the new window, open any .md file and run the command.
```

### Option 3: Install from VS Code Marketplace (after publishing)

```
ext install manthan.markdown-web-preview
```

Or search "Markdown Web Preview" in the Extensions sidebar.

---

## Publishing to the VS Code Marketplace

### Prerequisites

1. **Create a publisher account** on the [VS Code Marketplace](https://marketplace.visualstudio.com/manage):
   - Go to https://marketplace.visualstudio.com/manage
   - Sign in with your Microsoft / Azure DevOps account
   - Create a publisher (e.g., `manthan`)

2. **Create a Personal Access Token (PAT)**:
   - Go to https://dev.azure.com → User Settings → Personal Access Tokens
   - Click "New Token"
   - Set **Organization** to "All accessible organizations"
   - Set **Scopes** → "Custom defined" → check **Marketplace → Manage**
   - Copy the generated token (you won't see it again)

### Publish Steps

```bash
# 1. Install vsce (the VS Code Extension CLI) if not already installed
npm install -g @vscode/vsce

# 2. Log in with your publisher PAT
vsce login <your-publisher-name>
# Paste your Personal Access Token when prompted

# 3. Make sure the "publisher" field in package.json matches your publisher name
# Currently set to "manthan" — change it to yours if different.

# 4. Compile and package
npm run compile

# 5. Publish
vsce publish
# This builds, packages, and uploads to the Marketplace in one step.
```

### Versioning

```bash
# Bump version and publish in one step:
vsce publish minor   # 0.1.0 → 0.2.0
vsce publish patch   # 0.1.0 → 0.1.1
vsce publish major   # 0.1.0 → 1.0.0

# Or manually update "version" in package.json, then:
vsce publish
```

### Publishing Checklist

- [ ] `package.json` has the correct `publisher` field
- [ ] `package.json` has a `repository` field (recommended)
- [ ] `icon.png` exists (128x128 or 256x256 recommended, optional)
- [ ] `LICENSE` file exists
- [ ] `README.md` is up to date
- [ ] Extension compiles without errors (`npm run compile`)
- [ ] Extension works in development mode (F5)

> **Note:** An `icon.png` is recommended for the Marketplace listing but not required to publish.

---

## Project Structure

```
web_markdown_vsx/
├── .vscode/
│   ├── launch.json     # F5 debug configuration
│   └── tasks.json      # Build task for watch mode
├── src/
│   ├── extension.ts    # Entry point — registers commands, watchers
│   ├── server.ts       # Local HTTP server + SSE for live reload
│   ├── renderer.ts     # markdown-it setup with plugins
│   ├── template.ts     # HTML page template (CSS, JS, layout)
│   ├── exporter.ts     # Export-to-HTML command
│   └── types.d.ts      # Type declarations for untyped modules
├── out/                # Compiled JS (generated)
├── package.json        # Extension manifest + dependencies
├── tsconfig.json       # TypeScript config
├── .vscodeignore       # Files excluded from .vsix package
├── .gitignore
├── LICENSE
└── README.md
```

---

## How It Works

1. When you run "Open in Browser", the extension starts a lightweight HTTP server on `127.0.0.1` (localhost).
2. The current Markdown file is rendered to HTML using [markdown-it](https://github.com/markdown-it/markdown-it) with plugins for anchors, task lists, and syntax highlighting.
3. The HTML is served with a full GitHub-style CSS theme, a TOC sidebar, and a toolbar.
4. A Server-Sent Events (SSE) connection keeps the browser in sync — every keystroke in VS Code triggers a re-render in the browser without a full page reload.
5. "Export as HTML" produces a standalone file with all styles inlined.

---

## Troubleshooting

| Issue | Solution |
|---|---|
| Browser doesn't open | Check your default browser settings. Try `code --log trace` for logs. |
| Port conflict | Set `markdownWebPreview.port` to a specific port in settings. |
| Styles look wrong | Clear browser cache (`Cmd+Shift+R` / `Ctrl+Shift+R`). |
| Live reload stopped | Close the browser tab and re-run the command. |

---

## License

MIT
