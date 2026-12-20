# AI Tech Notes

[日本語](README.ja.md)

Technical notes for junior engineers who are starting to work on LLM-based development.
They take you step by step from LLM basics to RAG, MCP, and agent development, and show how an
in-house knowledge AI (answering questions, drafting documents, assisting reviews) is put together.

Built with [Astro](https://astro.build/) + [Starlight](https://starlight.astro.build/) and published on GitHub Pages
in English and Japanese.

🌐 Site: <https://mike-sugimoto.github.io/ai-tech-notes/> ([English](https://mike-sugimoto.github.io/ai-tech-notes/en/) / [日本語](https://mike-sugimoto.github.io/ai-tech-notes/ja/))

## Chapters

The chapters are meant to be read in this order.

| Chapter | What you learn |
| --- | --- |
| LLM Basics | Tokens, the context window, model selection, controlling generation |
| RAG Design | Chunking, retrieval, reranking, evaluation, caching, agent memory |
| Using MCP | What MCP is, server design, keeping token usage down, RAG vs. MCP |
| Agent Development | Spec-driven development, loop engineering, harness design, Skills, subagents |
| Data Sources | Connecting to File Server, Confluence, Jira, GitHub, SharePoint |
| Data Design & Formats | Markdown, metadata, YAML tags, versioning and duplicates |
| Anti-patterns | An index of common failures from every chapter |
| Cost & ROI | Cost structure, optimization, choosing systems, measuring ROI |
| Use Cases (Advanced) | Answering, drafting, reviewing, reference architectures, a Microsoft 365 example |

## Features

- 🌐 English and Japanese, with a language switcher
- 📚 Documentation-style navigation in the left sidebar
- 🔍 Full-text search (Pagefind, built into Starlight)
- 🌗 Light / dark mode
- 📊 Diagrams with Mermaid (` ```mermaid ` code blocks)
- 🔗 Every page ends with references to primary sources (official docs, specs, official blogs)

## Running locally

```bash
npm install      # install dependencies (first time only)
npm run dev      # start the dev server → http://localhost:4321/ai-tech-notes/
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Build the static site into `dist/` |
| `npm run preview` | Preview the build locally |

## Content structure

Pages are Markdown (`.md` / `.mdx`) files under `src/content/docs/`.
English is the default language and the source of truth; Japanese is a translation with the same file layout.

```
src/content/docs/
├── en/                  # English (default)
│   ├── index.mdx        # top page
│   ├── llm-basics/      # LLM Basics
│   ├── rag/             # RAG Design
│   ├── mcp/             # Using MCP
│   ├── agents/          # Agent Development
│   ├── data-sources/    # Data Sources
│   ├── data-modeling/   # Data Design & Formats
│   ├── anti-patterns/   # Anti-patterns
│   ├── cost-roi/        # Cost & ROI
│   └── use-cases/       # Use Cases (Advanced)
└── ja/                  # Japanese (same structure as en/)
```

The sidebar is defined in `sidebar` in `astro.config.mjs`. Each chapter directory is generated automatically
(`autogenerate`), and the order within a chapter comes from `sidebar.order` in each page's frontmatter.

## Adding a page

1. Write the English page in `src/content/docs/en/<chapter>/<page>.md`:

   ```markdown
   ---
   title: Page title
   description: Summary (used for search and social previews)
   lastUpdated: 2026-12-21
   sidebar:
     order: 2   # order within the chapter (smaller comes first)
   ---

   Body text.

   ## References

   - [Official doc title](https://example.com/) — Publisher
   ```

2. Add the Japanese translation at the same path under `src/content/docs/ja/`.
3. Run `npm run build` to check that the site builds.

- Draw diagrams with ` ```mermaid ` code blocks ([Mermaid syntax](https://mermaid.js.org/)).
- Write internal links as absolute paths with the base path and locale, ending in `/`
  (for example `/ai-tech-notes/en/rag/` in English pages and `/ai-tech-notes/ja/rag/` in Japanese pages).

To add a chapter, create the directory in both `en/` and `ja/`, then add an entry with an English `label` and a
Japanese `translations.ja` to `sidebar` in `astro.config.mjs`.

## Deploying to GitHub Pages

1. In the repository's **Settings → Pages → Build and deployment → Source**, choose **GitHub Actions**
2. Pushing to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which builds and deploys the site
3. A few minutes later, the changes appear at <https://mike-sugimoto.github.io/ai-tech-notes/>

> If you rename the repository, also update `site` / `base` in `astro.config.mjs`.

## License

[MIT](LICENSE)
