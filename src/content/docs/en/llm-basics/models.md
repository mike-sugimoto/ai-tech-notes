---
title: AI model features and selection
description: There is not just one model. Choose based on the trade-offs between capability, cost, and speed.
sidebar:
  order: 4
lastUpdated: 2026-11-27
---

There is not just one LLM. Providers offer several models, with **trade-offs between capability, cost, and speed**.
Choosing the right model for the job (and using different models for different jobs) is how you get both quality and low cost.

## Model "tiers"

Names differ by provider, but most offer tiers like these.

```mermaid
flowchart LR
    LOW["Lightweight<br/>fast and cheap"] --- MID["Standard<br/>balanced"] --- HI["High performance<br/>reasoning"] --- TOP["Top<br/>autonomous work"]
```

| Tier | Intelligence | Cost | Speed | Main uses |
| --- | --- | --- | --- | --- |
| Lightweight | Low–medium | Low | Fast | Classification, summarization, FAQ, first-pass processing |
| Standard | Medium–high | Medium | Medium | General answers (often the main choice) |
| High performance | High | High | Slower | Complex reasoning, important reviews/drafts |
| Top | Highest | Highest | Slow | The hardest reasoning, long-running autonomous agent work |

### Example as of November 2026 (Claude)

| Tier | Model | Input / output ($/1M tokens) | Context | Positioning |
| --- | --- | --- | --- | --- |
| Top | Claude Fable 5.2 | $8 / $40 | 1M | The most capable. For long-running autonomous work |
| High performance | Claude Opus 5.5 | $4 / $20 | 1M | Advanced reasoning, coding, agents |
| Standard | Claude Sonnet 5.5 | $2 / $10 | 1M | The main choice for daily work and RAG answers |
| Lightweight | Claude Haiku 5.5 | $0.10 / $0.50 | 1M | Classification, extraction, preprocessing, high-volume work |

Other providers (OpenAI's GPT, Google's Gemini, etc.) also offer several tiers with different prices and performance.
**Which models are available** through your company's suppliers (Azure / AWS / Google Cloud, etc.) is also a selection criterion.
For example, Claude is available not only through Anthropic's API but also through Amazon Bedrock, Google Cloud's Vertex AI, and Microsoft Foundry.

## Check feature differences too

Besides intelligence and cost, **what a model can do** also differs by model.

| Feature | Description |
| --- | --- |
| Multimodal | Whether it accepts images and other inputs besides text |
| Reasoning (thinking) | Whether it supports a mode that thinks carefully (→ [Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/)) |
| Tool use | How stable function calling and [MCP](/ai-tech-notes/en/mcp/) integration are |
| Structured outputs | Whether it can produce output that follows a schema such as JSON |
| Context length | The limit of the [context window](/ai-tech-notes/en/llm-basics/context-window/) |
| Adjustable reasoning depth | Whether you can adjust the amount of reasoning with the same model, e.g., with effort |
| Cloud and region | Whether it is available on the cloud your company uses, and whether you can choose the region where data is processed |

## Selection flow

```mermaid
flowchart TB
    START[Organize the requirements] --> AV["Available from your company's suppliers?"]
    AV --> MOD[Meets the needed features?<br/>images, tools, long text]
    MOD --> EV[Measure the quality of<br/>higher-tier models with an evaluation set]
    EV --> DOWN[Check if a lower-tier model<br/>or lower effort<br/>keeps the quality]
    DOWN --> PICK[Adopt the cheapest setup<br/>that meets the quality bar]
    AV -. Not available .-> X[Remove from candidates]
    MOD -. Does not meet .-> X
```

The key is the order: **first check "the quality you can reach" with a higher-tier model, then step down from there**.
If you start with a cheap model, you can't tell whether poor quality comes from the model's limits or from problems with the prompt or retrieval.

Selection criteria:

- **Accuracy needs** — high performance only for the hard parts, lightweight for routine work
- **Latency** — if perceived speed matters, use lightweight models or precompute
- **Cost** — the higher the volume, the bigger the benefit of adding a lightweight model
- **Context length / modality** — whether it has the features you need

:::tip[Before combining several models]
Routing between a lightweight model and a high-performance model (a cascade) works well, but it makes implementation and operations more complex.
In the latest generation, **just lowering the reasoning depth (effort) of a high-performance model often matches the top settings of the previous generation**.
So compare it first with a setup that "adjusts effort on a single model" before you decide.
A single model also has the advantage that it is easier to share the prompt cache.
:::

For more detailed decisions, see [System selection (cost view)](/ai-tech-notes/en/cost-roi/system-selection/).
For how to implement using different models, see [Switching models](/ai-tech-notes/en/cost-roi/optimization/).

:::caution[Models change fast]
Model lineups, performance, and prices are updated often.
**Always check the latest documentation of your provider** for specific model names and limits.
This page gives you "a framework for choosing".
:::

## References

- [Models overview](https://platform.claude.com/docs/en/about-claude/models/overview) — Claude Platform Docs
- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) — Claude Platform Docs
- [Effort](https://platform.claude.com/docs/en/build-with-claude/effort) — Claude Platform Docs
