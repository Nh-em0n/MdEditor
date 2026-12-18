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

export const BUILTIN_PLUGINS = [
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

export function defaultSlugify(str) {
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
export function clonePlugins(plugins) {
  return plugins.map((p) => ({ ...p, options: { ...(p.options || {}) } }));
}

/**
 * Merge saved plugin settings into built-in definitions.
 * Keeps builtins in order, appends saved custom plugins.
 */
export function mergePluginSettings(saved) {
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
export function loadScript(url) {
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
export function resolveGlobal(path) {
  if (!path) return undefined;
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), window);
}
