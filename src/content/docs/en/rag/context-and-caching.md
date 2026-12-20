---
title: Context and caching
description: How to build the context for RAG, and what prompt caching changes. Order, economics, and differences between models.
sidebar:
  label: Context and caching
  order: 5
lastUpdated: 2026-11-27
---

The cost and behavior of RAG follow from the premise that "**LLMs have no memory (they are stateless)**".
All the information needed for an answer (system prompt, conversation history, retrieved documents, question) must be **put into the context and sent every time**.
For an explanation of this premise itself, see [LLM basics — LLMs have no memory](/ai-tech-notes/en/llm-basics/#llms-have-no-memory-they-are-stateless).
This page builds on that premise and covers **how to build the context, and how to lower cost with caching**.

## Statelessness drives RAG cost

Because LLMs are stateless, in a multi-turn conversation **the history and retrieved documents are sent again every turn → charged and computed again every turn**.
The longer the conversation, the higher the cost and latency per turn.

```mermaid
flowchart LR
    LONG[Conversation gets longer] --> RESEND[Everything is sent again every time]
    RESEND --> COST[More input tokens → higher cost]
    RESEND --> SLOW[More processing → higher latency]
```

Directions for countermeasures:

- **Summarize and compress** the history to reduce how much is sent again
- Limit the documents added by RAG to **only what you need** ([retrieval and reranking](/ai-tech-notes/en/rag/retrieval/))
- And use **prompt caching** (next section) to skip recomputing the fixed parts that are sent again

## The order for building the context

As a rule, a RAG prompt puts **things that rarely change at the start, and things that change often at the end**.
This makes caching work better, and it is also easier for the model to read in the order "premise → evidence → question".

```mermaid
flowchart TB
    A["① System prompt<br/>role, answer rules, how to show sources<br/>── caching works from here to ③"] --> B["② Fixed reference material and examples<br/>glossary, few-shot"]
    B --> C["③ Conversation history<br/>(summarized)"]
    C --> D["④ Documents retrieved this time<br/>with source information"]
    D --> E["⑤ This question"]
```

- **Pass retrieved documents with source information:** Adding the title, URL, update date, and heading path to the start of each document makes it easier to get answers with sources
- **Separate each document:** Marking document boundaries with XML tags (for example, `<document>`) makes it clear which document an answer is based on
- **Put long documents before the question:** When handling many documents, putting the documents first and the question last tends to improve answer quality
- If you use an API's citation feature (such as Claude's search result blocks), pass the data in the required format
  (→ [Knowledge Q&A — how to show sources](/ai-tech-notes/en/use-cases/knowledge-qa/#how-to-show-sources))

## What prompt caching changes

This is an important point that people often misunderstand.

:::caution[A cache is not "memory"]
Even with prompt caching, **the fact that the LLM is stateless does not change**.
You still send everything every time. The only change is that **the provider skips "recomputing" the same leading part**.
As a result, it becomes **cheaper and faster**, but the model does not remember the content.
:::

### How it works: prefix (leading-match) caching

Caching at most providers works by **prefix matching**.
The **unchanged part from the start of the prompt** is cached as already processed, and recomputation is skipped from the second time onward.

```mermaid
flowchart LR
    subgraph Prompt["Prompt (start → end)"]
        S[System prompt<br/>★stable] --> FIX[Fixed instructions / examples<br/>★stable] --> Q[Question, changing parts]
    end
    S -.cache.-> CACHE[(Processed<br/>prefix)]
    FIX -.cache.-> CACHE
    CACHE --> FAST[Skip recomputation from the second time]
```

The golden rule is **"stable content at the start, changing content at the end"**.
If you put values that change every time, such as a timestamp, UUID, or user name, at the start, **the cache for everything after that point becomes invalid**.

### Economics (general trends)

| Type | Cost | Notes |
| --- | --- | --- |
| Cache **read** | **About 1/10** of normal input (some of the latest models are 1/20 or less) | The more you reuse the same leading part, the more you save |
| Cache **write** | **About 1.25 times** normal input (short-term) / **about 2 times** (long TTL) | Pays for itself after a few reads |
| Expiration (TTL) | **Default is a few minutes (about 5 minutes)**, extendable to about **1 hour** | Match it to how often the cache is accessed |

**Break-even guideline:** With a 5-minute TTL, it pays for itself if the same leading part is used **2 times** (1.25 + 0.1 = 1.35 < 2).
A 1-hour TTL has a higher write cost, so aim for **3 or more** uses.

### A RAG-specific caution (the blind spot)

In RAG, the retrieved chunks **change with every query**, so as is they do not form a "stable prefix".
In other words, it is normal that **caching does not work well for retrieved documents**.

Caching mainly works for:

- The **system prompt** and **fixed instructions and few-shot examples** (the same leading part every time)
- **Continuing the same conversation** (the history up to the previous turn does not change, so it can be reused as a prefix)
- A **large leading document** shared by all queries (if you have one)

```mermaid
flowchart TB
    SYS["System + fixed instructions<br/>→ caching works"] --> OK[Cheaper and faster]
    RET["Retrieved chunks (change every time)<br/>→ basically not cacheable"] --> NG[Full processing every time]
```

## Behavior by AI model (concrete examples)

Caching and context behavior **differ by model**. Typical differences are as follows.

### 1. The "minimum number of tokens" for caching differs

If the prefix is shorter than a certain length, **caching silently does not happen** (no error is shown).
This minimum length differs by model.

| Model (Claude examples) | Minimum cacheable prefix |
| --- | --- |
| Latest generation, such as Opus 5.5 / Sonnet 5.5 / Haiku 5.5 / Fable 5.2 | 512 tokens |
| Opus 4.8 / Sonnet 4.6, etc. | 1,024 tokens |
| Opus 4.7 | 2,048 tokens |
| Opus 4.6 / Opus 4.5 / Haiku 4.5 | 4,096 tokens |

Note that newer generations do not always have smaller values (for example, Opus 4.6 is 4,096 and Opus 4.8 is 1,024).

→ A short system prompt alone may not reach the minimum length and may not be cached.

### 2. TTL (expiration) and pricing differ

- The default TTL is **a few minutes**, and an extension option gives about **1 hour** (varies by provider and model)
- The unit prices for cache writes and reads also differ by model (for example, cache reads for Claude Opus 5.5 cost about 1/20 of normal input)
- Caches are **isolated per workspace or account**. Even the same prompt is not shared if it is sent from different sources

### 3. The context window limit differs

How much history and how many documents you can include depends on the model (for example, it ranges from hundreds of thousands to **1 million tokens**).
Models with larger limits can resend longer histories, but **large does not mean you should put everything in**
([context window](/ai-tech-notes/en/llm-basics/context-window/)).

### 4. Server-side context management features

For long conversations, some providers offer features such as **automatic summarization (compaction)** and
**automatic removal of old tool results**.
These help with "stateless resending", but they do not change the fact that the foundation is stateless.

:::caution[Always check numbers and model names in the latest documentation]
The minimum token counts, TTLs, limits, and prices above **change with model updates**. This page shows the "framework" of the behavior.
When implementing, check your provider's latest documentation.
:::

## Always measure whether caching is working

If the **cache read tokens** in the response (for example, `cache_read`-type metrics)
**stay at 0**, caching is not working. Common causes:

- A timestamp, random value, or user-specific information is placed at the start
- The JSON key order changes every time (non-deterministic serialization)
- The tool definitions or model were changed partway through (the prefix breaks / caches are per model)
- Settings such as reasoning depth (effort) were changed in the middle of a conversation (changing settings may invalidate the cache)
- The prefix does not reach the minimum length (no error; it is just silently not cached)

## Questions your tech lead will ask

> **Q. "It's a continuation of the conversation, so we don't need to send the previous context, right?"**
> A. You do need to send it. The LLM is stateless and does not remember the previous turn. To make it look like a continuation, you must resend the history.

> **Q. "With a model that has a large context, can't we put in all documents every time and skip RAG?"**
> A. Not recommended. Cost and latency grow, and noise lowers accuracy (lost in the middle). Narrowing down with RAG is cheaper and more accurate.

> **Q. "We added prompt caching but it isn't cheaper. Why?"**
> A. Most likely the prefix changes every time. Check that there are no dynamic values at the start and that retrieved chunks are not at the start, then verify with the `cache_read` metric.

> **Q. "If we cache it, will the model remember the content?"**
> A. No. Caching skips recomputation (a cost and speed optimization); it is not memory.

Related: [Cost optimization (caching, switching models)](/ai-tech-notes/en/cost-roi/optimization/) /
[Context window](/ai-tech-notes/en/llm-basics/context-window/)

## References

- [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) — Claude Platform Docs
- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) — Claude Platform Docs
- [Search results](https://platform.claude.com/docs/en/build-with-claude/search-results) — Claude Platform Docs
- [Long context prompting tips](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/long-context-tips) — Claude Platform Docs
