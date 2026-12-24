(function () {
'use strict';

/* ==== ui.js ==== */
function showToast(message, type = 'info', title = 'MdEditor') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = {
    success: 'bi-check-circle-fill text-success',
    error: 'bi-exclamation-triangle-fill text-danger',
    warning: 'bi-exclamation-circle-fill text-warning',
    info: 'bi-info-circle-fill text-primary',
  };

  const iconClass = icons[type] || icons.info;
  const el = document.createElement('div');
  el.className = 'toast app-toast align-items-center';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-atomic', 'true');
  el.innerHTML = `
    <div class="toast-body">
      <i class="bi ${iconClass} toast-icon"></i>
      <div class="flex-grow-1">
        <div class="fw-semibold small mb-1">${escapeHtml(title)}</div>
        <div>${escapeHtml(message)}</div>
      </div>
      <button type="button" class="btn-close ms-2 mt-1" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
  `;

  container.appendChild(el);
  const toast = window.bootstrap.Toast.getOrCreateInstance(el, { delay: 2600, autohide: true });
  toast.show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatNumber(n) {
  return new Intl.NumberFormat().format(n);
}

function pluralize(count, singular, plural = `${singular}s`) {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsText(file);
  });
}

function getTimestampName(base, ext) {
  const safeBase = sanitizeFilename(base) || 'document';
  return `${safeBase}.${ext}`;
}

function sanitizeFilename(name) {
  return String(name || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .replace(/\.+$/, '')
    .slice(0, 80)
    .trim();
}

function setButtonLoading(button, loading, loadingLabel = 'Working...') {
  if (!button) return;
  if (loading) {
    button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>${escapeHtml(loadingLabel)}`;
  } else {
    button.disabled = false;
    if (button.dataset.originalHtml) {
      button.innerHTML = button.dataset.originalHtml;
      delete button.dataset.originalHtml;
    }
  }
}

/* ==== esm-plugins.js ==== */
/**
 * ESM-only markdown-it plugins loaded from CDN at runtime.
 *
 * Kept separate from the UMD globals because packages using `+esm` cannot be
 * consumed with a classic <script> tag. The generated browser bundle calls
 * ensureEsmPlugins() before building the renderer.
 */

const CDN_ROOT = 'https://cdn.jsdelivr.net/npm';

const ESM_PLUGIN_SPECS = [
  { id: 'abbr', url: `${CDN_ROOT}/@mdit/plugin-abbr@1.2.0/+esm`, exportName: 'abbr' },
  { id: 'align', url: `${CDN_ROOT}/@mdit/plugin-align@1.1.5/+esm`, exportName: 'align' },
  { id: 'attrs', url: `${CDN_ROOT}/@mdit/plugin-attrs@1.5.0/+esm`, exportName: 'attrs' },
  { id: 'embed', url: `${CDN_ROOT}/@dwk/markdown-it-embed@0.0.5/+esm`, exportName: 'default' },
  { id: 'footnote', url: `${CDN_ROOT}/@mdit/plugin-footnote@1.2.0/+esm`, exportName: 'footnote' },
  { id: 'img-size', url: `${CDN_ROOT}/@mdit/plugin-img-size@1.3.0/+esm`, exportName: 'imgSize' },
  { id: 'ins', url: `${CDN_ROOT}/@mdit/plugin-ins@2.2.0/+esm`, exportName: 'ins' },
  { id: 'katex', url: `${CDN_ROOT}/@mdit/plugin-katex@1.2.0/+esm`, exportName: 'katex' },
  { id: 'mark', url: `${CDN_ROOT}/@mdit/plugin-mark@2.2.0/+esm`, exportName: 'mark' },
  { id: 'plantuml', url: `${CDN_ROOT}/@mdit/plugin-plantuml@2.1.0/+esm`, exportName: 'plantuml' },
  { id: 'bracketed-spans', url: `${CDN_ROOT}/markdown-it-bracketed-spans@1.0.3/+esm`, exportName: 'default' },
  { id: 'collapsible', url: `${CDN_ROOT}/markdown-it-collapsible@2.0.2/+esm`, exportName: 'default' },
  { id: 'div', url: `${CDN_ROOT}/markdown-it-div@1.1.0/+esm`, exportName: 'default' },
  { id: 'mermaid', url: `${CDN_ROOT}/mermaid@11.4.1/dist/mermaid.esm.min.mjs`, exportName: 'default' },
];

let esmPluginsPromise = null;

/**
 * Load every ESM plugin once and expose the resolved functions on window.
 * @returns {Promise<{failed: string[], loaded: string[]}>}
 */
function ensureEsmPlugins() {
  if (!esmPluginsPromise) {
    const registry = window.MDEDITOR_ESM_PLUGINS || (window.MDEDITOR_ESM_PLUGINS = {});

    esmPluginsPromise = Promise.all(ESM_PLUGIN_SPECS.map(async (spec) => {
      try {
        const module = await import(/* @vite-ignore */ spec.url);
        const exported = spec.exportName === 'default' ? module.default : module[spec.exportName];
        const value = exported && exported.default ? exported.default : exported;

        if (spec.id === 'mermaid') {
          if (!value || typeof value.run !== 'function') {
            throw new Error('Mermaid module does not expose run()');
          }
          window.MDEDITOR_MERMAID = value;
        } else {
          if (typeof value !== 'function') {
            throw new Error(`Export "${spec.exportName}" is not a function`);
          }
          registry[spec.id] = value;
        }
        return { id: spec.id, ok: true };
      } catch (err) {
        console.warn(`Could not load ESM plugin "${spec.id}":`, err);
        return { id: spec.id, ok: false, error: err };
      }
    })).then((results) => ({
      loaded: results.filter((r) => r.ok).map((r) => r.id),
      failed: results.filter((r) => !r.ok).map((r) => r.id),
    }));
  }

  return esmPluginsPromise;
}

/* ==== plugins.js ==== */
/**
 * Plugin registry for markdown-it.
 * Each plugin describes how to locate the constructor on window and its default options.
 */

/** Resolve an ESM plugin from the runtime registry, with optional UMD fallback. */
function esmResolve(id, fallbackGlobal = '') {
  return (w) => {
    const registry = w.MDEDITOR_ESM_PLUGINS;
    if (registry && typeof registry[id] === 'function') return registry[id];
    return fallbackGlobal ? resolveGlobal(fallbackGlobal) : undefined;
  };
}

const BUILTIN_PLUGINS = [
  {
    id: 'emoji',
    name: 'Emoji',
    description: 'Convert :emoji: shortcodes like :smile: into Unicode.',
    global: 'markdownitEmoji',
    enabled: true,
    builtin: true,
    options: {},
    resolve: (w) => w.markdownitEmoji,
  },
  {
    id: 'task-lists',
    name: 'Task Lists',
    description: 'GitHub-style [ ] and [x] checkboxes.',
    global: 'markdownitTaskLists',
    enabled: true,
    builtin: true,
    options: { enabled: true, label: true, labelAfter: true },
    resolve: (w) => w.markdownitTaskLists,
  },
  {
    id: 'footnote',
    name: 'Footnotes',
    description: 'Reference-style footnotes with [^1] syntax.',
    global: 'MDEDITOR_ESM_PLUGINS.footnote',
    esmId: 'footnote',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('footnote', 'markdownitFootnote'),
  },
  {
    id: 'sub',
    name: 'Subscript',
    description: 'Subscript using ~text~ syntax.',
    global: 'markdownitSub',
    enabled: true,
    builtin: true,
    options: {},
    resolve: (w) => w.markdownitSub,
  },
  {
    id: 'sup',
    name: 'Superscript',
    description: 'Superscript using ^text^ syntax.',
    global: 'markdownitSup',
    enabled: true,
    builtin: true,
    options: {},
    resolve: (w) => w.markdownitSup,
  },
  {
    id: 'mark',
    name: 'Mark / Highlight',
    description: 'Highlight text with ==marked== syntax.',
    global: 'MDEDITOR_ESM_PLUGINS.mark',
    esmId: 'mark',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('mark', 'markdownitMark'),
  },
  {
    id: 'ins',
    name: 'Inserted Text',
    description: 'Underline/inserted text with ++inserted++ syntax.',
    global: 'MDEDITOR_ESM_PLUGINS.ins',
    esmId: 'ins',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('ins', 'markdownitIns'),
  },
  {
    id: 'abbr',
    name: 'Abbreviations',
    description: 'Define abbreviations like *[HTML]: Hyper Text Markup Language.',
    global: 'MDEDITOR_ESM_PLUGINS.abbr',
    esmId: 'abbr',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('abbr', 'markdownitAbbr'),
  },
  {
    id: 'deflist',
    name: 'Definition Lists',
    description: 'Definition list syntax for terms and descriptions.',
    global: 'markdownitDeflist',
    enabled: true,
    builtin: true,
    options: {},
    resolve: (w) => w.markdownitDeflist,
  },
  {
    id: 'bracketed-spans',
    name: 'Bracketed Spans',
    description: 'Pandoc-style spans: [text]{.class #id}. Requires Attributes.',
    global: 'MDEDITOR_ESM_PLUGINS.bracketed-spans',
    esmId: 'bracketed-spans',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('bracketed-spans'),
  },
  {
    id: 'attrs',
    name: 'Attributes',
    description: 'Add classes/IDs/attributes using {.class #id} syntax.',
    global: 'MDEDITOR_ESM_PLUGINS.attrs',
    esmId: 'attrs',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('attrs', 'markdownItAttrs'),
  },
  {
    id: 'embed',
    name: 'Embed',
    description: 'Embed URLs in responsive iframes using @[title](url).',
    global: 'MDEDITOR_ESM_PLUGINS.embed',
    esmId: 'embed',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('embed'),
  },
  {
    id: 'collapsible',
    name: 'Collapsible Sections',
    description: 'Create <details> blocks with +++ summary syntax.',
    global: 'MDEDITOR_ESM_PLUGINS.collapsible',
    esmId: 'collapsible',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('collapsible'),
  },
  {
    id: 'div',
    name: 'Block Divs',
    description: 'Create styled block divs with ::: #id .class syntax.',
    global: 'MDEDITOR_ESM_PLUGINS.div',
    esmId: 'div',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('div'),
  },
  {
    id: 'img-size',
    name: 'Image Size',
    description: 'Set image dimensions with ![alt =200x100](url).',
    global: 'MDEDITOR_ESM_PLUGINS.img-size',
    esmId: 'img-size',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('img-size'),
  },
  {
    id: 'katex',
    name: 'KaTeX Math',
    description: 'Render $inline$ and $$display$$ math with KaTeX.',
    global: 'MDEDITOR_ESM_PLUGINS.katex',
    esmId: 'katex',
    enabled: true,
    builtin: true,
    options: { delimiters: 'all', mathFence: true, throwOnError: false },
    resolve: esmResolve('katex'),
  },
  {
    id: 'plantuml',
    name: 'PlantUML',
    description: 'Render @startuml ... @enduml diagrams via PlantUML.',
    global: 'MDEDITOR_ESM_PLUGINS.plantuml',
    esmId: 'plantuml',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('plantuml'),
  },
  {
    id: 'mermaid',
    name: 'Mermaid Diagrams',
    description: 'Render ```mermaid code fences as flowcharts and diagrams.',
    global: 'MDEDITOR_MERMAID',
    esmId: 'mermaid',
    enabled: true,
    builtin: true,
    options: {},
    apply: (md) => {
      if (!window.MDEDITOR_MERMAID || typeof window.MDEDITOR_MERMAID.run !== 'function') return false;
      const defaultFence = md.renderer.rules.fence;
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        const lang = token.info.trim().split(/\s+/)[0].toLowerCase();
        if (lang === 'mermaid') {
          return `<div class="mermaid">${escapeHtml(token.content)}</div>\n`;
        }
        return defaultFence
          ? defaultFence(tokens, idx, options, env, self)
          : self.renderToken(tokens, idx, options);
      };
      return true;
    },
  },
  {
    id: 'align',
    name: 'Align',
    description: 'Align content with ::: left / center / right / justify blocks.',
    global: 'MDEDITOR_ESM_PLUGINS.align',
    esmId: 'align',
    enabled: true,
    builtin: true,
    options: {},
    resolve: esmResolve('align'),
  },
  {
    id: 'anchor',
    name: 'Heading Anchors',
    description: 'Add anchor IDs and permalinks to headings.',
    global: 'markdownItAnchor',
    enabled: true,
    builtin: true,
    options: {
      permalink: false,
      slugify: (s) => defaultSlugify(s),
    },
    resolve: (w) => w.markdownItAnchor?.default || w.markdownItAnchor,
  },
  {
    id: 'toc',
    name: 'Table of Contents',
    description: 'Generate a TOC from headings using [[toc]].',
    global: 'MDEDITOR_TOC',
    enabled: true,
    builtin: true,
    options: {
      includeLevel: [1, 2, 3],
      containerClass: 'table-of-contents',
      slugify: (s) => defaultSlugify(s),
    },
    resolve: (w) => w.MDEDITOR_TOC,
  },
  {
    id: 'container',
    name: 'Containers / Admonitions',
    description: 'Custom blocks like ::: info / warning / tip / danger.',
    global: 'markdownitContainer',
    enabled: true,
    builtin: true,
    options: {},
    resolve: (w) => w.markdownitContainer,
    // Special handling: registers multiple container types
    apply: (md, pluginDef) => {
      const container = pluginDef.resolve(window);
      if (typeof container !== 'function') return false;
      const types = ['info', 'warning', 'tip', 'danger', 'note', 'details'];
      types.forEach((type) => {
        md.use(container, type, {
          validate(params) {
            return params.trim().toLowerCase().startsWith(type);
          },
          render(tokens, idx) {
            const token = tokens[idx];
            const info = token.info.trim().slice(type.length).trim();
            const title = escapeHtml(info || defaultContainerTitle(type));
            if (token.nesting === 1) {
              return `<div class="admonition ${type}">\n<div class="admonition-title">${title}</div>\n`;
            }
            return '</div>\n';
          },
        });
      });
      return true;
    },
  },
];

function defaultSlugify(str) {
  return String(str)
    .trim()
    .toLowerCase()
    .replace(/[\s]+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '') || 'section';
}

function defaultContainerTitle(type) {
  const map = {
    info: 'Info',
    warning: 'Warning',
    tip: 'Tip',
    danger: 'Danger',
    note: 'Note',
    details: 'Details',
  };
  return map[type] || type;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Create a deep-ish clone of plugin definitions for runtime state.
 */
function clonePlugins(plugins) {
  return plugins.map((p) => ({ ...p, options: { ...(p.options || {}) } }));
}

/**
 * Merge saved plugin settings into built-in definitions.
 * Keeps builtins in order, appends saved custom plugins.
 */
function mergePluginSettings(saved) {
  const base = clonePlugins(BUILTIN_PLUGINS);
  if (!Array.isArray(saved)) return base;

  const savedById = new Map(saved.filter((p) => p && p.id).map((p) => [p.id, p]));

  const merged = base.map((p) => {
    const s = savedById.get(p.id);
    if (!s) return p;
    return {
      ...p,
      enabled: typeof s.enabled === 'boolean' ? s.enabled : p.enabled,
    };
  });

  // Append custom plugins from saved state
  saved.forEach((s) => {
    if (!s || !s.id || merged.some((p) => p.id === s.id)) return;
    if (s.builtin) return;
    merged.push({
      id: s.id,
      name: s.name || s.id,
      description: s.description || 'Custom plugin',
      global: s.global || '',
      url: s.url || '',
      enabled: typeof s.enabled === 'boolean' ? s.enabled : true,
      builtin: false,
      options: s.options || {},
    });
  });

  return merged;
}

/**
 * Load an external script once.
 */
function loadScript(url) {
  return new Promise((resolve, reject) => {
    if (!url) {
      reject(new Error('No URL provided'));
      return;
    }
    const existing = Array.from(document.scripts).find((s) => s.src === url);
    if (existing) {
      // Scripts present at runtime have already loaded (app runs after DOMContentLoaded).
      if (existing.dataset.loaded === 'true' || !existing.async) {
        resolve();
      } else {
        existing.addEventListener('load', () => {
          existing.dataset.loaded = 'true';
          resolve();
        }, { once: true });
        existing.addEventListener('error', () => reject(new Error(`Failed to load ${url}`)), { once: true });
      }
      return;
    }

    const script = document.createElement('script');
    script.src = url;
    script.async = true;
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    script.addEventListener('error', () => reject(new Error(`Failed to load script: ${url}`)), { once: true });
    document.head.appendChild(script);
  });
}

/**
 * Resolve a plugin constructor from window using a global name path like "markdownitEmoji"
 * or "markdownitEmoji.full".
 */
function resolveGlobal(path) {
  if (!path) return undefined;
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), window);
}

/* ==== storage.js ==== */
const STORAGE_KEY = 'mdeditor.v1';

const DEFAULT_SETTINGS = {
  theme: 'light',
  uiFont: 'Inter',
  editorFont: 'JetBrains Mono',
  fontSize: 15,
  lineHeight: 1.7,
  previewWidth: 'comfortable',
  syncScroll: true,
  autoRender: true,
  autoSnippets: true,
  html: true,
  breaks: true,
  viewMode: 'split',
  splitLayout: 'horizontal',
  docTitle: 'Untitled document',
};

function getDefaultSettings() {
  return { ...DEFAULT_SETTINGS };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch (err) {
    console.warn('Failed to load saved state:', err);
    return null;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Failed to save state:', err);
    return false;
  }
}

function clearState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (err) {
    console.warn('Failed to clear state:', err);
    return false;
  }
}

function mergeSettings(savedSettings) {
  return {
    ...DEFAULT_SETTINGS,
    ...(savedSettings && typeof savedSettings === 'object' ? savedSettings : {}),
  };
}

function debounce(fn, delay = 250) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/* ==== sample.js ==== */
const SAMPLE_MARKDOWN = `# Welcome to MdEditor 👋

A clean, modern **Markdown editor** with a live preview. Everything you type on the left is rendered instantly on the right.

> Tip: Open **Settings** to switch themes, change fonts from Google Fonts, and toggle markdown-it plugins.

---

## What you can do

- Write Markdown with a comfortable editor
- See a live preview with syntax highlighting
- Export as **.md**, **.html**, or **PDF**
- Customize fonts, theme, and plugins
- Your work is saved automatically in your browser

### Quick formatting

You can use **bold**, *italic*, ~~strikethrough~~, ==highlight==, and \`inline code\`.

Here is a link: [markdown-it documentation](https://github.com/markdown-it/markdown-it)

### Task list

- [x] Live preview
- [x] Plugin toggles
- [x] Google Fonts support
- [ ] Your next great idea

### Table

| Feature | Status | Notes |
|:--------|:------:|------:|
| Live render | ✅ | Updates as you type |
| Export | ✅ | MD, HTML, PDF |
| Themes | ✅ | Light, Dark, Sepia, Nord |
| Plugins | ✅ | Toggle or add your own |

### Code block

\`\`\`javascript
function greet(name) {
  const message = \`Hello, \${name}!\`;
  console.log(message);
  return message;
}

greet('Markdown');
\`\`\`

### Blockquote

> "The best writing tool is the one that gets out of your way."
> 
> — Someone who loves plain text

### Image

![A calm workspace](https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&q=80&auto=format&fit=crop "Coding workspace")

### Footnote

Markdown-it supports footnotes with the right plugin enabled.[^1]

[^1]: This is a footnote. Pretty handy for references.

### Definition list

Term
: A clear definition of the term.

Markdown
: A lightweight markup language for creating formatted text.

### Admonition (container plugin)

::: info
This is an info block. You can use \`info\`, \`tip\`, \`warning\`, or \`danger\`.
:::

### Horizontal rule

---

### Alignment

::: center
This paragraph is centered by the **Align** plugin.
:::

### Math with KaTeX

Euler's identity: $e^{i\\pi} + 1 = 0$.

$$
\\frac{a}{b} = c
$$

### Mermaid diagram

\`\`\`mermaid
graph TD
  A[Write Markdown] --> B[Live preview]
  B --> C{Looks good?}
  C -->|Yes| D[Export]
  C -->|No| A
\`\`\`

### PlantUML

@startuml
Bob -> Alice : Hello from PlantUML!
@enduml

### Image size

![Workspace thumbnail =320x180](https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=640&q=70&auto=format&fit=crop "Sized image")

### Bracketed spans

A [styled span]{.text-highlight} using bracketed spans plus attributes.

### Collapsible content

+++ Click to reveal
This content uses the \`markdown-it-collapsible\` plugin.
+++

### Embedded page

@[Bootstrap documentation](https://getbootstrap.com/docs/5.3/getting-started/introduction/ "Bootstrap 5 docs")

Happy writing!
`;

/* ==== renderer.js ==== */

/**
 * Build a markdown-it instance with the given plugin states.
 * @param {Array} pluginStates - plugin definitions with enabled flags
 * @param {object} options
 * @returns {{ md: any, active: string[], warnings: string[] }}
 */
function createMarkdownRenderer(pluginStates, options = {}) {
  const warnings = [];
  const active = [];

  const md = window.markdownit({
    html: options.html ?? true,
    xhtmlOut: false,
    breaks: options.breaks ?? true,
    linkify: options.linkify ?? true,
    typographer: options.typographer ?? true,
    langPrefix: 'language-',
    highlight: (str, lang) => highlightCode(str, lang),
  });

  // Normalize link rendering: open external links in new tab
  const defaultLinkOpen = md.renderer.rules.link_open || function (tokens, idx, opts, env, self) {
    return self.renderToken(tokens, idx, opts);
  };
  md.renderer.rules.link_open = function (tokens, idx, opts, env, self) {
    const token = tokens[idx];
    const hrefIndex = token.attrIndex('href');
    if (hrefIndex >= 0) {
      const href = token.attrs[hrefIndex][1] || '';
      if (/^https?:\/\//i.test(href)) {
        token.attrSet('target', '_blank');
        token.attrSet('rel', 'noopener noreferrer');
      }
    }
    return defaultLinkOpen(tokens, idx, opts, env, self);
  };

  // Apply plugins in configured order
  for (const plugin of pluginStates) {
    if (!plugin.enabled) continue;

    try {
      if (typeof plugin.apply === 'function') {
        const ok = plugin.apply(md, plugin);
        if (ok) {
          active.push(plugin.name);
        } else {
          warnings.push(`${plugin.name}: not available`);
        }
        continue;
      }

      // Built-in resolver or global name
      let pluginFn;
      if (typeof plugin.resolve === 'function') {
        pluginFn = plugin.resolve(window);
      } else if (plugin.global) {
        pluginFn = resolveGlobal(plugin.global);
      }

      // Some UMD builds expose the function as default
      if (pluginFn && typeof pluginFn !== 'function' && typeof pluginFn.default === 'function') {
        pluginFn = pluginFn.default;
      }

      // markdown-it-attrs exports as markdownItAttrs in browser build
      if (!pluginFn && plugin.id === 'attrs') {
        pluginFn = window.markdownItAttrs;
      }

      if (typeof pluginFn !== 'function') {
        warnings.push(`${plugin.name}: not loaded`);
        continue;
      }

      const pluginOptions = normalizePluginOptions(plugin);
      if (pluginOptions === undefined) {
        md.use(pluginFn);
      } else {
        md.use(pluginFn, pluginOptions);
      }
      active.push(plugin.name);
    } catch (err) {
      console.warn(`Failed to apply plugin ${plugin.name}:`, err);
      warnings.push(`${plugin.name}: failed to initialize`);
    }
  }

  return { md, active, warnings };
}

function normalizePluginOptions(plugin) {
  // Special cases: some plugins take no options or specific shapes
  if (plugin.id === 'anchor') {
    return {
      permalink: false,
      slugify: (s) => defaultSlugify(s),
      level: [1, 2, 3, 4, 5, 6],
      tabIndex: false,
    };
  }
  if (plugin.id === 'toc') {
    return {
      includeLevel: [1, 2, 3],
      containerClass: 'table-of-contents',
      slugify: (s) => defaultSlugify(s),
      markerPattern: /^\[\[toc\]\]/im,
    };
  }
  if (plugin.id === 'task-lists') {
    return { enabled: true, label: true, labelAfter: true };
  }
  if (plugin.id === 'emoji') {
    // markdown-it-emoji UMD exposes the plugin factory with built-in shortcuts.
    return undefined;
  }
  // For plugins with empty options, pass nothing
  const opts = plugin.options || {};
  if (Object.keys(opts).length === 0) return undefined;
  return opts;
}

function highlightCode(str, lang) {
  if (window.hljs) {
    try {
      if (lang && window.hljs.getLanguage(lang)) {
        return window.hljs.highlight(str, { language: lang, ignoreIllegals: true }).value;
      }
      return window.hljs.highlightAuto(str).value;
    } catch (err) {
      console.warn('Highlight error:', err);
    }
  }
  return escapeHtml(str);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Render markdown to sanitized HTML.
 */
function renderMarkdown(md, source) {
  const raw = md.render(source || '');
  if (window.DOMPurify) {
    return window.DOMPurify.sanitize(raw, {
      USE_PROFILES: { html: true },
      ADD_ATTR: [
        'target', 'rel', 'class', 'id', 'style', 'align', 'checked', 'disabled', 'type',
        'open', 'width', 'height', 'frameborder', 'allow', 'allowfullscreen',
      ],
      ADD_TAGS: ['input', 'iframe'],
    });
  }
  return raw;
}

/* ==== snippets.js ==== */
/**
 * Auto-closing brackets and predictive Markdown line snippets.
 * Pure helpers: they inspect the editor value + selection and describe the edit
 * to apply, leaving all DOM/history handling to the app.
 */

const AUTO_PAIRS = Object.freeze({ '(': ')', '[': ']', '{': '}' });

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
function getAutoPairEdit(value, selStart, selEnd, key) {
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
function getPairBackspaceEdit(value, selStart, selEnd) {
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
function getLineStartSnippet(value, selStart, selEnd, key) {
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

/* ==== app.js ==== */

let tocPluginPromise = null;

const THEMES = ['light', 'dark', 'sepia', 'nord', 'paper', 'dotted', 'newspaper', 'blog', 'article', 'scientific'];
const DARK_THEMES = ['dark', 'nord'];
const PAPER_THEMES = ['sepia', 'paper', 'dotted'];

// Typography and colors for the writing-style themes, shared with exported HTML.
const WRITING_STYLES = {
  newspaper: {
    bg: '#fdfcf7', text: '#1b1a18', muted: '#57534a', border: '#d8d5cc', primary: '#8b1e1e',
    bodyFont: "Georgia, 'Times New Roman', Times, serif",
    headingFont: "Georgia, 'Times New Roman', Times, serif",
    fontSize: '1rem', lineHeight: '1.55', textAlign: 'justify',
  },
  blog: {
    bg: '#ffffff', text: '#1f2937', muted: '#64748b', border: '#e0e7f1', primary: '#2563eb',
    bodyFont: "'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
    headingFont: "'Segoe UI', Inter, -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
    fontSize: '1.06rem', lineHeight: '1.85', textAlign: 'left',
  },
  article: {
    bg: '#fffdf8', text: '#25221e', muted: '#6b6356', border: '#ded8cb', primary: '#8a5a2b',
    bodyFont: "Charter, 'Bitstream Charter', Georgia, Cambria, serif",
    headingFont: "Charter, 'Bitstream Charter', Georgia, Cambria, serif",
    fontSize: '1.08rem', lineHeight: '1.9', textAlign: 'left',
  },
  scientific: {
    bg: '#fbfcfe', text: '#14213d', muted: '#5b6b82', border: '#d9e1ec', primary: '#1d4ed8',
    bodyFont: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif",
    headingFont: "'Inter', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif",
    fontSize: '1.1rem', lineHeight: '1.75', textAlign: 'justify',
  },
};

function writingStyleCss(theme, c) {
  switch (theme) {
    case 'newspaper':
      return `
  h1, h2 { text-transform: uppercase; letter-spacing: 0.06em; border-top: 3px double ${c.border}; border-bottom: 1px solid ${c.text}; padding-top: 0.25em; }
  p { margin-bottom: 0.85em; }
  main > p:first-of-type::first-letter { float: left; font-size: 3.6rem; line-height: 0.78; padding: 0.08em 0.12em 0 0; font-weight: 700; color: ${c.primary}; }`;
    case 'blog':
      return `
  h1, h2 { color: ${c.primary}; letter-spacing: -0.02em; border-bottom: 3px solid ${c.primary}22; }
  p { margin-bottom: 1.5em; }
  blockquote { border-left-color: ${c.primary}; }`;
    case 'article':
      return `
  h1 { text-align: center; border-bottom: 0; font-size: 2.4rem; }
  h2 { font-style: italic; font-weight: 500; }
  p { text-indent: 1.5em; margin-bottom: 1.2em; }
  main > p:first-of-type { text-indent: 0; }`;
    case 'scientific':
      return `
  main { counter-reset: scientific-section; }
  h2 { counter-increment: scientific-section; }
  h2::before { content: counter(scientific-section) '. '; color: ${c.primary}; }
  h1 { text-align: center; border-bottom: 2px solid ${c.border}; }
  p { margin-bottom: 0.9em; }
  blockquote { font-style: italic; }`;
    default:
      return '';
  }
}

function utf8ToBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall back below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

async function ensureTocPlugin() {
  if (!tocPluginPromise) {
    tocPluginPromise = import('https://esm.sh/markdown-it-table-of-contents@0.8.0')
      .then((mod) => mod.default || mod)
      .catch((err) => {
        tocPluginPromise = null;
        throw err;
      });
  }
  return tocPluginPromise;
}

/**
 * MdEditor App
 * Pure vanilla JS, ES module.
 */
class MdEditorApp {
  constructor() {
    // DOM
    this.editor = document.getElementById('markdown-input');
    this.editorSurface = document.getElementById('editor-surface');
    this.editorHighlight = document.getElementById('editor-highlight');
    this.editorHighlightCode = document.getElementById('editor-highlight-code');
    this.editorMirror = document.getElementById('editor-mirror');
    this.editorActiveLine = document.getElementById('editor-active-line');
    this.smoothCaret = document.getElementById('editor-smooth-caret');
    this.caretMeasure = document.getElementById('editor-caret-measure');
    if (this.caretMeasure) {
      this.caretOriginMarker = document.createElement('span');
      this.caretOriginMarker.className = 'caret-measure-marker';
      this.caretBeforeNode = document.createTextNode('');
      this.caretMarker = document.createElement('span');
      this.caretMarker.className = 'caret-measure-marker';
      this.caretMeasure.append(this.caretOriginMarker, this.caretBeforeNode, this.caretMarker);
      this.caretRange = document.createRange();
    }
    this.caretMeasureText = '';
    this.caretUpdateFrame = null;
    this.caretSnapToken = 0;
    this.editorMetrics = null; // cached padding/line-height; no getComputedStyle per cursor move
    this.lineHeights = [];
    this.gutter = document.getElementById('editor-gutter');
    this.preview = document.getElementById('preview-output');
    this.previewWrap = document.getElementById('preview-wrap');
    this.workspace = document.getElementById('workspace');
    this.divider = document.getElementById('workspace-divider');
    this.cursorMeta = document.getElementById('stat-cursor');
    this.saveIndicator = document.getElementById('save-indicator');
    this.docTitleInput = document.getElementById('doc-title');
    this.fileInput = document.getElementById('file-input');
    this.findBar = document.getElementById('find-replace-bar');
    this.findInput = document.getElementById('find-input');
    this.replaceInput = document.getElementById('replace-input');
    this.findCount = document.getElementById('find-count');
    this.findCase = document.getElementById('find-case-sensitive');
    this.replaceRow = document.getElementById('replace-row');
    this.gotoBar = document.getElementById('goto-line-bar');
    this.gotoInput = document.getElementById('goto-input');
    this.gotoTotal = document.getElementById('goto-total');

    // State
    this.history = { stack: [], index: -1, limit: 200 };
    this.isApplyingHistory = false;
    this.selectionHistory = { stack: [], index: -1, limit: 100 };
    this.isApplyingSelectionHistory = false;
    this.suppressSelectionRecord = false;
    this.findVisible = false;
    this.replaceVisible = false;
    this.gotoVisible = false;
    this.chromeHidden = false;
    this.settings = getDefaultSettings();
    this.pluginStates = clonePlugins(BUILTIN_PLUGINS);
    this.md = null;
    this.activePlugins = [];
    this.renderTimer = null;
    this.statusMessageTimer = null;
    this.copyFeedbackTimers = new WeakMap();
    this.saveTimer = null;
    this.isSyncingScroll = false;
    this.lastSavedSnapshot = '';
    this.scrollSyncEnabled = true;
    this.mermaidTheme = null;
    this.mermaidRunId = 0;
    this.saveHideTimer = null;
    this.activeSnippet = null;
    this.lastValueForSnippet = '';
    this.isComposing = false;

    // Bindings
    this.handleEditorInput = this.handleEditorInput.bind(this);
    this.handleEditorScroll = this.handleEditorScroll.bind(this);
    this.handleCursorMoved = this.handleCursorMoved.bind(this);
    this.handlePreviewScroll = this.handlePreviewScroll.bind(this);
    this.handleDividerMouseDown = this.handleDividerMouseDown.bind(this);
    this.handleDividerMouseMove = this.handleDividerMouseMove.bind(this);
    this.handleDividerMouseUp = this.handleDividerMouseUp.bind(this);
    this.persistDebounced = debounce(() => this.persistState(), 500);
  }

  async init() {
    this.loadFromStorage();

    const unavailable = new Set();

    // ESM-only plugins are loaded dynamically so the generated bundle also
    // works when index.html is opened directly from file://.
    try {
      window.MDEDITOR_TOC = await ensureTocPlugin();
    } catch (err) {
      console.warn('Table of Contents plugin could not be loaded:', err);
      unavailable.add('toc');
    }

    try {
      const esmResult = await ensureEsmPlugins();
      esmResult.failed.forEach((id) => unavailable.add(id));
    } catch (err) {
      console.warn('ESM plugin loader failed:', err);
      ESM_PLUGIN_SPECS.forEach((spec) => unavailable.add(spec.id));
    }

    if (unavailable.size) {
      this.pluginStates.forEach((plugin) => {
        const key = plugin.esmId || plugin.id;
        if (unavailable.has(key)) plugin.enabled = false;
      });
      showToast(`${unavailable.size} plugin(s) could not load and were disabled.`, 'warning', 'Plugins');
    }

    this.applySettingsToUI();
    this.applyTheme(this.settings.theme, { silent: true });
    this.applyFonts({ silent: true });
    this.applyEditorTypography();
    this.applyPreviewWidth();
    this.applyViewMode(this.settings.viewMode, { silent: true });
    this.applySplitLayout(this.settings.splitLayout || 'horizontal', { silent: true });
    this.bindEvents();
    if (this.smoothCaret && this.caretMeasure) {
      document.documentElement.classList.add('has-smooth-caret');
    }
    this.renderPluginList();
    await this.rebuildRenderer();
    this.measureEditorMetrics();
    this.setEditorValue(this.initialContent ?? SAMPLE_MARKDOWN, { silent: true });
    this.updateGutter();
    this.updateCursorMeta();
    this.renderPreview();
    this.updateStats();
    this.syncEditorHighlight();
    this.hideSaveSpinner();
    this.lastSavedSnapshot = this.snapshot();

    // Persist initial state if nothing was stored
    if (!loadState()) {
      this.persistState({ silent: true });
    }

    // Make sure preview has initial content
    this.refreshPreview();
  }

  /* ------------------------------------------
   * Storage / State
   * ------------------------------------------ */
  loadFromStorage() {
    const saved = loadState();
    if (saved) {
      this.settings = mergeSettings(saved.settings);
      this.pluginStates = mergePluginSettings(saved.plugins);
      this.initialContent = typeof saved.content === 'string' ? saved.content : SAMPLE_MARKDOWN;
      this.scrollSyncEnabled = !!this.settings.syncScroll;
    } else {
      this.settings = getDefaultSettings();
      this.pluginStates = clonePlugins(BUILTIN_PLUGINS);
      this.initialContent = SAMPLE_MARKDOWN;
      this.scrollSyncEnabled = this.settings.syncScroll;
    }
  }

  snapshot() {
    return JSON.stringify({
      content: this.editor.value,
      settings: this.settings,
      plugins: this.pluginStates.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        global: p.global,
        url: p.url || '',
        enabled: !!p.enabled,
        builtin: !!p.builtin,
        options: p.options || {},
      })),
    });
  }

  persistState(options = {}) {
    // Old string labels are ignored; there is no saved/unsaved text anymore.
    const opts = typeof options === 'string' ? {} : options;
    if (!opts.silent) this.showSaveSpinner();

    const state = {
      version: 1,
      content: this.editor.value,
      settings: this.settings,
      plugins: this.pluginStates.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        global: p.global,
        url: p.url || '',
        enabled: !!p.enabled,
        builtin: !!p.builtin,
        options: p.options || {},
      })),
      savedAt: new Date().toISOString(),
    };
    const ok = saveState(state);
    if (ok) {
      this.lastSavedSnapshot = this.snapshot();
      if (!opts.silent) this.hideSaveSpinner({ delay: 350 });
    } else {
      this.hideSaveSpinner();
      showToast('Could not save locally.', 'error', 'Save');
    }
  }

  markUnsaved() {
    if (this.snapshot() !== this.lastSavedSnapshot) {
      this.showSaveSpinner();
    }
  }

  showSaveSpinner() {
    if (!this.saveIndicator) return;
    clearTimeout(this.saveHideTimer);
    this.saveHideTimer = null;
    this.saveIndicator.classList.add('saving');
    this.saveIndicator.setAttribute('aria-busy', 'true');
  }

  hideSaveSpinner({ delay = 0 } = {}) {
    if (!this.saveIndicator) return;
    clearTimeout(this.saveHideTimer);
    const hide = () => {
      this.saveIndicator.classList.remove('saving');
      this.saveIndicator.removeAttribute('aria-busy');
      this.saveHideTimer = null;
    };
    if (delay) {
      this.saveHideTimer = setTimeout(hide, delay);
    } else {
      hide();
    }
  }

  /* ------------------------------------------
   * Rendering
   * ------------------------------------------ */
  async rebuildRenderer() {
    // Ensure custom plugins with URLs are loaded before creating renderer
    for (const plugin of this.pluginStates) {
      if (plugin.builtin || !plugin.url || !plugin.enabled) continue;
      try {
        await loadScript(plugin.url);
      } catch (err) {
        console.warn(`Could not load custom plugin ${plugin.name}:`, err);
        showToast(`Could not load plugin "${plugin.name}".`, 'error', 'Plugin error');
        plugin.enabled = false;
      }
    }

    const result = createMarkdownRenderer(this.pluginStates, {
      html: this.settings.html !== false,
      breaks: this.settings.breaks !== false,
      linkify: true,
      typographer: true,
    });
    this.md = result.md;
    this.activePlugins = result.active;

    const pluginStat = document.querySelector('#stat-plugins span');
    if (pluginStat) {
      pluginStat.textContent = `${pluralize(this.activePlugins.length, 'plugin')} active`;
    }

    if (result.warnings.length) {
      console.warn('Renderer warnings:', result.warnings);
      this.updateRenderStatus(`${result.warnings.length} plugin warning${result.warnings.length > 1 ? 's' : ''}`, 'warning');
    } else {
      this.updateRenderStatus('Ready', 'ok');
    }
  }

  renderPreview() {
    this.refreshPreview();
  }

  renderNow() {
    clearTimeout(this.renderTimer);
    this.renderTimer = null;
    this.refreshPreview();
  }

  refreshPreview() {
    try {
      if (!this.md) {
        this.preview.innerHTML = '<p class="text-secondary">Preparing renderer…</p>';
        return;
      }
      const html = renderMarkdown(this.md, this.editor.value);
      this.preview.innerHTML = html;
      this.bindPreviewInteractions();
      this.renderMermaid();
      this.updateRenderStatus('Rendered', 'ok');
    } catch (err) {
      console.error('Preview render failed:', err);
      this.preview.innerHTML = `<div class="alert alert-danger mb-0">Failed to render preview: ${escapeHtml(err.message)}</div>`;
      this.updateRenderStatus('Render error', 'error');
    }
  }

  updateRenderStatus(text, state) {
    const el = document.querySelector('#stat-render span');
    if (!el) return;
    el.textContent = text;
    const icon = document.querySelector('#stat-render i');
    const parent = document.getElementById('stat-render');
    parent.className = 'status-item';
    if (state === 'ok') {
      parent.classList.add('text-success-emphasis');
      if (icon) icon.className = 'bi bi-lightning-charge me-1';
    } else if (state === 'warning') {
      parent.classList.add('text-warning-emphasis');
      if (icon) icon.className = 'bi bi-exclamation-triangle me-1';
    } else if (state === 'error') {
      parent.classList.add('text-danger-emphasis');
      if (icon) icon.className = 'bi bi-x-octagon me-1';
    }
  }

  showStatusMessage(text, type = 'success') {
    const el = document.getElementById('status-message');
    if (!el) return;
    clearTimeout(this.statusMessageTimer);
    el.textContent = text;
    el.className = `status-message show${type === 'error' ? ' error' : ''}`;
    this.statusMessageTimer = setTimeout(() => {
      el.textContent = '';
      el.className = 'status-message';
      this.statusMessageTimer = null;
    }, 2600);
  }

  showCopyFeedback(anchor, message, type = 'success') {
    if (!anchor) return;
    anchor.classList.add('copy-feedback-anchor');
    anchor.dataset.copyFeedback = message;
    anchor.classList.remove('copy-feedback-show', 'copy-feedback-error');
    // Restart the pop-in animation for repeated copies.
    void anchor.offsetWidth;
    anchor.classList.add('copy-feedback-show');
    if (type === 'error') anchor.classList.add('copy-feedback-error');

    clearTimeout(this.copyFeedbackTimers.get(anchor));
    const timer = setTimeout(() => {
      anchor.classList.remove('copy-feedback-show', 'copy-feedback-error');
      this.copyFeedbackTimers.delete(anchor);
    }, 1800);
    this.copyFeedbackTimers.set(anchor, timer);
  }

  bindPreviewInteractions() {
    // Prevent in-app navigation; external links already open in new tab
    this.preview.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href')?.slice(1);
        if (id) {
          const target = document.getElementById(id);
          if (target) {
            e.preventDefault();
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }
      });
    });

    // Task list checkboxes: update source markdown checkbox states
    this.preview.querySelectorAll('input.task-list-item-checkbox').forEach((checkbox, index) => {
      checkbox.addEventListener('change', () => {
        this.setNthTaskChecked(index, checkbox.checked);
      });
    });
  }

  async renderMermaid() {
    const nodes = Array.from(this.preview.querySelectorAll('.mermaid:not([data-mermaid-bound])'));
    if (!nodes.length) return;

    const mermaid = window.MDEDITOR_MERMAID;
    if (!mermaid || typeof mermaid.run !== 'function') return;

    const theme = this.settings.theme === 'dark' || this.settings.theme === 'nord' ? 'dark' : 'default';
    if (this.mermaidTheme !== theme) {
      try {
        mermaid.initialize({
          startOnLoad: false,
          theme,
          securityLevel: 'strict',
          fontFamily: 'Inter, system-ui, sans-serif',
        });
        this.mermaidTheme = theme;
      } catch (err) {
        console.warn('Mermaid initialization failed:', err);
        return;
      }
    }

    const runId = ++this.mermaidRunId;
    nodes.forEach((node) => { node.dataset.mermaidBound = 'true'; });

    try {
      await mermaid.run({ nodes });
      if (runId !== this.mermaidRunId) return;
    } catch (err) {
      console.warn('Mermaid render failed:', err);
      if (runId !== this.mermaidRunId) return;
      nodes.forEach((node) => {
        if (!node.querySelector('svg')) {
          node.classList.add('mermaid-error');
          node.textContent = `Mermaid error: ${err.message || 'Invalid diagram'}`;
        }
      });
    }
  }

  setNthTaskChecked(index, checked) {
    const lines = this.editor.value.split('\n');
    let count = 0;
    let changed = false;
    for (let i = 0; i < lines.length; i += 1) {
      const match = lines[i].match(/^(\s*[-*+]\s+\[)([ xX])(\]\s*)/);
      if (match) {
        if (count === index) {
          const next = checked ? 'x' : ' ';
          if (match[2] !== next) {
            lines[i] = lines[i].replace(/^(\s*[-*+]\s+\[)([ xX])(\]\s*)/, `$1${next}$3`);
            changed = true;
          }
          break;
        }
        count += 1;
      }
    }
    if (changed) {
      this.setEditorValue(lines.join('\n'));
      showToast(checked ? 'Task completed.' : 'Task marked incomplete.', 'info', 'Task list');
    }
  }

  /* ------------------------------------------
   * Editor
   * ------------------------------------------ */
  setEditorValue(value, { silent = false, resetHistory = false } = {}) {
    const cursor = Math.min(this.editor.selectionStart || 0, value.length);
    this.editor.value = value;
    if (!silent) {
      this.editor.focus();
      this.editor.setSelectionRange(cursor, cursor);
    }
    this.activeSnippet = null;
    this.lastValueForSnippet = value;
    this.updateGutter();
    this.updateCursorMeta();
    this.updateSmoothCaret({ immediate: true });
    this.renderPreview();
    this.updateStats();
    this.syncEditorHighlight();
    if (silent || resetHistory) {
      this.resetHistory();
      this.resetSelectionHistory();
    } else {
      this.recordHistory();
      this.recordSelectionHistory();
    }
    if (!silent) {
      this.markUnsaved();
      this.persistDebounced();
    }
  }

  handleEditorInput() {
    this.syncSnippetToInput(this.lastValueForSnippet);
    this.lastValueForSnippet = this.editor.value;
    this.recordHistory();
    if (!this.isApplyingHistory) this.recordSelectionHistory();
    // Update the active line FIRST so it never waits for gutter/highlight work.
    this.updateCursorMeta();
    this.updateSmoothCaret();
    this.updateStats();
    this.markUnsaved();
    this.persistDebounced();
    this.updateGutter();
    this.syncEditorHighlight();

    clearTimeout(this.renderTimer);
    this.renderTimer = null;
    if (this.settings.autoRender !== false) {
      this.renderTimer = setTimeout(() => this.refreshPreview(), 120);
    } else {
      this.updateRenderStatus('Pending — Alt+Enter', 'pending');
    }
  }

  getCursorPosition() {
    const pos = this.editor.selectionStart;
    const before = this.editor.value.slice(0, pos);
    const lines = before.split('\n');
    return { line: lines.length, col: lines[lines.length - 1].length + 1, pos };
  }

  updateCursorMeta() {
    const pos = this.editor.selectionStart;
    const value = this.editor.value;
    let line = 1;
    let lineStart = 0;
    for (let i = 0; i < pos; i++) {
      if (value.charCodeAt(i) === 10) {
        line += 1;
        lineStart = i + 1;
      }
    }
    if (this.cursorMeta) this.cursorMeta.textContent = `Ln ${line}, Col ${pos - lineStart + 1}`;
    this.updateActiveLine();
  }

  measureEditorMetrics() {
    if (!this.editor) return;
    const style = getComputedStyle(this.editor);
    this.editorMetrics = {
      paddingTop: parseFloat(style.paddingTop) || 0,
      lineHeight: parseFloat(style.lineHeight) || 24,
    };
    this.syncEditorOverlayWidths();
  }

  // All layered text surfaces must share the textarea's exact content width,
  // otherwise wrapped lines (and therefore the caret, gutter and highlighting)
  // drift out of sync with the real textarea selection.
  syncEditorOverlayWidths() {
    if (!this.editor) return;
    const width = this.editor.clientWidth;
    if (!width) return;
    const px = `${width}px`;
    [this.editorHighlight, this.editorMirror, this.caretMeasure].forEach((el) => {
      if (el && el.style.width !== px) el.style.width = px;
    });
  }

  updateGutter() {
    if (!this.editor || !this.gutter) return;
    this.syncEditorOverlayWidths();
    const text = this.editor.value;
    const lines = text.split('\n');
    const lineCount = lines.length || 1;
    if (!this.editorMetrics) this.measureEditorMetrics();
    const fallbackHeight = this.editorMetrics.lineHeight;
    this.lineHeights = [];

    // Mirror the textarea to measure wrapped visual height per logical line.
    if (this.editorMirror) {
      let html = '';
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].length ? escapeHtml(lines[i]) : '&nbsp;';
        html += `<div class="mirror-line" data-line="${i}">${line}</div>`;
      }
      this.editorMirror.innerHTML = html || '<div class="mirror-line" data-line="0">&nbsp;</div>';
      this.lineHeights = Array.from(this.editorMirror.children).map((el) => el.getBoundingClientRect().height);

      let gutterHtml = '';
      for (let i = 0; i < lineCount; i++) {
        const h = this.lineHeights[i] || fallbackHeight;
        gutterHtml += `<div class="gutter-line" style="height:${h}px">${i + 1}</div>`;
      }
      if (this.gutter.innerHTML !== gutterHtml) this.gutter.innerHTML = gutterHtml;
    } else {
      const gutterHtml = Array.from({ length: lineCount }, (_, i) => `<div class="gutter-line">${i + 1}</div>`).join('');
      if (this.gutter.innerHTML !== gutterHtml) this.gutter.innerHTML = gutterHtml;
    }
    this.gutter.scrollTop = this.editor.scrollTop;
  }

  updateActiveLine() {
    if (!this.editorActiveLine || !this.editor) return;
    if (!this.editorMetrics) this.measureEditorMetrics();
    const { paddingTop, lineHeight } = this.editorMetrics;
    const pos = this.editor.selectionStart;
    const value = this.editor.value;
    let idx = 0;
    for (let i = 0; i < pos; i++) {
      if (value.charCodeAt(i) === 10) idx += 1;
    }
    let top = paddingTop;
    let height = lineHeight;
    if (this.lineHeights.length) {
      for (let i = 0; i < idx && i < this.lineHeights.length; i++) top += this.lineHeights[i];
      height = this.lineHeights[idx] || lineHeight;
    } else {
      top += idx * lineHeight;
    }
    this.editorActiveLine.style.height = `${height}px`;
    this.editorActiveLine.style.transform = `translateY(${top - this.editor.scrollTop}px)`;
  }

  handleCursorMoved() {
    this.recordSelectionHistory();
    this.syncSnippetToCursor();
    // Keep the current-line highlight instant; only the caret glides.
    this.updateCursorMeta();
    this.updateSmoothCaret();
  }

  scheduleCursorUpdate() {
    if (this.caretUpdateFrame) return;
    this.caretUpdateFrame = requestAnimationFrame(() => {
      this.caretUpdateFrame = null;
      this.handleCursorMoved();
    });
  }

  updateSmoothCaret({ immediate = false } = {}) {
    if (!this.smoothCaret || !this.caretMeasure || !this.caretOriginMarker || !this.caretBeforeNode || !this.caretMarker || !this.caretRange || !this.editor) return;

    const collapsed = this.editor.selectionStart === this.editor.selectionEnd;
    if (document.activeElement !== this.editor || !collapsed) {
      this.smoothCaret.classList.remove('is-visible');
      return;
    }

    if (!this.editorMetrics) this.measureEditorMetrics();
    this.syncEditorOverlayWidths();
    const { paddingTop, lineHeight } = this.editorMetrics;

    // Keep the FULL text in the measurer so word wrapping matches the textarea
    // even when the caret sits on a wrap boundary, then measure with a Range.
    const value = this.editor.value;
    if (this.caretMeasureText !== value) {
      this.caretBeforeNode.nodeValue = value;
      this.caretMeasureText = value;
    }
    const pos = Math.min(this.editor.selectionStart, this.caretBeforeNode.length);
    this.caretRange.setStart(this.caretBeforeNode, pos);
    this.caretRange.collapse(true);

    const measureRect = this.caretMeasure.getBoundingClientRect();
    const originRect = this.caretOriginMarker.getBoundingClientRect();
    let markerRect = this.caretRange.getBoundingClientRect();
    if (!markerRect.height && !markerRect.width) {
      markerRect = this.caretMarker.getBoundingClientRect();
    }
    if (!measureRect.width || !markerRect.height) return;

    // Use the first-line marker to cancel out font metrics, then snap to the
    // editor's line grid so the overlay always matches the native caret.
    const row = Math.max(0, Math.round((markerRect.top - originRect.top) / lineHeight));
    const x = markerRect.left - measureRect.left - this.editor.scrollLeft;
    const y = paddingTop + row * lineHeight - this.editor.scrollTop;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    if (immediate) this.smoothCaret.classList.add('no-transition');
    this.smoothCaret.style.height = `${lineHeight}px`;
    this.smoothCaret.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    this.smoothCaret.classList.add('is-visible');
    if (immediate) {
      // Flush the snapped position before animations are enabled again.
      void this.smoothCaret.offsetWidth;
      const token = ++this.caretSnapToken;
      const clearNoTransition = () => {
        if (token === this.caretSnapToken) this.smoothCaret.classList.remove('no-transition');
      };
      requestAnimationFrame(clearNoTransition);
      // Background tabs may throttle rAF; never leave the caret stuck in snap mode.
      setTimeout(clearNoTransition, 32);
    }
  }

  syncEditorHighlight() {
    if (!this.editorHighlightCode) return;
    const code = this.editor.value || '';
    if (window.hljs && typeof window.hljs.highlight === 'function') {
      try {
        this.editorHighlightCode.innerHTML = window.hljs.highlight(code, { language: 'markdown', ignoreIllegals: true }).value;
      } catch {
        this.editorHighlightCode.textContent = code;
      }
    } else {
      this.editorHighlightCode.textContent = code;
    }
    // Keep trailing newline height aligned with textarea.
    if (code.endsWith('\n')) this.editorHighlightCode.innerHTML += '\n';
  }

  updateStats() {
    const text = this.editor.value;
    const words = (text.trim().match(/\S+/g) || []).length;
    const chars = text.length;
    const lines = text.split('\n').length;
    const bytes = new Blob([text]).size;
    const kb = bytes / 1024;
    const sizeLabel = kb < 1024 ? `${kb.toFixed(kb >= 10 ? 1 : 2)} KB` : `${(kb / 1024).toFixed(2)} MB`;
    const minutes = Math.max(0, Math.ceil(words / 220));

    const set = (sel, html) => {
      const el = document.querySelector(`${sel} span`);
      if (el) el.innerHTML = html;
    };
    set('#stat-words', pluralize(words, 'word'));
    set('#stat-chars', pluralize(chars, 'character'));
    set('#stat-lines', pluralize(lines, 'line'));
    set('#stat-size', sizeLabel);
    set('#stat-read', `${minutes} min read`);
  }

  /* ------------------------------------------
   * Toolbar formatting
   * ------------------------------------------ */
  applyFormat(action) {
    const textarea = this.editor;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = textarea.value.slice(start, end);
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);

    const wrap = (prefix, suffix = prefix, placeholder = '') => {
      const inner = selected || placeholder;
      const newText = `${prefix}${inner}${suffix}`;
      this.replaceSelection(newText, start + prefix.length, start + prefix.length + inner.length);
    };

    const prefixLine = (prefix, placeholder = '') => {
      const lineStart = before.lastIndexOf('\n') + 1;
      const block = textarea.value.slice(lineStart, end);
      const lines = block.split('\n');
      const transformed = lines
        .map((line, i) => `${prefix}${line || (i === 0 ? placeholder : '')}`)
        .join('\n');
      const newStart = lineStart;
      this.replaceSelection(transformed, newStart, newStart + transformed.length);
    };

    const insertBlock = (text, placeholderStart = 0, placeholderEnd = 0) => {
      const needsLeadingNewline = before.length > 0 && !before.endsWith('\n');
      const needsTrailingNewline = after.length > 0 && !after.startsWith('\n');
      const inserted = `${needsLeadingNewline ? '\n' : ''}${text}${needsTrailingNewline ? '\n' : ''}`;
      const caret = start + (needsLeadingNewline ? 1 : 0) + placeholderStart;
      this.replaceSelection(inserted, caret, caret + (placeholderEnd - placeholderStart));
    };

    switch (action) {
      case 'bold': wrap('**', '**', 'bold text'); break;
      case 'italic': wrap('*', '*', 'italic text'); break;
      case 'strikethrough': wrap('~~', '~~', 'struck text'); break;
      case 'code': wrap('`', '`', 'code'); break;
      case 'underline': wrap('++', '++', 'underlined'); break;
      case 'mark': wrap('==', '==', 'highlighted'); break;
      case 'h1': prefixLine('# ', 'Heading 1'); break;
      case 'h2': prefixLine('## ', 'Heading 2'); break;
      case 'h3': prefixLine('### ', 'Heading 3'); break;
      case 'quote': prefixLine('> ', 'Quote'); break;
      case 'ul': prefixLine('- ', 'List item'); break;
      case 'ol': {
        const lineStart = before.lastIndexOf('\n') + 1;
        const block = textarea.value.slice(lineStart, end);
        const lines = block.split('\n');
        const transformed = lines.map((line, i) => `${i + 1}. ${line || 'List item'}`).join('\n');
        this.replaceSelection(transformed, lineStart, lineStart + transformed.length);
        break;
      }
      case 'task': prefixLine('- [ ] ', 'Task'); break;
      case 'link': {
        const label = selected || 'link text';
        const url = 'https://example.com';
        const inserted = `[${label}](${url})`;
        this.replaceSelection(inserted, start + 1, start + 1 + label.length);
        break;
      }
      case 'image': {
        const label = selected || 'Alt text';
        const url = 'https://example.com/image.png';
        const inserted = `![${label}](${url})`;
        this.replaceSelection(inserted, start + 2, start + 2 + label.length);
        break;
      }
      case 'table': {
        const table = `| Column 1 | Column 2 | Column 3 |\n|:---------|:--------:|---------:|\n| Cell 1   | Cell 2   | Cell 3   |`;
        insertBlock(table, 2, 10);
        break;
      }
      case 'hr': insertBlock('---', 0, 0); break;
      case 'codeblock': {
        const lang = 'javascript';
        const body = selected || '// Your code here';
        const inserted = `\`\`\`${lang}\n${body}\n\`\`\``;
        this.replaceSelection(inserted, start + lang.length + 4, start + lang.length + 4 + body.length);
        break;
      }
      case 'inlineMath': {
        const body = selected || 'E = mc^2';
        const inserted = `$${body}$`;
        this.replaceSelection(inserted, start + 1, start + 1 + body.length);
        break;
      }
      case 'mathBlock': {
        const body = selected || 'E = mc^2';
        const inserted = `$$\n${body}\n$$`;
        const pos = start + 3;
        this.replaceSelection(inserted, pos, pos + body.length);
        break;
      }
      case 'mermaid': {
        const diagram = selected || 'graph TD\n  A[Start] --> B[Finish]';
        const fence = '```mermaid';
        const inserted = `${fence}\n${diagram}\n\`\`\``;
        this.replaceSelection(inserted, start + fence.length + 1, start + fence.length + 1 + diagram.length);
        break;
      }
      case 'toc': insertBlock('[[toc]]', 0, 0); break;
      default: break;
    }
  }

  replaceSelection(newText, selectionStart, selectionEnd) {
    const textarea = this.editor;
    textarea.setRangeText(newText, textarea.selectionStart, textarea.selectionEnd, 'end');
    textarea.focus();
    textarea.setSelectionRange(selectionStart, selectionEnd);
    this.handleEditorInput();
  }

  handleToolbarClick(e) {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    e.preventDefault();
    this.applyFormat(button.dataset.action);
  }

  /* ------------------------------------------
   * Auto-pairing and predictive snippets
   * ------------------------------------------ */
  syncSnippetToCursor() {
    const s = this.activeSnippet;
    if (!s) return;
    const { selectionStart, selectionEnd } = this.editor;
    if (selectionStart < s.start || selectionEnd > s.end) this.activeSnippet = null;
  }

  syncSnippetToInput(oldValue) {
    const s = this.activeSnippet;
    if (!s || oldValue === this.editor.value) return;
    const delta = this.editor.value.length - oldValue.length;
    const caret = this.editor.selectionStart;
    if (caret <= s.start) {
      s.start += delta;
      s.end += delta;
    } else if (caret <= s.end) {
      s.end += delta;
    } else {
      this.activeSnippet = null;
    }
  }

  applySnippet({ text, fields = [], replaceFrom, replaceTo, caretOffset }) {
    const t = this.editor;
    const start = replaceFrom != null ? replaceFrom : t.selectionStart;
    const end = replaceTo != null ? replaceTo : t.selectionEnd;
    t.setRangeText(text, start, end, 'end');
    const snippetEnd = start + text.length;

    let firstField = null;
    let from = start;
    for (const field of fields) {
      const idx = t.value.indexOf(field, from);
      if (idx !== -1 && idx + field.length <= snippetEnd) {
        if (!firstField) firstField = { start: idx, end: idx + field.length };
        from = idx + field.length;
      }
    }

    this.activeSnippet = { start, end: snippetEnd, fields };
    if (firstField) {
      t.setSelectionRange(firstField.start, firstField.end);
    } else {
      const pos = caretOffset != null ? Math.min(start + caretOffset, snippetEnd) : snippetEnd;
      t.setSelectionRange(pos, pos);
    }
    this.lastValueForSnippet = t.value;
    this.handleEditorInput();
  }

  applyPairEdit(edit) {
    const t = this.editor;
    if (edit.type === 'move') {
      t.setSelectionRange(edit.pos, edit.pos);
      this.handleCursorMoved();
      return;
    }
    t.setRangeText(edit.text, t.selectionStart, t.selectionEnd, 'end');
    t.setSelectionRange(edit.selStart, edit.selEnd);
    this.lastValueForSnippet = t.value;
    this.handleEditorInput();
  }

  handleSnippetTab() {
    const s = this.activeSnippet;
    if (!s) return false;
    const t = this.editor;
    this.syncSnippetToCursor();
    if (!this.activeSnippet) return false;

    const from = Math.max(s.start, t.selectionEnd);
    let next = null;
    for (const field of s.fields) {
      const idx = t.value.indexOf(field, from);
      if (idx !== -1 && idx + field.length <= s.end && (!next || idx < next.start)) {
        next = { start: idx, end: idx + field.length };
      }
    }
    if (!next) {
      this.activeSnippet = null;
      return false;
    }
    t.focus();
    t.setSelectionRange(next.start, next.end);
    this.handleCursorMoved();
    this.revealSelection();
    return true;
  }

  handleSnippetKeydown(e) {
    if (this.settings.autoSnippets === false) {
      this.activeSnippet = null;
      return false;
    }
    const t = this.editor;
    const key = e.key;

    if (key === 'Tab') {
      if (!e.shiftKey && this.handleSnippetTab()) return true;
      return false;
    }

    if (key === 'Backspace') {
      const edit = getPairBackspaceEdit(t.value, t.selectionStart, t.selectionEnd);
      if (!edit) return false;
      e.preventDefault();
      t.setRangeText('', edit.from, edit.to, 'start');
      t.setSelectionRange(edit.caret, edit.caret);
      this.lastValueForSnippet = t.value;
      this.handleEditorInput();
      return true;
    }

    if (key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return false;

    const snippet = getLineStartSnippet(t.value, t.selectionStart, t.selectionEnd, key);
    if (snippet) {
      e.preventDefault();
      this.applySnippet(snippet);
      return true;
    }

    const pair = getAutoPairEdit(t.value, t.selectionStart, t.selectionEnd, key);
    if (!pair) return false;
    e.preventDefault();
    this.applyPairEdit(pair);
    return true;
  }

  handleKeydown(e) {
    const textarea = this.editor;
    if (!textarea) return;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();

    // Ctrl/Cmd+A: select all only (never touches the clipboard).
    if (mod && !e.altKey && key === 'a') {
      e.preventDefault();
      textarea.focus();
      textarea.select();
      this.handleCursorMoved();
      return;
    }

    // Undo / redo use our own history so toolbar and programmatic edits are covered.
    if (mod && !e.altKey && key === 'z') {
      e.preventDefault();
      if (e.shiftKey) this.redo(); else this.undo();
      return;
    }
    if (mod && !e.altKey && !e.shiftKey && key === 'y') {
      e.preventDefault();
      this.redo();
      return;
    }

    // Ctrl/Cmd+U: Sublime-style soft undo for selections/caret positions.
    if (mod && !e.altKey && !e.shiftKey && key === 'u') {
      e.preventDefault();
      this.softUndoSelection();
      return;
    }

    // Ctrl/Cmd+Enter: insert a new line below and move to it
    if (mod && !e.altKey && !e.shiftKey && key === 'enter') {
      e.preventDefault();
      this.insertLineBelow();
      return;
    }

    // Alt+Enter: render the preview now
    if (e.altKey && !mod && key === 'enter') {
      e.preventDefault();
      this.renderNow();
      return;
    }

    // Editing shortcuts
    if (mod && !e.altKey && !e.shiftKey && key === 'd') { e.preventDefault(); this.duplicateSelectionOrLine(); return; }
    if (mod && !e.altKey && e.shiftKey && key === 'k') { e.preventDefault(); this.deleteCurrentLine(); return; }
    if (mod && !e.altKey && !e.shiftKey && key === 'l') { e.preventDefault(); this.selectCurrentLine(); return; }
    if (mod && !e.altKey && !e.shiftKey && key === '/') { e.preventDefault(); this.toggleLineComment(); return; }
    if (mod && e.shiftKey && key === 'enter') { e.preventDefault(); this.insertLineAbove(); return; }
    if (mod && e.shiftKey && key === 'c') { e.preventDefault(); this.copyMarkdown(); return; }
    if (e.altKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); this.copyLine(e.key === 'ArrowDown' ? 1 : -1); return; }
    if (e.altKey && !mod && !e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); this.moveCurrentLine(e.key === 'ArrowUp' ? -1 : 1); return; }

    // Auto-pair brackets and predictive snippets (disabled during IME input).
    if (e.isComposing || this.isComposing) return;
    if (!mod && !e.altKey && this.handleSnippetKeydown(e)) {
      e.preventDefault();
      return;
    }

    // Tab / Shift+Tab indent
    if (e.key === 'Tab') {
      e.preventDefault();
      this.indentSelection(!e.shiftKey);
      return;
    }

    // Function keys: F1..F6 formatting
    if (!mod && !e.altKey && !e.shiftKey) {
      const fMap = {
        f1: 'bold',
        f2: 'italic',
        f3: 'code',
        f4: 'underline',
        f5: 'mark',
        f6: 'strikethrough',
      };
      const action = fMap[key];
      if (action) { e.preventDefault(); this.applyFormat(action); return; }
    }

    // Alt shortcuts: headings, blocks, links and auto-render toggle
    if (e.altKey && !mod) {
      if (!e.shiftKey && key === 'h') {
        e.preventDefault();
        this.toggleChrome();
        return;
      }
      if (key === 'r') {
        e.preventDefault();
        this.setAutoRender(this.settings.autoRender === false);
        return;
      }
      if (key === 'e') {
        e.preventDefault();
        this.applyFormat(e.shiftKey ? 'inlineMath' : 'mathBlock');
        return;
      }
      const altMap = {
        '1': 'h1',
        '2': 'h2',
        '3': 'h3',
        'b': 'quote',
        'u': 'ul',
        'o': 'ol',
        'l': 'link',
        'i': 'image',
        't': 'table',
        '-': 'hr',
        'c': 'codeblock',
        'd': 'mermaid',
      };
      if (!e.shiftKey) {
        const action = altMap[key];
        if (action) { e.preventDefault(); this.applyFormat(action); return; }
      }
    }

    if (mod && !e.shiftKey && !e.altKey && key === 's') {
      e.preventDefault();
      this.persistState();
      return;
    }

    // Enter continues lists
    if (e.key === 'Enter' && !e.shiftKey) {
      const pos = textarea.selectionStart;
      const before = textarea.value.slice(0, pos);
      const lineStart = before.lastIndexOf('\n') + 1;
      const currentLine = before.slice(lineStart);
      const listMatch = currentLine.match(/^(\s*)([-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+\.\s+)(.*)$/);

      if (listMatch && listMatch[3].trim() !== '') {
        e.preventDefault();
        const indent = listMatch[1];
        let marker = listMatch[2];
        if (/^\d+\./.test(marker)) { marker = `${parseInt(marker, 10) + 1}. `; }
        const insert = `\n${indent}${marker}`;
        textarea.setRangeText(insert, pos, textarea.selectionEnd, 'end');
        textarea.setSelectionRange(pos + insert.length, pos + insert.length);
        this.handleEditorInput();
      } else if (listMatch && listMatch[3].trim() === '') {
        e.preventDefault();
        textarea.setRangeText('\n', pos, textarea.selectionEnd, 'end');
        const removeFrom = lineStart;
        const currentAfter = textarea.value.slice(removeFrom, pos + 1);
        const cleaned = currentAfter.replace(/^(\s*)([-*+]\s+\[[ xX]\]\s+|[-*+]\s+|\d+\.\s+)/, '');
        textarea.setRangeText(cleaned, removeFrom, pos + 1, 'end');
        textarea.setSelectionRange(removeFrom + cleaned.length, removeFrom + cleaned.length);
        this.handleEditorInput();
      }
    }
  }

  getLineBounds(pos) {
    const value = this.editor.value;
    const start = value.lastIndexOf('\n', pos - 1) + 1;
    let end = value.indexOf('\n', pos);
    if (end === -1) end = value.length;
    return { start, end };
  }

  duplicateSelectionOrLine() {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    if (start !== end) {
      const selected = t.value.slice(start, end);
      t.setRangeText(selected + selected, start, end, 'end');
      t.setSelectionRange(start + selected.length, end + selected.length);
    } else {
      const { start: ls, end: le } = this.getLineBounds(start);
      const line = t.value.slice(ls, le);
      const insert = line + '\n' + line;
      t.setRangeText(insert, ls, le, 'end');
      const offset = start - ls;
      const newPos = ls + line.length + 1 + offset;
      t.setSelectionRange(newPos, newPos);
    }
    this.handleEditorInput();
  }

  deleteCurrentLine() {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    const from = this.getLineBounds(start).start;
    let to = this.getLineBounds(end).end;
    let deleteFrom = from;
    if (to < t.value.length) {
      to += 1; // include trailing newline
    } else if (from > 0) {
      deleteFrom = from - 1; // last line without trailing newline: remove preceding newline
    }
    t.setRangeText('', deleteFrom, to, 'start');
    const newPos = Math.min(deleteFrom, t.value.length);
    t.setSelectionRange(newPos, newPos);
    this.handleEditorInput();
  }

  moveCurrentLine(direction) {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    const a = this.getLineBounds(start).start;
    const b = this.getLineBounds(end).end;
    const lines = t.value.split('\n');
    const lineStartIdx = t.value.slice(0, a).split('\n').length - 1;
    const lineEndIdx = t.value.slice(0, b).split('\n').length - 1;
    const target = direction < 0 ? lineStartIdx - 1 : lineEndIdx + 1;
    if (target < 0 || target >= lines.length) return;
    const block = lines.slice(lineStartIdx, lineEndIdx + 1);
    const remaining = lines.slice();
    remaining.splice(lineStartIdx, block.length);
    const insertAt = direction < 0 ? lineStartIdx - 1 : lineStartIdx + 1;
    remaining.splice(insertAt, 0, ...block);
    const newText = remaining.join('\n');
    const beforeLines = remaining.slice(0, insertAt);
    const newStart = (beforeLines.length ? beforeLines.join('\n').length + 1 : 0) + (start - a);
    const newEnd = newStart + (end - start);
    t.value = newText;
    t.focus();
    t.setSelectionRange(newStart, newEnd);
    this.handleEditorInput();
  }

  indentSelection(indent = true) {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    const a = this.getLineBounds(start).start;
    const b = this.getLineBounds(end).end;
    const block = t.value.slice(a, b);
    const lines = block.split('\n');
    let deltaFirst = 0;
    const next = lines.map((line, i) => {
      if (indent) { if (i === 0) deltaFirst = 2; return '  ' + line; }
      const m = line.match(/^( {1,2}|\t)/);
      if (m) { if (i === 0) deltaFirst = -m[0].length; return line.slice(m[0].length); }
      return line;
    }).join('\n');
    t.setRangeText(next, a, b, 'end');
    const newStart = Math.max(a, start + deltaFirst);
    const totalDelta = next.length - block.length;
    const newEnd = Math.max(newStart, end + totalDelta);
    t.setSelectionRange(newStart, newEnd);
    this.handleEditorInput();
  }

  toggleLineComment() {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    const a = this.getLineBounds(start).start;
    const b = this.getLineBounds(end).end;
    const lines = t.value.slice(a, b).split('\n');
    const allCommented = lines.every((l) => /^\s*<!--\s?/.test(l));
    const next = lines.map((line) => {
      if (allCommented) return line.replace(/^(\s*)<!--\s?/, '$1').replace(/\s?-->$/, '');
      return `<!-- ${line} -->`;
    }).join('\n');
    t.setRangeText(next, a, b, 'end');
    t.setSelectionRange(a, a + next.length);
    this.handleEditorInput();
  }

  insertLineBelow() {
    const t = this.editor;
    const pos = t.selectionEnd;
    const { end } = this.getLineBounds(pos);
    t.setRangeText('\n', end, end, 'end');
    t.setSelectionRange(end + 1, end + 1);
    this.handleEditorInput();
  }

  insertLineAbove() {
    const t = this.editor;
    const pos = t.selectionStart;
    const { start } = this.getLineBounds(pos);
    t.setRangeText('\n', start, start, 'end');
    t.setSelectionRange(start, start);
    this.handleEditorInput();
  }

  selectCurrentLine() {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    const a = this.getLineBounds(start).start;
    let b = this.getLineBounds(end).end;
    // If a full line is already selected, extend to next line.
    if (start === a && end === b && b < t.value.length) b = this.getLineBounds(b + 1).end;
    if (start === a && end === b + 1 && b < t.value.length) b = this.getLineBounds(b + 1).end;
    t.setSelectionRange(a, Math.min(b + (b < t.value.length ? 1 : 0), t.value.length));
    this.handleCursorMoved();
    this.revealSelection();
  }

  copyLine(direction) {
    const t = this.editor;
    const start = t.selectionStart;
    const end = t.selectionEnd;
    const a = this.getLineBounds(start).start;
    const b = this.getLineBounds(end).end;
    const block = t.value.slice(a, b);
    t.setRangeText(block + '\n' + block, a, b, 'end');
    if (direction > 0) {
      const offset = block.length + 1;
      t.setSelectionRange(start + offset, end + offset);
    } else {
      t.setSelectionRange(start, end); // keep selection on original line (now below the copy)
    }
    this.handleEditorInput();
  }

  async copyMarkdown() {
    const anchor = document.getElementById('btn-copy-md');
    const ok = await copyToClipboard(this.editor.value);
    const message = ok ? '✓ Markdown copied' : '✕ Copy failed';
    this.showStatusMessage(ok ? 'Markdown copied' : 'Could not copy markdown', ok ? 'success' : 'error');
    this.showCopyFeedback(anchor, message, ok ? 'success' : 'error');
  }

  /* ------------------------------------------
   * Undo / redo history
   * ------------------------------------------ */
  resetHistory() {
    this.history.stack = [{
      value: this.editor.value,
      selStart: this.editor.selectionStart,
      selEnd: this.editor.selectionEnd,
    }];
    this.history.index = 0;
  }

  recordHistory() {
    if (this.isApplyingHistory) return;
    const { value, selectionStart, selectionEnd } = this.editor;
    const last = this.history.stack[this.history.index];
    if (last && last.value === value) {
      // Cursor-only movement updates the current snapshot instead of adding a step.
      last.selStart = selectionStart;
      last.selEnd = selectionEnd;
      return;
    }
    this.history.stack = this.history.stack.slice(0, this.history.index + 1);
    this.history.stack.push({ value, selStart: selectionStart, selEnd: selectionEnd });
    if (this.history.stack.length > this.history.limit) this.history.stack.shift();
    this.history.index = this.history.stack.length - 1;
  }

  undo() {
    if (this.history.index <= 0) {
      this.showStatusMessage('Nothing to undo', 'info');
      return;
    }
    this.history.index -= 1;
    this.applyHistorySnapshot(this.history.stack[this.history.index]);
  }

  redo() {
    if (this.history.index >= this.history.stack.length - 1) {
      this.showStatusMessage('Nothing to redo', 'info');
      return;
    }
    this.history.index += 1;
    this.applyHistorySnapshot(this.history.stack[this.history.index]);
  }

  applyHistorySnapshot(snapshot) {
    if (!snapshot) return;
    this.isApplyingHistory = true;
    try {
      this.editor.value = snapshot.value;
      this.editor.focus();
      this.editor.setSelectionRange(snapshot.selStart, snapshot.selEnd);
      this.handleEditorInput();
    } finally {
      this.isApplyingHistory = false;
    }
  }

  /* ------------------------------------------
   * Selection history (soft undo)
   * ------------------------------------------ */
  resetSelectionHistory() {
    this.selectionHistory.stack = [{
      start: this.editor.selectionStart,
      end: this.editor.selectionEnd,
    }];
    this.selectionHistory.index = 0;
    this.suppressSelectionRecord = false;
  }

  recordSelectionHistory() {
    if (this.isApplyingSelectionHistory) return;
    if (this.suppressSelectionRecord) {
      this.suppressSelectionRecord = false;
      return;
    }
    const start = this.editor.selectionStart;
    const end = this.editor.selectionEnd;
    const last = this.selectionHistory.stack[this.selectionHistory.index];
    if (last && last.start === start && last.end === end) return;

    this.selectionHistory.stack = this.selectionHistory.stack.slice(0, this.selectionHistory.index + 1);
    this.selectionHistory.stack.push({ start, end });
    if (this.selectionHistory.stack.length > this.selectionHistory.limit) {
      this.selectionHistory.stack.shift();
    }
    this.selectionHistory.index = this.selectionHistory.stack.length - 1;
  }

  softUndoSelection() {
    if (this.selectionHistory.index <= 0) {
      this.showStatusMessage('No earlier selection', 'info');
      return;
    }
    this.selectionHistory.index -= 1;
    this.applySelectionSnapshot(this.selectionHistory.stack[this.selectionHistory.index]);
  }

  applySelectionSnapshot(snapshot) {
    if (!snapshot) return;
    this.isApplyingSelectionHistory = true;
    this.suppressSelectionRecord = true;
    try {
      const max = this.editor.value.length;
      const start = Math.min(snapshot.start, max);
      const end = Math.min(snapshot.end, max);
      this.editor.focus();
      this.editor.setSelectionRange(start, end);
      this.handleCursorMoved();
      this.revealSelection();
    } finally {
      this.isApplyingSelectionHistory = false;
    }
  }

  /* ------------------------------------------
   * Find & replace / Go to line
   * ------------------------------------------ */
  openFindReplace({ replace = false } = {}) {
    if (!this.findBar) return;
    if (this.gotoVisible) this.closeGotoLine({ focusEditor: false });
    const selected = this.editor.value.slice(this.editor.selectionStart, this.editor.selectionEnd);
    if (selected && !selected.includes('\n') && this.findInput && !this.findInput.value) {
      this.findInput.value = selected;
    }
    this.findBar.hidden = false;
    this.findVisible = true;
    this.showReplaceRow(replace);
    this.updateFindCount();
    this.findInput?.focus();
    this.findInput?.select();
  }

  showReplaceRow(visible) {
    this.replaceVisible = !!visible;
    if (this.replaceRow) this.replaceRow.hidden = !visible;
    const btn = document.getElementById('btn-toggle-replace');
    if (btn) {
      btn.classList.toggle('active', visible);
      btn.innerHTML = `<i class="bi bi-chevron-${visible ? 'down' : 'right'}"></i>`;
      btn.title = visible ? 'Hide replace' : 'Show replace';
    }
  }

  closeFindReplace({ focusEditor = true } = {}) {
    if (this.findBar) this.findBar.hidden = true;
    this.findVisible = false;
    if (focusEditor) this.editor.focus();
  }

  getFindQuery() {
    return {
      needle: this.findInput?.value || '',
      haystack: this.editor.value,
      caseSensitive: !!this.findCase?.checked,
    };
  }

  findOccurrences(needle, caseSensitive) {
    const text = caseSensitive ? this.editor.value : this.editor.value.toLowerCase();
    const query = caseSensitive ? needle : needle.toLowerCase();
    const positions = [];
    let from = 0;
    while (query && from <= text.length) {
      const idx = text.indexOf(query, from);
      if (idx === -1) break;
      positions.push(idx);
      from = idx + query.length;
    }
    return positions;
  }

  updateFindCount() {
    if (!this.findCount) return;
    const { needle, caseSensitive } = this.getFindQuery();
    if (!needle) { this.findCount.textContent = ''; return; }
    const positions = this.findOccurrences(needle, caseSensitive);
    if (!positions.length) { this.findCount.textContent = '0/0'; return; }
    let current = positions.filter((p) => p <= this.editor.selectionStart).length;
    if (current < 1) current = 1;
    this.findCount.textContent = `${current}/${positions.length}`;
  }

  findNext(direction = 1) {
    const { needle, haystack, caseSensitive } = this.getFindQuery();
    if (!needle) { this.updateFindCount(); return; }
    const text = caseSensitive ? haystack : haystack.toLowerCase();
    const query = caseSensitive ? needle : needle.toLowerCase();
    const textarea = this.editor;
    let idx;
    if (direction > 0) {
      idx = text.indexOf(query, textarea.selectionEnd);
      if (idx === -1) idx = text.indexOf(query, 0);
    } else {
      idx = text.lastIndexOf(query, textarea.selectionStart - query.length);
      if (idx === -1) idx = text.lastIndexOf(query, text.length - 1);
    }
    if (idx === -1) { this.updateFindCount(); return; }
    textarea.focus();
    textarea.setSelectionRange(idx, idx + query.length);
    this.handleCursorMoved();
    this.revealSelection();
    this.updateFindCount();
  }

  replaceCurrent() {
    const { needle, caseSensitive } = this.getFindQuery();
    const replacement = this.replaceInput?.value || '';
    const textarea = this.editor;
    const selected = textarea.value.slice(textarea.selectionStart, textarea.selectionEnd);
    const matches = needle && (caseSensitive
      ? selected === needle
      : selected.toLowerCase() === needle.toLowerCase());
    if (!matches) { this.findNext(1); return; }
    const start = textarea.selectionStart;
    textarea.setRangeText(replacement, start, textarea.selectionEnd, 'end');
    textarea.setSelectionRange(start + replacement.length, start + replacement.length);
    this.handleEditorInput();
    this.findNext(1);
  }

  replaceAll() {
    const { needle, caseSensitive } = this.getFindQuery();
    if (!needle) return;
    const replacement = this.replaceInput?.value || '';
    const positions = this.findOccurrences(needle, caseSensitive);
    if (!positions.length) { this.showStatusMessage('No matches to replace', 'info'); return; }
    const text = this.editor.value;
    let result = '';
    let last = 0;
    positions.forEach((pos) => {
      result += text.slice(last, pos) + replacement;
      last = pos + needle.length;
    });
    result += text.slice(last);
    this.setEditorValue(result);
    this.updateFindCount();
    this.showStatusMessage(`Replaced ${pluralize(positions.length, 'occurrence')}`);
  }

  openGotoLine() {
    if (!this.gotoBar) return;
    if (this.findVisible) this.closeFindReplace({ focusEditor: false });
    const total = this.editor.value.split('\n').length;
    if (this.gotoTotal) this.gotoTotal.textContent = String(total);
    if (this.gotoInput) this.gotoInput.value = String(this.getCursorPosition().line);
    this.gotoBar.hidden = false;
    this.gotoVisible = true;
    this.gotoInput?.focus();
    this.gotoInput?.select();
  }

  closeGotoLine({ focusEditor = true } = {}) {
    if (this.gotoBar) this.gotoBar.hidden = true;
    this.gotoVisible = false;
    if (focusEditor) this.editor.focus();
  }

  gotoLine() {
    const parsed = parseInt((this.gotoInput?.value || '').trim(), 10);
    const lines = this.editor.value.split('\n');
    const target = Math.min(Math.max(Number.isFinite(parsed) ? parsed : 1, 1), lines.length);
    let offset = 0;
    for (let i = 0; i < target - 1; i += 1) offset += lines[i].length + 1;
    this.closeGotoLine();
    this.editor.setSelectionRange(offset, offset);
    this.handleCursorMoved();
    this.revealSelection();
    this.showStatusMessage(`Jumped to line ${target}`);
  }

  // Keep the end of the selection (e.g. after Ctrl+L extends it downward) in view.
  revealSelection() {
    const textarea = this.editor;
    if (!textarea) return;
    const lineIdx = Math.max(0, textarea.value.slice(0, textarea.selectionEnd).split('\n').length - 1);
    if (!this.editorMetrics) this.measureEditorMetrics();
    const { paddingTop, lineHeight } = this.editorMetrics;
    let top = paddingTop;
    let height = lineHeight;
    if (this.lineHeights.length) {
      for (let i = 0; i < lineIdx && i < this.lineHeights.length; i += 1) top += this.lineHeights[i];
      height = this.lineHeights[lineIdx] || lineHeight;
    } else {
      top += lineIdx * lineHeight;
    }
    const viewTop = textarea.scrollTop;
    const viewBottom = viewTop + textarea.clientHeight;
    let nextTop = viewTop;
    if (top + height > viewBottom - 8) nextTop = top + height - textarea.clientHeight + 12;
    else if (top < viewTop + 8) nextTop = Math.max(0, top - 12);
    textarea.scrollTop = Math.max(0, nextTop);
    if (this.gutter) this.gutter.scrollTop = textarea.scrollTop;
    if (this.editorHighlight) {
      this.editorHighlight.scrollTop = textarea.scrollTop;
      this.editorHighlight.scrollLeft = textarea.scrollLeft;
    }
    this.updateActiveLine();
    this.updateSmoothCaret({ immediate: true });
  }

  /* ------------------------------------------
   * Views, scroll sync, resizing
   * ------------------------------------------ */
  toggleChrome() {
    this.chromeHidden = !this.chromeHidden;
    document.documentElement.classList.toggle('chrome-hidden', this.chromeHidden);
    const toolbar = document.querySelector('.editor-toolbar');
    const status = document.querySelector('.status-bar');
    [toolbar, status].forEach((el) => {
      if (el) el.setAttribute('aria-hidden', String(this.chromeHidden));
    });
    requestAnimationFrame(() => {
      this.updateGutter();
      this.syncEditorHighlight();
      this.updateSmoothCaret({ immediate: true });
    });
  }

  applyViewMode(mode, { silent = false } = {}) {
    const valid = ['split', 'editor', 'preview'];
    const selected = valid.includes(mode) ? mode : 'split';
    this.settings.viewMode = selected;
    this.workspace.classList.remove('mode-split', 'mode-editor', 'mode-preview');
    this.workspace.classList.add(`mode-${selected}`);
    this.workspace.style.gridTemplateColumns = '';
    this.workspace.style.gridTemplateRows = '';
    const radio = document.querySelector(`input[name="viewMode"][value="${selected}"]`);
    if (radio) radio.checked = true;
    this.updateDividerCursor();
    if (!silent) {
      this.markUnsaved();
      this.persistDebounced();
    }
    this.updateGutter();
    this.updateSmoothCaret({ immediate: true });
  }

  handleViewModeChange(e) {
    if (e.target && e.target.name === 'viewMode') {
      this.applyViewMode(e.target.value);
    }
  }

  applySplitLayout(layout, { silent = false } = {}) {
    const selected = layout === 'vertical' ? 'vertical' : 'horizontal';
    this.settings.splitLayout = selected;
    this.workspace.classList.toggle('layout-vertical', selected === 'vertical');
    this.workspace.style.gridTemplateColumns = '';
    this.workspace.style.gridTemplateRows = '';
    const btn = document.getElementById('btn-layout-toggle');
    const icon = document.getElementById('layout-icon');
    if (btn) {
      btn.classList.toggle('active', selected === 'vertical');
      btn.setAttribute('aria-pressed', String(selected === 'vertical'));
      btn.title = selected === 'vertical' ? 'Switch to side-by-side layout' : 'Switch editor to bottom (stacked layout)';
    }
    if (icon) icon.className = selected === 'vertical' ? 'bi bi-hr' : 'bi bi-layout-split';
    this.updateDividerCursor();
    if (!silent) {
      this.markUnsaved();
      this.persistDebounced();
    }
    this.updateGutter();
    this.updateSmoothCaret({ immediate: true });
  }

  updateDividerCursor() {
    if (!this.divider) return;
    const vertical = this.settings.splitLayout === 'vertical';
    this.divider.style.cursor = this.settings.viewMode === 'split' ? (vertical ? 'row-resize' : 'col-resize') : '';
  }

  toggleScrollSync(enabled) {
    this.scrollSyncEnabled = enabled;
    this.settings.syncScroll = enabled;
    const btn = document.getElementById('btn-sync-scroll');
    if (btn) {
      btn.classList.toggle('active', enabled);
      btn.setAttribute('aria-pressed', String(enabled));
    }
    const setting = document.getElementById('setting-sync-scroll');
    if (setting) setting.checked = enabled;
    this.markUnsaved();
    this.persistDebounced();
  }

  handleEditorScroll() {
    this.gutter.scrollTop = this.editor.scrollTop;
    if (this.editorHighlight) {
      this.editorHighlight.scrollTop = this.editor.scrollTop;
      this.editorHighlight.scrollLeft = this.editor.scrollLeft;
    }
    this.updateActiveLine();
    this.updateSmoothCaret({ immediate: true });
    if (!this.scrollSyncEnabled || this.isSyncingScroll) return;
    const maxEditor = this.editor.scrollHeight - this.editor.clientHeight;
    if (maxEditor <= 0) return;
    const ratio = this.editor.scrollTop / maxEditor;
    this.isSyncingScroll = true;
    this.previewWrap.scrollTop = ratio * (this.previewWrap.scrollHeight - this.previewWrap.clientHeight);
    requestAnimationFrame(() => { this.isSyncingScroll = false; });
  }

  handlePreviewScroll() {
    if (!this.scrollSyncEnabled || this.isSyncingScroll) return;
    const maxPreview = this.previewWrap.scrollHeight - this.previewWrap.clientHeight;
    if (maxPreview <= 0) return;
    const ratio = this.previewWrap.scrollTop / maxPreview;
    this.isSyncingScroll = true;
    this.editor.scrollTop = ratio * (this.editor.scrollHeight - this.editor.clientHeight);
    this.gutter.scrollTop = this.editor.scrollTop;
    requestAnimationFrame(() => { this.isSyncingScroll = false; });
  }

  handleDividerMouseDown(e) {
    if (this.settings.viewMode !== 'split') return;
    e.preventDefault();
    this.divider.classList.add('dragging');
    const vertical = this.settings.splitLayout === 'vertical';
    document.body.style.cursor = vertical ? 'row-resize' : 'col-resize';
    document.body.style.userSelect = 'none';
    window.addEventListener('mousemove', this.handleDividerMouseMove);
    window.addEventListener('mouseup', this.handleDividerMouseUp);
  }

  handleDividerMouseMove(e) {
    const rect = this.workspace.getBoundingClientRect();
    const vertical = this.settings.splitLayout === 'vertical';
    const size = vertical ? rect.height : rect.width;
    const pos = vertical ? (e.clientY - rect.top) : (e.clientX - rect.left);
    const min = size * 0.2;
    const max = size - min;
    const clamped = Math.min(Math.max(pos, min), max);
    const percent = Math.round((clamped / size) * 1000) / 10;
    if (vertical) {
      this.workspace.style.gridTemplateRows = `${percent}% 1px calc(${100 - percent}% - 1px)`;
      this.workspace.style.gridTemplateColumns = '';
    } else {
      this.workspace.style.gridTemplateColumns = `${percent}% 1px calc(${100 - percent}% - 1px)`;
      this.workspace.style.gridTemplateRows = '';
    }
  }

  handleDividerMouseUp() {
    this.divider.classList.remove('dragging');
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
    window.removeEventListener('mousemove', this.handleDividerMouseMove);
    window.removeEventListener('mouseup', this.handleDividerMouseUp);
    this.updateGutter();
    this.updateActiveLine();
    this.updateSmoothCaret({ immediate: true });
  }

  /* ------------------------------------------
   * Settings: theme, fonts, typography
   * ------------------------------------------ */
  applySettingsToUI() {
    if (this.docTitleInput) {
      this.docTitleInput.value = this.settings.docTitle || 'Untitled document';
    }

    const themeSelect = document.getElementById('setting-theme');
    if (themeSelect) themeSelect.value = this.settings.theme;

    const widthSelect = document.getElementById('setting-preview-width');
    if (widthSelect) widthSelect.value = this.settings.previewWidth;

    const uiFont = document.getElementById('setting-ui-font');
    if (uiFont) uiFont.value = this.settings.uiFont;

    const editorFont = document.getElementById('setting-editor-font');
    if (editorFont) editorFont.value = this.settings.editorFont;

    const fontSize = document.getElementById('setting-font-size');
    if (fontSize) {
      fontSize.value = this.settings.fontSize;
      const label = document.getElementById('font-size-value');
      if (label) label.textContent = `${this.settings.fontSize}px`;
    }

    const lineHeight = document.getElementById('setting-line-height');
    if (lineHeight) {
      lineHeight.value = this.settings.lineHeight;
      const label = document.getElementById('line-height-value');
      if (label) label.textContent = Number(this.settings.lineHeight).toFixed(1);
    }

    const sync = document.getElementById('setting-sync-scroll');
    if (sync) sync.checked = this.settings.syncScroll;

    const btnSync = document.getElementById('btn-sync-scroll');
    if (btnSync) {
      btnSync.classList.toggle('active', this.settings.syncScroll);
      btnSync.setAttribute('aria-pressed', String(this.settings.syncScroll));
    }

    const autoRender = document.getElementById('setting-auto-render');
    if (autoRender) autoRender.checked = this.settings.autoRender !== false;

    const btnAutoRender = document.getElementById('btn-auto-render');
    if (btnAutoRender) {
      const enabled = this.settings.autoRender !== false;
      btnAutoRender.classList.toggle('active', enabled);
      btnAutoRender.setAttribute('aria-pressed', String(enabled));
      btnAutoRender.title = enabled ? 'Auto render: on (Alt+R to toggle)' : 'Auto render: off (Alt+Enter to render)';
    }

    const html = document.getElementById('setting-html');
    if (html) html.checked = this.settings.html !== false;

    const breaks = document.getElementById('setting-breaks');
    if (breaks) breaks.checked = this.settings.breaks !== false;

    const snippets = document.getElementById('setting-snippets');
    if (snippets) snippets.checked = this.settings.autoSnippets !== false;
  }

  applyTheme(themeName, { silent = false } = {}) {
    const theme = THEMES.includes(themeName) ? themeName : 'light';
    const isDark = DARK_THEMES.includes(theme);
    this.settings.theme = theme;
    document.documentElement.setAttribute('data-app-theme', theme);

    const themeSelect = document.getElementById('setting-theme');
    if (themeSelect && themeSelect.value !== theme) themeSelect.value = theme;

    // Sync Bootstrap color-mode attribute for its components
    document.documentElement.setAttribute('data-bs-theme', isDark ? 'dark' : 'light');

    // Highlight.js theme
    const hljsTheme = document.getElementById('hljs-theme');
    if (hljsTheme) {
      const themeFile = isDark ? (theme === 'dark' ? 'github-dark' : 'atom-one-dark') : 'github';
      hljsTheme.href = `./vendor/highlightjs/styles/${themeFile}.min.css`;
    }

    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
      themeIcon.className = isDark ? 'bi bi-sun-fill' : 'bi bi-moon-stars-fill';
    }
    const themeButton = document.getElementById('btn-theme-toggle');
    if (themeButton) themeButton.title = `Theme: ${theme} (click to change)`;

    if (!silent) {
      this.refreshPreview();
      this.markUnsaved();
      this.persistDebounced();
    }
  }

  cycleTheme() {
    const idx = THEMES.indexOf(this.settings.theme);
    this.applyTheme(THEMES[(idx + 1) % THEMES.length]);
  }

  applyFonts({ silent = false } = {}) {
    const uiFont = (this.settings.uiFont || 'Inter').trim();
    const editorFont = (this.settings.editorFont || 'JetBrains Mono').trim();
    const families = Array.from(new Set([uiFont, editorFont])).filter(Boolean);
    const link = document.getElementById('google-font-link');

    if (link && families.length) {
      const query = families
        .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700`)
        .join('&');
      link.href = `https://fonts.googleapis.com/css2?${query}&display=swap`;
    }

    document.documentElement.style.setProperty('--app-ui-font', `'${uiFont}', sans-serif`);
    document.documentElement.style.setProperty('--app-editor-font', `'${editorFont}', monospace`);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        this.measureEditorMetrics();
        this.updateGutter();
        this.updateActiveLine();
        this.updateSmoothCaret({ immediate: true });
      });
    }

    if (!silent) {
      this.markUnsaved();
      this.persistDebounced();
      showToast('Google Fonts applied.', 'success', 'Typography');
    }
  }

  applyEditorTypography() {
    document.documentElement.style.setProperty('--app-editor-font-size', `${this.settings.fontSize}px`);
    document.documentElement.style.setProperty('--app-editor-line-height', String(this.settings.lineHeight));
    this.measureEditorMetrics();
    this.updateGutter();
    this.updateActiveLine();
    this.updateSmoothCaret({ immediate: true });
  }

  applyPreviewWidth() {
    const widths = {
      narrow: '720px',
      comfortable: '860px',
      wide: '1040px',
      full: '100%',
    };
    document.documentElement.style.setProperty('--app-preview-max-width', widths[this.settings.previewWidth] || '860px');
  }

  /* ------------------------------------------
   * Plugins UI
   * ------------------------------------------ */
  renderPluginList() {
    const list = document.getElementById('plugin-list');
    if (!list) return;
    list.innerHTML = '';

    this.pluginStates.forEach((plugin) => {
      const item = document.createElement('div');
      item.className = 'plugin-item';
      item.dataset.pluginId = plugin.id;
      item.innerHTML = `
        <div class="plugin-item-info">
          <div class="plugin-item-name">
            <span>${escapeHtml(plugin.name)}</span>
            <span class="plugin-badge">${plugin.builtin ? 'built-in' : 'custom'}</span>
          </div>
          <div class="plugin-item-desc">${escapeHtml(plugin.description || 'No description')}</div>
        </div>
        <div class="d-flex align-items-center gap-2">
          ${plugin.builtin ? '' : `<button class="plugin-remove-btn" data-remove-plugin="${escapeHtml(plugin.id)}" title="Remove plugin"><i class="bi bi-x-lg"></i></button>`}
          <div class="form-check form-switch m-0">
            <input class="form-check-input" type="checkbox" role="switch" ${plugin.enabled ? 'checked' : ''} data-toggle-plugin="${escapeHtml(plugin.id)}" aria-label="Toggle ${escapeHtml(plugin.name)}">
          </div>
        </div>
      `;
      list.appendChild(item);
    });

    const count = this.pluginStates.filter((p) => p.enabled).length;
    const stat = document.querySelector('#stat-plugins span');
    if (stat) stat.textContent = `${pluralize(count, 'plugin')} enabled`;
  }

  async togglePlugin(id, enabled) {
    const plugin = this.pluginStates.find((p) => p.id === id);
    if (!plugin) return;
    plugin.enabled = enabled;

    if (enabled && !plugin.builtin && plugin.url) {
      try {
        await loadScript(plugin.url);
      } catch (err) {
        plugin.enabled = false;
        this.renderPluginList();
        showToast(`Could not load "${plugin.name}".`, 'error', 'Plugin error');
        return;
      }
    }

    this.renderPluginList();
    await this.rebuildRenderer();
    this.refreshPreview();
    this.markUnsaved();
    this.persistDebounced();
  }

  async addCustomPlugin() {
    const nameInput = document.getElementById('custom-plugin-name');
    const urlInput = document.getElementById('custom-plugin-url');
    const globalInput = document.getElementById('custom-plugin-global');
    if (!nameInput || !urlInput || !globalInput) return;

    const name = nameInput.value.trim();
    const url = urlInput.value.trim();
    const global = globalInput.value.trim();

    if (!name || !url || !global) {
      showToast('Please fill in all three plugin fields.', 'warning', 'Missing information');
      return;
    }

    const id = `custom-${Date.now().toString(36)}`;
    try {
      await loadScript(url);
      const resolved = resolveGlobal(global);
      if (!resolved) {
        throw new Error(`Global "${global}" not found after loading script.`);
      }
      this.pluginStates.push({
        id,
        name,
        description: `Custom plugin from ${new URL(url).hostname}`,
        global,
        url,
        enabled: true,
        builtin: false,
        options: {},
      });
      nameInput.value = '';
      urlInput.value = '';
      globalInput.value = '';
      this.renderPluginList();
      await this.rebuildRenderer();
      this.refreshPreview();
      this.markUnsaved();
      this.persistDebounced();
      showToast(`Plugin "${name}" added and enabled.`, 'success', 'Plugin added');
    } catch (err) {
      console.error('Failed to add plugin:', err);
      showToast(err.message || 'Failed to add plugin.', 'error', 'Plugin error');
    }
  }

  async resetPlugins() {
    this.pluginStates = clonePlugins(BUILTIN_PLUGINS);
    this.renderPluginList();
    await this.rebuildRenderer();
    this.refreshPreview();
    this.markUnsaved();
    this.persistDebounced();
    showToast('Plugins reset to defaults.', 'success', 'Plugins');
  }

  async removePlugin(id) {
    const plugin = this.pluginStates.find((p) => p.id === id);
    if (!plugin || plugin.builtin) return;
    this.pluginStates = this.pluginStates.filter((p) => p.id !== id);
    this.renderPluginList();
    await this.rebuildRenderer();
    this.refreshPreview();
    this.markUnsaved();
    this.persistDebounced();
    showToast(`Plugin "${plugin.name}" removed.`, 'info', 'Plugins');
  }

  /* ------------------------------------------
   * Export
   * ------------------------------------------ */
  getFileName(ext) {
    return getTimestampName(this.settings.docTitle || this.docTitleInput.value || 'untitled-document', ext);
  }

  buildStandaloneHtml() {
    const title = escapeHtml(this.settings.docTitle || 'Untitled document');
    const body = renderMarkdown(this.md, this.editor.value);
    const uiFont = escapeHtml((this.settings.uiFont || 'Inter').trim());
    const monoFont = escapeHtml((this.settings.editorFont || 'JetBrains Mono').trim());
    const theme = this.settings.theme;
    const isDark = DARK_THEMES.includes(theme);
    const isPaper = PAPER_THEMES.includes(theme);
    const style = WRITING_STYLES[theme] || null;
    const bg = style?.bg || (isPaper ? '#fffdf5' : isDark ? '#151b24' : '#ffffff');
    const text = style?.text || (isPaper ? '#2f2a20' : isDark ? '#e6edf6' : '#1f2937');
    const muted = style?.muted || (isPaper ? '#7a6f5c' : isDark ? '#9aa7b7' : '#6b7280');
    const border = style?.border || (isPaper ? '#d8ccb4' : isDark ? '#263041' : '#e6e9ef');
    const primary = style?.primary || '#4f6ef7';
    const bodyFont = style?.bodyFont || `'${uiFont}', sans-serif`;
    const headingFont = style?.headingFont || bodyFont;
    const fontSize = style?.fontSize || '1rem';
    const lineHeight = style?.lineHeight || '1.75';
    const textAlign = style?.textAlign || 'left';
    const styleCss = writingStyleCss(theme, { primary, border, text });
    const codeBg = `color-mix(in srgb, ${primary} 10%, ${bg})`;
    const codeText = text;

    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=${encodeURIComponent(uiFont).replace(/%20/g, '+')}:wght@400;500;600;700&family=${encodeURIComponent(monoFont).replace(/%20/g, '+')}:wght@400;500&display=swap" rel="stylesheet">
<style>
  :root { color-scheme: ${isDark ? 'dark' : 'light'}; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 48px 20px;
    background: ${bg};
    color: ${text};
    font-family: ${bodyFont};
    font-size: ${fontSize};
    line-height: ${lineHeight};
    text-align: ${textAlign};
  }
  main { max-width: 860px; margin: 0 auto; }
  h1, h2, h3, h4, h5, h6 { font-family: ${headingFont}; line-height: 1.25; margin: 1.5em 0 0.6em; }
  h1 { font-size: 2.1rem; border-bottom: 1px solid ${border}; padding-bottom: 0.3em; }
  h2 { font-size: 1.7rem; border-bottom: 1px solid ${border}; padding-bottom: 0.25em; }
  a { color: ${primary}; }
  ${styleCss}
  code { font-family: '${monoFont}', monospace; background: ${codeBg}; color: ${codeText}; padding: 0.15em 0.4em; border-radius: 6px; font-size: 0.9em; }
  pre { background: ${codeBg}; color: ${codeText}; padding: 16px 18px; border-radius: 10px; overflow-x: auto; border: 1px solid ${border}; }
  pre code { background: transparent; padding: 0; color: inherit; }
  blockquote { margin: 1.1em 0; padding: 0.8rem 1rem; border-left: 4px solid ${primary}; background: rgba(127,127,127,0.08); border-radius: 0 8px 8px 0; color: ${muted}; }
  table { border-collapse: collapse; width: 100%; display: block; overflow-x: auto; }
  th, td { border: 1px solid ${border}; padding: 0.6rem 0.8rem; }
  th { background: rgba(127,127,127,0.08); }
  img { max-width: 100%; border-radius: 10px; }
  hr { border: 0; border-top: 1px solid ${border}; margin: 2rem 0; }
  .table-of-contents { padding: 1rem; border: 1px solid ${border}; border-radius: 10px; background: rgba(127,127,127,0.06); }
  .admonition { border: 1px solid ${border}; border-left-width: 4px; padding: 0.9rem 1rem; border-radius: 10px; margin: 1rem 0; }
  .admonition.info { border-left-color: #3b82f6; }
  .admonition.warning { border-left-color: #f59e0b; }
  .admonition.tip { border-left-color: #10b981; }
  .admonition.danger { border-left-color: #ef4444; }
  ul.contains-task-list, ul.task-list { list-style: none; padding-left: 0.2rem; }
  .task-list-item { display: flex; align-items: flex-start; gap: 0.6rem; }
  .mermaid { text-align: center; margin: 1.5rem 0; }
  .mermaid svg { max-width: 100%; height: auto; }
  .katex-display { overflow-x: auto; overflow-y: hidden; padding: 0.4rem 0; }
  details { border: 1px solid ${border}; border-radius: 10px; padding: 0.6rem 0.9rem; margin: 1rem 0; }
  summary { cursor: pointer; font-weight: 600; }
  figure.markdown-it-embed { margin: 1.5rem 0; }
  figure.markdown-it-embed iframe { width: 100%; min-height: 360px; border: 1px solid ${border}; border-radius: 10px; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
<main>${body}</main>
<script type="module">
  const { default: mermaid } = await import('https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.esm.min.mjs');
  mermaid.initialize({ startOnLoad: false, theme: '${isDark ? 'dark' : 'default'}', securityLevel: 'strict' });
  mermaid.run({ querySelector: '.mermaid' }).catch((err) => console.error('Mermaid render failed:', err));
</script>
</body>
</html>`;
  }

  exportMarkdown() {
    const blob = new Blob([this.editor.value], { type: 'text/markdown;charset=utf-8' });
    downloadBlob(blob, this.getFileName('md'));
    showToast('Markdown file downloaded.', 'success', 'Export');
  }

  exportHtml() {
    const html = this.buildStandaloneHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, this.getFileName('html'));
    showToast('HTML file downloaded.', 'success', 'Export');
  }

  exportPdf() {
    const rawName = (this.settings.docTitle || this.docTitleInput?.value || 'untitled-document').trim();
    const filename = rawName
      .replace(/\.(md|markdown|txt|html?|pdf)$/i, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled-document';
    const encodedContent = utf8ToBase64(this.buildStandaloneHtml());
    const url = `https://nh-em0n.github.io/LPrinter?filename=${encodeURIComponent(filename)}&footer=Nh-emon&page_number=true#${encodedContent}`;

    const modalEl = document.getElementById('pdfModal');
    const frame = document.getElementById('pdf-preview-frame');
    const nameLabel = document.getElementById('pdf-modal-name');
    if (nameLabel) nameLabel.textContent = filename;

    if (frame) {
      frame.src = 'about:blank';
      frame.src = url;
    }
    if (modalEl && window.bootstrap?.Modal) {
      window.bootstrap.Modal.getOrCreateInstance(modalEl).show();
    } else {
      window.open(url, '_blank');
    }
    showToast('PDF preview ready.', 'info', 'Export');
  }

  exportPdfPrint() {
    const title = escapeHtml(this.settings.docTitle || 'Untitled document');
    const html = this.buildStandaloneHtml();
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      showToast('Please allow pop-ups to export PDF.', 'error', 'Export');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.document.title = title;
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
    showToast('Print dialog opened — choose "Save as PDF".', 'info', 'Export');
  }

  async copyText(text, label, anchor = null) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      this.showStatusMessage(`${label} copied`);
      this.showCopyFeedback(anchor, `✓ ${label} copied`);
    } catch (err) {
      console.error('Copy failed:', err);
      this.showStatusMessage('Could not copy to clipboard', 'error');
      this.showCopyFeedback(anchor, '✕ Copy failed', 'error');
    }
  }

  handleExport(e) {
    const btn = e.target.closest('[data-export]');
    if (!btn) return;
    const type = btn.dataset.export;
    switch (type) {
      case 'md': this.exportMarkdown(); break;
      case 'html': this.exportHtml(); break;
      case 'pdf': this.exportPdf(); break;
      case 'pdf-print': this.exportPdfPrint(); break;
      case 'copy-html': this.copyText(renderMarkdown(this.md, this.editor.value), 'Rendered HTML', btn); break;
      case 'copy-md': this.copyText(this.editor.value, 'Markdown', btn); break;
      default: break;
    }
  }

  /* ------------------------------------------
   * File / document operations
   * ------------------------------------------ */
  newDocument() {
    if (this.editor.value.trim() && !confirm('Start a new document? Your current work is saved locally.')) {
      return;
    }
    this.docTitleInput.value = 'Untitled document';
    this.settings.docTitle = 'Untitled document';
    this.setEditorValue('# Untitled document\n\nStart writing here...\n', { resetHistory: true });
    this.persistState();
    showToast('New document created.', 'success', 'New document');
  }

  async openFile(file) {
    if (!file) return;
    try {
      const text = await readFileAsText(file);
      this.settings.docTitle = file.name.replace(/\.(md|markdown|txt)$/i, '') || 'Imported document';
      this.docTitleInput.value = this.settings.docTitle;
      this.setEditorValue(text, { resetHistory: true });
      this.persistState();
      showToast(`Opened "${file.name}".`, 'success', 'File opened');
    } catch (err) {
      console.error('Failed to open file:', err);
      showToast('Could not open that file.', 'error', 'File error');
    }
  }

  loadSample() {
    if (this.editor.value.trim() && !confirm('Replace the current document with the sample?')) return;
    this.setEditorValue(SAMPLE_MARKDOWN, { resetHistory: true });
    this.persistState();
    showToast('Sample document loaded.', 'success', 'Sample');
  }

  clearAllData() {
    if (!confirm('Clear all saved data from this browser? This cannot be undone.')) return;
    clearState();
    location.reload();
  }

  /* ------------------------------------------
   * Settings event handlers
   * ------------------------------------------ */
  handleThemeChange(e) {
    this.applyTheme(e.target.value);
  }

  handlePreviewWidthChange(e) {
    this.settings.previewWidth = e.target.value;
    this.applyPreviewWidth();
    this.markUnsaved();
    this.persistDebounced();
  }

  setAutoRender(enabled) {
    this.settings.autoRender = !!enabled;
    const checkbox = document.getElementById('setting-auto-render');
    if (checkbox) checkbox.checked = this.settings.autoRender;
    const btn = document.getElementById('btn-auto-render');
    if (btn) {
      btn.classList.toggle('active', this.settings.autoRender);
      btn.setAttribute('aria-pressed', String(this.settings.autoRender));
      btn.title = this.settings.autoRender ? 'Auto render: on (Alt+R to toggle)' : 'Auto render: off (Alt+Enter to render)';
    }
    if (this.settings.autoRender) this.renderNow();
    else this.updateRenderStatus('Manual — Alt+Enter', 'pending');
    this.showStatusMessage(this.settings.autoRender ? 'Auto render on' : 'Auto render off');
    this.markUnsaved();
    this.persistDebounced();
  }

  handleAutoRenderChange(e) {
    this.setAutoRender(e.target.checked);
  }

  setSnippets(enabled) {
    this.settings.autoSnippets = !!enabled;
    const checkbox = document.getElementById('setting-snippets');
    if (checkbox) checkbox.checked = this.settings.autoSnippets;
    if (!this.settings.autoSnippets) this.activeSnippet = null;
    this.showStatusMessage(this.settings.autoSnippets ? 'Snippets on' : 'Snippets off');
    this.markUnsaved();
    this.persistDebounced();
  }

  async handleRenderingChange(e) {
    const key = e.target.id === 'setting-html' ? 'html' : 'breaks';
    this.settings[key] = e.target.checked;
    await this.rebuildRenderer();
    this.refreshPreview();
    this.markUnsaved();
    this.persistDebounced();
  }

  handleFontSizeChange(e) {
    this.settings.fontSize = Number(e.target.value);
    const label = document.getElementById('font-size-value');
    if (label) label.textContent = `${this.settings.fontSize}px`;
    this.applyEditorTypography();
    this.markUnsaved();
    this.persistDebounced();
  }

  handleLineHeightChange(e) {
    this.settings.lineHeight = Number(e.target.value);
    const label = document.getElementById('line-height-value');
    if (label) label.textContent = this.settings.lineHeight.toFixed(1);
    this.applyEditorTypography();
    this.markUnsaved();
    this.persistDebounced();
  }

  handleSettingsClick(e) {
    const toggle = e.target.closest('[data-toggle-plugin]');
    if (toggle) {
      this.togglePlugin(toggle.dataset.togglePlugin, toggle.checked);
      return;
    }
    const remove = e.target.closest('[data-remove-plugin]');
    if (remove) {
      this.removePlugin(remove.dataset.removePlugin);
    }
  }

  /* ------------------------------------------
   * Events
   * ------------------------------------------ */
  bindEvents() {
    this.editor.addEventListener('input', this.handleEditorInput);
    this.editor.addEventListener('scroll', this.handleEditorScroll);
    this.editor.addEventListener('keydown', this.handleKeydown.bind(this));
    this.editor.addEventListener('keydown', () => this.scheduleCursorUpdate());
    this.editor.addEventListener('click', this.handleCursorMoved);
    this.editor.addEventListener('mouseup', this.handleCursorMoved);
    this.editor.addEventListener('keyup', this.handleCursorMoved);
    this.editor.addEventListener('select', this.handleCursorMoved);
    this.editor.addEventListener('compositionstart', () => { this.isComposing = true; });
    this.editor.addEventListener('compositionend', () => { this.isComposing = false; });
    this.editor.addEventListener('focus', () => {
      if (this.smoothCaret && this.caretMeasure) document.documentElement.classList.add('has-smooth-caret');
      this.smoothCaret?.classList.remove('no-transition');
      this.updateSmoothCaret({ immediate: true });
    });
    this.editor.addEventListener('blur', () => this.smoothCaret?.classList.remove('is-visible'));
    document.addEventListener('selectionchange', () => {
      if (document.activeElement === this.editor) this.scheduleCursorUpdate();
    });
    this.previewWrap.addEventListener('scroll', this.handlePreviewScroll);

    document.querySelector('.editor-toolbar')?.addEventListener('click', this.handleToolbarClick.bind(this));
    document.getElementById('btn-copy-md')?.addEventListener('click', () => this.copyMarkdown());
    document.querySelectorAll('input[name="viewMode"]').forEach((radio) => {
      radio.addEventListener('change', this.handleViewModeChange.bind(this));
    });

    this.divider.addEventListener('mousedown', this.handleDividerMouseDown);

    document.getElementById('btn-new')?.addEventListener('click', () => this.newDocument());
    document.getElementById('btn-open')?.addEventListener('click', () => this.fileInput.click());
    this.fileInput.addEventListener('change', (e) => {
      this.openFile(e.target.files?.[0]);
      e.target.value = '';
    });
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => this.cycleTheme());
    document.getElementById('btn-sync-scroll')?.addEventListener('click', () => this.toggleScrollSync(!this.scrollSyncEnabled));
    document.getElementById('btn-auto-render')?.addEventListener('click', () => this.setAutoRender(this.settings.autoRender === false));
    document.getElementById('btn-layout-toggle')?.addEventListener('click', () => this.applySplitLayout(this.settings.splitLayout === 'vertical' ? 'horizontal' : 'vertical'));
    document.getElementById('setting-auto-render')?.addEventListener('change', this.handleAutoRenderChange.bind(this));
    document.querySelector('#exportDropdown')?.parentElement?.addEventListener('click', this.handleExport.bind(this));

    this.docTitleInput.addEventListener('input', () => {
      this.settings.docTitle = this.docTitleInput.value;
      this.markUnsaved();
      this.persistDebounced();
    });

    // Settings
    document.getElementById('setting-theme')?.addEventListener('change', this.handleThemeChange.bind(this));
    document.getElementById('setting-preview-width')?.addEventListener('change', this.handlePreviewWidthChange.bind(this));
    document.getElementById('setting-sync-scroll')?.addEventListener('change', (e) => this.toggleScrollSync(e.target.checked));
    document.getElementById('setting-snippets')?.addEventListener('change', (e) => this.setSnippets(e.target.checked));
    document.getElementById('setting-font-size')?.addEventListener('input', this.handleFontSizeChange.bind(this));
    document.getElementById('setting-line-height')?.addEventListener('input', this.handleLineHeightChange.bind(this));
    document.getElementById('setting-html')?.addEventListener('change', this.handleRenderingChange.bind(this));
    document.getElementById('setting-breaks')?.addEventListener('change', this.handleRenderingChange.bind(this));
    document.getElementById('btn-apply-ui-font')?.addEventListener('click', () => {
      this.settings.uiFont = document.getElementById('setting-ui-font').value.trim() || 'Inter';
      document.getElementById('setting-ui-font').value = this.settings.uiFont;
      this.applyFonts();
    });
    document.getElementById('btn-apply-editor-font')?.addEventListener('click', () => {
      this.settings.editorFont = document.getElementById('setting-editor-font').value.trim() || 'JetBrains Mono';
      document.getElementById('setting-editor-font').value = this.settings.editorFont;
      this.applyFonts();
    });
    document.getElementById('btn-add-plugin')?.addEventListener('click', () => this.addCustomPlugin());
    document.getElementById('btn-reset-plugins')?.addEventListener('click', () => this.resetPlugins());
    document.getElementById('plugin-list')?.addEventListener('change', this.handleSettingsClick.bind(this));
    document.getElementById('plugin-list')?.addEventListener('click', this.handleSettingsClick.bind(this));
    document.getElementById('btn-reset-sample')?.addEventListener('click', () => this.loadSample());
    document.getElementById('btn-clear-storage')?.addEventListener('click', () => this.clearAllData());

    // Find & replace bar
    document.getElementById('btn-find-close')?.addEventListener('click', () => this.closeFindReplace());
    document.getElementById('btn-find-next')?.addEventListener('click', () => this.findNext(1));
    document.getElementById('btn-find-prev')?.addEventListener('click', () => this.findNext(-1));
    document.getElementById('btn-toggle-replace')?.addEventListener('click', () => this.showReplaceRow(!this.replaceVisible));
    document.getElementById('btn-replace')?.addEventListener('click', () => this.replaceCurrent());
    document.getElementById('btn-replace-all')?.addEventListener('click', () => this.replaceAll());
    document.getElementById('btn-find-goto')?.addEventListener('click', () => this.openGotoLine());
    this.findInput?.addEventListener('input', () => this.updateFindCount());
    this.findCase?.addEventListener('change', () => this.updateFindCount());
    this.findInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) this.replaceCurrent();
        else this.findNext(e.shiftKey ? -1 : 1);
      }
    });
    this.replaceInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) this.replaceAll();
        else this.replaceCurrent();
      }
    });

    // Go to line bar
    document.getElementById('btn-goto')?.addEventListener('click', () => this.gotoLine());
    document.getElementById('btn-goto-close')?.addEventListener('click', () => this.closeGotoLine());
    this.gotoInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); this.gotoLine(); }
    });

    // Find / replace / go-to-line shortcuts work from anywhere in the app.
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.gotoVisible) { e.preventDefault(); this.closeGotoLine(); }
        else if (this.findVisible) { e.preventDefault(); this.closeFindReplace(); }
        this.activeSnippet = null;
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'f') { e.preventDefault(); this.openFindReplace(); }
      else if (key === 'h') { e.preventDefault(); this.openFindReplace({ replace: true }); }
      else if (key === 'g') { e.preventDefault(); this.openGotoLine(); }
      else if (key === '[' || key === ']') {
        e.preventDefault();
        const modes = ['split', 'editor', 'preview'];
        const idx = modes.indexOf(this.settings.viewMode);
        const step = key === ']' ? 1 : -1;
        this.applyViewMode(modes[(idx + step + modes.length) % modes.length]);
      }
    });

    // Keep wrapped gutter aligned on resize; active line stays instant.
    window.addEventListener('resize', () => {
      this.updateActiveLine();
      this.updateSmoothCaret({ immediate: true });
    });
    window.addEventListener('resize', debounce(() => {
      this.measureEditorMetrics();
      this.updateGutter();
      this.updateActiveLine();
      this.updateSmoothCaret({ immediate: true });
    }, 80));

    // Save on page exit
    window.addEventListener('beforeunload', () => this.persistState({ silent: true }));

    // Keyboard shortcut: Ctrl/Cmd+S saves
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        this.persistState();
      }
    });
  }
}

/* ------------------------------------------
 * Bootstrap
 * ------------------------------------------ */
document.addEventListener('DOMContentLoaded', () => {
  const app = new MdEditorApp();
  window.mdeditor = app;
  app.init().catch((err) => {
    console.error('Failed to start MdEditor:', err);
    showToast('Failed to start the editor. Check console.', 'error', 'Startup error');
  });
});
})();
