---
title: Use case overview
description: Typical use cases for knowledge AI, with the hard parts, the metrics, and how to choose.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

This page organizes the typical use cases of a knowledge AI system.
Each use case needs a different level of accuracy, latency it can accept, cost, and impact when it fails,
so the right architecture is also different.

## Three typical use cases

| Use case | Overview | What matters | Main hard parts | Details |
| --- | --- | --- | --- | --- |
| Knowledge Q&A | Q&A based on internal documents | Accurate sources, fewer hallucinations, permissions | Missed search results, old versions mixed in | [Q&A](/ai-tech-notes/en/use-cases/knowledge-qa/) |
| Draft generation | Drafts of specs, meeting minutes, proposals, etc. | Full context, format, tone | Consistency in long text, tracking the evidence | [Drafts](/ai-tech-notes/en/use-cases/draft-generation/) |
| Review assistance | Reviewing documents and code by viewpoint | Written-down criteria, consistency | Balancing too many comments (noise) and missed issues | [Review](/ai-tech-notes/en/use-cases/review-assist/) |

The three are not separate. They match the steps of one workflow: **look it up with Q&A → write it with drafts → check it with review**.
Once you build the shared foundation (search, permissions, logs), adding another use case costs much less.

```mermaid
flowchart TB
    subgraph UC["Workflow"]
        direction LR
        QA[Knowledge Q&A<br/>look up] --> DR[Draft generation<br/>write] --> RV[Review assistance<br/>check]
    end
    subgraph Base["Shared foundation — build once, reuse"]
        direction LR
        S[Search / RAG] ~~~ P[Permissions] ~~~ L[Logs / evaluation]
    end
    UC --- Base
```

## How to choose a use case

| Viewpoint | Question | Effect on design |
| --- | --- | --- |
| Reading or generating? | Is the answer inside existing documents? | Q&A depends on **search accuracy**; generation depends on **context size and structuring ability** |
| Is there one correct answer? | Can you define "the right answer"? | Q&A needs sources; for drafts and review, **giving criteria** is the key |
| Impact of failure | Can errors go outside the company, or does a person always check? | The bigger the impact, the more you should require human checks (human-in-the-loop) |
| Frequency and cost | How many times a day is it used? | The higher the frequency, the bigger the effect of token optimization and caching |
| Where the data is | Is everything inside M365? | If yes, M365 Copilot is the first candidate; if much is outside, build your own |

## How to measure the effect (example KPIs)

If you do not decide "what improvement means success" before you start, the PoC evaluation becomes just impressions.

| Use case | Quality metrics | Business metrics |
| --- | --- | --- |
| Knowledge Q&A | Accuracy, correct sources, saying "I don't know" at the right time | Fewer inquiries, self-service resolution rate, research time |
| Draft generation | Amount of edits (adoption rate, edit distance), number of factual errors | Less writing time, template compliance rate |
| Review assistance | Precision of comments (share of comments adopted), miss rate | Time waiting for review, number of rework cases |

:::tip[Start small, in this order]
The standard approach is to start with **knowledge Q&A**. Building the shared foundation of search, permissions, and evaluation
becomes the base for draft generation and review assistance.
:::

## First check whether an off-the-shelf product is enough

As of 2026, **Microsoft 365 Copilot** (Word, Teams, etc.) and the standard features of AI assistants
already cover much of general internal Q&A and draft writing.
Building your own is worth it in cases like these:

- You want to follow your own **templates, criteria, and workflows**
- You want to search **across** knowledge outside M365 (Confluence / JIRA / GitHub / file servers)
- You want your own system to **keep evaluating and improving** answer quality

The recommended architecture for each use case is in
[Recommended architecture](/ai-tech-notes/en/use-cases/reference-architectures/).
For a concrete example mapped to Microsoft 365 product features, see
[Reference architecture — M365 Copilot × Claude](/ai-tech-notes/en/use-cases/m365-copilot-claude-reference/).

## References

- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic
- [Microsoft 365 Copilot connectors overview](https://learn.microsoft.com/microsoftsearch/connectors-overview) — Microsoft Learn
