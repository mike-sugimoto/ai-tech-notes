---
title: JIRA
description: Using structured data such as tickets, requirements, and history.
sidebar:
  order: 4
lastUpdated: 2026-11-27
---

JIRA is a treasure trove of **structured data**: tickets (issues), requirements, and work history.
Because the current state matters, **fetching at run time via MCP / API** is a good fit.

## Characteristics and how to choose

- It has rich fields (status, assignee, priority) → you can narrow results with structured queries (JQL)
- The state keeps changing → fetching at run time via [MCP](/ai-tech-notes/en/mcp/) is the default, rather than a static index
- Past resolved cases can sometimes fit a RAG index (to the extent they can be made static)

```mermaid
flowchart LR
    Q["Question: what is the status of this bug?"] --> AGENT[Agent]
    AGENT -->|Search with JQL| MCP["MCP: JIRA"]
    MCP --> JIRA[(JIRA)]
    JIRA --> RES[Matching tickets + history]
    RES --> ANS[Answer with the latest status]
```

## Connection options

| Method | Good for | Notes |
| --- | --- | --- |
| **Official remote MCP** (Atlassian Rovo MCP Server) | Checking the latest status, commenting, creating issues | Runs with the user's own permissions. Require approval for writes |
| **Copilot connector** (Jira Cloud / Data Center) | Searching past tickets from M365 Copilot | The index lags by the sync interval. Use MCP for the latest state |
| **Build your own with the REST API** | Turning resolved cases into RAG, custom aggregation | Watch for the search API change below |

:::caution[The JQL search API has changed]
Jira Cloud's old search API (`/rest/api/3/search`) has been removed, and the move to **`/rest/api/3/search/jql`** is complete.
Old sample code and libraries will fail if used as-is, so check that they support the new API.
Also, the Data Center (on-premises) version is scheduled to reach end of life on March 28, 2029.
:::

## Cautions

- Responses tend to be large → use **field selection and result limits** on the server side → [Token cost countermeasures](/ai-tech-notes/en/mcp/token-cost/)
- Respect permissions (per project)

## Recommended data formats

JIRA's biggest asset is its **structured fields**. Rather than worrying about how to store the body text,
it is more effective to **make use of the fields as metadata**.

| Element | Recommended handling |
| --- | --- |
| Fields (status / assignee / priority / type / component) | Use as-is as **metadata**. Directly useful for filtering with JQL |
| Description and comment text | Treat as **Markdown** (keep the markup) |
| Lists and aggregates | Use **CSV exports** for reference tables and analysis |
| Past resolved cases (that can be made static) | Convert to MD and also put them in the RAG index |

## Anti-patterns

| Anti-pattern | Why it is bad | Countermeasure |
| --- | --- | --- |
| Pasting tables or logs as screenshots in the description | Not turned into text, so it cannot be searched | Paste as text / code blocks / CSV |
| Burying important information in long free text | Hard to extract and filter | Make it a field + add a summary |
| Feeding in huge attachments as a whole | Wastes tokens | Extract only the needed parts ([Token cost countermeasures](/ai-tech-notes/en/mcp/token-cost/)) |
| Indexing old resolved issues without conditions | Noise and outdated information | Narrow by period and status |

## Handling large data

- Attachments have a size limit, and huge logs / dumps are a poor fit → extract and keep the key points
- Fetch search results with **paging (max results)**; do not fetch a large amount at once
- **Summarize** long descriptions and comment histories before feeding them in ([Token cost countermeasures](/ai-tech-notes/en/mcp/token-cost/))
- Avoid fetching everything across projects. **Narrow the targets with JQL** + fetch incrementally

## References

- [Jira Cloud REST API — Issue search](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/) — Atlassian Developer
- [Getting started with the Atlassian Rovo MCP Server](https://support.atlassian.com/rovo/docs/atlassian-remote-mcp-server/) — Atlassian
- [Copilot connectors gallery (Microsoft-provided)](https://learn.microsoft.com/microsoft-365/copilot/connectors/connectors-gallery-microsoft) — Microsoft Learn
- [Data Center end of life](https://www.atlassian.com/licensing/data-center-end-of-life) — Atlassian
