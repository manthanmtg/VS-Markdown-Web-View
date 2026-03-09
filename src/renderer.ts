import MarkdownIt from 'markdown-it';
import type Token from 'markdown-it/lib/token.mjs';
import type Renderer from 'markdown-it/lib/renderer.mjs';
import anchor from 'markdown-it-anchor';
import taskLists from 'markdown-it-task-lists';
import { full as emoji } from 'markdown-it-emoji';
import footnote from 'markdown-it-footnote';
import hljs from 'highlight.js';

const md: MarkdownIt = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  highlight(str: string, lang: string): string {
    if (lang === 'mermaid') {
      return `<pre class="mermaid">${str}</pre>`;
    }
    if (lang === 'math' || lang === 'latex' || lang === 'katex') {
      return `<div class="math-block">${str}</div>`;
    }
    if (lang && hljs.getLanguage(lang)) {
      try {
        const result = hljs.highlight(str, { language: lang, ignoreIllegals: true });
        return `<pre class="hljs"><code class="language-${lang}">${result.value}</code></pre>`;
      } catch { /* fall through */ }
    }
    return `<pre class="hljs"><code>${md.utils.escapeHtml(str)}</code></pre>`;
  },
});

md.use(anchor, {
  permalink: anchor.permalink.headerLink({ safariReaderFix: true }),
  slugify: (s: string) =>
    s.trim().toLowerCase().replace(/[\s]+/g, '-').replace(/[^\w-]/g, ''),
});

md.use(taskLists, { enabled: true });
md.use(emoji);
md.use(footnote);

// Inline math: $...$
const defaultRender = md.renderer.rules.code_inline;
md.renderer.rules.code_inline = (tokens: Token[], idx: number, options: MarkdownIt.Options, env: unknown, self: Renderer): string => {
  const token = tokens[idx];
  const content = token.content;
  if (content.startsWith('$') && content.endsWith('$') && content.length > 2) {
    return `<span class="math-inline">${md.utils.escapeHtml(content.slice(1, -1))}</span>`;
  }
  return defaultRender ? defaultRender(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
};

export interface TocEntry {
  level: number;
  id: string;
  text: string;
}

export interface RenderResult {
  html: string;
  toc: TocEntry[];
  wordCount: number;
  readingTime: number;
  hasMermaid: boolean;
  hasMath: boolean;
}

type RenderRule = (tokens: Token[], idx: number, options: MarkdownIt.Options, env: unknown, self: Renderer) => string;

export function renderMarkdown(source: string): RenderResult {
  const toc: TocEntry[] = [];

  const defaultOpen: RenderRule | undefined = md.renderer.rules.heading_open;

  md.renderer.rules.heading_open = (tokens: Token[], idx: number, options: MarkdownIt.Options, env: unknown, self: Renderer): string => {
    const token = tokens[idx];
    const level = parseInt(token.tag.slice(1), 10);
    const id = token.attrGet('id') || '';
    const inline = tokens[idx + 1];
    const text = inline?.children?.reduce((acc: string, t: Token) => acc + t.content, '') || '';
    toc.push({ level, id, text });
    return defaultOpen ? defaultOpen(tokens, idx, options, env, self) : self.renderToken(tokens, idx, options);
  };

  const html = md.render(source);

  md.renderer.rules.heading_open = defaultOpen;

  const plainText = source.replace(/```[\s\S]*?```/g, '').replace(/[#*_`\[\]()!~>|-]/g, '');
  const words = plainText.split(/\s+/).filter(w => w.length > 0);
  const wordCount = words.length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  const hasMermaid = /```mermaid/i.test(source);
  const hasMath = /\$\$.+?\$\$/s.test(source) || /`\$.+?\$`/.test(source) || /```(?:math|latex|katex)/i.test(source);

  return { html, toc, wordCount, readingTime, hasMermaid, hasMath };
}
