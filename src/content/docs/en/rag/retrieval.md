---
title: Retrieval and reranking
description: Balance accuracy with hybrid search, reranking, query transformation, and permission filters.
sidebar:
  order: 3
lastUpdated: 2026-11-27
---

The goal of the search stage is to achieve both "**not missing anything (recall)**" and "**not letting noise in (precision)**".
The standard approach is a hybrid of vector search and keyword search, plus reranking.

## Recall and precision

| Metric | Meaning | What happens when it is low |
| --- | --- | --- |
| Recall | How well you avoid missing the correct documents | The answer is not in the context, so the model cannot answer or hallucinates |
| Precision | How well you keep unrelated results out | Noise weakens the answer, and cost goes up |

The basic strategy is **"retrieve broadly in the first search to secure recall, then narrow down with reranking to raise precision"**.

## Hybrid search

```mermaid
flowchart LR
    Q[Question] --> V[Vector search]
    Q --> K[Keyword / BM25]
    V --> M[Merge results]
    K --> M
    M --> RR[Reorder with a reranker]
    RR --> TOP[Top N]
```

- **Vector search:** Strong at semantic similarity (strong with paraphrases and synonyms). Can be weak with proper nouns and model numbers
- **Keyword search (BM25, etc.):** Strong with proper nouns, model numbers, abbreviations, and error codes. Weak with paraphrases
- **Hybrid:** Uses both so that each covers the other's weaknesses. Methods such as RRF are used to merge the results

### Merging with RRF (Reciprocal Rank Fusion)

Vector search and keyword search use different score scales, so you cannot simply add the scores together.
RRF combines results using **rank, not score**. For each result list, it takes the document's position as rank, sums `1 / (rank + k)`,
and sorts by that sum (k is a constant, often around 60).
Documents that rank high in both searches score higher, and documents that rank high in only one search are still picked up.
Hybrid search in Azure AI Search also uses RRF to combine results.

### Japanese keyword search needs word segmentation

Japanese has no spaces between words, so keyword search needs a **Japanese analyzer (morphological analysis)**.
With the default analyzer, a whole sentence may be treated as one word, or unintended partial matches may happen.

- In Azure AI Search, set the `ja.microsoft` or `ja.lucene` analyzer on Japanese fields
  (the Microsoft version has more features but makes indexing 2–3 times slower; compare them on your own data to choose)
- If internal terms or product names are split incorrectly, consider fixing this with synonym maps or custom dictionaries

### Choosing an embedding model

| Aspect | What to check |
| --- | --- |
| Japanese performance | Is it a multilingual model? Measure it with Japanese evaluation data |
| Dimensions and cost | More dimensions tend to give higher accuracy, but increase index size and search cost |
| Input length | Does the length of one chunk fit within the input limit? |
| Ease of change | **Changing the embedding model requires re-embedding all documents.** Choose carefully at the start |

:::tip
Internal documents in Japanese contain many product names, internal terms, and abbreviations, so **adding keyword search helps a lot**.
With vector search alone, proper nouns are often missed.
:::

## Reranking

Reranking **reorders** the candidates retrieved broadly in the first search, using a more accurate model.

- A **cross-encoder reranker** evaluates the question and each document together, so it is highly accurate
- Managed options include Azure AI Search's **semantic ranker** (reorders the top candidates with a language model) and rerank APIs from various vendors
- The standard is a two-step setup: first search (fast, rough) → rerank (slow, accurate) → carefully select the top results
- After reranking, **limiting the number of documents passed to the LLM** raises precision, reduces hallucinations, and lowers cost

```mermaid
flowchart LR
    Q[Question] --> WIDE[First search: broad top_k]
    WIDE --> RANK[Score precisely with a reranker]
    RANK --> FEW[Narrow to a few and pass to the LLM]
```

## Query transformation (reducing misses)

The user's question as is may not work well for search. These are techniques for processing the query before searching.

| Technique | What it does |
| --- | --- |
| Query expansion | Adds synonyms and related words to raise recall |
| Multi-query | Expands the question into several paraphrases and combines the results |
| HyDE | Generates a hypothetical answer and searches with its embedding |
| Resolving conversation context | Makes references like "that" or "the previous case" concrete before searching |

Note: These increase LLM calls, so evaluate the **trade-off between better accuracy and cost/latency**.

## Agentic retrieval

For complex questions (for example, "What is the difference in maintenance terms between product A and product B?"), one search cannot collect all the needed documents.
In **agentic retrieval**, the LLM breaks the question down into subqueries, searches them in parallel, and combines and reranks the results before returning them.

```mermaid
flowchart LR
    Q[Complex question] --> PLAN[LLM plans<br/>the queries]
    PLAN --> S1[Subquery 1]
    PLAN --> S2[Subquery 2]
    PLAN --> S3[Subquery 3]
    S1 --> MERGE[Combine and rerank]
    S2 --> MERGE
    S3 --> MERGE
    MERGE --> CTX[Set of evidence]
```

- Azure AI Search offers this as a managed feature called **agentic retrieval** (a knowledge base feature, partly in preview),
  and it is also the foundation of Foundry IQ
- If you build it yourself, you give the agent search as a tool and let it repeat searches as many times as needed
- **Cost and latency increase by the LLM calls for query planning**, so it helps to route simple questions to normal search

## Metadata filters and permission filters

Search accuracy improves a lot when you combine "semantic similarity" with **filtering by metadata**.

- **Metadata filters:** Limit the target by department, period, or document type ([metadata](/ai-tech-notes/en/data-modeling/metadata/))
- **Permission filters (important):** Remove documents the user is not allowed to see from the search results.
  Reflect the permissions of the source system ([data sources](/ai-tech-notes/en/data-sources/)) in the index, and filter per user

```mermaid
flowchart LR
    Q[Question + user permissions] --> F[Filter by metadata / permissions]
    F --> S[Vector + keyword search]
    S --> RR[Reranking]
    RR --> TOP[Top N]
```

:::caution[A gap in permissions is a data leak]
If you add permission filters later, accidents happen. Build in a design that **applies permissions at the search stage** from the beginning.
:::

## Tuning tips

| Parameter | Effect |
| --- | --- |
| top_k (number retrieved in the first search) | Larger means recall ↑ and cost ↑ |
| Number after reranking | Smaller means precision ↑ and hallucinations ↓ |
| Metadata filters | Limit the target to raise accuracy |
| Score threshold | Cut off weakly related candidates |

- For cost, the best approach is a broad first search, then **narrow down after reranking before passing to the LLM** → [optimization](/ai-tech-notes/en/cost-roi/optimization/)
- Note that retrieved documents change for every query, so **prompt caching does not work well** for them ([context and caching](/ai-tech-notes/en/rag/context-and-caching/))
- For a comparison of ways to implement permission filters, see [Knowledge Q&A — implementing permission filters](/ai-tech-notes/en/use-cases/knowledge-qa/#implementing-the-permission-filter)

## Questions your tech lead will ask

> **Q. "Isn't vector search alone enough?"**
> A. You will miss proper nouns, model numbers, and abbreviations. The more your internal documents are in Japanese, the more adding keyword search helps.

> **Q. "Is a larger top_k safer?"**
> A. Recall goes up, but noise and cost increase, and without reranking precision goes down. The principle is to retrieve broadly and then narrow down.

> **Q. "Is a reranker required? I'm worried about cost."**
> A. It is a good investment for accuracy versus cost. Dedicated rerankers are cheaper than LLM generation, and better precision also reduces hallucinations. Measure the effect first.

> **Q. "Each user can see different documents. How do we guarantee that?"**
> A. Make permission filters mandatory at the search stage. Reflect the source system's permissions in the metadata, and filter by the user's permissions at query time.

> **Q. "We want to stop saying 'it feels better after we changed the search'."**
> A. Measure recall@k / precision@k with evaluation data and compare before and after the change ([evaluation](/ai-tech-notes/en/rag/evaluation/)).

## References

- [Relevance scoring in hybrid search using Reciprocal Rank Fusion (RRF)](https://learn.microsoft.com/azure/search/hybrid-search-ranking) — Microsoft Learn
- [Semantic ranking in Azure AI Search](https://learn.microsoft.com/azure/search/semantic-search-overview) — Microsoft Learn
- [Agentic retrieval in Azure AI Search](https://learn.microsoft.com/azure/search/agentic-retrieval-overview) — Microsoft Learn
- [Add language analyzers to string fields](https://learn.microsoft.com/azure/search/index-add-language-analyzers) — Microsoft Learn
- [Introducing Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval) — Anthropic
