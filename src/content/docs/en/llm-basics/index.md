---
title: LLM Basics
description: The basic principles of large language models (LLMs). Understand why they behave the way they do.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

To design and choose AI systems well, the shortest path is to first understand **how LLMs (large language models) work**.
This page explains "why they behave the way they do" in plain words, with diagrams.

## An LLM is a model that "predicts the next token"

An LLM is trained on a huge amount of text. It generates text by repeating one step:
**it looks at the input and picks, based on probability, the most likely next token (roughly, a piece of a word)**.

```mermaid
flowchart LR
    IN["Input: The capital of Japan is"] --> M[(LLM)]
    M --> P["Probability of the next token<br/>'Tokyo' 90% / 'Kyoto' 3% …"]
    P --> T1[Generate 1 token]
    T1 --> LOOP{Continue?}
    LOOP -->|Yes| M
    LOOP -->|Done| OUT[Output text]
```

The key point is that it generates **one token at a time, based on probability**.
Several important properties of LLMs follow from this.

## Important properties that follow

| Property | Why it happens | What it means for design |
| --- | --- | --- |
| **Output changes from run to run** | Tokens are picked by probability | Don't expect perfect reproducibility / evaluate over several runs |
| **Plausible but wrong answers (hallucinations)** | It picks what is "likely", not what is "correct" | Reduce them with [RAG](/ai-tech-notes/en/rag/), which gives the model evidence |
| **Knowledge has a freshness limit** | It only knows what was in its training data | Fill in recent information with [RAG](/ai-tech-notes/en/rag/) / [MCP](/ai-tech-notes/en/mcp/) |
| **Input and output have limits** | The number of tokens it can handle at once is limited | Keep the [context window](/ai-tech-notes/en/llm-basics/context-window/) in mind |

:::tip[Why we need RAG]
An LLM does not answer with "what it knows". It generates "a plausible continuation".
That is why RAG, which **gives internal documents to the model as evidence**, is the key to accurate answers
(→ [RAG basics](/ai-tech-notes/en/rag/)).
:::

## LLMs in 2026 "think before they answer"

Most major models today are **reasoning models**: they reason internally (thinking) before they write the answer.
The mechanism is still the same "next-token prediction". But by generating tokens for the thinking process before the final answer,
they get complex problems right much more often.

| Change | Impact on design |
| --- | --- |
| You can set how deeply the model reasons with a parameter (such as effort) | Let it think deeply only on hard tasks, and keep it shallow on easy tasks to save cost |
| Thinking tokens are also **billed as output tokens** | You pay for thinking even if it is not shown on screen. Include it in cost estimates |
| Some models do not let you turn reasoning off | To make it "cheap without reasoning", lower the reasoning depth instead |

→ For details, see [Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/).

## LLMs have no memory (they are stateless)

There is one more property that matters a lot for design: **an LLM remembers nothing from earlier exchanges**.
Each API call is independent. The model has no "memory" or "session".

So you must **put all the information needed for the answer into the context window and send it every time**
(the system prompt, the conversation history, RAG documents, and the current question).
A chat only looks like it remembers the conversation because **the app resends the past history every time**.

```mermaid
flowchart LR
    subgraph T1["Sent in turn 1"]
        A[System + Question 1]
    end
    subgraph T2["Sent in turn 2 (resent)"]
        B[System + Question 1 + Answer 1 + Question 2]
    end
    subgraph T3["Sent in turn 3 (resent again)"]
        C[System + Question 1 + Answer 1 + Question 2 + Answer 2 + Question 3]
    end
    T1 --> T2 --> T3
```

This leads to three consequences that matter in practice.

| Consequence | Why |
| --- | --- |
| **Fitting into the context window is important** | Since there is no memory, every piece of needed information has to go in here each time ([context window](/ai-tech-notes/en/llm-basics/context-window/)) |
| **Accuracy tends to drop as a thread gets longer** | History piles up and fills the window → information gets buried (lost in the middle) / near the limit, old content drops out |
| **Caching makes it cheaper** | It **skips part of the reprocessing** of the fixed part (the prefix) you send every time. You don't send less; the cost of recomputing goes down |

:::note[A cache is not "memory"]
Even with prompt caching, the LLM is still stateless. You still send everything every time.
The only difference is that **the provider skips recomputing the same prefix** (→ for details, see
[Context and caching](/ai-tech-notes/en/rag/context-and-caching/)).
:::

Some providers have started to offer features that "keep the conversation on the server for a short time so you only need to send the new message",
or that automatically summarize long conversations (compaction).
These are **ways to reduce how much you send and how much work you do**. They do not mean the model itself now has memory.

To keep accuracy in long conversations, **summarize and compress the history so it doesn't crowd the window**, and
**put in only the information you need**. For details, see
[Context window](/ai-tech-notes/en/llm-basics/context-window/).

## What this section covers

| Page | Content |
| --- | --- |
| [Tokens](/ai-tech-notes/en/llm-basics/tokens/) | The smallest unit of text. Closely tied to cost |
| [Context window](/ai-tech-notes/en/llm-basics/context-window/) | The limit on input and output handled at once |
| [AI model features and selection](/ai-tech-notes/en/llm-basics/models/) | Model tiers, feature differences, how to choose |
| [Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/) | Output limit, reasoning depth (effort), structured outputs, streaming |

## References

- [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview) — Claude Platform Docs
- [Adaptive thinking](https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking) — Claude Platform Docs
- [Context windows](https://platform.claude.com/docs/en/build-with-claude/context-windows) — Claude Platform Docs
