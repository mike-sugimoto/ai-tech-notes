---
title: Draft generation
description: Generate drafts of specs, meeting minutes, proposals, and more, following templates and evidence.
sidebar:
  order: 3
lastUpdated: 2026-11-27
---

This use case **generates document drafts** based on existing knowledge and templates.
Unlike Q&A, it puts in more context and needs **the ability to get the format, structure, and tone right**.
The goal is not a "finished product" but **a high-quality draft that a person can edit and finish**.

## Requirements

- Follow internal templates, terminology, and tone
- Keep the evidence used in footnotes or comments (so facts and guesses can be told apart)
- Because it generates long text, designing context size and cost is important
- A person holds final responsibility (assume a review and approval step)

## Typical flow (outline → section generation)

If you generate a long document in one go, quality drops toward the end and it is harder to fix.
It is more stable to **first create an outline, have a person check it, and then generate section by section**.

```mermaid
flowchart TB
    REQ[Request<br/>purpose, readers, template] --> RET[Search related documents]
    RET --> OUT[Generate outline]
    OUT --> HUM{Person checks structure}
    HUM -->|Revise| OUT
    HUM -->|OK| SEC[Generate section by section<br/>keep evidence in footnotes]
    SEC --> CHK[Consistency check<br/>terms, numbers, duplicates]
    CHK --> DRAFT[Draft + list of evidence]
```

This shape is **prompt chaining**: splitting the work into fixed steps and passing the result from one step to the next.
The benefit is that you can add programmatic checks between steps (for example, whether the heading structure matches the template).

## Managing templates

A template is both a "layout model" and **instructions for the AI**.

| What to manage | Contents | Example location |
| --- | --- | --- |
| Structure template | Heading structure, required sections, purpose of each section | Markdown (headings + a comment explaining each section) |
| Style guide | Writing style (polite form, etc.), terminology table, banned expressions | One shared guide document |
| Good examples (few-shot) | Excerpts from good past documents | Version-controlled in the same place as the templates |

- Managing templates as **Markdown + YAML frontmatter** makes them easy to handle for both AI and people → [YAML tag design](/ai-tech-notes/en/data-modeling/yaml-tags/)
- Templates and style guides are sent with the same content every time, so **prompt caching** works very well → [Context and caching](/ai-tech-notes/en/rag/context-and-caching/)
- Put the templates themselves under version control (Git, etc.) and record **which version was used to generate** each draft

## Tips for long-text generation

- **Give each section only the context it needs:** Do not pass all related documents every time; search again for the evidence that fits the section's purpose
- **Pass a summary of the previous sections:** Passing a summary instead of the full text keeps consistency while saving tokens
- **Copy numbers and proper nouns from the evidence:** Do not let the model generate them; show in a footnote that they are quoted from the source document
- **Mark guesses:** Have the model clearly label statements without evidence as "needs checking", so they are not missed in review

## The "write → evaluate → fix" loop for better quality

When you have clear evaluation criteria (template compliance, consistent terms, evidence present),
it works well to have an **evaluator** check the draft in a separate call from the generator, and then rewrite based on the comments (evaluator-optimizer).
But cost grows with the number of iterations, so **limit the loop to 1–2 rounds** and leave the rest to human review.
→ The evaluation viewpoints can be shared with [Review assistance](/ai-tech-notes/en/use-cases/review-assist/).

## Key points

- Being **template-driven** keeps the format stable
- Generating by section keeps you within the context limit and lowers cost → [Optimization](/ai-tech-notes/en/cost-roi/optimization/)
- Keep the sources and pass them on to the later [review](/ai-tech-notes/en/use-cases/review-assist/) step
- Measure the effect not only by "writing time" but also by **amount of edits (adoption rate)**

## References

- [Building effective agents (Prompt chaining / Evaluator-optimizer)](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic
- [Prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) — Claude Platform Docs
