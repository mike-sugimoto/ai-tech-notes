---
title: RAG vs. MCP
description: Criteria for when to use each, and how to orchestrate them when you use both.
sidebar:
  order: 4
lastUpdated: 2026-11-27
---

RAG and MCP do not compete; they **complement each other**. Choose based on the nature of the data and how much "freshness" and "actions" you need.

## Decision flow

Check the rows from the top, and choose the method in the first row where the answer is "yes".

| Step | What to check | Yes → | No → |
| --- | --- | --- | --- |
| 1 | Do you need **actions** such as creating or updating items? | **MCP** | Go to 2 |
| 2 | Is it information where **a delay of minutes to hours is not acceptable**? | **MCP** (fetch each time) | Go to 3 |
| 3 | Do you need to **search a large number of documents by meaning**? | **RAG** (index search) | Go to 4 |
| 4 | Is it **structured data you can look up by ID or conditions**? | **MCP** (conditional search) | **RAG** |

The key question is **"Can you accept the delay in index updates?"**
Even with incremental sync, a RAG index is minutes to hours behind. For information where "now" matters, such as the current status of a ticket, fetch it with MCP.

## Comparison table

| Aspect | RAG | MCP |
| --- | --- | --- |
| Nature of data | Static, large, unstructured (documents) | Dynamic, latest, structured (tickets, PRs) |
| When data is fetched | Indexed in advance | At run time |
| Strengths | Semantic search, showing sources, cross-source search | Checking state, conditional search, actions |
| Freshness | Behind by the sync interval | Always up to date |
| Permissions | Access control lists (ACLs) must be reflected in the index | The source system's permissions apply as they are (when authorized as the user) |
| Cost concerns | Building and maintaining the index | Token consumption, number of API calls |
| Typical sources | Policies, specifications, wikis, past meeting minutes | Latest state of JIRA, GitHub, SharePoint |

## Using both (orchestration)

Most real systems **use RAG as the base and add MCP where needed**. There are three main ways to design the call order.

### Pattern A: RAG first, then fill in with MCP (most common)

First search documents with RAG. Use MCP only when the answer needs "the latest state".

```mermaid
flowchart LR
    Q[Question] --> R[Search specs<br/>with RAG]
    R --> CHK{Need the<br/>latest state?}
    CHK -->|Yes| M[Get related tickets<br/>with MCP]
    CHK -->|No| G[Generate answer]
    M --> G
```

Example: "What is the spec for this feature, and what is the status of related bugs?" → The spec comes from RAG; the bug ticket status comes from MCP.

### Pattern B: Identify with MCP, then dig deeper with RAG

First identify the target by ID or conditions, then search related documents with RAG.

Example: "Tell me the background of PROJ-123" → Get the ticket with MCP → Run a RAG search with the feature name written in the ticket.

### Pattern C: Let the agent choose

Give both RAG search and MCP tools to the agent as "tools", and let the AI decide which to use and in what order.
This is flexible, but the number of calls tends to grow, and the behavior is harder to predict and test.

| Pattern | Predictability | Flexibility | Cost | Good for |
| --- | --- | --- | --- | --- |
| A: RAG → MCP | High | Medium | Low to medium | Most internal Q&A |
| B: MCP → RAG | High | Medium | Low to medium | Investigations that start from an ID or ticket |
| C: Leave it to the agent | Low | High | Medium to high | Investigations that are hard to standardize, or that span several systems |

:::tip[Start with a fixed flow]
It is safest to build a **fixed flow like A or B** first, and expand to C only after evaluation shows many "questions a fixed flow cannot answer".
If you adopt C, write the search tool descriptions carefully and keep the number of tools small (→ [Token cost](/ai-tech-notes/en/mcp/token-cost/)).
:::

## Platform support

Microsoft 365 Copilot connectors also offer two methods that match this split.

- **Synced connectors:** Index external data in advance (= RAG)
- **Federated connectors:** Fetch at run time through MCP, without indexing (= MCP)

→ For a concrete setup, see [Reference architecture — M365 Copilot × Claude](/ai-tech-notes/en/use-cases/m365-copilot-claude-reference/).

## References

- [Microsoft 365 Copilot connectors overview](https://learn.microsoft.com/microsoftsearch/connectors-overview) — Microsoft Learn
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic
- [Model Context Protocol — Architecture overview](https://modelcontextprotocol.io/docs/learn/architecture) — modelcontextprotocol.io
