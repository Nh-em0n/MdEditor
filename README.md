# MdEditor

A beautiful, dependency-free (vanilla JS + ES modules) Markdown editor with live preview, built on Bootstrap 5.3 and markdown-it.

## Run it

You can open `index.html` directly in your browser — it loads the generated
`js/app.bundle.js` and the vendored libraries in `vendor/`, so the layout,
editor, and preview work even from `file://` or strict-CSP environments.

You can also serve it over HTTP:

```bash
cd "MdEditor"
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser. Core libraries (Bootstrap, Bootstrap Icons, markdown-it, highlight.js, DOMPurify) are vendored locally. Internet is only needed for the ESM-only markdown-it plugins, Google Fonts, and remote images in the sample document.

## Editing the source

The source code lives in `js/*.js` as pure ES modules. After changing them, regenerate the browser bundle:

```bash
python3 build.py
```

## Features

- Flat, edge-to-edge Sublime-style two-pane layout — no outer margins, rounded pane cards, or top navbar
- Split / editor-only / preview-only views with a one-pixel draggable divider
- Compact status bar with document title, cursor position, stats, and icon controls for new/open/export/theme/sync/settings
- markdown-it `html` and `breaks` options are configurable in Settings (both enabled by default; rendered HTML is still sanitized with DOMPurify)
- Live rendering powered by markdown-it with 22 built-in plugins:
  - UMD plugins: Emoji, Task Lists, Subscript, Superscript, Definition Lists, Heading Anchors, Table of Contents, Containers/Admonitions
  - ESM plugins: Footnotes, Mark, Insert, Abbreviations, Attributes, Bracketed Spans, Embed, Collapsible Sections, Block Divs, Image Size, KaTeX Math, PlantUML, Mermaid Diagrams, Align
  - Every plugin can be toggled from Settings, and custom CDN plugins can be added
  - Mermaid diagrams render from `mermaid` code fences (toolbar button included)
- Bootstrap 5.3 UI with Light, Dark, Sepia, Nord, Paper (lined notepad), Dotted grid, Newspaper, Blog, Article, and Scientific themes. The writing-style themes apply their own font family, font size, line spacing and styling to both the live preview and exported documents.
- Google Fonts loading for both UI and editor fonts
- Formatting toolbar with shortcuts: `Alt+1/2/3` headings, `Alt+B` quote, `Alt+U/O` lists, `Alt+L` link, `Alt+I` image, `Alt+T` table, `Alt+-` horizontal rule, `Alt+C` code block, `Alt+D` Mermaid diagram, `Alt+E` block equation, `Shift+Alt+E` inline equation, `F1` bold, `F2` italic, `F3` inline code, `F4` underline (`++…++`), `F5` highlight (`==…==`), `F6` strike. `Alt+H` toggles the toolbar and status bar for distraction-free editing.
- Editor navigation: `Ctrl/Cmd+[` and `Ctrl/Cmd+]` cycle backward/forward through the view modes (Split, Editor only, Preview only). `Ctrl/Cmd+G` go to line, `Ctrl/Cmd+F` find, `Ctrl/Cmd+H` find & replace (match case, replace, replace all), `Ctrl/Cmd+Z` undo, `Ctrl/Cmd+Y` / `Ctrl/Cmd+Shift+Z` redo, `Ctrl/Cmd+U` soft-undo selections/caret positions one step at a time (Sublime-style). The undo history resets when a document is loaded, created, or opened. `Ctrl/Cmd+L` selects the current line and scrolls the editor to keep extended selections visible.
- Smart editing: auto-closing `()`, `[]`, `{}` (with type-over and Backspace cleanup), and predictive line-start snippets — type `!` for an image, `[` for a link, `# ` / `## ` / `### ` for headings, `> ` for a quote, `- ` / `1. ` for lists, `- [] ` for a task, `| ` for a table, ```` ``` ```` for a code fence, or `$$` for a math block. Press `Tab` to jump between snippet placeholders, or `Esc` to dismiss the snippet. Toggle in **Settings → Auto-pair brackets & predictive snippets** (persisted in your browser).
- Syntax highlighting via highlight.js
- Monaco-style smooth caret animation in the editor; the current-line highlight still updates instantly
- Sanitized preview via DOMPurify
- Auto-save to `localStorage`
- Export as Markdown, standalone HTML, PDF via print dialog, or **Download as PDF** through the LPrinter preview dialog
- Auto render toggle (`Alt+R`): when off, press `Alt+Enter` to render the preview manually; `Ctrl/Cmd+Enter` inserts a line below
- Copy feedback appears in the status bar and as a small popover on the copy button/menu item for explicit copy actions only; selecting text (`Ctrl/Cmd+A`, `Ctrl/Cmd+L`) never changes the clipboard, so paste/cut keep working normally
- Copy rendered HTML or raw Markdown
- Responsive layout for smaller screens

## Files

```text
index.html        App markup and library references
vendor/           Vendored Bootstrap, icons, markdown-it, highlight.js and DOMPurify
styles.css        All custom styles and themes
js/app.js         Main application logic (ES module class)
js/esm-plugins.js Runtime loader for ESM-only CDN plugins (incl. Mermaid)
js/plugins.js     Plugin registry and custom plugin loader
js/renderer.js    markdown-it renderer + sanitizer
js/storage.js     localStorage