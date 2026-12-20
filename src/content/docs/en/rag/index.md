---
title: RAG basics
description: The big picture of retrieval-augmented generation, and the building blocks and decision points for high accuracy.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

RAG (Retrieval-Augmented Generation) is a technique that **searches external knowledge and gives it to the LLM as evidence**.
It lets answers be up to date and accurate, and lets them show their sources. It is the core of high-accuracy knowledge Q&A.

The starting point for why we need it is [LLM basics](/ai-tech-notes/en/llm-basics/). An LLM generates
"a likely continuation", not "what it knows", and it only has knowledge up to its training date.
That is why **searching internal documents and passing them as evidence** is the key to reducing hallucinations and showing sources.

## The basic pipeline

```mermaid
flowchart TB
    subgraph Index["① Preprocessing (batch)"]
        direction LR
        DOC[Documents] --> NM[Normalize<br/>convert to Markdown] --> CH[Chunking] --> EMB[Embedding]
    end
    VDB[(Index<br/>vector + keyword)]
    subgraph Query["② At query time"]
        direction LR
        Q[Question] --> RET[Search] --> RR[Reranking] --> LLM[LLM generation] --> ANS[Answer with sources]
    end
    Index --> VDB
    VDB -. lookup .-> Query
```

RAG has two main phases: **"preprocessing (building the index)"** and **"query time (search → generate)"**.
The quality of the preprocessing sets the upper limit of accuracy at query time.

## RAG vs. fine-tuning vs. putting in long text

RAG is not the only option when you want the model to use internal knowledge. These are often confused, so let's sort them out.

| Approach | What it does | Good for | Watch out |
| --- | --- | --- | --- |
| **RAG** | Searches and passes evidence each time | Frequent updates, sources needed, many documents | You need to build up search accuracy |
| **Fine-tuning** | Trains the model itself further | Fixing tone and format, optimizing a specific task | Weak at updating knowledge, expensive, does not remove hallucinations |
| **Putting in long text as is** | Puts whole documents into the context | Few, small documents | With many documents, higher cost and lower accuracy ([context](/ai-tech-notes/en/llm-basics/context-window/)) |

:::tip
If your goal is "accurate answers based on the latest internal knowledge", **RAG** is the first choice.
As a rule, use fine-tuning **to adjust behavior, not to inject knowledge**.
:::

## The 4 factors that decide accuracy

RAG accuracy is mostly decided by the following 4 factors. If you work hard on only one of them, you will hit a ceiling.

| Factor | What it affects | Details |
| --- | --- | --- |
| Chunking strategy | Granularity of search hits | [Chunking strategy](/ai-tech-notes/en/rag/chunking/) |
| Search method | Recall and precision | [Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/) |
| Metadata | How well filtering works | [Metadata](/ai-tech-notes/en/data-modeling/metadata/) |
| Evaluation | The improvement cycle | [Evaluation](/ai-tech-notes/en/rag/evaluation/) |

## How RAG has evolved (as of 2026)

The basic idea of "search and pass" stays the same, but each stage has become more advanced.

| Stage | Characteristics | Typical techniques |
| --- | --- | --- |
| Naive RAG | Passes the top few vector search results as is | Fixed-length chunks + vector search |
| Advanced RAG | Adds layers of techniques to reduce misses and noise | Hybrid search, reranking, [contextual chunks](/ai-tech-notes/en/rag/chunking/#contextual-chunks-contextual-retrieval), metadata and permission filters |
| Agentic RAG | The LLM plans the search and searches multiple times and multiple sources as needed | Breaking down the question and running subqueries in parallel ([agentic retrieval](/ai-tech-notes/en/rag/retrieval/#agentic-retrieval)), agents with search tools |

- A realistic goal is to **aim for "advanced RAG" first**. With hybrid + reranking + metadata, many internal Q&A systems reach enough accuracy.
- Agentic RAG works well for **questions that one search cannot answer**, such as comparing or aggregating across multiple documents.
  But it is slower and more expensive because it makes more LLM calls. Confirm the effect with evaluation before adopting it.
- There are also techniques like **GraphRAG**, which turns the relationships between documents into a graph. But building the index is costly,
  and the main OSS implementation has entered maintenance mode (no new features). Unless your questions are mainly summary-type questions that need an overview of everything, its priority is low.

## The basic premise: LLMs are stateless

A premise you cannot ignore when designing RAG is that **LLMs have no memory (they are stateless)**.
Both retrieved documents and the conversation history must be **put into the context and sent again every time**, and this directly affects cost.
How caching changes this behavior (and how models differ) is covered in detail in
[Context and caching](/ai-tech-notes/en/rag/context-and-caching/).

## Typical failures and how to isolate them

When "we use RAG but accuracy is low", first find out whether the cause is **search** or **generation**.

```mermaid
flowchart TD
    BAD[Bad answer] --> CHK{Was the correct document<br/>retrieved?}
    CHK -->|Not retrieved| RETV[Search problem<br/>→ chunks / search / metadata]
    CHK -->|Retrieved| GENV[Generation problem<br/>→ prompt / amount of context / model]
```

| Symptom | Where to look | Main fix |
| --- | --- | --- |
| Related documents do not come up at all | Chunks, search | [Chunking strategy](/ai-tech-notes/en/rag/chunking/) / [hybrid search](/ai-tech-notes/en/rag/retrieval/) |
| Documents are retrieved but the answer is thin or off-target | Prompt, amount of input | Review how the context is built and the instructions |
| Answers with old information | Data freshness | [Handling duplicate versions](/ai-tech-notes/en/data-modeling/versioning/) |
| Sources are wrong | Chunk metadata | Add the heading path and doc_id |
| Cost is high | Number of input tokens | Narrow down, [caching](/ai-tech-notes/en/rag/context-and-caching/) |

## Questions your tech lead will ask

> **Q. "Should we use RAG or fine-tuning?"**
> A. If you need fresh knowledge and sources, RAG. For fixing tone or output format, fine-tuning. For most internal knowledge use cases, RAG is the main choice.

> **Q. "Is accuracy low because the model is weak?"**
> A. Suspect search quality first. If the correct document is not retrieved, switching to a smarter model will not fix it. Isolate the problem in the order search → generation.

> **Q. "How do we evaluate? 'It feels a bit better' is not good enough."**
> A. Measure search (recall/precision) and generation (source match, hallucination rate) separately ([evaluation](/ai-tech-notes/en/rag/evaluation/)). Compare scores after every change.

> **Q. "Can documents the user has no access to get mixed into answers?"**
> A. The premise is to **filter by access permissions** at the search stage ([retrieval](/ai-tech-notes/en/rag/retrieval/)). Reflect the source system's permissions in the index too.

## RAG and MCP

RAG is good at "searching knowledge indexed in advance", and MCP is good at "querying external systems at run time".
They do not compete; they complement each other → [RAG vs. MCP](/ai-tech-notes/en/mcp/rag-vs-mcp/).

:::note[How to read this section]
Read [Chunking strategy](/ai-tech-notes/en/rag/chunking/) → [Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/) →
[Evaluation](/ai-tech-notes/en/rag/evaluation/) → [Context and caching](/ai-tech-notes/en/rag/context-and-caching/)
in this order to cover everything from building to operation and cost.
:::

## References

- [Introducing Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval) — Anthropic
- [Relevance in Azure AI Search](https://learn.microsoft.com/azure/search/search-relevance-overview) — Microsoft Learn
- [Agentic retrieval in Azure AI Search](https://learn.microsoft.com/azure/search/agentic-retrieval-overview) — Microsoft Learn
- [GraphRAG](https://microsoft.github.io/graphrag/) — Microsoft Research
