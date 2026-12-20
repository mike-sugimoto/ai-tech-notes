---
title: System selection (cost perspective)
description: Criteria for choosing the model, procurement route, delivery model, and search platform with ROI in mind.
sidebar:
  label: System selection
  order: 2
lastUpdated: 2026-11-27
---

Choosing **a setup that fits the use case**, instead of "using the most powerful option for every task", is what maximizes ROI.
This page covers four choices that affect cost: the model, the procurement route, the delivery model, and the search platform.

## Decision axes

```mermaid
flowchart TD
    UC[Use case requirements] --> ACC{Required accuracy}
    ACC -->|High| HI[High-end model + rerank]
    ACC -->|Medium| MIX[Standard model + RAG]
    UC --> FREQ{Frequency}
    FREQ -->|High| OPT["Cache / combine with lightweight model"]
    UC --> WAIT{Does the user wait?}
    WAIT -->|No| BATCH[Half price with Batch API]
    UC --> LAT{Latency requirement}
    LAT -->|Strict| SMALL["Lightweight model / precomputation"]
```

## 1. Model: compare "per completed task", not unit price

Model tiers, features, and the selection flow are covered in [AI model features and selection](/ai-tech-notes/en/llm-basics/models/).
From a cost point of view, it helps to know how much the same task costs on each model.

**Cost per 1,000 requests** (4,000 input / 800 output tokens, no cache, as of November 2026):

| Model | Input | Output | Total | vs. Haiku |
| --- | --- | --- | --- | --- |
| Claude Fable 5.2 | $32 | $32 | **$64** | 80x |
| Claude Opus 5.5 | $16 | $16 | **$32** | 40x |
| Claude Sonnet 5.5 | $8 | $8 | **$16** | 20x |
| Claude Haiku 5.5 | $0.40 | $0.40 | **$0.80** | 1x |

However, this table assumes **each model answers correctly on the first try**. In practice, the ranking can change for these reasons.

- If a cheap model fails and needs **a retry or manual fixes by a person**, that adds cost
- A higher-tier model may finish with **fewer round trips and shorter reasoning**, and with lower effort it can cost almost the same as a lower-tier model
  ([Lower effort](/ai-tech-notes/en/cost-roi/optimization/))
- The amount of reasoning (thinking) tokens varies a lot by model and effort, and it is billed at the output price

Anthropic's guidance recommends **starting from Opus 5.5 at its default settings** for most agent work,
and **trying Haiku 5.5 first** for high-volume work whose results can be verified (classification, extraction, and so on).
In both cases, check quality with the evaluation set first, then try whether you can step down.

| Aspect | Lightweight model | Standard model | High-end model |
| --- | --- | --- | --- |
| Main uses | Classification, first-pass processing, tagging, FAQ | General answers | Complex reasoning, important reviews |
| Cost | Low | Medium | High |
| Latency | Fast | Medium | Slower |
| When to choose | High volume, routine, results can be verified | Default candidate for chat | Only for hard parts, or across the board at low effort |

## 2. Procurement route: the same model is billed differently

Even for the same Claude model, the price and who bills you change depending on where you use it.
Decide together with your company's contracts, data location requirements, and existing cloud discounts.

| Route | Price | Billing | Notes |
| --- | --- | --- | --- |
| Claude API (direct contract) | Standard price | Billed by Anthropic | New features are available earliest |
| Claude Platform on AWS | Standard price | Through AWS Marketplace | Operated by Anthropic. Can be combined into your AWS bill |
| Microsoft Foundry | Standard price | Through Azure Marketplace | Can be combined into your Azure bill and existing contracts |
| Amazon Bedrock / Google Cloud Vertex AI | **Set by the cloud provider** | Billed by each cloud | Regional endpoints cost 1.1x compared with global ones |

- Limiting where data is processed may add a surcharge (Claude API's `inference_geo: "us"` is 1.1x)
- Choosing a route that uses up your cloud commitment discount (a prepaid spending agreement) can lower the effective unit price
- Feature availability differs by route (for example, when some new features or the Batch API become available). Check first that the features you need are available

## 3. Delivery model: per-seat or pay-as-you-go (build vs buy)

| Model | Pricing | Good for | Cautions |
| --- | --- | --- | --- |
| **Ready-made AI assistant** (M365 Copilot, Claude Team / Enterprise plans, etc.) | **Per-seat** fee per user (fixed) | Everyday work for all employees. Usage frequency varies by person | You pay for seats of people who don't use it. Limited control over the answer logic |
| **Managed search platform + your own agent** | **Pay-as-you-go** for the API and the search platform | Answers, drafts, and reviews specialized for a business task | Also estimate the search platform's charges (token charges for reranking and query planning) |
| **Fully custom build** (OSS vector DB, etc.) | Infrastructure + API usage + **operations labor** | Special requirements, or large scale where you want a lower unit price | Heavy operational load for permissions, sync, and monitoring |

Key points for the decision:

- Compare **the monthly API cost per person** with **the per-seat price**. Work with many heavy users tends to favor per-seat pricing; specific work in a limited set of departments tends to favor pay-as-you-go
- Combining both is also common (a ready-made assistant for daily work, your own system for specialized tasks). For the big picture, see
  [Recommended architecture — Build or buy](/ai-tech-notes/en/use-cases/reference-architectures/#作るか使うかbuild-vs-buy) and
  [Reference architecture — M365 Copilot × Claude](/ai-tech-notes/en/use-cases/m365-copilot-claude-reference/)
- The operations effort of a custom setup is often overlooked. Compare including labor in [Measuring ROI](/ai-tech-notes/en/cost-roi/roi/)

:::note
Per-seat prices, included features, and usage limits differ by contract and change often. When comparing, check the latest contract terms.
:::

## 4. What to check when choosing a search platform or vector DB

| Aspect | What to check |
| --- | --- |
| Deployment type | Managed / self-hosted (balance between operational load and cost) |
| Scale | Can it handle the expected number of vectors and dimensions? The number of dimensions directly affects storage cost |
| Hybrid search | Can it combine vector and keyword search? ([Retrieval](/ai-tech-notes/en/rag/retrieval/)) |
| Metadata filters and permissions | Can it filter by department, time period, and access rights? ([Metadata](/ai-tech-notes/en/data-modeling/metadata/)) |
| Fit with existing systems | Is extending an existing DB enough? (You can avoid the cost of adding something new) |
| Cost structure | Storage / queries / index updates / token charges for agentic retrieval |
| Changing the embedding model | Changing it requires re-embedding all documents. Consider that cost and time ([Choosing an embedding model](/ai-tech-notes/en/rag/retrieval/#choosing-an-embedding-model)) |

:::tip
First check **whether your existing data platform (such as a vector extension for your RDB) can meet the requirements**.
This can let you avoid the cost of introducing and operating a new component.
:::

## References

- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) — Claude Platform Docs
- [Optimizing for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence) — Claude Platform Docs
- [Data residency](https://platform.claude.com/docs/en/manage-claude/data-residency) — Claude Platform Docs
