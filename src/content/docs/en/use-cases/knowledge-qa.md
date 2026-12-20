---
title: Knowledge Q&A
description: Accurate question answering based on internal documents. Covers showing sources, deciding when not to answer, and implementing permission filters.
sidebar:
  order: 2
lastUpdated: 2026-11-27
---

This use case searches across knowledge spread around the company and **answers accurately with sources**.
The top priorities are reducing hallucinations, showing evidence, and **never mixing documents the user must not see into the answer**.

## Requirements

- Always attach **sources (source document and the relevant part)** to the answer
- If there is no information, answer "I don't know" (do not make things up)
- Respect access permissions (do not mix in documents the user has no access to)
- If there are multiple versions, prefer the **latest, authoritative** one

## Typical flow

```mermaid
flowchart TB
    Q[Question] --> RW[Query rewriting<br/>uses conversation history]
    RW --> RET[Hybrid search<br/>with permission filter]
    RET --> RR[Reranking]
    RR --> CHK{Enough evidence?}
    CHK -->|Yes| GEN[Generate with sources]
    CHK -->|No| NA[Reply that it cannot answer<br/>+ show who to contact]
    GEN --> ANS[Answer + source links]
```

The key points are that **the permission filter is in the search step**, and that **you check "is there enough evidence?" before generating**.

## How to show sources

Sources should not just "be there". It is important to show them so that **users can check them right away**.

| Pattern | Example | Good for |
| --- | --- | --- |
| Reference numbers at the end of sentences | "Apply at least 5 business days before [1]" + document links at the end | Standard in chat UIs. Easy to implement |
| Quote of the relevant part | Show the sentence used as evidence in a quote block | Rules, contracts, and other cases where the exact wording matters |
| Document cards | Show title, last updated date, and owning department as a card | When users need to judge how new a version is or whether it is the authoritative one |

- **Always show the last updated date** so users can notice old information themselves.
- Source links should point to **the URL in the original system (SharePoint / Confluence, etc.)**, not to a copy made for AI.
  → [Versioning and duplicates](/ai-tech-notes/en/data-modeling/versioning/)

:::tip[Use the API's citations feature]
The Claude API has a citations feature that returns, in a structured form, **which sentence is based on which source**
for the documents and search results you pass in. If you pass search results as "search result" blocks,
citations come back with the source title and URL, so you do less work implementing numbering and highlighting of the relevant parts yourself.
Note that citations and structured outputs (specifying a JSON schema) cannot be used at the same time.
:::

## Designing so the model says "I don't know"

Being able to answer "I don't know" is what makes answers trustworthy. Do not just ask for it in the prompt; support it with the system.

1. **Search score threshold:** If the score after reranking is below a set value, do not go to generation; return "cannot answer"
2. **State it in the prompt:** "If the given documents do not support an answer, do not guess. Answer 'I could not find it.'"
3. **Require sources:** Do not show an answer that cannot cite even one source (you can check this with the citations output)
4. **Guide the next action:** When it cannot answer, show who to contact or related documents so the user does not hit a dead end

## Implementing the permission filter

Apply permissions **in the search step**. Filtering after generation cannot prevent leaks, because the information is already mixed into the summary.

| Approach | How it works | Pros | Cons |
| --- | --- | --- | --- |
| Store ACLs in the index | At ingestion, store the IDs of allowed users/groups in the index, and filter by the user's memberships at query time | Fast, scales to many documents | Permission changes have a **sync delay** |
| Native feature of the search platform | The platform evaluates Entra ID tokens or SharePoint ACLs, like document-level access control in Azure AI Search | Less to implement | Partly in preview. Limits on supported sources and quotas |
| Check the original system at run time | For each candidate document, ask the original system's API whether the user can view it | Always up-to-date permissions | Slow, easily hits API limits |

- In most cases, **"ACLs in the index" + "regular permission sync"** is the practical answer. Add run-time checks only for document sets whose permissions change often.
- First verify that you can **correctly expand the original system's permission model**, such as nested groups and "everyone" sharing.

:::caution[Can you accept the permission sync delay?]
With ACLs in the index, a document still appears in search until the next sync, even after its permission is removed in the original system.
For areas that cannot accept delay, such as HR or confidential documents, exclude them from the index or add run-time checks.
:::

## Handling conversations (multi-turn)

A question with a reference word, such as "What's the deadline for that?", cannot be searched as is.
Add a step before search that **rewrites the query for search using the conversation history**.
→ [Retrieval and reranking (query transformation)](/ai-tech-notes/en/rag/retrieval/)

## Tips for better accuracy

- **Chunk design** has a big effect on answer accuracy → [Chunking strategy](/ai-tech-notes/en/rag/chunking/)
- Narrow down search with **metadata** (department, last updated date, document type) → [Metadata](/ai-tech-notes/en/data-modeling/metadata/)
- Old versions mixed in lower accuracy → [Handling duplicate versions](/ai-tech-notes/en/data-modeling/versioning/)
- Build a question set for evaluation, and measure **accuracy, correct sources, and appropriate "cannot answer" replies** after every change → [Evaluating RAG](/ai-tech-notes/en/rag/evaluation/)

## References

- [Citations](https://platform.claude.com/docs/en/build-with-claude/citations) — Claude Platform Docs
- [Search results](https://platform.claude.com/docs/en/build-with-claude/search-results) — Claude Platform Docs
- [Document-level access control in Azure AI Search](https://learn.microsoft.com/azure/search/search-document-level-access-overview) — Microsoft Learn
- [Relevance in Azure AI Search](https://learn.microsoft.com/azure/search/search-relevance-overview) — Microsoft Learn
