---
title: RAG evaluation
description: Measure search accuracy and answer quality separately, and run the improvement cycle. Metrics, datasets, and operation.
sidebar:
  order: 4
lastUpdated: 2026-11-27
---

If you **evaluate "search" and "generation" separately**, it becomes easier to find what to improve in RAG.
Improvements without evaluation tend to be guesswork, and you cannot get past "it feels a bit better".

## Why evaluate them separately

When an answer is bad, the cause is either **search (the evidence was not retrieved)** or **generation (the evidence was there but not used well)**.
If you measure them separately, you can see at a glance what to fix.

```mermaid
flowchart LR
    Q[Set of evaluation questions] --> R[Search evaluation]
    R --> G[Generation evaluation]
    R -.recall/precision.-> Report
    G -.accuracy/source match.-> Report[Evaluation report]
```

## Search metrics

| Metric | Meaning |
| --- | --- |
| recall@k | Share of cases where the correct document is in the top k (fewer misses) |
| precision@k | Share of related documents in the top k (less noise) |
| MRR | At which position the correct answer appears (higher is better) |
| nDCG | Overall search quality that takes rank into account |

Focus on **recall@k** first. If search does not retrieve the correct answer, no amount of effort later can produce a good answer.

## Generation metrics

| Metric | What it checks |
| --- | --- |
| Faithfulness (groundedness) | Is the answer based on the given evidence (no hallucination)? |
| Answer relevance | Does it actually answer the question? |
| Source match | Are the cited sources consistent with the content of the answer? |
| Hallucination rate | Does it say things that are not in the evidence? |
| Appropriate refusal | For questions with no evidence, does it say "I don't know" (instead of making things up)? |
| Completeness | Does it leave out important information that the correct answer contains? |

## How to build an evaluation dataset

Even a small one is fine. Prepare a set of **typical questions + the expected correct sources/answers**.

```mermaid
flowchart TB
    REAL[Real inquiry logs] --> PICK[Pick typical questions]
    PICK --> LABEL[Add expected sources / answers]
    LABEL --> SET[Evaluation dataset]
    SET --> RUN[Run after every change]
```

- Start with a small set of about **20–50 questions** (far better than nothing)
- Choosing typical examples from real inquiry logs keeps it realistic
- Include hard questions and edge cases too (such as questions with no available information)
- Include **permission tests** too (ask as a user without access, and check that the document does not come up)
- Put the evaluation set itself under version control, and keep adding failure cases found in production

## Cautions for LLM-as-a-judge

Scoring answer quality by hand does not scale. **Having an LLM score it (LLM-as-a-judge)** is realistic, but there are cautions.

- **Write down the scoring criteria** (vague "good/bad" leads to inconsistent scores)
- Watch for the judge model's biases (it tends to rate long answers higher, etc.)
- Spot-check important judgments by hand to calibrate
- Known biases include position bias, verbosity bias, and self-preference
  (for details, see [Review assistance — cautions when letting an LLM evaluate](/ai-tech-notes/en/use-cases/review-assist/#cautions-when-an-llm-evaluates))

## Evaluation tools

You do not need to implement the metric calculations yourself. Typical tools are:

| Tool | Characteristics | Main metrics |
| --- | --- | --- |
| Ragas (OSS) | The standard library for RAG evaluation. Scores with an LLM | faithfulness, context precision / recall, answer relevancy |
| Evaluation features of Microsoft Foundry | Provides evaluators for RAG on Azure. Scores on a 1–5 scale | Groundedness, Relevance, Retrieval, Response Completeness |
| Your own scripts | Measure criteria specific to your company (such as matching source URLs) | Custom metrics that fit your work |

- For RAG apps, Foundry recommends the combination of **Retrieval + Groundedness + Relevance (+ content safety)**
- Tools may use similar metric names with different definitions, so **check the definition to see what is being measured** before adopting them
  (for example, faithfulness measures "whether the answer contradicts the given context", not whether the context itself is correct)

## Operation: preventing regressions

Evaluation is not a one-time thing. It works when you **run it after every change**.

- When you change chunks, search, prompts, or models, compare scores on the evaluation set
- Do not adopt changes that lower the score (regression detection)
- Use both **offline evaluation** (checking with a dataset in advance) and **online evaluation** (production feedback and accuracy rate)

```mermaid
flowchart LR
    CHANGE[Change] --> EVAL[Measure with the evaluation set]
    EVAL --> CMP{Score improved?}
    CMP -->|Yes| SHIP[Adopt]
    CMP -->|No| REVISE[Revise]
    REVISE --> CHANGE
```

## Questions your tech lead will ask

> **Q. "We don't have time to build evaluation data."**
> A. Even 20 questions are worth starting with. Without it, improvement becomes guesswork, and you end up losing more time.

> **Q. "Which should we fix first, search or generation?"**
> A. Search first (recall@k). If the correct answer is not retrieved, changing the generation side will not fix it.

> **Q. "Can we trust LLM scoring?"**
> A. If you write down the criteria and spot-check by hand, it is good enough in practice. But assume the judge model has biases.

> **Q. "I'm worried that cost optimization will lower accuracy."**
> A. That is exactly why you need evaluation. Compare scores before and after caching or switching models ([optimization](/ai-tech-notes/en/cost-roi/optimization/)).

> **Q. "How do we know it works in production?"**
> A. In addition to offline evaluation, also track online metrics such as answer-correctness feedback and resolution rate in production.

## References

- [Ragas documentation](https://docs.ragas.io/) — Ragas
- [RAG evaluators](https://learn.microsoft.com/azure/foundry/concepts/evaluation-evaluators/rag-evaluators) — Microsoft Learn
- [Built-in evaluators](https://learn.microsoft.com/azure/foundry/concepts/built-in-evaluators) — Microsoft Learn
- [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) — Zheng et al., NeurIPS 2023
