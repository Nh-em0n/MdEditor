export const SAMPLE_MARKDOWN = `# Welcome to MdEditor 👋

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
