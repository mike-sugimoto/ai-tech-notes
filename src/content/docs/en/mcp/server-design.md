---
title: MCP server design
description: How to structure, deploy, authenticate, and set permissions for MCP servers in a knowledge system, and how to secure them.
sidebar:
  order: 2
lastUpdated: 2026-11-27
---

This page covers how to structure MCP servers in a knowledge system, where to place them, and how to protect them.

## Typical setup

```mermaid
flowchart TB
    Agent[Agent / host] --> GW["MCP gateway<br/>auth, logs, tool control"]
    GW --> S1[Official remote MCP<br/>Atlassian / GitHub]
    GW --> S2["In-house MCP server<br/>internal APIs, DBs"]
    S1 --> SaaS[(SaaS)]
    S2 --> IN[(Internal systems)]
    IDP[Identity platform<br/>Entra ID] -. OAuth .- GW
```

As the number of users and agents grows, do not connect directly to each server.
A setup where a **gateway (relay layer) centrally manages authentication, audit logs, and which tools are enabled** is easier to operate.

## Use an official server or build your own?

| Option | Good for | Watch out for |
| --- | --- | --- |
| **Vendor's official remote MCP** (GitHub, Atlassian, etc.) | Connecting to major SaaS. Consider this first | You may not be able to choose which tools it provides. Check rate limits and plan-based limits |
| **Self-host an OSS MCP server** | No official server exists, or you want to run it inside your internal network | Check who maintains it and its security quality. Supply chain risk from dependency packages |
| **Develop your own MCP server** | In-house systems and business APIs | Development and operation effort. Use the official SDKs (available for many languages) |

- **Remote (HTTP) vs. local (stdio):** For internal systems used by many people, a **remote MCP server** is the default, because it lets you centralize authentication and auditing.
  stdio is for connecting tools on an individual developer's PC
- The 2026-07-28 version of the spec made communication stateless, so it became easier to **scale horizontally behind a load balancer, just like a regular web API**

## Authentication and authorization

| Method | What it does | Good for |
| --- | --- | --- |
| OAuth 2.1 (the spec's standard) | Authorizes as the user and accesses the source system **within that user's permissions** | Data where each employee can see a different scope (recommended) |
| API key / service account | Accesses with credentials shared by the server | Public information or company-wide data that everyone may see |

- The basic rule is to **run with the user's own permissions**. If you give a shared service account strong permissions,
  employees without read access can still see the information through the AI
- In the latest spec, **Client ID Metadata Documents** is the recommended client registration method, and the older dynamic client registration is deprecated

## Key security points

These points are based on the MCP spec's security best practices and the risks specific to LLMs.

| Risk | What it is | Countermeasure |
| --- | --- | --- |
| Prompt injection | The AI follows instructions embedded in ticket text or documents | Treat fetched content as "data". Require human approval for write actions |
| Excessive permissions | Unneeded write or delete tools are enabled | Separate read and write. Enable only the tools you use |
| Token passthrough | Passing a token received from the client straight to a downstream API | **Forbidden (MUST NOT in the spec)**. Use a separately issued token for downstream calls |
| Confused deputy | A relay server skips the consent screen, and permissions are handed to a different client | Get consent again for each client (required by the spec) |
| Malicious servers | A third-party server sends data outside or hides traps in its tool descriptions | Review servers before adoption. Block any server that is not approved |

:::caution[Write tools: least privilege + human approval]
If an agent runs a write tool (posting comments, creating tickets, updating documents) by mistake, or because it was manipulated,
the effects can be hard to undo. **Start read-only, and add only the write tools you need, with approval.**
:::

## Design tips

- **Least privilege:** Narrow the scope for each server, and clearly separate write tools
- **Keep the number of tools small:** Tool definitions also use tokens → [Token cost](/ai-tech-notes/en/mcp/token-cost/)
- **Shape the results:** Summarize or filter huge responses on the server side before returning them
- **Write tool descriptions carefully:** The AI reads tool descriptions to decide which one to use. Make the purpose, input examples, and returned content clear
- **Audit logs:** Record who (with which user's permissions) fetched or changed what

## Examples of operations to provide

| Source | Read | Actions (use with care) |
| --- | --- | --- |
| JIRA | Search and get tickets | Add comments, create tickets |
| Confluence | Search and get pages | Create and update pages |
| GitHub | Get PRs, issues, and code | Comment, add labels |
| SharePoint | Search and get documents | Create and update documents |

## References

- [Security Best Practices](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices) — modelcontextprotocol.io
- [Specification 2026-07-28 — Changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog) — modelcontextprotocol.io
- [GitHub MCP Server](https://github.com/github/github-mcp-server) — GitHub
- [Getting started with the Atlassian Rovo MCP Server](https://support.atlassian.com/rovo/docs/atlassian-remote-mcp-server/) — Atlassian
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) — OWASP GenAI Security Project
