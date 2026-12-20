# AI Tech Notes

Bilingual (English / Japanese) technical notes built with Astro + Starlight, published on GitHub Pages under `/ai-tech-notes/`.

## Audience and positioning

- Readers are **junior engineers who are starting to work on LLM-based development**. Chapters are ordered so they can learn step by step: LLM basics → RAG → MCP → agent development → data → cost → anti-patterns → use cases (advanced).
- Architecture topics (reference architectures, the M365 example) are "advanced, after the basics" and are collected at the end of the use-cases chapter.
- Write in words a junior engineer understands. Briefly explain technical terms the first time they appear.

## Languages

- **English is the default locale and the source of truth.** Japanese is a translation.
- Each page exists in both `src/content/docs/en/` and `src/content/docs/ja/` at the **same relative path** (e.g. `en/rag/chunking.md` and `ja/rag/chunking.md`).
- When you change content, change the English page first, then apply the same change to the Japanese page in the same piece of work. Don't let the two drift apart: same sections, same facts, same diagrams, same references, same `sidebar.order`, same `lastUpdated`.
- English: plain, short sentences (many readers are non-native speakers). Japanese: natural Japanese written for junior engineers, not a word-for-word translation.
- Keep product names, API names, code, and config keys as they are in both languages.

## Structure

- Pages: `src/content/docs/<locale>/<chapter>/*.md`. Top pages: `src/content/docs/en/index.mdx` and `src/content/docs/ja/index.mdx`
- Chapter order and sidebar: `sidebar` in `astro.config.mjs`. Labels are English, with Japanese in `translations: { ja: ... }`. The order within a chapter is each page's frontmatter `sidebar.order`
- When you move, merge, or delete a page, add its old URLs (both locales) to `redirects` in `astro.config.mjs`
- URLs from before the site became bilingual (no locale prefix, e.g. `/ai-tech-notes/rag/`) redirect to `/ja/` through `LEGACY_JA_PAGES` in `astro.config.mjs`. If such a page moves, update its redirect too

## Writing rules

- Frontmatter has `title` / `description` / `lastUpdated` (YYYY-MM-DD). `lastUpdated` is **the date the content was last checked against the latest information**; update it after a review even if nothing changed
- End each page with a references section (`## References` in English, `## 参考・出典` in Japanese) linking to the primary sources behind the content (official docs, specifications, official blogs)
- Internal links are absolute paths with the locale and a trailing `/`: `/ai-tech-notes/en/<chapter>/<page>/` in English pages, `/ai-tech-notes/ja/<chapter>/<page>/` in Japanese pages
- For values that change often (prices, limits, availability), state the point in time: "as of November 2026" / 「2026 年 11 月時点」
- Draw diagrams with Mermaid (` ```mermaid `). In Japanese pages, translate the labels inside diagrams
- After changes, make sure `npm run build` passes

## Regular content refresh

When the user asks to refresh the content (e.g. 「コンテンツを更新して」, "refresh the content"), follow the `refresh-content` skill (`.claude/skills/refresh-content/SKILL.md`). Key rules:

1. Only refresh pages whose English `lastUpdated` is **two months or more before today**
2. Hand research and updates to **one subagent per chapter** (`chapter-refresher`) so context overflow doesn't degrade the information. The subagent updates the English page and then mirrors the change into the Japanese page
3. In one request, the main session hands chapters to subagents **one at a time, in order**, until every chapter is done
