/**
 * ESM-only markdown-it plugins loaded from CDN at runtime.
 *
 * Kept separate from the UMD globals because packages using `+esm` cannot be
 * consumed with a classic <script> tag. The generated browser bundle calls
 * ensureEsmPlugins() before building the renderer.
 */

const CDN_ROOT = 'https://cdn.jsdelivr.net/npm';

export const ESM_PLUGIN_SPECS = [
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
export function ensureEsmPlugins() {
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
