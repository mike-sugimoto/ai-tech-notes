---
title: Tokens
description: The smallest unit of text an LLM handles. It affects cost, speed, and limits.
sidebar:
  order: 2
lastUpdated: 2026-11-27
---

A **token** is the smallest unit an LLM uses when it processes text.
Cost, speed, and input/output limits are all decided by the number of tokens, so this is the first concept to understand.

## What is a token?

A token is often smaller than a "word". Text is split into words, parts of words, symbols, spaces, and so on.

```mermaid
flowchart LR
    A["Text:<br/>'東京タワーは高い' (Tokyo Tower is tall)"] --> B[Tokenizer]
    B --> C["Split like ['東京', 'タワー', 'は', '高い']<br/>(the actual split depends on the model)"]
    C --> D[Each token becomes a numeric ID → sent to the model]
```

- Rough guide: in English, **1 word ≈ 1–2 tokens**. Japanese tends to use more tokens per character
- **Code, symbols, and Japanese** are less token-efficient. Text that "looks" the same length can use more tokens

## Why it matters

```mermaid
flowchart TB
    TOK[Number of tokens] --> COST[Cost<br/>billed by input + output tokens]
    TOK --> SPEED[Speed<br/>more tokens = slower]
    TOK --> LIMIT[Limit<br/>uses up the context window]
```

| Aspect | Relationship |
| --- | --- |
| Cost | Input tokens × input price + output tokens × output price (output is usually several times more expensive) |
| Speed | More generated tokens means more latency |
| Limit | How much of the [context window](/ai-tech-notes/en/llm-basics/context-window/) is used |

## A concrete cost example (as of November 2026)

Prices are usually shown "per 1 million tokens (1M tokens)". Using Claude's current models as an example:

| Model (tier) | Input $/1M | Output $/1M |
| --- | --- | --- |
| Claude Fable 5.2 (top) | $8 | $40 |
| Claude Opus 5.5 (high performance) | $4 | $20 |
| Claude Sonnet 5.5 (standard) | $2 | $10 |
| Claude Haiku 5.5 (lightweight) | $0.10 | $0.50 |

Note: The Haiku 5.5 price is for prompts of 100,000 tokens or less. Check the Pricing page in the references for the latest prices.

**Example estimate:** You handle 1,000 questions a day with Sonnet 5.5. Each has 8,000 input tokens (including RAG documents) + 800 output tokens.

- Input: 8,000 × 1,000 × $2 / 1M = **$16 / day**
- Output: 800 × 1,000 × $10 / 1M = **$8 / day**

Because the input is large, you can see that **cutting the input (choosing documents carefully with RAG) and caching** have a big effect.

### Ways to lower the price per token

| Method | Typical effect | Good for |
| --- | --- | --- |
| Prompt caching | Input read from the cache costs about 1/10 of the normal price or less (about 1/20 for Opus 5.5 / Sonnet 5.5; writing to the cache costs extra) | Sending the same system prompt or template again and again |
| Batch processing | About 50% off for asynchronous processing | Work that doesn't need an instant answer, such as overnight bulk summarizing or classification |
| Adding a lightweight model | Price is 10× or more cheaper | Preprocessing such as classification, extraction, and query rewriting |

→ For details, see [Cost optimization techniques](/ai-tech-notes/en/cost-roi/optimization/).

## Practical tips

- **Measure token counts; don't guess** — they vary a lot by language and code, so measure with typical inputs.
  Claude has an API to count tokens before sending (Token counting). It is free to use
- **Thinking tokens are also billed as output** — include the hidden thinking part in your estimates
- **Measure again when you change models** — the tokenizer can change between model generations
- The less input, the better the cost and speed → keep the amount small with [Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/)
- For cost estimates, see the [Cost estimation template](/ai-tech-notes/en/cost-roi/)

:::note[Be careful with estimates from English-focused tokenizers]
If you estimate Japanese token counts with another company's (English-focused) tokenizer, you will often get a number that is **lower** than the real one.
The safest way is to measure with the token counting method of the model you actually use.
:::

:::caution[The same text can have a different token count in a different model generation]
For example, in Claude, the new tokenizer used from Opus 4.7 onward produces **about 1.0–1.35×** as many tokens for the same text
as older generations (Opus 4.6 / Sonnet 4.6 / Haiku 4.5, etc.).
Even if the price per token is lower, the higher token count can cancel out the savings. Measure again with real data when you migrate.
:::

## References

- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) — Claude Platform Docs
- [Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) — Claude Platform Docs
- [Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) — Claude Platform Docs
- [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview) — Claude Platform Docs
