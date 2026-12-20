---
title: Anti-patterns
description: An index of common failures when building knowledge AI (data, search, MCP, security, cost, organization and operations) and how to avoid them.
sidebar:
  order: 1
lastUpdated: 2026-11-28
---

This page collects failure patterns that often appear in knowledge AI systems.
Most of them **can be avoided at the design stage**. The detailed explanations are on each chapter's pages. This page is an **index** that lets you look them up in one place.
Use it to look back after reading each chapter, or as a checklist before a design review.

## Map of common failures

```mermaid
---
config:
  layout: cose-bilkent
---
mindmap
  root((Anti-patterns))
    Data
      Copies made for AI multiply into duplicate versions
      Old versions get into the index
      Loaded without metadata
    Search and RAG
      Huge chunks bring too much noise
      Guesswork tuning without evaluation
    MCP
      MCP for everything wastes tokens
      Huge responses passed in as is
    Security
      Permissions added later
      Following instructions in retrieved documents
    Cost
      Going to production without an estimate
      Expensive model for every task
    Organization and operations
      No owner
      Stuck at PoC
```

## Key topics

| Anti-pattern | Impact | Details |
| --- | --- | --- |
| Duplicates and version drift from copies made for AI | Lower accuracy, contradictory answers | [Versioning and duplicates](/ai-tech-notes/en/data-modeling/versioning/) |
| Fetching everything through MCP (wasting tokens) | Higher cost, worse latency, lower accuracy | [Token consumption and countermeasures](/ai-tech-notes/en/mcp/token-cost/#common-anti-patterns-symptoms-and-fixes) |

## Anti-patterns by area

### Data

| Anti-pattern | What happens | How to avoid it |
| --- | --- | --- |
| Copying all data for AI | Version drift, contradictory answers | Reference data by default → [Data duplication](/ai-tech-notes/en/data-modeling/versioning/) |
| Loading data without metadata | You cannot filter results or show sources | Add metadata with a standard schema → [Metadata](/ai-tech-notes/en/data-modeling/metadata/) |
| Just converting PDFs to plain text | Headings and tables break | Convert to Markdown with layout analysis → [Data formats](/ai-tech-notes/en/data-modeling/) |
| Deleted or archived documents stay in the index | Answers are based on retired rules | Propagate deletions + reconcile regularly → [Versioning](/ai-tech-notes/en/data-modeling/versioning/) |

### Search and RAG

| Anti-pattern | What happens | How to avoid it |
| --- | --- | --- |
| Vector search only | Misses proper nouns and model numbers | Hybrid search + reranking → [Retrieval](/ai-tech-notes/en/rag/retrieval/) |
| Huge chunks or whole documents | Noise and higher cost | Chunk by units of meaning → [Chunking strategy](/ai-tech-notes/en/rag/chunking/) |
| Tuning without evaluation | Improvements become guesswork | Measure with an evaluation set every time → [Evaluation](/ai-tech-notes/en/rag/evaluation/) |
| A design that cannot say "I don't know" | Answers even without evidence and gives wrong information | Threshold on evidence scores, sources required → [Knowledge Q&A](/ai-tech-notes/en/use-cases/knowledge-qa/) |

### Security

| Anti-pattern | What happens | How to avoid it |
| --- | --- | --- |
| An index that adds permissions later or ignores them | Documents the user must not see get mixed into answers | Filter by permissions at search time → [Implementing the permission filter](/ai-tech-notes/en/use-cases/knowledge-qa/#implementing-the-permission-filter) |
| Following instructions in retrieved documents | Wrong actions or data leaks through indirect prompt injection | Treat retrieved content as data → [Reference architecture](/ai-tech-notes/en/use-cases/reference-architectures/) |
| Broad write permissions for agents | Mistakes have a bigger impact (excessive agency) | Start with read-only; require approval for writes → [MCP server design](/ai-tech-notes/en/mcp/server-design/) |
| Connecting MCP with a shared account | Employees without access can see documents through the AI | Use OAuth authorization as the user themselves → [MCP server design](/ai-tech-notes/en/mcp/server-design/) |

### Cost

| Anti-pattern | What happens | How to avoid it |
| --- | --- | --- |
| Company-wide rollout without a cost estimate | Unexpected bills | Estimate + monitor continuously → [Cost and ROI](/ai-tech-notes/en/cost-roi/) |
| Using an expensive model for every task | Costs balloon | Choose the model and effort for each step → [Optimization](/ai-tech-notes/en/cost-roi/optimization/) |
| A setup where caching does not work | You miss the discounts | Put the stable parts first → [Context and caching](/ai-tech-notes/en/rag/context-and-caching/) |

## Organizational and operational anti-patterns

Even if the system is technically correct, quality drops over time without a team to run it.

| Anti-pattern | What happens | How to avoid it |
| --- | --- | --- |
| **No owner for the knowledge** | Old documents are not fixed, and the AI keeps answering with old information | Assign an owner to each document or space, and store `owner` in the metadata. Remove documents without an owner from the index |
| **No one runs the AI side** | Evaluation, vocabulary, and sync jobs are left unattended | Assign an owner and a frequency to each of the "evaluation set", "tag vocabulary", and "sync jobs" |
| **Not collecting feedback, or ignoring it** | Wrong answers repeat, and users leave | Collect 👍/👎 and error reports for each answer, and add them to the evaluation set to prevent repeats |
| **Stuck at PoC** | It ends as an experiment and brings no business value | Before the PoC, decide the success metrics (KPIs) and the criteria for going to production → [Use cases overview](/ai-tech-notes/en/use-cases/) |
| **Company-wide rollout from day one** | Permission and quality problems all appear at once | Raise adoption and accuracy in one department first, then expand → [Reference architecture](/ai-tech-notes/en/use-cases/reference-architectures/) |
| **Ignoring shadow AI** | Employees paste internal documents into AI tools on personal accounts | Provide an official option early and make the usage rules clear |
| **"The AI said it, so it is correct"** | Mistakes flow straight to outside parties and into decisions | Make checking sources the norm, and require human review for important uses |

:::tip["Data quality" lives outside the AI project]
The upper limit of answer quality is set by the quality of the source documents.
If you treat the AI rollout as **a chance to review document owners, update rules, and storage locations**, the benefits last longer.
:::

## References

- [OWASP Top 10 for LLM Applications 2025](https://genai.owasp.org/resource/owasp-top-10-for-llm-applications-2025/) — OWASP GenAI Security Project
- [Security Best Practices (MCP)](https://modelcontextprotocol.io/specification/latest/basic/security_best_practices) — modelcontextprotocol.io
