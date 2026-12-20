---
title: Cost optimization techniques
description: Practical ways to lower costs while keeping accuracy. Starting with measures that do not reduce quality (caching, smaller input, batch), then measures with trade-offs (effort, switching models).
sidebar:
  label: Cost optimization
  order: 3
lastUpdated: 2026-11-27
---

This page collects practical techniques for lowering costs without losing accuracy.
There are two principles.

1. **Start with measures that do not reduce quality** — Caching, smaller input, and batching make things cheaper without affecting quality
2. **Compare "per completed task", not "per request"** — If a cheap model fails and you retry, it ends up costing more

## Order of measures

```mermaid
flowchart TB
    subgraph FREE["① Measures that do not reduce quality"]
        direction LR
        F1[Prompt<br/>caching] --> F2[Smaller input<br/>context, tool definitions] --> F3[Smaller output] --> F4[Batch API]
    end
    subgraph TRADE["② Measures with trade-offs (while evaluating)"]
        direction LR
        T1[Lower effort] --> T2[Switch<br/>models] --> T3[Combine<br/>multiple models]
    end
    FREE --> TRADE
```

| Measure | Effect | Impact on quality | Related |
| --- | --- | --- | --- |
| Prompt caching | The fixed part of the input costs 1/10 to 1/40 of the normal price | None | Below on this page / [Context and caching](/ai-tech-notes/en/rag/context-and-caching/) |
| Narrow the context | Fewer input tokens | Drops if you narrow too much | [Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/) |
| Trim tool definitions and MCP responses | Less definition and result data sent every time | None to better | [Token consumption problems and fixes](/ai-tech-notes/en/mcp/token-cost/) |
| Specify the output length | Fewer of the expensive output tokens | None if it fits the use | Below on this page |
| Batch API | 50% off all tokens | None (longer wait) | Below on this page |
| Result (semantic) cache | Avoid recomputing for the same or similar questions | Depends on the threshold | Below on this page |
| Incremental sync and reusing embeddings | Lower ingestion cost | None | [Data sources](/ai-tech-notes/en/data-sources/) |
| Lower effort | Fewer reasoning tokens | Depends on the use | Below on this page |
| Switch models | Lower unit price | Depends on the use | Below on this page |

## Optimization flow

```mermaid
flowchart LR
    MEASURE["Measure: what is expensive?"] --> TARGET[Find the dominant cost]
    TARGET --> APPLY[Apply one measure]
    APPLY --> EVAL[Re-evaluate accuracy]
    EVAL --> MEASURE
```

Start with the **dominant cost** (leave optimizing small items for later).
Apply measures **one at a time**, and check the score with [evaluation](/ai-tech-notes/en/rag/evaluation/) each time.
If you change several things at once, you cannot tell which one helped and which one lowered quality.

:::tip[Look at the "tail" of hard tasks]
For average questions, all setups give similar results, but what decides the bill is **a small number of hard tasks**.
In one Anthropic measurement, 2 out of 20 research tasks made up 43% of the cost.
When you compare setups, also check with a sample made only of hard questions.
:::

---

## ① Measures that do not reduce quality

### Prompt caching

In many cases, this is **the measure with the biggest effect**.
In Anthropic's measurements, caching changed the cost of a research agent by 4.8 to 7.2 times,
and the cost of a small routing agent by 83–86%.

How it works (prefix matching, putting stable content first) and points specific to RAG are covered in detail in
[Context and caching](/ai-tech-notes/en/rag/context-and-caching/). Here we list only what you need for cost decisions.

| Decision | Guideline |
| --- | --- |
| When it pays off | With a 5-minute TTL (writes cost 1.25x), you gain after **1** read. With a 1-hour TTL (writes cost 2x), you gain after **2** reads |
| Choosing the TTL | If the gap between requests is often over 5 minutes (such as conversations where people think while using it), consider the 1-hour TTL. If the gap is over 1 hour, caching does not help |
| How to tell it is working | Over a day, a median of **84%** of the input for agent processing is read from the cache. If it is **below 80%**, look for what is breaking the cache |

:::caution[Trimming the conversation history does not work well with caching]
"Context editing", which removes old tool results, and history summarization rewrite the middle of the conversation, so the cache after that point becomes invalid.
Think of these as features **for freeing up the context window**, not for saving money. Don't run them often; trim in larger batches instead.
:::

### Reduce the input

| Target | How |
| --- | --- |
| Retrieved documents | Retrieve broadly in the first pass, then pass **only the top few** after reranking ([Retrieval](/ai-tech-notes/en/rag/retrieval/)) |
| Conversation history | Summarize long conversations to reduce what is resent |
| Tool definitions | Enable only the tools you use. If there are many, use tool search to load only the ones needed ([MCP token costs](/ai-tech-notes/en/mcp/token-cost/)) |
| Tool results | Return only the needed fields from the server and limit the number of items |
| Prompt text | Review long-winded instructions and duplicate warnings written for older models |

### Reduce the output

Output tokens cost **about 5 times** as much as input tokens ([sample estimate](/ai-tech-notes/en/cost-roi/)).

- **Specify the answer's format and length concretely in the prompt** (for example: "Conclusion in 3 lines, reasons as bullet points, up to 5"). Showing one example output helps keep answers consistent
- For classification and extraction, use **structured output** (JSON schema) to return only the needed fields
- `max_tokens` (output limit) is not a length target but a **hard cut-off**. If you set it low to make answers shorter, answers get cut off mid-way and you need to retry ([Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/))

### Batch API (50% off for work that can wait)

For work where no user is waiting for the result, sending it to the **Batch API** gives **50% off** all tokens.
This stacks with the caching discount. Results usually come back within 1 hour, at most 24 hours.

Work in knowledge AI that suits batch:

| Work | Examples |
| --- | --- |
| Preprocessing at ingestion | Summarizing documents, tagging, generating contextual chunks ([Chunking strategy](/ai-tech-notes/en/rag/chunking/)) |
| Evaluation | Running the whole evaluation set, scoring answers ([Evaluation](/ai-tech-notes/en/rag/evaluation/)) |
| Scheduled jobs | Nightly bulk reviews, creating weekly reports |

Not suitable: interactive Q&A, and agent work that calls tools many times as it goes (because a batch request must finish in a single call).

### Result (semantic) cache

This approach caches **the final answer itself** for the same or similar questions and returns it. It does not call the LLM, so cost and latency are almost zero.

- **Exact-match cache:** Answers instantly when the question text is identical (powerful for FAQ-like uses)
- **Semantic cache:** Reuses a cached answer if the question's embedding is close (handles rephrasing)

```mermaid
flowchart TD
    Q[Question] --> EMB[Embed]
    EMB --> SIM{Similar question<br/>in cache?}
    SIM -->|"Yes (above threshold)"| HIT[Return cached answer]
    SIM -->|No| GEN[Normal RAG + generation]
    GEN --> STORE[Cache the answer]
```

Cautions:

- **Separate the cache by permission** — If users with different access rights get the same cached answer, information they should not see can leak ([Permission filters](/ai-tech-notes/en/use-cases/knowledge-qa/#implementing-the-permission-filter))
- Don't use it for data where freshness matters, or **use a short TTL** ([Freshness](/ai-tech-notes/en/mcp/rag-vs-mcp/))
- Invalidate the cache when the source document is updated ([Version management](/ai-tech-notes/en/data-modeling/versioning/))
- A loose threshold returns "close but wrong" answers, so tune it together with accuracy evaluation

### Reusing embeddings

Embeddings of the same text always give the same result, so the basic rule is to **store and reuse them instead of recomputing**.
Store a hash of each document and re-embed only the chunks that changed → [Incremental sync](/ai-tech-notes/en/data-sources/).

---

## ② Measures with trade-offs

From here on, the measures can affect quality, so **always compare before and after with the evaluation set** before adopting them.

### Lower effort (reasoning depth)

Without changing the model, adjust **how many tokens it spends on reasoning** ([Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/)).
Note that the default differs by model (for example, Claude Opus 5.5 and Haiku 5.5 default to `medium`, and Sonnet 5.5 to `high`).

In an Anthropic measurement (a coding benchmark, Opus 5.5), results changed with effort as follows.

| effort | Solve rate | Cost per task |
| --- | --- | --- |
| low | 87.4% | $0.11 |
| medium (default) | 92.8% | $0.21 |
| high | 95.3% | $0.29 |
| xhigh | 96.7% | $0.74 |

- Light tasks such as classification, summarization, and FAQ often work fine with `low`
- If the quality difference is small but the cost goes up, choose the lower setting
- **Retrying only the failures with higher effort** also works well. In the measurement above, running with `low` and retrying only the failures with `high` gave the same solve rate as running everything with `high`, at about 40% lower cost. This assumes you have **a way to detect failures**, such as tests or validation rules

### Switch models

"Using the top model for every task" is overkill in many cases. Choose models based on the step and the difficulty.

#### By step (inside the pipeline)

Even inside one request, different steps need different levels of intelligence.

```mermaid
flowchart LR
    Q[Question] --> CLS["Intent classification/preprocessing<br/>lightweight model"]
    CLS --> RET[Retrieval]
    RET --> RR[Reranking<br/>dedicated reranker]
    RR --> GEN[Final answer generation<br/>standard to high-end model]
```

| Step | Recommended | Reason |
| --- | --- | --- |
| Intent classification, routing decisions | Lightweight model | Short input and output, run in large volume, so it dominates cost |
| Summarization, extraction, tagging | Lightweight to standard model (with batch) | Routine work where quality is good enough |
| Reranking | Dedicated reranker | Good accuracy for the cost |
| Final answer, draft generation | Standard to high-end model | Quality directly affects the outcome |

#### Difficulty-based routing

Process with a lightweight model first, and send to a high-end model **only when the task is hard or the model is not confident**.

```mermaid
flowchart TD
    Q[Question] --> TIER{Judge difficulty}
    TIER -->|"Simple/routine"| SMALL[Answer with lightweight model]
    TIER -->|"Complex/important"| BIG[Answer with high-end model]
    SMALL --> CONF{Low confidence?}
    CONF -->|Yes| BIG
    CONF -->|No| ANS[Answer]
    BIG --> ANS
```

:::caution[Before combining models, compare with "one model + effort tuning"]
- **Using a higher-tier model at low effort can cost almost the same as a lower-tier model.** In an Anthropic measurement,
  Opus 5.5 at `low` gave the same quality as Sonnet 5.5 at its default setting, and the cost per completed task was only about 7% higher
- **Prompt caching does not carry over when you switch models** (caches are per model). Routing between models reduces the effect of caching
- Make sure the cost and delay of the routing decision itself do not exceed what you save (keep the decision lightweight)
- Multi-model setups make implementation and operations more complex. Adopt one **only if it beats the whole "quality vs. cost curve" of a single model**
:::

---

## Settings that raise costs instead

Some settings deliberately accept a surcharge for performance or requirements. If you use them, include them in your estimate (for multipliers, see [Cost structure](/ai-tech-notes/en/cost-roi/)).

| Setting | Surcharge | When to use |
| --- | --- | --- |
| Fast mode | 2x | Conversations where perceived speed directly affects sales or work |
| Specifying the data processing region | 1.1x | Rules require limiting where data is processed |
| 1-hour cache | 2x for writes | Conversations with long gaps where you want the cache to last |
| effort `xhigh` / `max` | More reasoning tokens | Hard problems where accuracy matters more than cost |

---

## Summary

```mermaid
---
config:
  layout: cose-bilkent
---
mindmap
  root((Cost optimization))
    No quality loss
      Prompt caching
      Narrow the input
      Specify output length
      Batch API
      Reuse results and embeddings
    With trade-offs
      Lower effort
      Retry only failures
      Use different models by task
    Principles
      Compare per completed task
      Change one thing at a time and evaluate
```

:::tip
The three measures **caching + smaller input and output + batching** often cut most of the cost without changing quality.
Change the model or effort only after that, and always check quality with the evaluation set as you go.
:::

## References

- [Optimizing for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence) — Claude Platform Docs
- [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) — Claude Platform Docs
- [Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) — Claude Platform Docs
- [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) — Claude Platform Docs
- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) — Claude Platform Docs
