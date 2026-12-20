---
title: Measuring ROI
description: Quantifying the benefits, total cost including labor, how usage rates change profit and loss, and criteria for moving from PoC to production.
sidebar:
  order: 4
lastUpdated: 2026-11-27
---

The ROI of knowledge AI depends **less on the API bill and more on "how much it is used and how much time it saves"**.
This page shows how to compare benefits and costs in the same unit (money).

## The basic ROI formula

```mermaid
flowchart LR
    EFF[Benefit<br/>hours saved × labor rate<br/>+ effect of better quality] --> ROI{"ROI = (benefit − total cost) ÷ total cost"}
    COST[Total cost<br/>API + platform + licenses<br/>+ labor for build and operations] --> ROI
```

### Quantifying the benefits

| Type of benefit | Example calculation | How to measure |
| --- | --- | --- |
| **Less time spent researching and writing** | Number of uses × share that helped × time saved per use × labor rate | Measure work time before and after rollout, sample surveys |
| **Fewer inquiries** | Inquiries avoided × handling time per inquiry × labor rate | Trend in ticket counts at the help desk |
| **Less rework and fewer mistakes** | Cases avoided × cost to fix one case | Number of review comments, number of incidents and rework cases |
| **Shorter waiting time** | Days saved waiting for approval or review | Time items stay waiting in the workflow |

For quality and business metrics by use case, see [Use case overview — What to measure the effect with](/ai-tech-notes/en/use-cases/#how-to-measure-the-effect-example-kpis).

### What to include in the total cost

| Category | Items | How easy to miss |
| --- | --- | --- |
| Usage-based | LLM API fees, web search, embeddings | Low (shows up on the bill) |
| Fixed | Search platform / vector DB, licenses (per seat) | Low |
| Build | Implementing ingestion, permissions, and evaluation (person-months) | Medium |
| **Operations** | Maintaining the evaluation set, monitoring sync jobs, managing the tag vocabulary, handling wrong answers | **High** |
| User side | Training and usage rules, time spent checking sources | High |

## Sample estimate: internal knowledge Q&A

Using the same conditions as the [sample estimate in the cost structure page](/ai-tech-notes/en/cost-roi/) (200 users, Claude Sonnet 5.5, with cache), we turn the benefit into money.
Assumptions: each use saves **5 minutes** of research time, **50%** of answers are helpful, the labor rate is **¥5,000/hour**, and $1 = ¥150.

| Item | Each person uses it 5 times a day | Each person uses it only once a day |
| --- | --- | --- |
| Monthly uses | 20,000 | 4,000 |
| Time saved | 20,000 × 50% × 5 min ≒ 833 hours | 4,000 × 50% × 5 min ≒ 167 hours |
| **Benefit (monthly)** | **About ¥4.17 million** | **About ¥830,000** |
| API fees | About ¥40,000 (about $265) | About ¥10,000 |
| Search platform | ¥100,000 | ¥100,000 |
| Operations staff (0.5 person-month) | ¥500,000 | ¥500,000 |
| Build cost spread per month (¥3 million ÷ 12 months) | ¥250,000 | ¥250,000 |
| **Total cost (monthly)** | **About ¥890,000** | **About ¥860,000** |
| **ROI** | **About +370%** | **About −3% (a loss)** |

What this example shows:

- **API fees are less than 5% of the total cost** — Most of the cost is labor for operations and build. Optimizing token prices alone does not move ROI much
- **The usage rate decides ROI** — Fixed costs stay almost the same, so if people don't use it, you lose money. Getting users to adopt it is the biggest challenge
- **The "share that helped" also matters** — Better answer quality increases the benefit with the same number of uses. Improving quality directly improves ROI

:::caution[Saved time does not turn directly into cash]
Hours saved × hourly rate is an **upper-bound estimate**. If the saved time is not used for other work, the real benefit is smaller.
When you use it for management decisions, back it up with **numbers that actually changed**, such as "less overtime", "fewer new hires needed", or "more cases processed".
:::

## How to measure the benefits

| Method | What it is | Caution |
| --- | --- | --- |
| **Take a baseline before rollout** | Record work time and inquiry counts for the target work before rollout | If you start measuring after rollout, you have nothing to compare with |
| **Usage logs** | Number of uses, number of users, retention rate (share of people who used it again the next month) | Many uses does not always mean it is helping |
| **Per-answer ratings** | 👍/👎, answers to "Did this answer solve your problem?" | A low response rate causes bias |
| **Comparison groups** | Compare metrics of departments that adopted early with those that have not | Watch for differences between departments |
| **Sample surveys** | Regularly ask users "How many minutes did this answer save you?" | Self-reports tend to be too high. Adjust them down |

## Criteria for moving from PoC to production

Before the PoC, decide **the conditions for going to production** as numbers. If you decide later, you tend to keep extending the PoC based on impressions
(→ [Anti-patterns — Stuck at PoC](/ai-tech-notes/en/anti-patterns/#organizational-and-operational-anti-patterns)).

```mermaid
flowchart LR
    POC[PoC<br/>1 department, a few weeks] --> G1{Does it meet<br/>the quality bar?}
    G1 -->|No| FIX[Improve retrieval and data]
    FIX --> POC
    G1 -->|Yes| G2{Has usage<br/>taken hold?}
    G2 -->|No| UX[Review how it is used and accessed<br/>or stop]
    G2 -->|Yes| G3{Is the cost per completed<br/>task acceptable?}
    G3 -->|No| OPT[Optimize]
    OPT --> G3
    G3 -->|Yes| PROD["Go to production /<br/>roll out to other departments"]
```

| Criterion | Example threshold |
| --- | --- |
| Quality | Accuracy on the evaluation set ○% or higher, source accuracy ○% or higher ([Evaluation](/ai-tech-notes/en/rag/evaluation/)) |
| Adoption | ○% of target users use it at least once a week, next-month retention ○% or higher |
| Benefit | Work time for the target work reduced by ○% (compared with the baseline) |
| Cost | Cost per completed task ○ yen or less, monthly cost within budget |
| Risk | Zero cases of answers containing information the user is not allowed to see |

:::tip[Also decide the criteria for stopping]
If "the quality is there but nobody uses it", the problem is not the technology but how it fits into the work.
Write the exit conditions into the PoC plan too, so that if it has not taken hold by the deadline you can decide to **stop or change the target work**.
:::

## Cautions when scaling up

- **In a company-wide rollout, usage-based costs grow in proportion to the number of users** — Re-estimate using measured values from the department rollout (monthly cost per person)
- **Fixed costs can be shared across departments** — Sharing the search platform, evaluation setup, and operations staff raises ROI from the second department on
- **If the share of heavy users grows, compare again with per-seat pricing** — If the usage-based monthly cost per person exceeds the per-seat price, reconsider the delivery model
  ([System selection — Delivery model](/ai-tech-notes/en/cost-roi/system-selection/#3-delivery-model-per-seat-or-pay-as-you-go-build-vs-buy))

## References

- [Optimizing for cost and intelligence](https://platform.claude.com/docs/en/about-claude/models/optimizing-for-cost-and-intelligence) — Claude Platform Docs
- [Usage and Cost Analytics API](https://platform.claude.com/docs/en/manage-claude/usage-cost-analytics-api) — Claude Platform Docs
