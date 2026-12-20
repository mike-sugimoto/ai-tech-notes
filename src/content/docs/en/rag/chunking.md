---
title: Chunking strategy
description: How finely you split documents affects search accuracy. Key design points and anti-patterns.
sidebar:
  order: 2
lastUpdated: 2026-11-27
---

Designing chunks (the units you split documents into) is one of the factors with the biggest effect on RAG accuracy.
If chunks are too large, noise increases. If they are too small, context is lost.
The goal is to achieve both "the chunk is hit by search" and "the hit chunk has enough context for the answer".

## Why chunks matter

Search basically hits **chunk by chunk**. So the way you cut chunks affects all of these:

- **Search hit rate** (too small: not enough context to be hit / too large: unrelated words get mixed in)
- **Answer quality** (whether the answer fits inside the hit chunk)
- **Cost** (passing many large chunks makes the input tokens grow)

## Prerequisite: read the documents correctly first

Before chunking, the foundation of accuracy is **whether you can turn PDFs and Office documents into text while keeping the structure of headings and tables**.
If you convert a PDF into plain text, headings get buried in the body, and table rows and columns fall apart.

- **Convert to Markdown with layout analysis:** The Layout model of Azure AI Document Intelligence
  can output Markdown that keeps headings, tables, and paragraphs. This works well with chunking by heading
- **Use the ingestion features of the search platform:** With the Document Layout skill in Azure AI Search,
  you can split documents into sections by heading during ingestion (analysis is charged separately; for very large documents, watch the processing time limits)
- **Check the conversion results with your own eyes:** Convert a few typical documents first, and check that headings and tables are not broken

→ For the format policy, see [Data format policy](/ai-tech-notes/en/data-modeling/).

## Main chunking methods

| Method | Characteristics | Good for |
| --- | --- | --- |
| Fixed length | Easy to implement, context breaks easily | Uniform text |
| Semantic units | Splits by headings and paragraphs | Structured documents (MD recommended) |
| Hierarchical (parent-child) | Keeps parent (chapter) - child (paragraph) | Long texts, specifications |
| Sliding window | Keeps context with overlap | Documents where continuity matters |

### Fixed-length splitting

This method cuts text mechanically by number of tokens. It is easy to implement, but it cuts in the middle of sentences and ignores logical breaks,
so context is easily split apart. You reduce this by combining it with overlap (explained below).

### Splitting by semantic units (recommended starting point)

This method splits along the **document structure**, such as headings and paragraphs. It can use Markdown's heading structure,
so it works well with [Markdown-recommended](/ai-tech-notes/en/data-modeling/) data and makes source citations precise.

### Hierarchical (parent-child) chunks

This method uses small child chunks to hit accurately in search, and passes the parent (chapter or section) at answer time to add context.
It makes it easier to achieve both "hit accuracy" and "enough context", and is effective for long specifications.

```mermaid
flowchart TB
    DOC[Document] --> P["Parent chunk (chapter)"]
    P --> C1["Child chunk (paragraph 1)"]
    P --> C2["Child chunk (paragraph 2)"]
    C1 & C2 -.hit by search.-> HIT[Hit with the child]
    HIT --> EXPAND[Add context with the parent at answer time]
```

## Chunk size and overlap

| Parameter | Smaller | Larger |
| --- | --- | --- |
| Chunk size | Hit accuracy ↑, context tends to be insufficient | Rich context, noise ↑, cost ↑ |
| Overlap | Risk of losing context at boundaries ↑ | Context kept ↑, duplication raises cost and redundancy ↑ |

A practical starting point:

- First split by **semantic units (headings)**, and re-split only the chunks that are too large by paragraph
- Start with **overlap of about 10–15%**
- Aim for a size where one correct answer fits in one chunk (if it spans chunks, search accuracy drops)

```mermaid
flowchart TB
    DOC[Markdown document] --> H[Split by heading]
    H --> SZ{Is the chunk large?}
    SZ -->|Yes| SUB[Re-split by paragraph + overlap]
    SZ -->|No| OK[Chunk finalized]
    SUB --> OK
    OK --> META[Add metadata]
```

## Using structure and handling special elements

- **Keep the heading path**: Storing "chapter > section > subsection" as metadata makes source citations and filtering work well
- **Tables**: Splitting mechanically by row breaks them. Keep a table as one block, or pass it as a Markdown table
- **Code blocks**: Do not cut them in the middle. Think in units of functions and blocks
- **Images and figures**: Turn captions and alt text into text and include them in the index

## Contextual chunks (Contextual Retrieval)

A chunk loses its context the moment it is cut out. For example, a chunk that only says "increased 3% year over year"
does not tell you which company or which period it is about.

**Contextual chunks** is a technique where, at ingestion time, an LLM generates a short description (about 50–100 tokens)
of "what this chunk is about within the whole document". The description is added to the start of the chunk before registering it in the embeddings and the keyword index.

```mermaid
flowchart LR
    DOC[Whole document] --> GEN[Summarize the chunk's<br/>context with an LLM]
    CH[Chunk] --> GEN
    GEN --> CC[Context + chunk]
    CC --> EMB[Embedding]
    CC --> BM[Keyword index]
```

According to Anthropic's report, the search failure rate (the share of cases where the correct answer is not in the top 20) was reduced as follows:

| Setup | Reduction in failure rate |
| --- | --- |
| Contextual embeddings only | About 35% lower |
| Contextual embeddings + contextual BM25 | About 49% lower |
| The above + reranking | About 67% lower |

- LLM calls at ingestion time increase **by the number of chunks**, but because the same whole document is passed every time, **prompt caching can make it much cheaper**
- As a simple version, just **adding the document title and heading path to the start of each chunk** also helps (no LLM needed)

## Adding metadata

Each chunk inherits the document's metadata, and always comes with source information.

- `doc_id` / `source` (a path back to the original)
- Heading path (chapter, section)
- `updated_at` / `team` / `doc_type` (for search filters)

For details, see [Adding metadata](/ai-tech-notes/en/data-modeling/metadata/).

## Anti-patterns

- Ingesting PDFs that were **just converted to plain text** → headings and tables break, so search and sources are inaccurate
- "Just put everything in" with **huge chunks** → more noise, more cost, lower accuracy
- **Splitting mechanically by line breaks or fixed length** and breaking tables and code
- Ingesting without metadata → you cannot filter or show sources
- A size where one correct answer spans multiple chunks → each chunk is incomplete and none of them is hit

## Questions your tech lead will ask

> **Q. "So what is the right chunk size?"**
> A. There is no single answer. Use semantic units as the base, then compare several sizes with evaluation data to decide ([evaluation](/ai-tech-notes/en/rag/evaluation/)).

> **Q. "What happens to chunks when a document is updated?"**
> A. Use incremental updates that re-chunk and re-embed only the changed parts. If old chunks remain, old information gets mixed in ([handling duplicates](/ai-tech-notes/en/data-modeling/versioning/)).

> **Q. "Tables and specifications are not picked up well."**
> A. This is often caused by mechanical fixed-length splitting. Consider semantic-unit splitting or parent-child chunks that do not break tables or code.

> **Q. "Accuracy changed when we changed the chunks. Can we reproduce it?"**
> A. Put the chunk settings under version control and record them together with the evaluation scores. Make it a rule that a change means re-evaluation.

## References

- [Introducing Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval) — Anthropic
- [Retrieval-Augmented Generation with Azure AI Document Intelligence](https://learn.microsoft.com/azure/ai-services/document-intelligence/concept/retrieval-augmented-generation) — Microsoft Learn
- [Document Layout skill](https://learn.microsoft.com/azure/search/cognitive-search-skill-document-intelligence-layout) — Microsoft Learn
- [Chunk and vectorize by document layout (semantic chunking)](https://learn.microsoft.com/azure/search/search-how-to-semantic-chunking) — Microsoft Learn
