---
title: Agent development overview
description: How spec-driven development, loop engineering, and harness design fit together, and the basic way of thinking when you hand work to an AI agent.
sidebar:
  label: Overview
  order: 1
lastUpdated: 2026-11-28
---

In 2026, the center of AI-assisted development is moving away from a back-and-forth style of "give one instruction, look at the result, give another instruction".
The new style is to **hand over a spec, define conditions that can be checked, and let the agent run on its own**.
This chapter organizes that way of working, which you can also use when you build or improve a knowledge AI system.

## Three ideas

| Idea | In one sentence | What you decide | Details |
| --- | --- | --- | --- |
| Spec-driven development (SDD) | Write down **what to build** first | Requirements, acceptance criteria, design, tasks | [Spec-driven development](/ai-tech-notes/en/agents/spec-driven/) |
| Loop engineering | Build a mechanism that **keeps going until done** | Goal, signal for judging, stop conditions | [Loop engineering](/ai-tech-notes/en/agents/loop-engineering/) |
| Harness design | Build the **mechanisms around** the agent | Tools, context management, permissions, memory | [Harness design](/ai-tech-notes/en/agents/harness/) |

These three are not separate buzzwords. They are parts of one flow.
The **acceptance criteria in the spec** become the **stop conditions of the loop**, and the **harness** supports both.

Two harness parts are used especially often, so they have their own pages.

| Part | In one sentence | Details |
| --- | --- | --- |
| Skills | **Instruction guides** that are loaded only when needed | [Skills](/ai-tech-notes/en/agents/skills/) |
| Subagents | **Workers** that do a job in a separate context and **return only the result** | [Subagents](/ai-tech-notes/en/agents/subagents/) |

```mermaid
flowchart LR
    subgraph Spec["Spec-driven development"]
        direction TB
        R[Requirements and<br/>acceptance criteria] --> P[Design and<br/>task breakdown]
    end
    subgraph Loop["Loop engineering"]
        direction TB
        I[Implement] --> C{Verify<br/>conditions met?}
        C -->|No| I
    end
    P --> I
    C -->|Yes| D[Done]
    H[Harness<br/>tools, permissions, memory, context management] -.supports.- Loop
```

## What is a harness?

A harness is the whole software system that runs around the model.
It includes the **loop, tools, context management, and guardrails** that make the agent work.
Claude Code and Claude Managed Agents are typical examples of harnesses provided by Anthropic.

In an April 2026 article, Anthropic described three patterns for harness design.

| Pattern | What it means | Examples |
| --- | --- | --- |
| Build on tools the model already knows | Instead of adding many special tools, combine tools the model is used to | bash and a text editor. Skills and memory are also combinations of these |
| Trim the harness | Ask "which processing that people built by hand can we stop doing?" | Run code and return only the result to the context. Let the model itself organize, summarize, and remember context |
| Draw boundaries carefully | Intentionally design how context is ordered so caching works, and where permission and monitoring boundaries are | Put fixed parts first; do not switch models in the middle of a session |

The same article reports that just **giving Sonnet 4.5 a memory folder** raised accuracy on a research task from 60.4% to 67.2%.
The shared understanding in 2026 is that "preparing the agent's environment" works better than "tweaking the prompt".
→ For details, see [Harness design](/ai-tech-notes/en/agents/harness/). For memory, see [Agent memory and RAG](/ai-tech-notes/en/rag/agent-memory/).

## Where this helps in knowledge AI development

The ideas in this chapter are not only for writing code. You can also use them as they are to improve the knowledge AI systems covered on this site.

| Task | Spec (what must be satisfied) | Loop (how to check it) |
| --- | --- | --- |
| Improve chunking | "Accuracy on the evaluation set is 85% or higher, and the average token count is no higher than now" | Run the evaluation script and print the results |
| Ingest a data source | "Every page has the required metadata" and "0 duplicate versions" | Check metadata and duplicates with a validation script |
| Implement an MCP server | Input/output spec of the tools, behavior on errors | Pass unit tests and contract tests |
| Improve the answer template | "Sources are always included" and "no banned expressions" | Judge with a review agent or rule checks |

:::tip[Write "checkable conditions" first]
For any task, the first thing to decide is a **completion condition that can be checked mechanically**.
Once you can write that condition, it works both as the spec and as the loop's stop condition. On the other hand, if you cannot write the condition, the task is not yet ready to hand off to an agent.
:::

## References

- [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence](https://claude.com/resources/articles/harnessing-claudes-intelligence) — Anthropic (2026-04-02)
- [Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/) — Addy Osmani
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic
