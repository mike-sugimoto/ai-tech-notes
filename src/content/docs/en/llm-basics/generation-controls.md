---
title: Generation controls
description: Basic parameters that adjust behavior, such as output length, reasoning depth, output format, and streaming, and how they changed as of 2026.
sidebar:
  order: 5
lastUpdated: 2026-11-27
---

You can adjust how an LLM behaves with a few basic parameters.
If you understand them, it becomes easier to balance quality, cost, and perceived speed.

## Main control parameters

```mermaid
flowchart LR
    REQ[Request] --> SYS[System prompt<br/>role and constraints]
    REQ --> MAX[Max output tokens<br/>output limit]
    REQ --> THINK[Reasoning depth<br/>effort]
    REQ --> FMT[Output format<br/>structured outputs]
    REQ --> STREAM[Streaming<br/>incremental display]
```

### 1. System prompt

Instructions that fix the model's **role, tone, and constraints** up front.
Rules like "always show the source" or "say you don't know when you don't know" are the core of answer quality for knowledge Q&A.
Keeping the content stable also makes [prompt caching](/ai-tech-notes/en/cost-roi/optimization/) work better.

### 2. Max output tokens (output limit)

The **upper limit on output** generated in one response. If it is too small, the answer gets cut off. If it is too large, runaway output costs more and takes longer.
Keep it small for short tasks like classification, and give enough room for long text generation.

- The limit is not "a target the model sees". It is **a hard cutoff**. If you want a certain length, say so in the prompt
- For models that reason, **thinking tokens also count toward this limit**. If it is too low, the response can be cut off before the answer even starts
- Always check why the response stopped (whether it stopped at `max_tokens`), and don't use cut-off output as-is

### 3. Randomness (temperature, etc.) — a big change in 2026

It used to be standard to adjust output variation with `temperature` or `top_p`.
But **as reasoning models spread, these parameters are becoming unavailable**.

- In newer Claude models (Opus 4.7 and later, etc.), `temperature` / `top_p` / `top_k` have been removed, and setting them causes an error
- In the 2026-10-21 API version, setting them causes an error **for all models**
- Other providers also often fix the sampling settings for reasoning models

Instead, control variation in these ways.

| What you want | How to do it as of 2026 |
| --- | --- |
| Stable results for classification and extraction | Fix the choices and format with **structured outputs** (JSON schema) |
| Consistent wording for standard answers | Show examples (few-shot) and the format in the prompt |
| A wide variety of ideas | **Ask for variety in the prompt**, e.g., "Give 5 ideas from different angles" |
| Check reproducibility | Run the same input several times and evaluate the variation |

:::note
Even with "deterministic" settings, there was never **a guarantee that the output would be exactly the same** ([LLMs are probabilistic](/ai-tech-notes/en/llm-basics/)).
If your existing code still sets `temperature`, consider removing it, because it can cause errors when you migrate models.
:::

### 4. Reasoning depth (effort / adaptive thinking)

Recent models do **reasoning (thinking)** internally before they answer.
In Claude as of 2026, the model decides how much to reason based on how hard the problem is (adaptive thinking),
and developers set the overall "level of effort" with the **effort** parameter.

| effort | Good for |
| --- | --- |
| low | Chat, classification, high-volume processing, subtasks. Fast and cheap |
| medium | General answers. When you want to keep quality but lower cost |
| high | The baseline for work that needs intelligent judgment |
| xhigh | Most coding and agent work |
| max | Very hard problems where accuracy matters more than cost |

```mermaid
flowchart LR
    EASY[Classification / summarization] --> SHALLOW[effort: low<br/>fast and cheap]
    HARD[Complex reasoning / reviews] --> DEEP[effort: high or above<br/>high quality, high cost]
```

- **The default differs by model**, so set it explicitly (e.g., the default for Claude Opus 5.5 is medium)
- Some models **don't let you turn reasoning off**. To make it cheaper, lower the effort
- Even if the thinking content is not shown, **thinking tokens are billed**
- Decide the effort for each use (route) while measuring quality with real data

→ For choosing by cost, see [Switching models](/ai-tech-notes/en/cost-roi/optimization/).

### 5. Output format (structured outputs)

A feature where you give a JSON schema and get **output that always follows that format**.
For output that a program processes next (extraction, classification, [review findings](/ai-tech-notes/en/use-cases/review-assist/)),
this is more reliable than asking "answer in JSON" in the prompt.

- The technique that was common before, "setting the start of the answer (prefill)", no longer works with newer models
- Note that some features have restrictions with each other; for example, it cannot be used together with the Citations feature

### 6. Streaming

A way to **return generated tokens one after another**. It makes responses feel faster and helps avoid timeouts for long outputs.
It is especially useful for long-text uses such as chat UIs and draft generation.
When you set a large max output or use deep reasoning, **streaming is practically required** to avoid HTTP timeouts.

## Summary

| Parameter | Effect | Main reason to adjust |
| --- | --- | --- |
| System prompt | Fixes role and constraints | Quality and consistency |
| Max output tokens | Output limit | Prevent cut-offs / cost |
| Reasoning depth (effort) | Quality ⇔ cost | Match the difficulty |
| Structured outputs | Fixes the format | Stable downstream processing |
| Streaming | Incremental display | Perceived speed, long outputs |

:::tip
When in doubt, start with this: "**Fix constraints in the system prompt, match effort to the difficulty, fix the format with structured outputs, and use streaming for long text.**"
Check your provider's documentation for how to set each one.
:::

## References

- [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) — Claude Platform Docs
- [Adaptive thinking](https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking) — Claude Platform Docs
- [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) — Claude Platform Docs
- [Streaming messages](https://platform.claude.com/docs/en/build-with-claude/streaming) — Claude Platform Docs
- [API versioning](https://platform.claude.com/docs/en/api/versioning) — Claude Platform Docs
