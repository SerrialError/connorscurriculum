// Highlighting a search's words in rendered question text (the "Find a question" results). Text is
// marked where it is; a formula is marked whole, matched by its plain-text copy (the hidden
// .katex-text that markdown.ts adds), since KaTeX's own markup splits it into many pieces.
import { type Query, matchRanges } from './search';

/** The pieces of `root`'s text in reading order: text nodes, and formulas as one piece each. */
function pieces(root: Node, out: { node: Text | Element; text: string }[] = []) {
  for (const child of root.childNodes) {
    if (child instanceof Text) out.push({ node: child, text: child.data });
    else if (child instanceof Element) {
      if (child.classList.contains('katex')) out.push({ node: child, text: child.querySelector('.katex-text')?.textContent ?? '' });
      else pieces(child, out);
    }
  }
  return out;
}

const mark = (content: string) => {
  const m = document.createElement('mark');
  m.textContent = content;
  return m;
};

/** Wrap the query's words in `root` in <mark>. */
export function highlight(root: Element, query: Query): void {
  const parts = pieces(root);
  const ranges = matchRanges(parts.map((p) => p.text).join(''), query);
  let start = 0;
  for (const { node, text } of parts) {
    const end = start + text.length;
    const hits = ranges.filter(([s, e]) => s < end && e > start);
    if (hits.length && node instanceof Element) {
      const m = document.createElement('mark');
      node.before(m);
      m.append(node);
    } else if (hits.length) {
      const frag = document.createDocumentFragment();
      let at = 0;
      for (const [s, e] of hits) {
        const from = Math.max(s - start, 0);
        const to = Math.min(e - start, text.length);
        if (from > at) frag.append(text.slice(at, from));
        frag.append(mark(text.slice(from, to)));
        at = to;
      }
      if (at < text.length) frag.append(text.slice(at));
      node.replaceWith(frag);
    }
    start = end;
  }
}
