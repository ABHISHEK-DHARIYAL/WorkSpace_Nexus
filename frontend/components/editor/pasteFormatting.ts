import { marked } from 'marked';
import type { EditorView } from '@tiptap/pm/view';

// Block syntax or clear inline syntax. A lone * or # in ordinary text does not count.
const MARKDOWN = /^\s{0,3}(#{1,6} |[-*+] |\d+\. |> |```)|^\s*\|?\s*:?-{3,}:?\s*\||\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(https?:[^)\s]+\)/m;

/** Drops the source site's colors and fonts so pasted text follows the reader theme. */
const cleanHTML = (html: string) => {
  // Copies made inside this editor keep the styles the user chose.
  if (html.includes('data-pm-slice')) return html;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll<HTMLElement>('[style], font').forEach((el) => {
    ['color', 'background', 'background-color', 'font-family', 'font-size', 'line-height']
      .forEach((p) => el.style.removeProperty(p));
    el.removeAttribute('color');
    el.removeAttribute('face');
  });
  return doc.body.innerHTML;
};

/** Converts Markdown and tab-separated text, which would otherwise paste as raw symbols. */
const textToHTML = (text: string): string | null => {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length > 1 && lines.every((l) => l.includes('\t') && !/^\s/.test(l))) {
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const rows = lines.map((l, i) => {
      const tag = i === 0 ? 'th' : 'td';
      return `<tr>${l.split('\t').map((c) => `<${tag}><p>${esc(c)}</p></${tag}>`).join('')}</tr>`;
    });
    return `<table><tbody>${rows.join('')}</tbody></table>`;
  }
  return MARKDOWN.test(text) ? marked.parse(text, { gfm: true, breaks: true, async: false }) : null;
};

export const pasteProps = {
  transformPastedHTML: cleanHTML,
  handlePaste: (view: EditorView, event: ClipboardEvent) => {
    const data = event.clipboardData;
    const text = data?.getData('text/plain');
    // Inside a code block, paste exactly what was copied.
    if (!data || !text || view.state.selection.$from.parent.type.spec.code) return false;
    // Web pages and Word supply real HTML. Code editors supply HTML that only colors the text.
    if (data.getData('text/html') && !data.types.includes('vscode-editor-data')) return false;
    const html = textToHTML(text);
    return html ? view.pasteHTML(html) : false;
  },
};
