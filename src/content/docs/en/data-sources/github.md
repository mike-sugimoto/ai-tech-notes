---
title: GitHub
description: Fetching code, PRs, and issues, and using them for review assistance.
sidebar:
  order: 5
lastUpdated: 2026-11-27
---

GitHub is where code, PRs, issues, and documentation (README / Markdown) live.
It plays a central role in **code review assistance** and in answering questions about development knowledge.

## Key points

- Markdown in README / docs is easy to put [into a RAG index as-is](/ai-tech-notes/en/data-modeling/)
- For code, PRs, and issues, freshness matters → fetch at run time via [MCP](/ai-tech-notes/en/mcp/)
- For [review assistance](/ai-tech-notes/en/use-cases/review-assist/), combine the diff with the review criteria

```mermaid
flowchart LR
    PR[Pull Request] --> AGENT[Agent]
    AGENT -->|Get diff| MCP["MCP: GitHub"]
    AGENT -->|Get criteria| RAG["RAG: review criteria"]
    MCP --> EVAL[Review by aspect]
    RAG --> EVAL
    EVAL --> COMMENT[Findings + evidence]
```

## Connection options

| Method | Good for | Notes |
| --- | --- | --- |
| **GitHub's official MCP server** (remote / local) | Getting the latest PRs, issues, and code; review comments | Enable only the toolsets you need to save tokens |
| **Copilot connectors** (Knowledge / Issues / Pull Requests) | Searching development docs and issues from M365 Copilot | Check which repositories are covered and how permissions are applied |
| **GitHub's code review features** (such as Copilot code review) | Automating PR reviews | Manage the criteria as files in the repository → [Review assistance](/ai-tech-notes/en/use-cases/review-assist/) |
| **Build your own with the REST / GraphQL API** | Custom aggregation, your own index | Watch the rate limits (they differ by authentication type) |

## Cautions

- Large diffs and files use many tokens → narrow the scope
- Respect permissions on private repositories

## Recommended data formats

GitHub is **Markdown-native**, which makes it the source that fits knowledge use best.

| Element | Recommended handling |
| --- | --- |
| README / `docs/` | Collect in **Markdown** (best for RAG) |
| Config and structured data | **YAML / JSON** |
| Tabular data | **CSV** |
| Code | Keep as-is, with path / symbols as metadata |
| Decision records | Keeping them as **ADRs (Markdown)** makes them easy to search |
| PRs / issues | Use labels and the body (MD) as both metadata and evidence |

## Anti-patterns

| Anti-pattern | Why it is bad | Countermeasure |
| --- | --- | --- |
| Documentation only in code comments | Hard to search across | Collect it in `docs/` as Markdown |
| Indexing generated files and huge files | More noise and cost | Narrow the targets / set exclusions |
| Storing binaries (xlsx, etc.) as-is | Hard to diff and to extract | Keep them as CSV / Markdown |
| Diagrams only as images | Their content does not get into the index | Text diagrams such as Mermaid + alt text |

## Handling large data

GitHub has size limits on files and repositories (rough guide).

| Item | Typical limit (rough guide) |
| --- | --- |
| Single file | Warning over 50 MB / **blocked over 100 MB** |
| Large binaries / datasets | **Git LFS** is expected |
| Whole repository | Bloat (several GB or more) hurts performance |

- **Exclude** large generated files and datasets **from the index** (if needed, use only a summary or samples)
- For huge diffs, **limit the scope** you fetch during review ([Token cost countermeasures](/ai-tech-notes/en/mcp/token-cost/))
- The API has **rate limits**, so operate with incremental fetching + backoff

:::note
Limits change, so check GitHub's latest documentation before you implement.
:::

## References

- [GitHub MCP Server](https://github.com/github/github-mcp-server) — GitHub
- [About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github) — GitHub Docs
- [Rate limits for the REST API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) — GitHub Docs
- [Copilot connectors gallery (Microsoft-provided)](https://learn.microsoft.com/microsoft-365/copilot/connectors/connectors-gallery-microsoft) — Microsoft Learn
