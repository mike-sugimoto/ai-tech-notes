---
title: Reference architecture — M365 Copilot × Claude (RAG / MCP connections)
description: A concrete setup that uses Claude in Microsoft 365 Copilot / Copilot Studio and connects to internal data with RAG and MCP.
sidebar:
  label: M365 example setup
  order: 6
lastUpdated: 2026-11-28
---

**Target readers:** People who want to use **Claude** as the brain of an agent in a Microsoft 365 environment, and connect it to internal data
through **RAG (knowledge)** and **MCP (tools / run-time fetching)**.

This is a single reference pattern that **maps the earlier chapters ([RAG](/ai-tech-notes/en/rag/) / [MCP](/ai-tech-notes/en/mcp/) /
[Data sources](/ai-tech-notes/en/data-sources/)) to concrete Microsoft product features**.

:::caution[Product specs change quickly]
This page shows the "shape" of the setup. Supported models, limits, and settings UIs change often,
so always check the latest specs at the **Microsoft Learn** links at the end before you implement.
:::

## Overall setup

```mermaid
flowchart TB
    User[User] --> Surface["M365 Copilot / Teams, etc."]
    Surface --> Agent["Copilot Studio agent<br/>Primary model: Claude"]

    subgraph Knowledge["Knowledge (RAG: indexed and searched)"]
        SP[SharePoint / OneDrive<br/>native semantic index]
        CONN[Copilot connectors, Synced<br/>external data to Graph semantic index]
        FILES[Uploaded documents<br/>Dataverse vector index]
    end

    subgraph Tools["Tools / run-time fetching (MCP)"]
        MCP[MCP servers<br/>JIRA / GitHub / in-house APIs]
        FED[Copilot connectors, Federated<br/>fetched at run time via MCP, not indexed]
    end

    Agent --> Knowledge
    Agent --> Tools
    Agent --> Claude[(Claude models)]
    Gov["Governance: Entra ID / Purview / DLP"] --- Agent
```

## Mapping layers to products

| Layer | Microsoft feature | Related chapter on this site |
| --- | --- | --- |
| Front end | Publish the agent to M365 Copilot / Teams | [Use cases](/ai-tech-notes/en/use-cases/) |
| Agent platform | Copilot Studio (orchestration) | [Recommended architecture](/ai-tech-notes/en/use-cases/reference-architectures/) |
| Model | Choose **Anthropic Claude** as the primary model | [Model characteristics and selection](/ai-tech-notes/en/llm-basics/models/) |
| Knowledge (RAG) | SharePoint knowledge, Copilot connectors (Synced), file index | [RAG design](/ai-tech-notes/en/rag/) |
| Tools (MCP) | MCP in Copilot Studio, Copilot connectors (Federated) | [Using MCP](/ai-tech-notes/en/mcp/) |
| Data sources | SharePoint / File Server / Confluence / JIRA / GitHub | [Data sources](/ai-tech-notes/en/data-sources/) |
| Governance | Entra ID authentication, Purview, DLP | — |

## ① Model: choose Claude as the primary model

In Copilot Studio, you can choose the primary AI model when creating an agent, and you can pick **Anthropic's Claude**
(Sonnet / Opus families). You can switch depending on reasoning depth, quality, latency, and cost.

- Where to set it: Choose Anthropic in the agent's **Model** section
- Note: Availability depends on **region / tenant settings** (EU/EFTA, UK, GCC, etc.).
  Anthropic is provided as a Microsoft **subprocessor** and is covered by the CCC (Customer Copyright Commitment).
- See: [Choosing the primary model](https://learn.microsoft.com/en-us/microsoft-copilot-studio/authoring-select-agent-model) /
  [Anthropic models in Copilot (M365 apps)](https://learn.microsoft.com/en-us/microsoft-365/copilot/copilot-anthropic-apps) /
  [Anthropic models in Microsoft Online Services](https://learn.microsoft.com/en-us/microsoft-365/copilot/connect-to-ai-subprocessor)

## ② Connecting knowledge (RAG)

Data that is "static, large, and that you want to search and use as evidence" is **indexed (RAG)**. Microsoft has two indexing paths.

### a. Native semantic index (SharePoint / OneDrive)

SharePoint / OneDrive content is already in the Microsoft 365 **semantic index**,
so Copilot Studio can ground on it directly as a **knowledge source**.

- Setup: Add SharePoint to the agent's **Knowledge** (per site / folder)
- For structured data, **SharePoint lists** can also be knowledge sources
- See: [Add SharePoint as a knowledge source](https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-add-sharepoint) /
  [Knowledge sources overview](https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-copilot-studio) /
  [RAG guidance for Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/retrieval-augmented-generation)

### b. Indexing external data (Copilot connectors — Synced)

**External data** such as Confluence, file servers, and internal databases is brought into the Microsoft Graph semantic index
with **Copilot connectors (Synced)**, so Copilot can search it (that is, RAG on the platform side).

- There are more than 100 prebuilt connectors. If none fits, build your own with Agents Toolkit / the Graph connectors API
- You need a schema definition, an app registration in Entra ID, and ingestion code
- See: [Copilot connectors overview (Synced/Federated)](https://learn.microsoft.com/en-us/microsoft-365/copilot/connectors/overview) /
  [Prebuilt connectors](https://learn.microsoft.com/en-us/microsoft-365/copilot/connectors/prebuilt-connectors-overview) /
  [Extensibility overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/overview-copilot-connector)

### c. File uploads (Dataverse vector index)

Documents uploaded directly to the agent are converted by Dataverse into a **semantic index and vector embeddings**
and used for grounding. Good for small amounts of supporting knowledge.

## ③ Connecting tools (MCP)

Things that need "the latest state" or "actions" are not indexed; they are fetched at run time with **MCP**.

### a. Add an MCP server to Copilot Studio

- Steps: In the agent, go to **Tools → Add a tool → Model Context Protocol**
- Pick an existing MCP server from the list, or connect a new one with the wizard (enter Server name and URL)
- **Authentication:** API key or **OAuth 2.0**
- What you get: **Tools (actions) / Resources (read-only data) / Prompts (templates)**.
  Turn off tools you do not need with their individual toggles ([reducing token waste](/ai-tech-notes/en/mcp/token-cost/))
- See: [Extend an agent with MCP](https://learn.microsoft.com/en-us/microsoft-copilot-studio/agent-extend-action-mcp) /
  [Connect to an existing MCP server](https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent) /
  [Add MCP tools and resources](https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-components-to-agent)

- **Prefer official remote MCP servers:** Atlassian provides an official remote MCP server for JIRA / Confluence, and GitHub provides one for GitHub.
  Build your own only for in-house systems ([MCP server design](/ai-tech-notes/en/mcp/server-design/))
- **Be careful with write tools:** For creating or updating tickets and similar actions, confirm the value with read access first, then turn on only the tools you need

### b. Another option: Copilot connectors (Federated)

On the platform side too, **Federated connectors** use MCP to **fetch data at run time**
and **do not index it in Graph** (no sync, no storage). They fit sources where freshness matters.

## Choosing between RAG and MCP (in this setup)

Microsoft's two connector models map directly to how this site splits RAG and MCP.

| Type | Microsoft side | Good for | This site |
| --- | --- | --- | --- |
| RAG (index and search) | Synced connectors / SharePoint knowledge | Static, large, needs sources | [RAG](/ai-tech-notes/en/rag/) |
| MCP (run-time fetching and actions) | MCP servers / Federated connectors | Dynamic, latest, actions | [Choosing between RAG and MCP](/ai-tech-notes/en/mcp/rag-vs-mcp/) |

## Setup and operations checklist

- [ ] **Permission inheritance**: Do SharePoint/Graph access rights directly filter the answers? ([Permission filter](/ai-tech-notes/en/rag/retrieval/))
- [ ] **RAG/MCP split**: Did you send static data to Synced, and dynamic data to MCP/Federated?
- [ ] **Duplicates and stale data**: Is the same document indexed twice through multiple paths? Do deletions propagate? ([Handling duplicates](/ai-tech-notes/en/data-modeling/versioning/))
- [ ] **Minimal MCP tools**: Did you turn on only the tools you use to save tokens? ([Token measures](/ai-tech-notes/en/mcp/token-cost/))
- [ ] **Model choice**: Are the Claude model and settings right for the use case? ([Cost and ROI](/ai-tech-notes/en/cost-roi/system-selection/))
- [ ] **Governance**: Do you meet Entra ID authentication, Purview/DLP, and region requirements?
- [ ] **MCP authentication**: Do you access the original systems with the user's own permissions (OAuth), not a shared account?

## References

- Models: [Choosing the primary model](https://learn.microsoft.com/en-us/microsoft-copilot-studio/authoring-select-agent-model) /
  [Using an external model as the primary model](https://learn.microsoft.com/en-us/microsoft-copilot-studio/authoring-select-external-response-model) /
  [Anthropic models (M365 apps)](https://learn.microsoft.com/en-us/microsoft-365/copilot/copilot-anthropic-apps) /
  [Subprocessor](https://learn.microsoft.com/en-us/microsoft-365/copilot/connect-to-ai-subprocessor)
- RAG / knowledge: [RAG guidance](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/retrieval-augmented-generation) /
  [Knowledge sources overview](https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-copilot-studio) /
  [SharePoint knowledge](https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-add-sharepoint) /
  [Retrieval API](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/api/ai-services/retrieval/overview)
- Connectors (RAG/MCP): [Connectors overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/connectors/overview) /
  [Prebuilt connectors](https://learn.microsoft.com/en-us/microsoft-365/copilot/connectors/prebuilt-connectors-overview) /
  [Extensibility overview](https://learn.microsoft.com/en-us/microsoft-365/copilot/extensibility/overview-copilot-connector)
- Official MCP servers: [Atlassian Rovo MCP Server](https://support.atlassian.com/rovo/docs/atlassian-remote-mcp-server/) /
  [GitHub MCP Server](https://github.com/github/github-mcp-server)
- MCP: [Extend with MCP](https://learn.microsoft.com/en-us/microsoft-copilot-studio/agent-extend-action-mcp) /
  [Connect to an existing MCP server](https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-existing-server-to-agent) /
  [Add tools and resources](https://learn.microsoft.com/en-us/microsoft-copilot-studio/mcp-add-components-to-agent)

:::note
URLs and feature names were confirmed reachable as of November 2026. They may change with Microsoft product updates, so check the linked pages for the latest information.
:::
