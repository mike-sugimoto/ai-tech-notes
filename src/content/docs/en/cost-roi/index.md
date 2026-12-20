---
title: Understanding the cost structure
description: Where the costs of a knowledge AI system come from. A sample estimate at November 2026 prices, factors that raise the price, and how to measure costs.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

Before talking about ROI, first understand **where the costs come from**.
Token-based billing easily turns into "it got expensive before we noticed", so estimate costs at the design stage and keep measuring them in production.

## Cost breakdown

```mermaid
flowchart TB
    COST[Total cost] --> RUN[Running costs<br/>pay-as-you-go]
    COST --> FIX[Fixed costs and labor]
    RUN --> LLM[LLM tokens<br/>input + output]
    RUN --> TOOL[Tool use<br/>definition tokens, web search]
    RUN --> EMB[Embedding generation<br/>at ingestion]
    RUN --> INFRA["Search platform /<br/>vector DB"]
    FIX --> LIC[Licenses<br/>per-seat, e.g. Copilot]
    FIX --> BUILD[Build<br/>ingestion, permissions, evaluation]
    FIX --> OPS[Operations staff<br/>evaluation, sync, vocabulary]
```

The cost people most often miss is **labor**. It is common for operations work, such as maintaining the evaluation set,
monitoring sync jobs, and managing the tag vocabulary, to cost more than the API bill (→ [Measuring ROI](/ai-tech-notes/en/cost-roi/roi/)).

## Cost factors with the biggest impact

| Factor | Impact | Related |
| --- | --- | --- |
| Input token volume | Grows with the size of the context you send. Conversations resend the history every turn | [Retrieval](/ai-tech-notes/en/rag/retrieval/) / [Context and caching](/ai-tech-notes/en/rag/context-and-caching/) |
| Output token volume | The unit price is usually **5 times** the input price. Reasoning (thinking) tokens are also billed as output | [Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/) |
| How well caching works | When it works, the fixed part of the input costs 1/10 to 1/40 of the normal price | [Optimization](/ai-tech-notes/en/cost-roi/optimization/) |
| Tool definitions and MCP responses | Definitions are sent with every request, and results pile up in the history | [MCP token costs](/ai-tech-notes/en/mcp/token-cost/) |
| Model choice | For the same task, unit prices differ by tens of times between tiers | [System selection](/ai-tech-notes/en/cost-roi/system-selection/) |
| Call frequency | The more frequent the use case, the more the unit price difference matters | [Optimization](/ai-tech-notes/en/cost-roi/optimization/) |

## Basic price units (as of November 2026, Claude as an example)

The unit is **US dollars per million tokens (MTok)**. For the list of models and their positioning, see
[AI model features and selection](/ai-tech-notes/en/llm-basics/models/).

| Model | Input | Output | Cache write (5 min / 1 hour) | Cache read |
| --- | --- | --- | --- | --- |
| Claude Fable 5.2 | $8 | $40 | $10 / $16 | $0.20 (1/40 of input) |
| Claude Opus 5.5 | $4 | $20 | $5 / $8 | $0.20 (1/20 of input) |
| Claude Sonnet 5.5 | $2 | $10 | $2.50 / $4 | $0.10 (1/20 of input) |
| Claude Haiku 5.5 * | $0.10 | $0.50 | $0.125 / $0.20 | $0.01 (1/10 of input) |

\* For Haiku 5.5, only requests with a prompt over 100,000 tokens cost 5 times more (input $0.50 / output $2.50).
Other current models use the same unit price across the whole 1-million-token context.

:::note[The same text gives different token counts on different models]
Claude 4.7 and later models use a new tokenizer, which turns the same text into **about 30% more tokens**.
Don't reuse the numbers you measured on older models. Count tokens again on the model you are moving to
(you can use the [token counting API](https://platform.claude.com/docs/en/build-with-claude/token-counting)).
:::

## Factors that raise or lower the price

The following multipliers **stack by multiplication** on top of the values in the price table.

| Category | Multiplier | Conditions and notes |
| --- | --- | --- |
| **Batch API** | **0.5x** (input, output, and cache all included) | Asynchronous processing. Results usually come back within 1 hour, at most 24 hours |
| **Prompt cache reads** | 0.025x to 0.1x (depends on the model) | Only for the fixed part that matches from the start. Writes cost 1.25x (5 min) / 2x (1 hour) |
| **Specifying the data processing region** (`inference_geo: "us"`) | 1.1x | Claude 4.6 and later. The default global routing uses standard prices |
| **Regional endpoints on Bedrock / Vertex AI** | 1.1x (compared with global endpoints) | Prices are set separately by the cloud provider |
| **Fast mode** | 2x (Opus 5.5 is $8 / $40) | Output speed up to 2.5 times faster. Cannot be combined with batch |
| **Long prompts on Haiku 5.5** | 5x | Only for requests over 100,000 tokens |

In addition, **tool use** adds the following costs.

- If you pass even one tool, a system prompt for tool use (about 300 tokens) and the definitions of all tools are added to the input every time
- Web search costs **$10 per 1,000 searches** plus the tokens of the search results. Web fetch costs only the tokens of the fetched content

## Cost estimation template

Before putting a new system or feature into production, estimate the monthly cost at least at this level of detail.

| Item | Formula |
| --- | --- |
| Monthly requests | Number of users × uses per person × working days |
| Input tokens (not cacheable) | The changing parts: retrieved documents + question + conversation history |
| Input tokens (cacheable) | System prompt + tool definitions + fixed instructions and examples |
| Output tokens | Answer length + reasoning (thinking) |
| LLM cost per month | Each token count × monthly requests × each unit price |
| Tools and search | Number of web searches × unit price, query charges of the search platform |
| Embedding and ingestion | All documents the first time + monthly increments (updated documents only) |
| Infrastructure | Monthly cost of the search platform, vector DB, and storage |
| **Total (monthly)** | Sum of the above + a buffer (20–30% for peaks and retries) |

### Sample estimate: internal knowledge Q&A (Claude Sonnet 5.5)

Assumptions: 200 users × 5 times a day × 20 days = **20,000 requests per month**.
Each request has 4,000 input tokens (1,500 fixed, 2,500 for retrieved documents and the question) and 800 output tokens.

| Item | Without cache | With cache |
| --- | --- | --- |
| Fixed part 1,500 tok × 20,000 = 30M tok | $2 × 30 = **$60** | $0.10 × 30 = **$3** (+ a few dollars for writes) |
| Changing part 2,500 tok × 20,000 = 50M tok | $2 × 50 = **$100** | **$100** (cannot be cached) |
| Output 800 tok × 20,000 = 16M tok | $10 × 16 = **$160** | **$160** |
| **Monthly total** | **About $320** | **About $265** |

What this example shows:

- **Output dominates** — Output is only 1/5 of the input volume, but its unit price is 5 times higher, so it costs about as much as all the input. Instructions that keep answers from being longer than needed work well
- **Caching does not work for RAG's retrieved documents** — because they change every time. To reduce them, retrieve fewer documents or use smaller chunks ([Retrieval and reranking](/ai-tech-notes/en/rag/retrieval/))
- **The difference between model tiers is large** — Without cache, Opus 5.5 costs about $640 and Haiku 5.5 about $16. Use evaluation to find the cheapest setup that meets your quality bar ([System selection](/ai-tech-notes/en/cost-roi/system-selection/))
- **The API bill is only part of the total cost** — Against an API bill of a few hundred dollars a month, the labor of operations staff is often an order of magnitude larger ([Measuring ROI](/ai-tech-notes/en/cost-roi/roi/))

Tips for more accurate estimates:

- Don't guess the real token counts. **Measure them with representative requests** (they change a lot with Japanese text, tables, and code)
- **Include the output tokens for reasoning (thinking)**. They change a lot with the effort setting ([Generation controls](/ai-tech-notes/en/llm-basics/generation-controls/))
- Also check the number of concurrent requests **at peak times** and the rate limits (they affect availability, not just cost)
- Agent-style processing makes **multiple calls** for one question. Count per "task", not per "request"

## How to measure costs

In production, manage costs with **measured values**, not estimates.

| Level | What to use | What you learn |
| --- | --- | --- |
| Per request | `usage` in the API response (`input_tokens` / `output_tokens` / `cache_read_input_tokens` / `cache_creation_input_tokens`) | Token breakdown per request, how well caching works |
| Per use case | Your own logs tagged with use case name, user, and task ID, then aggregated | Cost per completed task, patterns in expensive questions |
| Per organization | Usage and Cost Analytics API, the usage screen in the Console | Billed amounts by model, API key, and workspace |
| Through a cloud | AWS Cost Explorer, Azure Cost Management, etc. | Billed amounts for use through Bedrock, Foundry, etc. |

Operational tips:

- **Use separate API keys or workspaces for each use case** — so organization-level reports can split costs by purpose
- **Watch the cache read ratio** — If the share of `cache_read_input_tokens` in the input drops suddenly, the start of the prompt has probably changed and the cache is no longer working
- **Set budget alerts** — Notify based on how much of the monthly budget has been used, so you catch runaway usage (such as an agent stuck in an infinite loop) early
- If you align trace attributes with the OpenTelemetry GenAI semantic conventions, you can keep aggregating even if you change vendors

:::tip
The most effective levers are usually **reducing input tokens and caching**, followed by **output length**.
First make these three measurable, then move on to reviewing the model and the setup → [Cost optimization techniques](/ai-tech-notes/en/cost-roi/optimization/).
:::

## References

- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) — Claude Platform Docs
- [Token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting) — Claude Platform Docs
- [Usage and Cost Analytics API](https://platform.claude.com/docs/en/manage-claude/usage-cost-analytics-api) — Claude Platform Docs
- [Batch processing](https://platform.claude.com/docs/en/build-with-claude/batch-processing) — Claude Platform Docs
