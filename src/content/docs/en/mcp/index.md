---
title: What is MCP
description: How the Model Context Protocol works, its building blocks, its status as of 2026, and its role in a knowledge system.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

**MCP (Model Context Protocol)** is an open protocol that lets LLM applications and agents
**connect to external tools and data sources in a standard way**.
It is often called "USB-C for AI": once you build an MCP server, many different AI clients that support MCP can use it in the same way.
In a knowledge system, MCP mainly handles **querying and operating external systems at run time**.

## Why MCP is needed

Before MCP, you had to write separate integration code for each AI app and each data source (M apps × N data sources).
With MCP, a data source only needs one MCP server, and any supporting client can use it (M + N).

```mermaid
flowchart LR
    subgraph Hosts["AI apps (hosts)"]
        direction TB
        H1[Claude]
        H2[M365 Copilot]
        H3[In-house agent]
    end
    P{{MCP}}
    subgraph Servers["MCP servers"]
        direction TB
        S1[JIRA / Confluence]
        S2[GitHub]
        S3[Internal API]
    end
    Hosts --- P --- Servers
```

## Building blocks

| Component | Role | Examples |
| --- | --- | --- |
| Host | The AI app the user works with. It calls the LLM | Claude, Copilot Studio, in-house agents |
| Client | The part inside the host that manages the connection to an MCP server | The MCP client built into the host |
| Server | Exposes tools and data in the MCP format | GitHub MCP server, Atlassian's MCP server |

A server can mainly expose three kinds of things.

| Type | What it is | Example in a knowledge system |
| --- | --- | --- |
| **Tools** | Actions and searches the AI can call | Search tickets, get a PR, post a comment |
| **Resources** | Data for reading | File contents, settings, schemas |
| **Prompts** | Ready-made prompt templates | Steps to "review this PR" |

There are two basic connection methods (transports): **stdio**, which runs on the same machine, and **Streamable HTTP**, which works over the network.
When you offer an internal system to many users, the common setup is a **remote MCP server** that runs over HTTP.

## Status as of 2026

| Topic | Status |
| --- | --- |
| Adoption | Supported by major AI products such as Claude, ChatGPT, Gemini, Microsoft Copilot, VS Code, and Cursor. There are more than 10,000 public servers |
| Governance | In December 2025, Anthropic donated MCP to the **Agentic AI Foundation** under the Linux Foundation. It is run as a vendor-neutral standard |
| Specification | The latest version is the **2026-07-28 version**. It removes protocol sessions and makes the protocol **stateless**, so it is easier to scale behind a load balancer. It also adds `server/discover` to query a server's features, and improves authorization (dynamic client registration is deprecated) |
| Official servers | Major SaaS vendors such as GitHub, Atlassian (Jira / Confluence), and Microsoft provide **official remote MCP servers** |
| Discovery | The official **MCP Registry**, which collects metadata of public MCP servers, is in operation (preview) |

:::tip[Look for an official server first]
Major SaaS products such as JIRA, Confluence, and GitHub have official remote MCP servers from their vendors.
Before building your own, check whether an official server meets your needs. It is more efficient to build your own only for in-house systems.
→ [MCP server design](/ai-tech-notes/en/mcp/server-design/)
:::

## Role in a knowledge system

```mermaid
flowchart LR
    User[User] --> Agent[Agent]
    Agent -->|Search the prebuilt index| RAG[RAG / index]
    Agent -->|Query and operate at run time| MCP[MCP server]
    MCP --> JIRA[JIRA]
    MCP --> GH[GitHub]
    MCP --> SP[SharePoint]
```

- **RAG:** Indexes a large number of documents in advance and searches them by meaning
- **MCP:** Fetches the latest state, structured data, and actions (ticket search, getting PRs, and so on) each time they are needed

For how to choose between them and how to use them together, see [RAG vs. MCP](/ai-tech-notes/en/mcp/rag-vs-mcp/).

## Things to watch out for

- **Token consumption:** Tool definitions and large responses can easily fill up the context → [Token cost and how to reduce it](/ai-tech-notes/en/mcp/token-cost/)
- **Security:** Responses from an MCP server are external input and can be an entry point for prompt injection.
  Write tools should assume least privilege and human approval → [MCP server design](/ai-tech-notes/en/mcp/server-design/)

:::tip[A concrete example setup]
For a concrete example that uses Claude in a Microsoft 365 environment and connects RAG and MCP, see
[Reference architecture — M365 Copilot × Claude](/ai-tech-notes/en/use-cases/m365-copilot-claude-reference/).
:::

## References

- [Model Context Protocol — Architecture overview](https://modelcontextprotocol.io/docs/learn/architecture) — modelcontextprotocol.io
- [Specification 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28) / [Changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) — modelcontextprotocol.io
- [Donating the Model Context Protocol and establishing the Agentic AI Foundation](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation) — Anthropic
- [The MCP Registry](https://modelcontextprotocol.io/registry/about) — modelcontextprotocol.io
