import { defaultSlugify, resolveGlobal } from './plugins.js';

/**
 * Build a markdown-it instance with the given plugin states.
 * @param {Array} pluginStates - plugin definitions with enabled flags
 * @param {object} options
 * @returns {{ md: any, active: string[], warnings: string[] }}
 */
export function createMarkdownRenderer(pluginStates, options = {}) {
  const warnings = [];
  const active = [];

  const md = window.markdownit({
    html: false,        // keep safe by default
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
export function renderMarkdown(md, source) {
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
