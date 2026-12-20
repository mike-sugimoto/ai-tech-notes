---
title: Context window
description: The maximum number of tokens an LLM can handle at once. It directly affects design and accuracy.
sidebar:
  order: 3
lastUpdated: 2026-11-27
---

The **context window** is **the maximum number of tokens an LLM can handle in a single request**.
The system prompt, the conversation history, documents added by RAG, and even the output all share this "window".

## What is inside the window

```mermaid
flowchart TB
    subgraph WIN["Context window (token limit)"]
        SYS[System prompt<br/>role and constraints] --> HIST[Conversation history]
        HIST --> CTX[Documents added by RAG]
        CTX --> Q[User's question]
        Q --> OUT[Model output]
    end
```

The **total** of the input (system + history + documents + question) and the output must fit within the limit.
Remember to leave room for the output. For models that reason (thinking), **thinking tokens also count on the output side**.

## Typical sizes in 2026

| Item | Typical size (Claude's current models) | Notes |
| --- | --- | --- |
| Context window | **1 million tokens (1M)** | For Japanese, roughly hundreds of thousands to 1 million characters. About several paperback books |
| Max output | **128,000 tokens (128K)** | Receive long outputs with streaming |

A few years ago, tens of thousands of tokens were common, so the "it doesn't fit" problem has become much smaller.
But **what you can put in and what you should put in are different things** (see the next sections).

## What happens when you exceed or approach the limit

| Situation | What happens | Countermeasure |
| --- | --- | --- |
| Exceeding the limit | An error, or old history drops out | Summarize and compress, reduce the input |
| Putting in too much | Higher cost, more latency, lower accuracy | Only include the documents you need |
| The middle of a long text | Information in the middle tends to be ignored (lost in the middle) | Put important information at the start or end, reduce the number of items |
| As the input gets longer | Performance slowly drops as length grows (context rot) | Don't include loosely related information |

```mermaid
flowchart LR
    BIG[Put in a lot] --> COST[Higher cost]
    BIG --> SLOW[Slower]
    BIG --> LOST[Important information gets buried]
    LOST --> BAD[Lower accuracy]
```

## A "big window" is not a cure-all

Some models today have very large context windows, but
**putting in more does not make answers more accurate**. In fact, more noise tends to lower accuracy.

Research has also reported that information in the middle of a long input is used less (lost in the middle),
and that performance drops as the input gets longer, even for simple tasks (context rot).
Because of this, there is now a strong focus on **designing "what to put into the limited window, and in what order"**
(context engineering).

- Put in **only what you need** (pick relevant documents with RAG → [Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/))
- For long conversations, **summarize and compress** the history
- Don't fill the window with large, static knowledge. Move it to [RAG](/ai-tech-notes/en/rag/)

## Ways to manage long conversations and agents

When an agent calls tools again and again, the tool results pile up and fill the window quickly.
There are three main ways to manage this.

| Method | How it works | Good for |
| --- | --- | --- |
| Summarizing (compaction) | When the history passes a certain size, replace old exchanges with a summary. Claude has a feature (beta) that does this automatically on the API side | Long conversations and long agent runs |
| Removing old results (context editing) | Remove tool results you no longer need from the window | Agents that search or read files many times |
| External memory | Write important facts to a file or database, and read them back only when needed | Work that spans several sessions |

## Put everything in, or narrow it down with RAG?

| Situation | Recommendation |
| --- | --- |
| One or a few documents, and the whole thing must be read (e.g., contract review) | Put the full text in (with caching) |
| Many documents, and each question needs a different part (e.g., internal Q&A) | Narrow it down with [RAG](/ai-tech-notes/en/rag/) |
| Asking many questions about the same large material | Full text + prompt caching is also a strong option. Estimate the cost and decide |

:::tip
"A big context window" does not mean "it's fine to put everything in".
**The amount you put in is a trade-off with cost and accuracy** (→ [Cost optimization](/ai-tech-notes/en/cost-roi/optimization/)).
:::

## References

- [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) — Claude Platform Docs
- [Compaction](https://platform.claude.com/docs/en/build-with-claude/compaction) — Claude Platform Docs
- [Context editing](https://platform.claude.com/docs/en/build-with-claude/context-editing) — Claude Platform Docs
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) — Anthropic
- [Lost in the Middle: How Language Models Use Long Contexts](https://arxiv.org/abs/2307.03172) — Liu et al., 2023
- [Context Rot: How Increasing Input Tokens Impacts LLM Performance](https://research.trychroma.com/context-rot) — Chroma Research
