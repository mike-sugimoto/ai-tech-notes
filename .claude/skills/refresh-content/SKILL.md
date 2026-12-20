---
name: refresh-content
description: Monthly procedure for refreshing the site's content with the latest information. Use when asked to "refresh the content", "update to the latest information", 「コンテンツを更新して」「最新情報に更新」「月次更新」, etc. Pages whose lastUpdated is two months old or more are handed to subagents one chapter at a time (English first, then the Japanese translation), and a PR is created at the end.
---

# Regular content refresh

AI-related information goes stale quickly, so review the content about once a month with this procedure.
The main session acts only as the **coordinator**. Research and rewriting are handed to the `chapter-refresher` subagent, one chapter at a time.
Each chapter's research stays inside its subagent, so only a short report per chapter remains in the main context.

The site is bilingual. **English (`src/content/docs/en/`) is the source of truth**, and Japanese (`src/content/docs/ja/`) is a translation at the same relative path. The subagent updates the English page and then mirrors the change into the Japanese page.

## Rules

- Targets are pages whose English frontmatter `lastUpdated` is **two months or more before today** (`lastUpdated <= today − 2 months`)
- One chapter per subagent. Don't combine several chapters into one subagent
- Process chapters **one at a time, in order** (not in parallel). Check the previous chapter's result before moving on
- In one request, continue until every chapter with target pages is done

## Steps

### 1. Prepare

1. Update `main` and create a work branch `content-refresh/YYYY-MM` (this year and month)
2. Determine today's date and the threshold (today − 2 months)
3. List the target pages:

   ```bash
   cd src/content/docs/en && grep -H "^lastUpdated:" -r . | sed 's/:lastUpdated: */ /' | sort -k2
   ```

   Group the pages dated on or before the threshold by chapter.

4. Check that the Japanese side matches: every English page should have a Japanese page at the same path. List missing or extra Japanese pages; add any missing ones to the target list so the subagent creates them
5. Briefly tell the user the targets (number of pages per chapter) and continue. If there are none, say so and stop

### 2. Update chapter by chapter (repeat in order)

Use the same chapter order as the sidebar:
`llm-basics` → `rag` → `mcp` → `agents` → `data-sources` → `data-modeling` → `cost-roi` → `anti-patterns` → `use-cases`

For each chapter with target pages:

1. Start `chapter-refresher` with the Agent tool. In the prompt, include:
   - The chapter name (e.g. `rag`; the English directory is `src/content/docs/en/rag/` and the Japanese directory is `src/content/docs/ja/rag/`)
   - The list of target pages (paths relative to the chapter directory). Say that pages newer than the threshold are out of scope
   - Today's date (the value to write in `lastUpdated`)
2. Wait for the report. Note any "conflicts with other chapters" in the report to handle together at the end
3. Make sure `npm run build` passes. If it fails, fix the cause
4. Commit the chapter's changes (e.g. `Refresh rag chapter content (2026-12)`). Don't let the subagent commit
5. Tell the user the progress in 1–2 lines (e.g. "RAG chapter: reviewed 6 pages, updated 3") and move on to the next chapter

If the session stops midway, updated pages already have a new `lastUpdated`, so restarting from step 1 targets only the remaining chapters.

### 3. Finish

1. **Conflicts across chapters:** check and fix the conflicts the subagents reported (facts such as prices, model names, and limits written in several chapters), in both languages
2. **Top pages (`src/content/docs/en/index.mdx` and `src/content/docs/ja/index.mdx`):**
   - Add a row for this refresh at the top of the "What's new" table (links to the main updated pages and a summary), in both languages
   - Fix "The state of things in 2026" / 「前提とする 2026 年時点の状況」 if it is out of date
   - If the top page's `lastUpdated` is a target, review the top page too
3. Check `npm run build`, commit, push the branch, and create a PR. In the PR body, write the changes per chapter, the main sources, and anything that couldn't be confirmed
4. Give the user a final report: chapters and page counts updated, main changes, points to check, and the PR URL
