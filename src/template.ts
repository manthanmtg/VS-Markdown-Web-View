import { TocEntry, renderMarkdown } from './renderer';

interface TemplateOptions {
  body: string;
  toc: TocEntry[];
  title: string;
  theme: string;
  filePath: string;
  standalone?: boolean;
  wordCount?: number;
  readingTime?: number;
  hasMermaid?: boolean;
  hasMath?: boolean;
}

function buildTocHTML(toc: TocEntry[]): string {
  if (toc.length === 0) { return ''; }
  return toc
    .map((entry) => {
      const indent = (entry.level - 1) * 16;
      return `<a class="toc-link" href="#${entry.id}" style="padding-left:${indent}px">${escapeHTML(entry.text)}</a>`;
    })
    .join('\n');
}

function escapeHTML(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function buildHTML(opts: TemplateOptions): string {
  const { body, toc, title, theme, filePath, standalone, wordCount = 0, readingTime = 0, hasMermaid = false, hasMath = false } = opts;
  const tocHTML = buildTocHTML(toc);
  const hasToc = toc.length > 0;

  const mermaidCDN = hasMermaid
    ? `<script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>
<script>
mermaid.initialize({
  startOnLoad: true,
  theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'default'
});
</script>`
    : '';

  const katexCDN = hasMath
    ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css">
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.js"></script>
<script>
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('.math-inline').forEach(function(el) {
    katex.render(el.textContent, el, { throwOnError: false, displayMode: false });
  });
  document.querySelectorAll('.math-block').forEach(function(el) {
    katex.render(el.textContent, el, { throwOnError: false, displayMode: true });
  });
});
</script>`
    : '';

  const liveReloadScript = standalone
    ? ''
    : `
<script>
(function() {
  const file = ${JSON.stringify(filePath)};
  const es = new EventSource('/events');
  es.addEventListener('reload', function(e) {
    if (e.data === file) {
      fetch('/api/render?file=' + encodeURIComponent(file))
        .then(r => r.json())
        .then(data => {
          document.getElementById('md-body').innerHTML = data.html;
          updateToc(data.toc);
          updateStats(data.wordCount, data.readingTime);
          highlightActiveToc();
          addCopyButtons();
          if (typeof mermaid !== 'undefined') mermaid.run();
          if (typeof katex !== 'undefined') {
            document.querySelectorAll('.math-inline').forEach(function(el) {
              katex.render(el.textContent, el, { throwOnError: false, displayMode: false });
            });
            document.querySelectorAll('.math-block').forEach(function(el) {
              katex.render(el.textContent, el, { throwOnError: false, displayMode: true });
            });
          }
        });
    }
  });

  function updateToc(toc) {
    var nav = document.getElementById('toc-nav');
    if (!nav) return;
    nav.innerHTML = toc.map(function(entry) {
      var indent = (entry.level - 1) * 16;
      return '<a class="toc-link" href="#' + entry.id + '" style="padding-left:' + indent + 'px">' + entry.text + '</a>';
    }).join('');
  }

  function updateStats(wc, rt) {
    var el = document.getElementById('doc-stats');
    if (el) el.textContent = wc.toLocaleString() + ' words · ' + rt + ' min read';
  }

  function highlightActiveToc() {
    var headings = document.querySelectorAll('#md-body h1, #md-body h2, #md-body h3, #md-body h4, #md-body h5, #md-body h6');
    var links = document.querySelectorAll('.toc-link');
    if (!headings.length || !links.length) return;

    window.addEventListener('scroll', function() {
      var scrollPos = window.scrollY + 80;
      var current = '';
      headings.forEach(function(h) {
        if (h.offsetTop <= scrollPos) current = h.id;
      });
      links.forEach(function(l) {
        l.classList.toggle('active', l.getAttribute('href') === '#' + current);
      });
    });
  }
  highlightActiveToc();
})();
</script>`;

  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)}</title>
${katexCDN}
<style>

/* ── Reset ─────────────────────────────────────────── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

/* ── Theme Variables ───────────────────────────────── */
:root, [data-theme="light"] {
  --bg: #ffffff;
  --bg-secondary: #f6f8fa;
  --text: #1f2328;
  --text-secondary: #656d76;
  --border: #d0d7de;
  --link: #0969da;
  --code-bg: #eff1f3;
  --code-text: #1f2328;
  --blockquote-border: #d0d7de;
  --blockquote-text: #656d76;
  --table-border: #d0d7de;
  --table-stripe: #f6f8fa;
  --sidebar-bg: #f6f8fa;
  --sidebar-border: #d0d7de;
  --toc-active: #0969da;
  --shadow: 0 1px 3px rgba(0,0,0,0.08);
  --kbd-bg: #f6f8fa;
  --kbd-border: #d0d7de;
  --hr-color: #d0d7de;
}

[data-theme="dark"] {
  --bg: #0d1117;
  --bg-secondary: #161b22;
  --text: #e6edf3;
  --text-secondary: #8b949e;
  --border: #30363d;
  --link: #58a6ff;
  --code-bg: #161b22;
  --code-text: #e6edf3;
  --blockquote-border: #30363d;
  --blockquote-text: #8b949e;
  --table-border: #30363d;
  --table-stripe: #161b22;
  --sidebar-bg: #161b22;
  --sidebar-border: #30363d;
  --toc-active: #58a6ff;
  --shadow: 0 1px 3px rgba(0,0,0,0.3);
  --kbd-bg: #161b22;
  --kbd-border: #30363d;
  --hr-color: #30363d;
}

@media (prefers-color-scheme: dark) {
  [data-theme="auto"] {
    --bg: #0d1117;
    --bg-secondary: #161b22;
    --text: #e6edf3;
    --text-secondary: #8b949e;
    --border: #30363d;
    --link: #58a6ff;
    --code-bg: #161b22;
    --code-text: #e6edf3;
    --blockquote-border: #30363d;
    --blockquote-text: #8b949e;
    --table-border: #30363d;
    --table-stripe: #161b22;
    --sidebar-bg: #161b22;
    --sidebar-border: #30363d;
    --toc-active: #58a6ff;
    --shadow: 0 1px 3px rgba(0,0,0,0.3);
    --kbd-bg: #161b22;
    --kbd-border: #30363d;
    --hr-color: #30363d;
  }
}

/* ── Layout ────────────────────────────────────────── */
html { scroll-behavior: smooth; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  color: var(--text);
  background: var(--bg);
  display: flex;
  min-height: 100vh;
}

.layout { display: flex; width: 100%; max-width: 1400px; margin: 0 auto; }

/* ── Sidebar / TOC ─────────────────────────────────── */
.sidebar {
  width: 260px;
  min-width: 260px;
  padding: 24px 16px;
  border-right: 1px solid var(--sidebar-border);
  background: var(--sidebar-bg);
  position: sticky;
  top: 0;
  height: 100vh;
  overflow-y: auto;
  font-size: 13px;
}
.sidebar h3 {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--text-secondary);
  margin-bottom: 12px;
  font-weight: 600;
}
.toc-link {
  display: block;
  padding: 4px 8px;
  color: var(--text-secondary);
  text-decoration: none;
  border-radius: 4px;
  transition: background 0.15s, color 0.15s;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.toc-link:hover { background: var(--border); color: var(--text); }
.toc-link.active { color: var(--toc-active); font-weight: 600; }

/* ── Main Content ──────────────────────────────────── */
.content {
  flex: 1;
  min-width: 0;
  max-width: 900px;
  padding: 32px 48px 64px;
}

/* ── Toolbar ───────────────────────────────────────── */
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--border);
  flex-wrap: wrap;
}
.toolbar-stats {
  font-size: 13px;
  color: var(--text-secondary);
  margin-right: auto;
}
.toolbar button {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  color: var(--text);
  padding: 5px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  transition: background 0.15s;
}
.toolbar button:hover { background: var(--border); }

/* ── Typography ────────────────────────────────────── */
#md-body h1, #md-body h2, #md-body h3, #md-body h4, #md-body h5, #md-body h6 {
  margin-top: 24px;
  margin-bottom: 16px;
  font-weight: 600;
  line-height: 1.25;
}
#md-body h1 { font-size: 2em; padding-bottom: 0.3em; border-bottom: 1px solid var(--border); }
#md-body h2 { font-size: 1.5em; padding-bottom: 0.3em; border-bottom: 1px solid var(--border); }
#md-body h3 { font-size: 1.25em; }
#md-body h4 { font-size: 1em; }

#md-body p { margin-bottom: 16px; }
#md-body a { color: var(--link); text-decoration: none; }
#md-body a:hover { text-decoration: underline; }

#md-body strong { font-weight: 600; }

#md-body img {
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  box-shadow: var(--shadow);
}

#md-body hr {
  height: 2px;
  background: var(--hr-color);
  border: none;
  margin: 24px 0;
}

/* ── Code ──────────────────────────────────────────── */
#md-body code {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 85%;
  background: var(--code-bg);
  color: var(--code-text);
  padding: 0.2em 0.4em;
  border-radius: 4px;
}
#md-body pre.hljs {
  background: var(--code-bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  overflow-x: auto;
  margin-bottom: 16px;
  position: relative;
}
#md-body pre.hljs code {
  background: none;
  padding: 0;
  font-size: 14px;
  line-height: 1.5;
}

.copy-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  color: var(--text-secondary);
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
}
#md-body pre.hljs:hover .copy-btn { opacity: 1; }

/* ── Blockquotes ───────────────────────────────────── */
#md-body blockquote {
  border-left: 4px solid var(--blockquote-border);
  padding: 8px 16px;
  margin: 0 0 16px;
  color: var(--blockquote-text);
}
#md-body blockquote > :last-child { margin-bottom: 0; }

/* ── Lists ─────────────────────────────────────────── */
#md-body ul, #md-body ol {
  padding-left: 2em;
  margin-bottom: 16px;
}
#md-body li { margin-bottom: 4px; }
#md-body li > p { margin-bottom: 8px; }

#md-body .task-list-item { list-style: none; margin-left: -1.5em; }
#md-body .task-list-item input { margin-right: 0.5em; }

/* ── Tables ────────────────────────────────────────── */
#md-body table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 16px;
}
#md-body th, #md-body td {
  border: 1px solid var(--table-border);
  padding: 8px 12px;
  text-align: left;
}
#md-body th { background: var(--bg-secondary); font-weight: 600; }
#md-body tr:nth-child(even) { background: var(--table-stripe); }

/* ── Keyboard ──────────────────────────────────────── */
#md-body kbd {
  display: inline-block;
  padding: 2px 6px;
  font-size: 12px;
  font-family: monospace;
  background: var(--kbd-bg);
  border: 1px solid var(--kbd-border);
  border-radius: 4px;
  box-shadow: 0 1px 0 var(--kbd-border);
}

/* ── Header anchor links ──────────────────────────── */
#md-body .header-anchor {
  color: inherit;
  text-decoration: none;
}
#md-body .header-anchor:hover {
  color: var(--link);
  text-decoration: underline;
}

/* ── Footnotes ─────────────────────────────────────── */
#md-body .footnotes-sep { margin-top: 32px; }
#md-body .footnotes { font-size: 14px; color: var(--text-secondary); }
#md-body .footnotes ol { padding-left: 1.5em; }
#md-body .footnote-ref a { color: var(--link); font-weight: 600; }
#md-body .footnote-backref { text-decoration: none; color: var(--link); }

/* ── Mermaid ───────────────────────────────────────── */
#md-body pre.mermaid {
  background: transparent;
  border: none;
  text-align: center;
  padding: 16px 0;
}

/* ── Math (KaTeX) ──────────────────────────────────── */
.math-inline { font-size: 1em; }
.math-block {
  display: block;
  text-align: center;
  margin: 16px 0;
  overflow-x: auto;
}
.math-inline .katex, .math-block .katex { color: var(--text); }

/* ── Emoji ─────────────────────────────────────────── */
#md-body .emoji { font-style: normal; }

/* ── Reading Progress Bar ──────────────────────────── */
.progress-bar {
  position: fixed;
  top: 0;
  left: 0;
  width: 0%;
  height: 3px;
  background: var(--link);
  z-index: 1000;
  transition: width 0.1s linear;
}

/* ── Back to Top ───────────────────────────────────── */
.back-to-top {
  position: fixed;
  bottom: 32px;
  right: 32px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  color: var(--text);
  font-size: 18px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s, transform 0.25s, background 0.15s;
  transform: translateY(8px);
  box-shadow: var(--shadow);
  z-index: 999;
}
.back-to-top.visible {
  opacity: 1;
  pointer-events: auto;
  transform: translateY(0);
}
.back-to-top:hover { background: var(--border); }

/* ── Settings Modal ────────────────────────────────── */
.settings-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.4);
  z-index: 2000;
  display: none;
  align-items: center;
  justify-content: center;
}
.settings-overlay.open { display: flex; }

.settings-panel {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 24px 28px;
  width: 340px;
  max-width: 90vw;
  box-shadow: 0 8px 32px rgba(0,0,0,0.18);
}
.settings-panel h3 {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 20px;
  color: var(--text);
}
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.setting-row label {
  font-size: 14px;
  color: var(--text);
  font-weight: 500;
}
.setting-controls {
  display: flex;
  align-items: center;
  gap: 8px;
}
.setting-controls button {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg-secondary);
  color: var(--text);
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;
}
.setting-controls button:hover { background: var(--border); }
.setting-value {
  font-size: 13px;
  color: var(--text-secondary);
  min-width: 44px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.settings-footer {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
}
.settings-footer button {
  padding: 6px 16px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg-secondary);
  color: var(--text);
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
}
.settings-footer button:hover { background: var(--border); }
.settings-footer button.primary {
  background: var(--link);
  color: #fff;
  border-color: var(--link);
}
.settings-footer button.primary:hover { opacity: 0.9; }

/* ── Responsive ────────────────────────────────────── */
@media (max-width: 900px) {
  .sidebar { display: none; }
  .content { padding: 24px 20px 48px; }
}

/* ── Print ─────────────────────────────────────────── */
@media print {
  .sidebar, .toolbar, .back-to-top, .progress-bar, .settings-overlay { display: none !important; }
  .content { max-width: 100%; padding: 0; }
  body { background: white; color: black; }
  #md-body a { color: inherit; text-decoration: underline; }
  #md-body pre.hljs { border-color: #ddd; }
}

/* ── highlight.js ──────────────────────────────────── */
.hljs { color: var(--code-text); }
.hljs-keyword, .hljs-selector-tag, .hljs-literal, .hljs-section, .hljs-link { color: #cf222e; }
.hljs-string, .hljs-title, .hljs-name, .hljs-type, .hljs-attribute, .hljs-symbol,
.hljs-bullet, .hljs-addition, .hljs-variable, .hljs-template-tag, .hljs-template-variable { color: #0550ae; }
.hljs-comment, .hljs-quote, .hljs-deletion, .hljs-meta { color: #6e7781; }
.hljs-number { color: #0550ae; }
.hljs-built_in { color: #953800; }

[data-theme="dark"] .hljs-keyword, [data-theme="dark"] .hljs-selector-tag,
[data-theme="dark"] .hljs-literal, [data-theme="dark"] .hljs-section,
[data-theme="dark"] .hljs-link { color: #ff7b72; }
[data-theme="dark"] .hljs-string, [data-theme="dark"] .hljs-title,
[data-theme="dark"] .hljs-name, [data-theme="dark"] .hljs-type,
[data-theme="dark"] .hljs-attribute, [data-theme="dark"] .hljs-symbol,
[data-theme="dark"] .hljs-bullet, [data-theme="dark"] .hljs-addition,
[data-theme="dark"] .hljs-variable, [data-theme="dark"] .hljs-template-tag,
[data-theme="dark"] .hljs-template-variable { color: #79c0ff; }
[data-theme="dark"] .hljs-comment, [data-theme="dark"] .hljs-quote,
[data-theme="dark"] .hljs-deletion, [data-theme="dark"] .hljs-meta { color: #8b949e; }
[data-theme="dark"] .hljs-number { color: #79c0ff; }
[data-theme="dark"] .hljs-built_in { color: #ffa657; }
</style>
</head>
<body>
<div class="progress-bar" id="progress-bar"></div>

<div class="layout">

${hasToc ? `
<aside class="sidebar">
  <h3>Table of Contents</h3>
  <nav id="toc-nav">${tocHTML}</nav>
</aside>` : ''}

<main class="content">
  <div class="toolbar">
    <span class="toolbar-stats" id="doc-stats">${wordCount.toLocaleString()} words &middot; ${readingTime} min read</span>
    <button onclick="openSettings()" title="Display settings">Settings</button>
    <button onclick="toggleTheme()" title="Toggle dark/light mode">Theme</button>
    <button onclick="downloadHTML()" title="Download as HTML file">Download HTML</button>
    <button onclick="window.print()" title="Print / Save as PDF">Print</button>
  </div>
  <article id="md-body">${body}</article>
</main>

</div>

<button class="back-to-top" id="back-to-top" onclick="window.scrollTo({top:0})" title="Back to top">&uarr;</button>

<div class="settings-overlay" id="settings-overlay" onclick="if(event.target===this)closeSettings()">
  <div class="settings-panel">
    <h3>Display Settings</h3>
    <div class="setting-row">
      <label>Font Size</label>
      <div class="setting-controls">
        <button onclick="adjustSetting('fontSize',-1)">-</button>
        <span class="setting-value" id="val-fontSize">16px</span>
        <button onclick="adjustSetting('fontSize',1)">+</button>
      </div>
    </div>
    <div class="setting-row">
      <label>Line Height</label>
      <div class="setting-controls">
        <button onclick="adjustSetting('lineHeight',-0.1)">-</button>
        <span class="setting-value" id="val-lineHeight">1.6</span>
        <button onclick="adjustSetting('lineHeight',0.1)">+</button>
      </div>
    </div>
    <div class="setting-row">
      <label>Content Width</label>
      <div class="setting-controls">
        <button onclick="adjustSetting('maxWidth',-50)">-</button>
        <span class="setting-value" id="val-maxWidth">900px</span>
        <button onclick="adjustSetting('maxWidth',50)">+</button>
      </div>
    </div>
    <div class="settings-footer">
      <button onclick="resetSettings()">Reset</button>
      <button class="primary" onclick="closeSettings()">Done</button>
    </div>
  </div>
</div>

<script>
/* ── Theme Toggle ──────────────────────────────────── */
function toggleTheme() {
  var html = document.documentElement;
  var current = html.getAttribute('data-theme');
  if (current === 'dark') html.setAttribute('data-theme', 'light');
  else if (current === 'light') html.setAttribute('data-theme', 'dark');
  else {
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    html.setAttribute('data-theme', prefersDark ? 'light' : 'dark');
  }
  if (typeof mermaid !== 'undefined') {
    var isDark = html.getAttribute('data-theme') === 'dark';
    mermaid.initialize({ theme: isDark ? 'dark' : 'default' });
    mermaid.run();
  }
}

/* ── Copy Buttons ──────────────────────────────────── */
function addCopyButtons() {
  document.querySelectorAll('#md-body pre.hljs').forEach(function(pre) {
    if (pre.querySelector('.copy-btn')) return;
    var btn = document.createElement('button');
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', function() {
      var code = pre.querySelector('code');
      navigator.clipboard.writeText(code.textContent).then(function() {
        btn.textContent = 'Copied!';
        setTimeout(function() { btn.textContent = 'Copy'; }, 1500);
      });
    });
    pre.appendChild(btn);
  });
}
addCopyButtons();

/* ── Progress Bar + Back to Top ────────────────────── */
(function() {
  var bar = document.getElementById('progress-bar');
  var btn = document.getElementById('back-to-top');
  window.addEventListener('scroll', function() {
    var scrollTop = window.scrollY;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + '%';
    btn.classList.toggle('visible', scrollTop > 300);
  }, { passive: true });
})();

/* ── Settings Modal ────────────────────────────────── */
var displaySettings = {
  fontSize: 16,
  lineHeight: 1.6,
  maxWidth: 900
};

function loadSettings() {
  try {
    var saved = localStorage.getItem('mdPreviewSettings');
    if (saved) displaySettings = JSON.parse(saved);
  } catch(e) {}
  applySettings();
}

function saveSettings() {
  try { localStorage.setItem('mdPreviewSettings', JSON.stringify(displaySettings)); } catch(e) {}
}

function applySettings() {
  var content = document.querySelector('.content');
  content.style.fontSize = displaySettings.fontSize + 'px';
  content.style.lineHeight = displaySettings.lineHeight;
  content.style.maxWidth = displaySettings.maxWidth + 'px';
  document.getElementById('val-fontSize').textContent = displaySettings.fontSize + 'px';
  document.getElementById('val-lineHeight').textContent = displaySettings.lineHeight.toFixed(1);
  document.getElementById('val-maxWidth').textContent = displaySettings.maxWidth + 'px';
}

function adjustSetting(key, delta) {
  displaySettings[key] = Math.round((displaySettings[key] + delta) * 10) / 10;
  if (key === 'fontSize') displaySettings[key] = Math.max(10, Math.min(28, displaySettings[key]));
  if (key === 'lineHeight') displaySettings[key] = Math.max(1.0, Math.min(3.0, displaySettings[key]));
  if (key === 'maxWidth') displaySettings[key] = Math.max(500, Math.min(1600, displaySettings[key]));
  applySettings();
  saveSettings();
}

function resetSettings() {
  displaySettings = { fontSize: 16, lineHeight: 1.6, maxWidth: 900 };
  applySettings();
  saveSettings();
}

function openSettings() {
  document.getElementById('settings-overlay').classList.add('open');
}

function closeSettings() {
  document.getElementById('settings-overlay').classList.remove('open');
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeSettings();
});

/* ── Download as HTML ──────────────────────────────── */
function downloadHTML() {
  var clone = document.documentElement.cloneNode(true);
  clone.querySelectorAll('.toolbar, .back-to-top, .progress-bar, .settings-overlay, script').forEach(function(el) { el.remove(); });
  var html = '<!DOCTYPE html>' + clone.outerHTML;
  var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (document.title || 'document') + '.html';
  a.click();
  URL.revokeObjectURL(a.href);
}

loadSettings();
</script>

${mermaidCDN}
${liveReloadScript}

</body>
</html>`;
}

/* ── Folder View ─────────────────────────────────────── */

interface FolderTemplateOptions {
  folderName: string;
  folderPath: string;
  files: Array<{ abs: string; rel: string }>;
  theme: string;
  hasMermaid: boolean;
  hasMath: boolean;
}

export function buildFolderHTML(opts: FolderTemplateOptions): string {
  const { folderName, folderPath, files, theme, hasMermaid, hasMath } = opts;

  const mermaidCDN = hasMermaid
    ? `<script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></script>`
    : '';

  const katexCDN = hasMath
    ? `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.css">
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.21/dist/katex.min.js"></script>`
    : '';

  return `<!DOCTYPE html>
<html lang="en" data-theme="${theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(folderName)}</title>
${katexCDN}
<style>

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root, [data-theme="light"] {
  --bg: #ffffff; --bg-secondary: #f6f8fa; --text: #1f2328; --text-secondary: #656d76;
  --border: #d0d7de; --link: #0969da; --code-bg: #eff1f3; --code-text: #1f2328;
  --blockquote-border: #d0d7de; --blockquote-text: #656d76; --table-border: #d0d7de;
  --table-stripe: #f6f8fa; --sidebar-bg: #f6f8fa; --sidebar-border: #d0d7de;
  --toc-active: #0969da; --shadow: 0 1px 3px rgba(0,0,0,0.08);
  --kbd-bg: #f6f8fa; --kbd-border: #d0d7de; --hr-color: #d0d7de;
}
[data-theme="dark"] {
  --bg: #0d1117; --bg-secondary: #161b22; --text: #e6edf3; --text-secondary: #8b949e;
  --border: #30363d; --link: #58a6ff; --code-bg: #161b22; --code-text: #e6edf3;
  --blockquote-border: #30363d; --blockquote-text: #8b949e; --table-border: #30363d;
  --table-stripe: #161b22; --sidebar-bg: #161b22; --sidebar-border: #30363d;
  --toc-active: #58a6ff; --shadow: 0 1px 3px rgba(0,0,0,0.3);
  --kbd-bg: #161b22; --kbd-border: #30363d; --hr-color: #30363d;
}
@media (prefers-color-scheme: dark) {
  [data-theme="auto"] {
    --bg: #0d1117; --bg-secondary: #161b22; --text: #e6edf3; --text-secondary: #8b949e;
    --border: #30363d; --link: #58a6ff; --code-bg: #161b22; --code-text: #e6edf3;
    --blockquote-border: #30363d; --blockquote-text: #8b949e; --table-border: #30363d;
    --table-stripe: #161b22; --sidebar-bg: #161b22; --sidebar-border: #30363d;
    --toc-active: #58a6ff; --shadow: 0 1px 3px rgba(0,0,0,0.3);
    --kbd-bg: #161b22; --kbd-border: #30363d; --hr-color: #30363d;
  }
}

html { scroll-behavior: smooth; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  font-size: 16px; line-height: 1.6; color: var(--text); background: var(--bg);
  display: flex; min-height: 100vh;
}
.layout { display: flex; width: 100%; max-width: 1440px; margin: 0 auto; }

/* ── Content ──────────────────────────────── */
.content { flex: 1; min-width: 0; max-width: 900px; padding: 32px 48px 64px; }

.toolbar {
  display: flex; align-items: center; gap: 8px; padding: 8px 0;
  margin-bottom: 16px; border-bottom: 1px solid var(--border); flex-wrap: wrap;
}
.toolbar-stats { font-size: 13px; color: var(--text-secondary); margin-right: auto; }
.toolbar button {
  background: var(--bg-secondary); border: 1px solid var(--border); color: var(--text);
  padding: 5px 12px; border-radius: 6px; cursor: pointer; font-size: 13px; transition: background 0.15s;
}
.toolbar button:hover { background: var(--border); }

/* ── Tab Bar ──────────────────────────────── */
.tab-bar {
  display: flex; background: var(--bg-secondary); border-bottom: 1px solid var(--border);
  overflow-x: auto; flex-shrink: 0; margin: 0 -48px; padding: 0 48px;
  scrollbar-width: thin;
}
.tab-bar:empty { display: none; }
.tab {
  display: flex; align-items: center; gap: 8px; padding: 8px 16px; font-size: 13px;
  cursor: pointer; white-space: nowrap; color: var(--text-secondary);
  border-bottom: 2px solid transparent; transition: background 0.15s, color 0.15s;
  flex-shrink: 0;
}
.tab:hover { background: var(--bg); color: var(--text); }
.tab.active { color: var(--text); background: var(--bg); border-bottom-color: var(--link); font-weight: 500; }
.tab-close {
  display: flex; align-items: center; justify-content: center;
  width: 18px; height: 18px; border-radius: 4px; font-size: 14px; line-height: 1;
  opacity: 0; transition: opacity 0.15s, background 0.15s;
}
.tab:hover .tab-close, .tab.active .tab-close { opacity: 0.6; }
.tab-close:hover { opacity: 1 !important; background: var(--border); }

/* ── Right Sidebar ────────────────────────── */
.right-sidebar {
  width: 280px; min-width: 280px; padding: 20px 16px;
  border-left: 1px solid var(--sidebar-border); background: var(--sidebar-bg);
  position: sticky; top: 0; height: 100vh; overflow-y: auto; font-size: 13px;
  display: flex; flex-direction: column;
}
.right-sidebar h3 {
  font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em;
  color: var(--text-secondary); margin-bottom: 12px; font-weight: 600;
}
.file-browser-section { margin-bottom: 24px; flex-shrink: 0; }
.toc-section { flex: 1; min-height: 0; overflow-y: auto; }
.sidebar-divider { height: 1px; background: var(--sidebar-border); margin: 0 0 16px; }

/* ── File Tree ────────────────────────────── */
.tree-file {
  display: block; padding: 5px 8px; color: var(--text-secondary); text-decoration: none;
  border-radius: 4px; cursor: pointer; font-size: 13px; transition: background 0.15s, color 0.15s;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.tree-file:hover { background: var(--border); color: var(--text); }
.tree-file.active { color: var(--toc-active); font-weight: 600; background: color-mix(in srgb, var(--toc-active) 10%, transparent); }
.tree-file::before { content: ''; display: inline-block; width: 14px; height: 14px; margin-right: 6px;
  background: var(--text-secondary); vertical-align: -2px; mask-size: contain;
  -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.75 1.5a.25.25 0 00-.25.25v11.5c0 .138.112.25.25.25h8.5a.25.25 0 00.25-.25V4.664a.25.25 0 00-.073-.177l-2.914-2.914a.25.25 0 00-.177-.073H3.75z'/%3E%3C/svg%3E");
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M3.75 1.5a.25.25 0 00-.25.25v11.5c0 .138.112.25.25.25h8.5a.25.25 0 00.25-.25V4.664a.25.25 0 00-.073-.177l-2.914-2.914a.25.25 0 00-.177-.073H3.75z'/%3E%3C/svg%3E");
}
.tree-folder-label {
  display: flex; align-items: center; padding: 5px 8px; color: var(--text); cursor: pointer;
  font-size: 13px; font-weight: 500; user-select: none; border-radius: 4px;
}
.tree-folder-label:hover { background: var(--border); }
.tree-icon { font-size: 10px; width: 14px; text-align: center; margin-right: 4px; flex-shrink: 0; }
.tree-folder-content { }

/* ── TOC ──────────────────────────────────── */
.toc-link {
  display: block; padding: 4px 8px; color: var(--text-secondary); text-decoration: none;
  border-radius: 4px; transition: background 0.15s, color 0.15s;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.toc-link:hover { background: var(--border); color: var(--text); }
.toc-link.active { color: var(--toc-active); font-weight: 600; }

/* ── Typography ───────────────────────────── */
#md-body h1, #md-body h2, #md-body h3, #md-body h4, #md-body h5, #md-body h6 {
  margin-top: 24px; margin-bottom: 16px; font-weight: 600; line-height: 1.25;
}
#md-body h1 { font-size: 2em; padding-bottom: 0.3em; border-bottom: 1px solid var(--border); }
#md-body h2 { font-size: 1.5em; padding-bottom: 0.3em; border-bottom: 1px solid var(--border); }
#md-body h3 { font-size: 1.25em; }
#md-body h4 { font-size: 1em; }
#md-body p { margin-bottom: 16px; }
#md-body a { color: var(--link); text-decoration: none; }
#md-body a:hover { text-decoration: underline; }
#md-body strong { font-weight: 600; }
#md-body img { max-width: 100%; height: auto; border-radius: 6px; box-shadow: var(--shadow); }
#md-body hr { height: 2px; background: var(--hr-color); border: none; margin: 24px 0; }
#md-body code {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace; font-size: 85%;
  background: var(--code-bg); color: var(--code-text); padding: 0.2em 0.4em; border-radius: 4px;
}
#md-body pre.hljs {
  background: var(--code-bg); border: 1px solid var(--border); border-radius: 8px;
  padding: 16px; overflow-x: auto; margin-bottom: 16px; position: relative;
}
#md-body pre.hljs code { background: none; padding: 0; font-size: 14px; line-height: 1.5; }
.copy-btn {
  position: absolute; top: 8px; right: 8px; background: var(--bg-secondary);
  border: 1px solid var(--border); color: var(--text-secondary); padding: 2px 8px;
  border-radius: 4px; font-size: 12px; cursor: pointer; opacity: 0; transition: opacity 0.2s;
}
#md-body pre.hljs:hover .copy-btn { opacity: 1; }
#md-body blockquote {
  border-left: 4px solid var(--blockquote-border); padding: 8px 16px;
  margin: 0 0 16px; color: var(--blockquote-text);
}
#md-body blockquote > :last-child { margin-bottom: 0; }
#md-body ul, #md-body ol { padding-left: 2em; margin-bottom: 16px; }
#md-body li { margin-bottom: 4px; }
#md-body li > p { margin-bottom: 8px; }
#md-body .task-list-item { list-style: none; margin-left: -1.5em; }
#md-body .task-list-item input { margin-right: 0.5em; }
#md-body table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
#md-body th, #md-body td { border: 1px solid var(--table-border); padding: 8px 12px; text-align: left; }
#md-body th { background: var(--bg-secondary); font-weight: 600; }
#md-body tr:nth-child(even) { background: var(--table-stripe); }
#md-body kbd {
  display: inline-block; padding: 2px 6px; font-size: 12px; font-family: monospace;
  background: var(--kbd-bg); border: 1px solid var(--kbd-border); border-radius: 4px;
  box-shadow: 0 1px 0 var(--kbd-border);
}
#md-body .header-anchor { color: inherit; text-decoration: none; }
#md-body .header-anchor:hover { color: var(--link); text-decoration: underline; }
#md-body .footnotes-sep { margin-top: 32px; }
#md-body .footnotes { font-size: 14px; color: var(--text-secondary); }
#md-body .footnotes ol { padding-left: 1.5em; }
#md-body .footnote-ref a { color: var(--link); font-weight: 600; }
#md-body .footnote-backref { text-decoration: none; color: var(--link); }
#md-body pre.mermaid { background: transparent; border: none; text-align: center; padding: 16px 0; }
.math-inline { font-size: 1em; }
.math-block { display: block; text-align: center; margin: 16px 0; overflow-x: auto; }
.math-inline .katex, .math-block .katex { color: var(--text); }
#md-body .emoji { font-style: normal; }

.progress-bar {
  position: fixed; top: 0; left: 0; width: 0%; height: 3px;
  background: var(--link); z-index: 1000; transition: width 0.1s linear;
}
.back-to-top {
  position: fixed; bottom: 32px; right: 320px; width: 40px; height: 40px; border-radius: 50%;
  background: var(--bg-secondary); border: 1px solid var(--border); color: var(--text);
  font-size: 18px; cursor: pointer; display: flex; align-items: center; justify-content: center;
  opacity: 0; pointer-events: none; transition: opacity 0.25s, transform 0.25s;
  transform: translateY(8px); box-shadow: var(--shadow); z-index: 999;
}
.back-to-top.visible { opacity: 1; pointer-events: auto; transform: translateY(0); }
.back-to-top:hover { background: var(--border); }

.loading-placeholder {
  display: flex; align-items: center; justify-content: center;
  min-height: 200px; color: var(--text-secondary); font-size: 15px;
}

/* ── Settings Modal ───────────────────────── */
.settings-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 2000; display: none;
  align-items: center; justify-content: center;
}
.settings-overlay.open { display: flex; }
.settings-panel {
  background: var(--bg); border: 1px solid var(--border); border-radius: 12px;
  padding: 24px 28px; width: 340px; max-width: 90vw; box-shadow: 0 8px 32px rgba(0,0,0,0.18);
}
.settings-panel h3 { font-size: 16px; font-weight: 600; margin-bottom: 20px; color: var(--text); }
.setting-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.setting-row label { font-size: 14px; color: var(--text); font-weight: 500; }
.setting-controls { display: flex; align-items: center; gap: 8px; }
.setting-controls button {
  width: 30px; height: 30px; border-radius: 6px; border: 1px solid var(--border);
  background: var(--bg-secondary); color: var(--text); font-size: 16px; cursor: pointer;
  display: flex; align-items: center; justify-content: center; transition: background 0.15s;
}
.setting-controls button:hover { background: var(--border); }
.setting-value { font-size: 13px; color: var(--text-secondary); min-width: 44px; text-align: center; font-variant-numeric: tabular-nums; }
.settings-footer { margin-top: 20px; display: flex; justify-content: space-between; }
.settings-footer button {
  padding: 6px 16px; border-radius: 6px; border: 1px solid var(--border);
  background: var(--bg-secondary); color: var(--text); font-size: 13px; cursor: pointer; transition: background 0.15s;
}
.settings-footer button:hover { background: var(--border); }
.settings-footer button.primary { background: var(--link); color: #fff; border-color: var(--link); }
.settings-footer button.primary:hover { opacity: 0.9; }

@media (max-width: 900px) {
  .right-sidebar { display: none; }
  .content { padding: 24px 20px 48px; }
  .back-to-top { right: 32px; }
}
@media print {
  .right-sidebar, .tab-bar, .toolbar, .back-to-top, .progress-bar, .settings-overlay { display: none !important; }
  .content { max-width: 100%; padding: 0; }
  body { background: white; color: black; }
  #md-body a { color: inherit; text-decoration: underline; }
  #md-body pre.hljs { border-color: #ddd; }
}

.hljs { color: var(--code-text); }
.hljs-keyword, .hljs-selector-tag, .hljs-literal, .hljs-section, .hljs-link { color: #cf222e; }
.hljs-string, .hljs-title, .hljs-name, .hljs-type, .hljs-attribute, .hljs-symbol,
.hljs-bullet, .hljs-addition, .hljs-variable, .hljs-template-tag, .hljs-template-variable { color: #0550ae; }
.hljs-comment, .hljs-quote, .hljs-deletion, .hljs-meta { color: #6e7781; }
.hljs-number { color: #0550ae; }
.hljs-built_in { color: #953800; }
[data-theme="dark"] .hljs-keyword, [data-theme="dark"] .hljs-selector-tag,
[data-theme="dark"] .hljs-literal, [data-theme="dark"] .hljs-section,
[data-theme="dark"] .hljs-link { color: #ff7b72; }
[data-theme="dark"] .hljs-string, [data-theme="dark"] .hljs-title,
[data-theme="dark"] .hljs-name, [data-theme="dark"] .hljs-type,
[data-theme="dark"] .hljs-attribute, [data-theme="dark"] .hljs-symbol,
[data-theme="dark"] .hljs-bullet, [data-theme="dark"] .hljs-addition,
[data-theme="dark"] .hljs-variable, [data-theme="dark"] .hljs-template-tag,
[data-theme="dark"] .hljs-template-variable { color: #79c0ff; }
[data-theme="dark"] .hljs-comment, [data-theme="dark"] .hljs-quote,
[data-theme="dark"] .hljs-deletion, [data-theme="dark"] .hljs-meta { color: #8b949e; }
[data-theme="dark"] .hljs-number { color: #79c0ff; }
[data-theme="dark"] .hljs-built_in { color: #ffa657; }
</style>
</head>
<body>
<div class="progress-bar" id="progress-bar"></div>

<div class="layout">

<main class="content">
  <div class="tab-bar" id="tab-bar"></div>
  <div class="toolbar">
    <span class="toolbar-stats" id="doc-stats"></span>
    <button onclick="openSettings()">Settings</button>
    <button onclick="toggleTheme()">Theme</button>
    <button onclick="window.print()">Print</button>
  </div>
  <article id="md-body">
    <div class="loading-placeholder">Loading&hellip;</div>
  </article>
</main>

<aside class="right-sidebar">
  <div class="file-browser-section">
    <h3>${escapeHTML(folderName)}</h3>
    <div id="file-tree"></div>
  </div>
  <div class="sidebar-divider"></div>
  <div class="toc-section" id="toc-section" style="display:none">
    <h3>On This Page</h3>
    <nav id="toc-nav"></nav>
  </div>
</aside>

</div>

<button class="back-to-top" id="back-to-top" onclick="window.scrollTo({top:0})">&uarr;</button>

<div class="settings-overlay" id="settings-overlay" onclick="if(event.target===this)closeSettings()">
  <div class="settings-panel">
    <h3>Display Settings</h3>
    <div class="setting-row">
      <label>Font Size</label>
      <div class="setting-controls">
        <button onclick="adjustSetting('fontSize',-1)">-</button>
        <span class="setting-value" id="val-fontSize">16px</span>
        <button onclick="adjustSetting('fontSize',1)">+</button>
      </div>
    </div>
    <div class="setting-row">
      <label>Line Height</label>
      <div class="setting-controls">
        <button onclick="adjustSetting('lineHeight',-0.1)">-</button>
        <span class="setting-value" id="val-lineHeight">1.6</span>
        <button onclick="adjustSetting('lineHeight',0.1)">+</button>
      </div>
    </div>
    <div class="setting-row">
      <label>Content Width</label>
      <div class="setting-controls">
        <button onclick="adjustSetting('maxWidth',-50)">-</button>
        <span class="setting-value" id="val-maxWidth">900px</span>
        <button onclick="adjustSetting('maxWidth',50)">+</button>
      </div>
    </div>
    <div class="settings-footer">
      <button onclick="resetSettings()">Reset</button>
      <button class="primary" onclick="closeSettings()">Done</button>
    </div>
  </div>
</div>

${mermaidCDN}

<script>
var FOLDER_FILES = ${JSON.stringify(files)};
var FOLDER_NAME = ${JSON.stringify(escapeHTML(folderName))};
var currentFile = null;
var openTabs = [];
var activeTabPath = null;

/* ── File Tree ────────────────────────────── */
function buildFileTree() {
  var root = { children: {}, files: [] };
  FOLDER_FILES.forEach(function(f) {
    var parts = f.rel.replace(/\\\\/g, '/').split('/');
    var node = root;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!node.children[parts[i]]) node.children[parts[i]] = { children: {}, files: [] };
      node = node.children[parts[i]];
    }
    node.files.push({ name: parts[parts.length - 1], abs: f.abs, rel: f.rel });
  });
  var container = document.getElementById('file-tree');
  renderTreeNode(root, container, 0);
}

function renderTreeNode(node, container, depth) {
  var folderNames = Object.keys(node.children).sort();
  var files = node.files.slice().sort(function(a, b) {
    if (a.name.toLowerCase() === 'readme.md') return -1;
    if (b.name.toLowerCase() === 'readme.md') return 1;
    return a.name.localeCompare(b.name);
  });

  folderNames.forEach(function(name) {
    var folder = node.children[name];
    var wrapper = document.createElement('div');

    var label = document.createElement('div');
    label.className = 'tree-folder-label';
    label.style.paddingLeft = (depth * 16) + 'px';
    label.innerHTML = '<span class="tree-icon">&#9662;</span> ' + name;

    var content = document.createElement('div');
    content.className = 'tree-folder-content';

    label.onclick = function() {
      var open = content.style.display !== 'none';
      content.style.display = open ? 'none' : '';
      label.querySelector('.tree-icon').innerHTML = open ? '&#9656;' : '&#9662;';
    };

    wrapper.appendChild(label);
    wrapper.appendChild(content);
    container.appendChild(wrapper);
    renderTreeNode(folder, content, depth + 1);
  });

  files.forEach(function(file) {
    var el = document.createElement('a');
    el.className = 'tree-file';
    el.style.paddingLeft = (depth * 16 + 8) + 'px';
    el.textContent = file.name;
    el.href = '#';
    el.dataset.abs = file.abs;
    el.onclick = function(e) { e.preventDefault(); openFileAsTab(file.abs); };
    container.appendChild(el);
  });
}

/* ── Tab Management ───────────────────────── */
function openFileAsTab(absPath) {
  var existing = openTabs.find(function(t) { return t.abs === absPath; });
  if (existing) {
    switchTab(absPath);
    return;
  }

  var fileName = absPath.split(/[\\\\/]/).pop() || '';
  var tab = { abs: absPath, name: fileName, data: null, scrollPos: 0 };
  openTabs.push(tab);

  fetch('/api/render?file=' + encodeURIComponent(absPath))
    .then(function(r) { return r.json(); })
    .then(function(data) {
      tab.data = data;
      switchTab(absPath);
    });
}

function switchTab(absPath) {
  var prevTab = openTabs.find(function(t) { return t.abs === activeTabPath; });
  if (prevTab) { prevTab.scrollPos = window.scrollY; }

  activeTabPath = absPath;
  currentFile = absPath;

  var tab = openTabs.find(function(t) { return t.abs === absPath; });
  if (!tab || !tab.data) return;

  document.getElementById('md-body').innerHTML = tab.data.html;
  updateToc(tab.data.toc);
  updateStats(tab.data.wordCount, tab.data.readingTime);
  addCopyButtons();
  renderSpecial(tab.data);
  setupTocScroll();
  renderTabBar();
  updateActiveFileInTree();
  window.scrollTo({ top: tab.scrollPos || 0 });
  document.title = tab.name + ' \\u2014 ' + FOLDER_NAME;
}

function closeTab(absPath) {
  var idx = openTabs.findIndex(function(t) { return t.abs === absPath; });
  if (idx === -1) return;

  openTabs.splice(idx, 1);

  if (activeTabPath === absPath) {
    if (openTabs.length === 0) {
      activeTabPath = null;
      currentFile = null;
      document.getElementById('md-body').innerHTML = '<div class="loading-placeholder">Select a file from the sidebar</div>';
      document.getElementById('toc-section').style.display = 'none';
      document.getElementById('doc-stats').textContent = '';
      document.title = FOLDER_NAME;
      renderTabBar();
      updateActiveFileInTree();
      return;
    }
    var newIdx = Math.min(idx, openTabs.length - 1);
    switchTab(openTabs[newIdx].abs);
    return;
  }

  renderTabBar();
}

function renderTabBar() {
  var bar = document.getElementById('tab-bar');
  bar.innerHTML = '';

  openTabs.forEach(function(tab) {
    var el = document.createElement('div');
    el.className = 'tab' + (tab.abs === activeTabPath ? ' active' : '');

    var nameSpan = document.createElement('span');
    nameSpan.textContent = tab.name;

    var closeBtn = document.createElement('span');
    closeBtn.className = 'tab-close';
    closeBtn.innerHTML = '&times;';
    closeBtn.onclick = function(e) { e.stopPropagation(); closeTab(tab.abs); };

    el.onclick = function() { switchTab(tab.abs); };
    el.appendChild(nameSpan);
    el.appendChild(closeBtn);
    bar.appendChild(el);
  });
}

function updateActiveFileInTree() {
  document.querySelectorAll('.tree-file').forEach(function(f) {
    f.classList.toggle('active', f.dataset.abs === activeTabPath);
  });
}

/* ── Rendering Helpers ────────────────────── */
function renderSpecial(data) {
  if (typeof mermaid !== 'undefined' && data.hasMermaid) {
    mermaid.run();
  }
  if (typeof katex !== 'undefined' && data.hasMath) {
    document.querySelectorAll('.math-inline').forEach(function(el) {
      katex.render(el.textContent, el, { throwOnError: false, displayMode: false });
    });
    document.querySelectorAll('.math-block').forEach(function(el) {
      katex.render(el.textContent, el, { throwOnError: false, displayMode: true });
    });
  }
}

function updateToc(toc) {
  var section = document.getElementById('toc-section');
  var nav = document.getElementById('toc-nav');
  if (!toc || toc.length === 0) {
    section.style.display = 'none';
    return;
  }
  section.style.display = '';
  nav.innerHTML = toc.map(function(entry) {
    var indent = (entry.level - 1) * 16;
    return '<a class="toc-link" href="#' + entry.id + '" style="padding-left:' + indent + 'px">' + entry.text + '</a>';
  }).join('');
}

function updateStats(wc, rt) {
  var el = document.getElementById('doc-stats');
  if (el) el.textContent = (wc || 0).toLocaleString() + ' words \\u00b7 ' + (rt || 0) + ' min read';
}

function setupTocScroll() {
  var headings = document.querySelectorAll('#md-body h1, #md-body h2, #md-body h3, #md-body h4, #md-body h5, #md-body h6');
  var links = document.querySelectorAll('.toc-link');
  if (!headings.length || !links.length) return;
  window._tocScrollHandler && window.removeEventListener('scroll', window._tocScrollHandler);
  window._tocScrollHandler = function() {
    var scrollPos = window.scrollY + 80;
    var cur = '';
    headings.forEach(function(h) { if (h.offsetTop <= scrollPos) cur = h.id; });
    links.forEach(function(l) { l.classList.toggle('active', l.getAttribute('href') === '#' + cur); });
  };
  window.addEventListener('scroll', window._tocScrollHandler, { passive: true });
}

/* ── SSE Live Reload ──────────────────────── */
(function() {
  var es = new EventSource('/events');
  es.addEventListener('reload', function(e) {
    var changedPath = e.data;
    var tab = openTabs.find(function(t) { return t.abs === changedPath; });
    if (!tab) return;

    fetch('/api/render?file=' + encodeURIComponent(changedPath))
      .then(function(r) { return r.json(); })
      .then(function(data) {
        tab.data = data;
        if (changedPath === activeTabPath) {
          document.getElementById('md-body').innerHTML = data.html;
          updateToc(data.toc);
          updateStats(data.wordCount, data.readingTime);
          addCopyButtons();
          renderSpecial(data);
        }
      });
  });
})();

/* ── Theme Toggle ─────────────────────────── */
function toggleTheme() {
  var html = document.documentElement;
  var current = html.getAttribute('data-theme');
  if (current === 'dark') html.setAttribute('data-theme', 'light');
  else if (current === 'light') html.setAttribute('data-theme', 'dark');
  else {
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    html.setAttribute('data-theme', prefersDark ? 'light' : 'dark');
  }
  if (typeof mermaid !== 'undefined') {
    mermaid.initialize({ startOnLoad: false, theme: html.getAttribute('data-theme') === 'dark' ? 'dark' : 'default' });
    mermaid.run();
  }
}

/* ── Copy Buttons ─────────────────────────── */
function addCopyButtons() {
  document.querySelectorAll('#md-body pre.hljs').forEach(function(pre) {
    if (pre.querySelector('.copy-btn')) return;
    var btn = document.createElement('button');
    btn.className = 'copy-btn';
    btn.textContent = 'Copy';
    btn.addEventListener('click', function() {
      navigator.clipboard.writeText(pre.querySelector('code').textContent).then(function() {
        btn.textContent = 'Copied!';
        setTimeout(function() { btn.textContent = 'Copy'; }, 1500);
      });
    });
    pre.appendChild(btn);
  });
}

/* ── Progress Bar + Back to Top ───────────── */
(function() {
  var bar = document.getElementById('progress-bar');
  var btn = document.getElementById('back-to-top');
  window.addEventListener('scroll', function() {
    var scrollTop = window.scrollY;
    var docHeight = document.documentElement.scrollHeight - window.innerHeight;
    var pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    bar.style.width = pct + '%';
    btn.classList.toggle('visible', scrollTop > 300);
  }, { passive: true });
})();

/* ── Settings ─────────────────────────────── */
var displaySettings = { fontSize: 16, lineHeight: 1.6, maxWidth: 900 };
function loadSettings() {
  try { var s = localStorage.getItem('mdPreviewSettings'); if (s) displaySettings = JSON.parse(s); } catch(e) {}
  applySettings();
}
function saveSettings() {
  try { localStorage.setItem('mdPreviewSettings', JSON.stringify(displaySettings)); } catch(e) {}
}
function applySettings() {
  var c = document.querySelector('.content');
  c.style.fontSize = displaySettings.fontSize + 'px';
  c.style.lineHeight = displaySettings.lineHeight;
  c.style.maxWidth = displaySettings.maxWidth + 'px';
  document.getElementById('val-fontSize').textContent = displaySettings.fontSize + 'px';
  document.getElementById('val-lineHeight').textContent = displaySettings.lineHeight.toFixed(1);
  document.getElementById('val-maxWidth').textContent = displaySettings.maxWidth + 'px';
}
function adjustSetting(key, delta) {
  displaySettings[key] = Math.round((displaySettings[key] + delta) * 10) / 10;
  if (key === 'fontSize') displaySettings[key] = Math.max(10, Math.min(28, displaySettings[key]));
  if (key === 'lineHeight') displaySettings[key] = Math.max(1.0, Math.min(3.0, displaySettings[key]));
  if (key === 'maxWidth') displaySettings[key] = Math.max(500, Math.min(1600, displaySettings[key]));
  applySettings(); saveSettings();
}
function resetSettings() {
  displaySettings = { fontSize: 16, lineHeight: 1.6, maxWidth: 900 };
  applySettings(); saveSettings();
}
function openSettings() { document.getElementById('settings-overlay').classList.add('open'); }
function closeSettings() { document.getElementById('settings-overlay').classList.remove('open'); }
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeSettings(); });

/* ── Keyboard shortcuts ───────────────────── */
document.addEventListener('keydown', function(e) {
  if (e.ctrlKey || e.metaKey) {
    if (e.key === 'w') {
      e.preventDefault();
      if (activeTabPath) closeTab(activeTabPath);
    }
  }
});

/* ── Mermaid Init ─────────────────────────── */
if (typeof mermaid !== 'undefined') {
  mermaid.initialize({
    startOnLoad: false,
    theme: document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'default'
  });
}

/* ── Init ─────────────────────────────────── */
loadSettings();
buildFileTree();
if (FOLDER_FILES.length > 0) openFileAsTab(FOLDER_FILES[0].abs);
</script>

</body>
</html>`;
}
