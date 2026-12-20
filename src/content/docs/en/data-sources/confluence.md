---
title: Confluence
description: Ingesting wikis, specs, and procedures, and making use of their structure.
sidebar:
  order: 3
lastUpdated: 2026-11-27
---

Confluence is the main place for wikis, specs, and procedure documents.
Its strength is good metadata: **page structure, labels, and spaces**.

## Key points

- Use the **space / page hierarchy** as metadata for search filters
- Bring **labels** into your [tag design](/ai-tech-notes/en/data-modeling/yaml-tags/)
- Convert page bodies from HTML → [normalize to Markdown](/ai-tech-notes/en/data-modeling/) before indexing

## Connection methods

```mermaid
flowchart LR
    CF[(Confluence)] --> SEL{Use case}
    SEL -->|Large volume, cross-search| RAG["Copilot connector / your own index<br/>→ RAG"]
    SEL -->|Latest state or updates of specific pages| MCP["Official remote MCP<br/>→ fetch at run time"]
```

| Method | Good for | Notes |
| --- | --- | --- |
| **Copilot connector** (Confluence Cloud / On-premises) | Searching the whole company wiki from M365 Copilot | Check whether space permissions are applied and which spaces are covered |
| **Official remote MCP** (Atlassian Rovo MCP Server) | Getting the latest version of specific pages, creating pages | Runs with the user's own permissions. Rate limits depend on the plan |
| **Your own ingestion with the REST API (v2)** | Fine-tuning search with your own index | You must build incremental sync, paging, and permission fetching yourself |

## Cautions

- Versioning is available, so **index only the latest version** (do not mix in old versions)
- Decide how to handle archived pages
- The Data Center (on-premises) version is scheduled to reach **end of life on March 28, 2029**. Design new connections assuming Cloud

## Recommended data formats

Confluence's strength is that it has **good metadata (spaces, labels, hierarchy)** from the start.

| Element | Recommended handling |
| --- | --- |
| Page body (ADF-format JSON, or the HTML-like storage format) | **Normalize to Markdown**. Keep the heading structure |
| Tables | Small tables as **MD tables**; large or analysis tables as **CSV** |
| Labels | Bring them in as [tags](/ai-tech-notes/en/data-modeling/yaml-tags/) |
| Space / page hierarchy | Use as **metadata** for search filters |
| Attachments (Office/PDF) | Extract and convert to MD/CSV, as with the [File Server](/ai-tech-notes/en/data-sources/file-server/) |

## Anti-patterns

| Anti-pattern | Why it is bad | Countermeasure |
| --- | --- | --- |
| Relying on macros and dynamic content | It is not turned into static text, so it is lost | Keep important information as body text |
| Packing huge content into one page | Chunks become coarse and accuracy drops | Split pages and structure them with headings |
| Posting diagrams and tables only as image attachments | Their content does not get into the index | Add text / tables alongside, plus alt text |
| Old versions and draft pages mixed in | Answers use outdated information | Index only published, latest pages (status) |

## Handling large data

- The maximum attachment size differs by plan and environment (Cloud / Data Center) → check in advance
- Split **huge single pages** and structure them with headings (to keep chunks from becoming coarse)
- For huge attachments (Office/PDF), **extract and index only the needed parts**, as with the [File Server](/ai-tech-notes/en/data-sources/file-server/)
- Fetch the whole wiki with **API paging**, and update only the differences with incremental sync

## References

- [Confluence Cloud REST API v2](https://developer.atlassian.com/cloud/confluence/rest/v2/intro/) — Atlassian Developer
- [Getting started with the Atlassian Rovo MCP Server](https://support.atlassian.com/rovo/docs/atlassian-remote-mcp-server/) — Atlassian
- [Copilot connectors gallery (Microsoft-provided)](https://learn.microsoft.com/microsoft-365/copilot/connectors/connectors-gallery-microsoft) — Microsoft Learn
- [Data Center end of life](https://www.atlassian.com/licensing/data-center-end-of-life) — Atlassian
