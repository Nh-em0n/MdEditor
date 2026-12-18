# MdEditor

A beautiful, dependency-free (vanilla JS + ES modules) Markdown editor with live preview, built on Bootstrap 5.3 and markdown-it.

## Run it

You can open `index.html` directly in your browser — it loads the generated
`js/app.bundle.js`, so buttons work even from `file://`.

You can also serve it over HTTP:

```bash
cd "MdEditor"
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser. Internet access is required for CDN libraries, Google Fonts, and Bootstrap Icons.

## Editing the source

The source code lives in `js/*.js` as pure ES modules. After changing them, regenerate the browser bundle:

```bash
python3 build.py
```

## Features

- Flat, edge-to-edge Sublime-style two-pane layout — no outer margins, rounded pane cards, or top navbar
- Split / editor-only / preview-only views with a one-pixel draggable divider
- Compact status bar with document title, cursor position, stats, and icon controls for new/open/export/theme/sync/settings
- Live rendering powered by markdown-it with 22 built-in plugins:
  - UMD plugins: Emoji, Task Lists, Subscript, Superscript, Definition Lists, Heading Anchors, Table of Contents, Containers/Admonitions
  - ESM plugins: Footnotes, Mark, Insert, Abbreviations, Attributes, Bracketed Spans, Embed, Collapsible Sections, Block Divs, Image Size, KaTeX Math, PlantUML, Mermaid Diagrams, Align
  - Every plugin can be toggled from Settings, and custom CDN plugins can be added
  - Mermaid diagrams render from `mermaid` code fences (toolbar button included)
- Bootstrap 5.3 UI with Light, Dark, Sepia, Nord, Paper (lined notepad), Dotted grid, Newspaper, Blog, Article, and Scientific themes. The writing-style themes apply their own font family, font size, line spacing and styling to both the live preview and exported documents.
- Google Fonts loading for both UI and editor fonts
- Formatting toolbar with shortcuts: `Alt+1/2/3` headings, `Alt+B` quote, `Alt+U/O` lists, `Alt+L` link, `Alt+E` block equation, `Shift+Alt+E` inline equation, `F1` bold, `F2` italic, `F3` inline code, `F4` underline (`++…++`), `F5` highlight (`==…==`), `F6` strike
- Syntax highlighting via highlight.js
- Monaco-style smooth caret animation in the editor; the current-line highlight still updates instantly
- Sanitized preview via DOMPurify
- Auto-save to `localStorage`
- Export as Markdown, standalone HTML, PDF via print dialog, or **Download as PDF** through the LPrinter preview dialog
- Auto render toggle (`Alt+R`): when off, press `Alt+Enter` to render the preview manually; `Ctrl/Cmd+Enter` inserts a line below
- Copy feedback appears in the status bar for explicit copy actions only; selecting text (`Ctrl/Cmd+A`, `Ctrl/Cmd+L`) never changes the clipboard, so paste/cut keep working normally
- Copy rendered HTML or raw Markdown
- Responsive layout for smaller screens

## Files

```text
index.html        App markup and CDN dependencies
styles.css        All custom styles and themes
js/app.js         Main application logic (ES module class)
js/esm-plugins.js Runtime loader for ESM-only CDN plugins (incl. Mermaid)
js/plugins.js     Plugin registry and custom plugin loader
js/renderer.js    markdown-it renderer + sanitizer
js/storage.js     localStorage