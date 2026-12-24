/**
 * Auto-closing brackets and predictive Markdown line snippets.
 * Pure helpers: they inspect the editor value + selection and describe the edit
 * to apply, leaving all DOM/history handling to the app.
 */

export const AUTO_PAIRS = Object.freeze({ '(': ')', '[': ']', '{': '}' });

const CLOSERS = Object.freeze({ ')': '(', ']': '[', '}': '{' });

function hasMatchingOpener(value, pos, open, close) {
  let depth = 0;
  for (let i = pos - 1; i >= 0; i -= 1) {
    if (value[i] === close) depth += 1;
    else if (value[i] === open) {
      if (depth === 0) return true;
      depth -= 1;
    }
  }
  return false;
}

/**
 * Compute an auto-pair edit for an opening/closing bracket key.
 * Returns:
 *   { type: 'replace', text, selStart, selEnd } — insert or wrap selection
 *   { type: 'move', pos }                       — type over an existing closer
 *   null                                        — let the browser insert normally
 */
export function getAutoPairEdit(value, selStart, selEnd, key) {
  const close = AUTO_PAIRS[key];
  if (close) {
    if (selStart !== selEnd) {
      const selected = value.slice(selStart, selEnd);
      return {
        type: 'replace',
        text: `${key}${selected}${close}`,
        selStart: selStart + 1,
        selEnd: selEnd + 1,
      };
    }
    // Typing an opener right before its closer just steps over it.
    if (value[selStart] === close) return { type: 'move', pos: selStart + 1 };
    return {
      type: 'replace',
      text: `${key}${close}`,
      selStart: selStart + 1,
      selEnd: selStart + 1,
    };
  }

  const open = CLOSERS[key];
  if (open && selStart === selEnd && value[selStart] === key && hasMatchingOpener(value, selStart, open, key)) {
    return { type: 'move', pos: selStart + 1 };
  }
  return null;
}

/**
 * Backspace between an empty pair removes both brackets in one step.
 * Returns { from, to, caret } or null.
 */
export function getPairBackspaceEdit(value, selStart, selEnd) {
  if (selStart !== selEnd || selStart === 0) return null;
  const open = value[selStart - 1];
  const close = AUTO_PAIRS[open];
  if (close && value[selStart] === close) {
    return { from: selStart - 1, to: selStart + 1, caret: selStart - 1 };
  }
  return null;
}

/**
 * Snippets expanded when a trigger is typed at the start of an otherwise empty
 * line (indentation is allowed). `fields` are unique placeholder strings that
 * can be stepped through with Tab after insertion.
 */
const CHAR_SNIPPETS = [
  {
    trigger: '!',
    text: '![alt text](https://example.com/image.png)',
    fields: ['alt text', 'https://example.com/image.png'],
  },
  {
    trigger: '[',
    text: '[link text](https://example.com)',
    fields: ['link text', 'https://example.com'],
  },
  {
    trigger: '$$',
    text: '$$\nE = mc^2\n$$',
    fields: ['E = mc^2'],
  },
  {
    trigger: '```',
    text: '```\n\n```',
    caretOffset: 4,
  },
];

const SPACE_SNIPPETS = [
  { trigger: '#', text: '# Heading 1', fields: ['Heading 1'] },
  { trigger: '##', text: '## Heading 2', fields: ['Heading 2'] },
  { trigger: '###', text: '### Heading 3', fields: ['Heading 3'] },
  { trigger: '>', text: '> Quote', fields: ['Quote'] },
  { trigger: '-', text: '- List item', fields: ['List item'] },
  { trigger: '- []', text: '- [ ] Task', fields: ['Task'] },
  { trigger: '|', text: '| Column 1 | Column 2 |\n| --- | --- |\n|  |  |', fields: ['Column 1', 'Column 2'] },
];

function applyIndent(text, indent) {
  return indent ? text.split('\n').join(`\n${indent}`) : text;
}

/**
 * Returns a snippet descriptor when `key` completes a line-start trigger:
 *   { text, fields, replaceFrom, replaceTo, caretOffset }
 * or null when the key should be handled normally.
 */
export function getLineStartSnippet(value, selStart, selEnd, key) {
  if (selStart !== selEnd || key.length !== 1) return null;

  const lineStart = value.lastIndexOf('\n', selStart - 1) + 1;
  const nextNewline = value.indexOf('\n', selStart);
  const lineEnd = nextNewline === -1 ? value.length : nextNewline;
  if (selStart !== lineEnd) return null; // only predict on empty trailing content

  const prefix = value.slice(lineStart, selStart);
  const leading = prefix.match(/^\s*/)[0];
  const trigger = prefix.slice(leading.length);

  let spec = null;
  if (key === ' ') {
    spec = SPACE_SNIPPETS.find((item) => item.trigger === trigger) || null;
    if (!spec) {
      const ordered = trigger.match(/^(\d+)\.$/);
      if (ordered) spec = { text: `${ordered[1]}. List item`, fields: ['List item'] };
    }
  } else {
    const candidate = `${trigger}${key}`;
    spec = CHAR_SNIPPETS.find((item) => item.trigger === candidate) || null;
  }

  if (!spec) return null;
  return {
    text: applyIndent(`${leading}${spec.text}`, leading),
    fields: spec.fields || [],
    replaceFrom: lineStart,
    replaceTo: selStart,
    caretOffset: spec.caretOffset != null ? leading.length + spec.caretOffset : undefined,
  };
}
