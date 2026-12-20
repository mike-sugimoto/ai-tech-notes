---
title: Token cost and how to reduce it
description: Why token consumption tends to grow with MCP, and concrete countermeasures as of 2026, such as tool search and code execution.
sidebar:
  label: Reducing token cost
  order: 3
lastUpdated: 2026-11-27
---

MCP is powerful, but **tool definitions, large responses, and multi-step calls**
quickly use up the context and tokens, which hurts cost, latency, and accuracy.
This is an important point that you must address at the design stage.

## Main causes of token growth

```mermaid
flowchart TB
    A[Many tool definitions<br/>all sent every time] --> COST[More token consumption]
    B[Huge response bodies] --> COST
    C[Multi-step tool calls<br/>intermediate results resent every time] --> COST
    COST --> E[Higher cost + worse latency + lower accuracy]
```

| Cause | Why it grows | Example scale |
| --- | --- | --- |
| Tool definitions | The tool descriptions and schemas of connected MCP servers are put into the context on **every request** | Dozens of tools can reach tens of thousands of tokens |
| Responses | Returning the raw API JSON as is includes unneeded fields too | Thousands of tokens for a single ticket |
| Multi-step calls | All tool results stay in the conversation history and are resent in later requests | Keeps growing in proportion to the number of calls |

Too many tools not only raise cost but also cause **the AI to pick the wrong tool**.

## Countermeasures

### 1. Basics: send less

| Countermeasure | Effect |
| --- | --- |
| Limit tools to the minimum needed (enable per use case) | Fewer definition tokens and fewer wrong choices |
| Summarize and select fields on the server side | Prevents responses from getting too large |
| Paging and result limits | Controls how much is returned at once |
| Cache results | Avoids repeating the same query |
| Move what RAG can handle to RAG | Do not fetch static knowledge with MCP every time |
| Remove tool results you no longer need (context editing) | Prevents the history from growing during multi-step calls |

### 2. Tool search (load only the tools you need)

When there are many tools, instead of passing all definitions at the start, you can let **the AI search for and load tools as needed**.
In the Claude API, if you mark tools for "deferred loading", only the search tool is passed at first,
and only the definitions of tools that become necessary are added. Anthropic reports that this greatly reduces tool definition tokens
and also improves tool selection accuracy (the trade-off is the extra round trips for searching).

### 3. Code execution (call MCP from code)

Instead of having the AI call tools one at a time, this method **presents MCP servers as a function library and has the AI write and run code to do the work**.
Intermediate data is processed inside the code execution environment, and only the final result comes back to the context. This is especially effective for work that handles large amounts of data.

```mermaid
flowchart LR
    subgraph Direct["Traditional: call tools directly"]
        direction TB
        D1[Tool call] --> D2[Full result<br/>→ context] --> D3[Next call] --> D4[Full result<br/>→ context]
    end
    subgraph Code["Code execution"]
        direction TB
        C1[AI writes code] --> C2["Call and process<br/>multiple tools in the sandbox"] --> C3[Only the final result<br/>→ context]
    end
    Direct ~~~ Code
```

In Anthropic's example, token consumption for one business workflow dropped from **about 150,000 to about 2,000 (about 98.7% less)**.
However, you need a **sandbox, resource limits, and monitoring** to run code written by the AI.

## Guidelines for choosing

- **Static, large** knowledge → move it to [RAG](/ai-tech-notes/en/rag/)
- **Dynamic, small, freshness matters** → fetch with MCP each time (keep responses small)
- **More than 10 tools, or definitions of tens of thousands of tokens** → consider tool search
- **Work that aggregates or transforms large amounts of data** → consider the code execution method
- For cost estimates, see [Cost and ROI](/ai-tech-notes/en/cost-roi/)

## Common anti-patterns (symptoms and fixes)

Because MCP is powerful, people tend to "**fetch everything with MCP**", but this is a typical way to waste tokens.

| Symptom | Cause | Fix |
| --- | --- | --- |
| Even static policies and specs are fetched with MCP every time | No division of roles with RAG | Move static knowledge to RAG ([RAG vs. MCP](/ai-tech-notes/en/mcp/rag-vs-mcp/)) |
| A single response uses tens of thousands of tokens | Raw API responses are returned as is | Summarize, select fields, and limit results on the server side |
| The AI calls unrelated tools or picks the wrong one | Too many tools | Enable only the tools you need, or use tool search |
| The same fetch is repeated many times | Results are not reused | Cache results, and state already-fetched information in the prompt |
| The conversation gets slower and more expensive as it goes on | Tool results pile up in the history | Remove results you no longer need (context editing), or summarize |

:::tip
MCP cost is determined by "**tool definitions + responses + number of calls**". The basic approach is to reduce all three.
:::

## References

- [Code execution with MCP: Building more efficient agents](https://www.anthropic.com/engineering/code-execution-with-mcp) — Anthropic
- [Introducing advanced tool use on the Claude Developer Platform](https://www.anthropic.com/engineering/advanced-tool-use) — Anthropic
- [Tool search tool](https://platform.claude.com/docs/en/agents-and-tools/tool-use/tool-search-tool) — Claude Platform Docs
- [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) — Claude Platform Docs
