---
title: Recommended architecture (overall picture and per-use-case setups)
description: The overall picture of a knowledge AI system and the reasons behind its design, setups suited to Q&A, drafts, and review, and how to decide whether to build or buy.
sidebar:
  label: Recommended architecture
  order: 5
lastUpdated: 2026-11-28
---

This page shows the recommended architecture of a knowledge AI system in two stages.

1. **The shared overall picture** — the components and data flow, and "why this design" (the reasons behind the design decisions and the anti-patterns we avoided on purpose)
2. **Setups per use case** — Q&A, drafts, and review are all subsets of the overall picture; they differ in **which parts get more investment**

The second half covers build vs buy, how much to build at each scale, changes as of 2026, and a design review checklist.
Each component is covered in depth in its own section.

## Overall architecture

```mermaid
flowchart TB
    User([User])

    subgraph Serve["Answer generation — at query time"]
        direction LR
        ORCH[Orchestrator<br/>Agent] --> LLM[LLM] --> Ans[/Answers, drafts<br/>reviews/]
        ORCH --> MCP[MCP servers<br/>fetch at run time]
        ORCH -.-> OBS[[Logs and cost tracking]]
    end

    subgraph Store["Indexes"]
        direction LR
        VDB[(Vector index)] ~~~ KW[(Keyword index)]
    end

    subgraph Ingest["Ingestion and normalization — preprocessing"]
        direction LR
        CN[Connectors] --> NM[Markdown<br/>normalization] --> MT[Add<br/>metadata] --> CH[Chunking<br/>embedding]
    end

    subgraph Sources["Data sources (mainly Microsoft)"]
        direction LR
        FS[File Server] ~~~ SP[SharePoint] ~~~ CF[Confluence] ~~~ JR[JIRA] ~~~ GH[GitHub]
    end

    User --> Serve
    Serve -- Hybrid search --> Store
    Store ---|▲ Indexing| Ingest
    Ingest ---|▲ Incremental sync| Sources
```

## Mapping of components

| Layer | Role | Related section |
| --- | --- | --- |
| Data sources | Where the primary information lives | [Data sources](/ai-tech-notes/en/data-sources/) |
| Ingestion and normalization | Collecting, converting to Markdown, adding metadata | [Data design and formats](/ai-tech-notes/en/data-modeling/) |
| Indexes | Vector / keyword search | [RAG design](/ai-tech-notes/en/rag/) |
| Answer generation | Search → generate, tool integration | [RAG](/ai-tech-notes/en/rag/) / [MCP](/ai-tech-notes/en/mcp/) |
| Operations and cost | Observability, optimization | [Cost and ROI](/ai-tech-notes/en/cost-roi/) |

## Two data flows (preprocessing and queries)

The diagram above puts everything in one picture, but in reality **two paths** with different natures are running.
Seeing them separately is the first step to understanding the design.

```mermaid
flowchart TB
    subgraph Offline["① Preprocessing — batch, async, heavy"]
        direction LR
        D[Documents] --> N[Normalize] --> M[Metadata] --> C[Chunks] --> E[Embeddings]
    end
    X[(Index)]
    subgraph Online["② At query time — sync, low latency, light"]
        direction LR
        Q[Question] --> R[Search] --> RR[Rerank] --> G[LLM generation] --> A[Answer]
    end
    Offline --> X
    X -. Reads the index .-> Online
```

| Path | Timing | Nature | Direction of optimization |
| --- | --- | --- | --- |
| ① Preprocessing | In batches when data changes | Heavy, run in bulk | Lower cost with incremental sync |
| ② Queries | Every user action | Light and fast | Narrow the context for low cost and low latency |

**Why separate them:** Creating embeddings and extracting text are heavy tasks. Doing them every time is slow and expensive.
If you index in advance, at query time you only need to "search and pass the results", so answers are fast and cheap.

## Why we chose this design (background of the design decisions)

The setup of each layer is the result of several clear decisions.
Each one is organized as **Decision → Background and reasons → Anti-pattern avoided**.

### 1. The foundation is RAG (not fine-tuning or putting in all the text)

- **Decision:** Use **RAG as the first choice** for using internal knowledge.
- **Background and reasons:** The goal is "**accurate answers with sources** based on the latest internal knowledge".
  Fine-tuning is weak at keeping knowledge fresh and is costly to update. Putting long text in as is breaks down with large amounts of data.
- **Anti-pattern avoided:** The idea of making the model "memorize" knowledge (cannot be updated, and hallucinations do not go away).
  → Details: [Choosing between RAG, fine-tuning, and long context](/ai-tech-notes/en/rag/)

### 2. Reference primary information; do not copy it

- **Decision:** Do **not copy** data to another place for AI. Reference the original, and keep only the latest version in the index.
- **Background and reasons:** Copies always create **version drift**, which leads to answers from old information and contradictions.
- **Anti-pattern avoided:** Copying everything into an "AI data lake" → duplicates, stale data, nobody knows which is authoritative.
  → Details: [Versioning and duplicates](/ai-tech-notes/en/data-modeling/versioning/)

### 3. Search in two stages: hybrid + rerank

- **Decision:** Use vector search and keyword search together, narrow down with reranking, then pass to the LLM.
- **Background and reasons:** Vector search is good with paraphrases but weak with **proper nouns, model numbers, and abbreviations**. Internal documents have many of these.
  Two stages, getting a wide set (recall) → narrowing down accurately (precision), are stable.
- **Anti-pattern avoided:** Vector search alone → missed results. Raising top_k blindly → more noise and cost.
  → Details: [Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/)

### 4. Use RAG and MCP together with separate roles

- **Decision:** Static, large knowledge goes through **RAG**; things that need the latest state or actions are fetched at run time through **MCP**.
- **Background and reasons:** They are not competitors but complements. Using each where it fits balances accuracy and cost.
- **Anti-pattern avoided:** Fetching everything in real time through MCP → wasted tokens and worse latency.
  → Details: [Choosing between RAG and MCP](/ai-tech-notes/en/mcp/rag-vs-mcp/) / [MCP token waste](/ai-tech-notes/en/mcp/token-cost/)

### 5. Put an orchestrator (agent) at the center

- **Decision:** Place an **orchestrator** between users and the components, to bundle search, MCP, and LLM calls.
- **Background and reasons:** The flow differs for each use case ([Q&A / drafts / review](/ai-tech-notes/en/use-cases/)).
  Gathering branching, fallbacks, permission checks, and logging in one place makes operations easier.
- **Anti-pattern avoided:** Calling the LLM directly from the front end → permissions, cost, and logs are scattered and cannot be controlled.

### 6. Make "normalization (MD) + metadata" required at ingestion

- **Decision:** At ingestion, **normalize to Markdown** and always add **metadata (source, last updated date, permissions, tags)**.
- **Background and reasons:** A consistent format improves chunking and search accuracy. Without metadata, you can neither narrow down nor show sources.
- **Anti-pattern avoided:** Putting in binary Office files as is, or dumping everything without metadata.
  → Details: [Data design and formats](/ai-tech-notes/en/data-modeling/) / [Metadata](/ai-tech-notes/en/data-modeling/metadata/)

### 7. Apply permissions in the search step (do not add them later)

- **Decision:** Reflect the original system's access rights in the index, and filter by user permissions **in the search step**.
- **Background and reasons:** Filtering after generation leaks easily. Permissions must be built into the design from the start.
- **Anti-pattern avoided:** A full-text index with permissions added later or ignored → risk of information leaks.
  → Details: [Permission filter](/ai-tech-notes/en/rag/retrieval/)

### 8. Build in observability and cost tracking from the start

- **Decision:** **Log and measure** prompts, token use, latency, and cost **from the start**.
- **Background and reasons:** With token billing, you often notice the high cost only later. Adding a measurement system afterward is hard.
- **Anti-pattern avoided:** Rolling out company-wide without measuring cost → unexpected bills and no clues for improvement.
  → Details: [Cost and ROI](/ai-tech-notes/en/cost-roi/)

### 9. Treat fetched content as "data", not "instructions"

- **Decision:** Treat search results, MCP responses, and the contents of attached documents as **untrusted input**,
  and keep them clearly separate from the system prompt. Run write tools with human approval or least privilege.
- **Background and reasons:** RAG and MCP put outside text directly into the context,
  so they become an entry point for **indirect prompt injection**, where the model follows instructions hidden in documents.
  In the OWASP LLM Top 10 (2025 edition), prompt injection is at the top (LLM01),
  and vector/embedding weaknesses (LLM08) and too many permissions (LLM06 Excessive Agency) got new attention.
- **Anti-pattern avoided:** Running instructions from fetched documents as is / giving agents broad write permissions.
  → Details: [MCP server design](/ai-tech-notes/en/mcp/server-design/)

## Anti-patterns avoided (design-level summary)

Listed together, this design avoids the following pitfalls by its structure.

| Anti-pattern | What happens | How this design avoids it |
| --- | --- | --- |
| Copying all data for AI | Duplicates, version drift, stale data | Reference by default (no copies) |
| Fetching everything in real time with MCP | Wasted tokens, latency | RAG for static data, MCP only for dynamic data |
| Putting all text into a huge context | Higher cost, lower accuracy | Narrow down with search before passing |
| Vector search alone | Missing proper nouns | Hybrid + rerank |
| Going to production without evaluation | Improvements become guesswork | Build in offline evaluation |
| Adding permissions later | Risk of information leaks | Permission filter in the search step |
| Company-wide rollout without cost tracking | Unexpectedly high cost | Estimate at design time + keep monitoring |
| Calling the LLM directly from the front end | Control and logs are scattered | Gather in the orchestrator |
| Running instructions from fetched documents | Indirect prompt injection | Treat fetched content as data, least privilege |

## Setups per use case

From here, for each use case, we show **which parts of the overall picture get more investment**.

### For Q&A (focus on accuracy and sources)

```mermaid
flowchart LR
    Q[Question] --> HY[Hybrid search<br/>permission filter] --> RR[Reranker] --> LLM[LLM generation<br/>with citations] --> A[Answer with sources]
```

- **Invest more in:** Search (hybrid + rerank) and the permission filter
- **Can be lighter:** The generation model. If the evidence is well narrowed down, a mid-tier model is often enough
- **Note:** Limit the context to the top few results to keep cost and hallucinations down

### For draft generation (focus on context size and structure)

```mermaid
flowchart LR
    REQ[Request + template] --> OUT[Outline] --> SEC[Section generation<br/>search each time] --> CHK[Consistency check] --> D[Draft]
    MCP[MCP<br/>tickets, latest values] -.-> SEC
```

- **Invest more in:** Template management, and building context per section
- **Where MCP helps:** Fetching **the latest information that is not in the index**, such as JIRA ticket status or the latest numbers, while generating sections
- **Note:** Use prompt caching for templates and style guides to lower fixed costs

### For review assistance (criteria-driven)

```mermaid
flowchart LR
    T[Target<br/>document or PR] --> STD[Get criteria with RAG] --> PAR[Parallel evaluation<br/>per viewpoint] --> AGG[Merge and filter<br/>by severity] --> R[List of comments]
```

- **Invest more in:** Preparing criteria documents, per-viewpoint prompts, and structured output
- **Integrations:** Connect to [GitHub](/ai-tech-notes/en/data-sources/github/) / [Confluence](/ai-tech-notes/en/data-sources/confluence/) depending on where the target data lives
- **Note:** Cost grows with viewpoints × targets, so evaluate only the diff (changed parts)

### Quick comparison table

| Viewpoint | Q&A | Drafts | Review |
| --- | --- | --- | --- |
| Search accuracy | ◎ | ○ | ○ |
| Context size | Small | Large | Medium |
| Recommended model tier | Mid-tier (+ a light model for rewriting) | Top tier (structure, long text) | Mid to top tier (depends on how hard the viewpoints are) |
| Role of MCP | Small | Medium | Medium to large |
| Structured output | Optional (prefer citations) | Optional | ◎ (required to aggregate comments) |
| Human check | Optional (users check sources themselves) | Required | Required (final decision) |
| Cost level | Low to medium | Medium to high | Medium |

## Build vs buy

How much of the overall picture you build yourself is a big decision to make first.

| Option | Good for | What you own | Watch out for |
| --- | --- | --- | --- |
| **M365 Copilot + Copilot connectors** | Q&A in employees' daily work. Most data is in M365 | Almost nothing (connector settings, permissions, governance) | Limited control over answer logic and prompts |
| **Managed search platform (Azure AI Search / Foundry IQ) + your own agent** | Business-specific Q&A, drafts, and review. You want to tune accuracy | Orchestrator, prompts, evaluation | Estimate the search platform's pricing (token billing for reranking and query planning) |
| **Full scratch (OSS vector DB, etc.)** | Special requirements, on-premises constraints, lowering unit cost at large scale | Everything (ingestion, indexes, permissions, operations) | Heavy load to implement and run permission trimming and stale-data sync |

### Off-the-shelf products vs your own setup per use case

| Use case | Off-the-shelf product to consider first | When your own setup fits |
| --- | --- | --- |
| Q&A | Microsoft 365 Copilot (+ Copilot connectors) | Searching across knowledge outside M365, continuously evaluating and improving answer quality |
| Drafts | Assistant features such as Copilot in Word | Building into internal templates and approval flows |
| Review (code) | GitHub Copilot code review / Claude Code | Your own internal criteria, viewpoints across multiple repositories |
| Review (documents) | — (few products) | Documents with company-specific criteria in general, such as rules and design documents |

→ For comparison viewpoints, also see [System selection (cost view)](/ai-tech-notes/en/cost-roi/system-selection/) and
[Reference architecture — M365 Copilot × Claude](/ai-tech-notes/en/use-cases/m365-copilot-claude-reference/).

## Setup variations by scale

Even with the same overall picture, how deeply you build depends on the phase. The rule is to **start small and expand while measuring**.

| Viewpoint | PoC (validation) | Department rollout | Company-wide rollout |
| --- | --- | --- | --- |
| Data sources | 1–2 types | A few major ones | Across the whole company |
| Search | Vector only is OK | Hybrid | Hybrid + rerank |
| Permissions | Limited / simple | Per department | Strictly reflect original system permissions |
| Evaluation | Small evaluation set | Regular evaluation | Automatic evaluation, CI-style |
| MCP integration | Optional | Main integrations | Multiple controlled integrations |
| Operations | Manual | Log and cost monitoring | Observability, alerts, incremental sync |

Points specific to each use case:

- **Q&A:** For a company-wide rollout, verifying the permission model is the biggest challenge. Test with production-level permissions from the PoC stage
- **Drafts:** Templates differ by department, so decide the **owner and update rules** for templates before expanding
- **Review:** If you expand while the comment adoption rate is low, it will not take hold. Raise the adoption rate in one team first, then roll out

## Updates as of 2026

The overall picture above has not changed much from the "simple RAG" of around 2024, but the ways to implement each layer have evolved.
Assume the following changes when you design.

| Area | Change | Effect on the overall picture |
| --- | --- | --- |
| Search | **Agentic retrieval**: an LLM breaks the question into subqueries, runs them in parallel, and merges and reranks the results. This has started to be offered as a managed service (Azure AI Search / Foundry IQ) | You can move the "search planning" part of the orchestrator to the search platform. But the LLM cost for query planning goes up |
| Search | **Contextual Retrieval**: a method that adds a short context of the whole document to each chunk before embedding and BM25 indexing | Ingestion needs more LLM calls, but prompt caching makes them cheap |
| Permissions | Search platforms now offer features that **bring Entra ID users/groups and SharePoint ACLs into the index and trim results at query time** (partly in preview) | More options for "apply permissions in the search step" without building it yourself |
| Connections | **MCP became the de facto standard** (moved to a foundation under the Linux Foundation in December 2025). In the latest 2026-07-28 spec, communication became stateless and easier to scale. M365 Copilot also added MCP-based **federated connectors** (fetch at run time without indexing) | The split "RAG for static, MCP for dynamic" became clear on the platform side too |
| Operations | The **OpenTelemetry GenAI semantic conventions**, which standardize trace attributes for LLM calls, are being developed | You can build in logging and cost tracking in a vendor-neutral format |

:::caution[Watch out for preview features]
Features such as agentic retrieval and ACL integration include features that are in preview as of November 2026.
Before using them in production, always check GA status, API version, and pricing at the linked sources.
:::

## Guidelines for choosing components

- **Models:** Use different models for different steps (light = classification/summaries, high-performance = final generation).
  → [AI model characteristics and selection](/ai-tech-notes/en/llm-basics/models/) / [System selection](/ai-tech-notes/en/cost-roi/system-selection/)
- **Vector DB:** First consider whether your existing platform (such as a vector extension for your RDB) meets the requirements.
  → [System selection (vector DB view)](/ai-tech-notes/en/cost-roi/system-selection/)
- **Ingestion:** Design incremental sync and stale-data handling together ([removing items from the index](/ai-tech-notes/en/data-sources/)).

## Design review checklist

Points to check when reviewing the setup of a new knowledge AI system.

- [ ] Is RAG the basis for using knowledge (not relying on fine-tuning)?
- [ ] Is primary information referenced, not copied (and is there stale-data sync)?
- [ ] Is search hybrid + rerank? Is the permission filter in the search step?
- [ ] Are the roles of RAG and MCP clear (not using MCP for everything)?
- [ ] Does ingestion normalize (MD) and add metadata?
- [ ] Is there an evaluation dataset, and do you measure after every change?
- [ ] Do you measure tokens, cost, and latency from the start?
- [ ] Is fetched content treated as "data", and do write tools have least privilege (prompt injection measures)?
- [ ] Did you record the reasons for the build vs buy decision (Copilot / managed search / full scratch)?
- [ ] Do you know which parts depend on preview features, and did you check their GA status?
- [ ] Is there a step-by-step plan for each scale (PoC → department → company-wide)?

:::tip
This page is a map that collects the "why". Dig into the implementation details of each decision in the linked sections.
:::

## References

- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic
- [Using GitHub Copilot code review](https://docs.github.com/en/copilot/how-tos/use-copilot-agents/request-a-code-review/use-code-review) — GitHub Docs
- [Introducing Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval) — Anthropic
- [Relevance in Azure AI Search (hybrid search, semantic ranker, agentic retrieval)](https://learn.microsoft.com/azure/search/search-relevance-overview) — Microsoft Learn
- [Agentic retrieval in Azure AI Search](https://learn.microsoft.com/azure/search/agentic-retrieval-overview) — Microsoft Learn
- [What is Foundry IQ?](https://learn.microsoft.com/azure/foundry/agents/concepts/what-is-foundry-iq) — Microsoft Learn
- [Document-level access control in Azure AI Search](https://learn.microsoft.com/azure/search/search-document-level-access-overview) — Microsoft Learn
- [Microsoft 365 Copilot connectors overview](https://learn.microsoft.com/microsoftsearch/connectors-overview) — Microsoft Learn
- [Model Context Protocol Specification (2026-07-28)](https://modelcontextprotocol.io/specification/2026-07-28) — modelcontextprotocol.io
- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) — OWASP GenAI Security Project
- [Semantic Conventions for Generative AI systems](https://opentelemetry.io/docs/specs/semconv/gen-ai/) — OpenTelemetry
