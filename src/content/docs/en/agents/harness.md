---
title: Harness design
description: Designing the mechanisms around the model (tools, context management, memory, permissions, hooks). Anthropic's three patterns, harnesses for long-running tasks, and how they map to Claude Code.
sidebar:
  label: Harness design
  order: 4
lastUpdated: 2026-11-28
---

A **harness** is the whole software system that runs around the model.
Anthropic defines it as scaffolding made of "the loop, tools, context management, and guardrails".
Addy Osmani puts it as **"agent = model + harness"**: all the code, configuration, and execution machinery other than the model is the harness.

Even with the same model, results change a lot depending on the harness.
Osmani's article introduces an example where changing only the harness moved a coding agent from the top 30 to the top 5 on a benchmark leaderboard.

## Parts of a harness

| Part | What it contains | Example in Claude Code |
| --- | --- | --- |
| Instructions | System prompt, rules shared across the project | `CLAUDE.md`, `AGENTS.md` |
| Tools | Operations the agent can run, and their descriptions | bash, file editing, MCP servers |
| Procedure parts | Instruction guides loaded only when needed | [Skills](/ai-tech-notes/en/agents/skills/) |
| Execution environment | File system, sandbox, browser | Working directory, Git worktree |
| Orchestration | Delegating to other agents, choosing models for each job | [Subagents](/ai-tech-notes/en/agents/subagents/) |
| Hooks | Scripts that always run at specific moments | Stop, PreToolUse, and PostToolUse hooks |
| Context management | Summarizing (compaction), removing old tool results, memory | Auto-compact, memory files |
| Permissions and guardrails | Which operations are allowed, which need confirmation | `permissions` allow / deny, permission modes |
| Observability | Logs, traces, cost measurement | Session records, measurement with OpenTelemetry |

```mermaid
flowchart TB
    U[User and spec] --> L
    subgraph H["Harness"]
        direction TB
        L[Agent loop] <--> M[Model]
        L --> T[Tools and MCP]
        L --> K[Context management<br/>summaries and memory]
        L --> S[Skills]
        L --> A[Subagents]
        G[Permissions and hooks] -.monitor.- T
    end
    T --> E[Execution environment<br/>files, Git, sandbox]
```

## Anthropic's three patterns

In an April 2026 article, Anthropic described three patterns for harness design.
The idea behind them is this: **a harness encodes assumptions about "what the model cannot do by itself", and those assumptions go out of date as models get smarter**.

### 1. Build on tools the model already knows

Instead of adding many special tools, use **bash and a text editor**, which the model already knows well, as the foundation.
At the end of 2024, Claude 3.5 Sonnet solved 49% of SWE-bench Verified with only these two tools.
Skills and memory features are also, in practice, combinations of these two (reading files, writing files, and running scripts).

### 2. Trim the harness

Ask: "Which processing that people built by hand can we stop doing?"

| What to hand over | How | Reported effect |
| --- | --- | --- |
| Composing the processing | Let the model run code, and return **only the final result** to the context, not the intermediate tool results | When Opus 4.6 filtered tool output by itself, BrowseComp went from 45.3% to 61.6% |
| Organizing context | Read Skills only when needed (progressive loading). Remove old tool results. Split separate work into subagents | Using subagents improved BrowseComp by +2.8 points over the best single-agent result |
| Keeping memory | Summaries (compaction) and a memory folder that the agent reads and writes | Giving Sonnet 4.5 a memory folder: 60.4% → 67.2% |

The same article says that Sonnet 4.5 tended to wrap up work early when it got close to the context limit, so a reset process was added for it.
With Opus 4.5, that tendency disappeared, and the reset process became "dead weight".
It is important to **re-check whether each part of the harness is still needed every time the model is updated**.

### 3. Draw boundaries carefully

| Aspect | Design guideline |
| --- | --- |
| Caching | Put fixed parts first and changing parts last. Add mid-session updates as messages instead of rewriting the prompt. Do not switch models in the middle of a session (if you want a cheaper model, split the work into a subagent) |
| Number of tools | Do not list every tool from the start. Use tool search to show only the ones needed |
| Dedicated tools | For operations that need safety, usability, or auditing, use a dedicated tool instead of bash. If the arguments are typed, the harness can check, display, log, and retry them |
| Irreversible operations | Require user confirmation for things like deletion or sending data outside |

Cached input tokens cost 10% of the normal price, so how you order the context directly affects cost (→ [Context and caching](/ai-tech-notes/en/rag/context-and-caching/)).

## Harnesses for long-running tasks

For large work that does not fit in one context, the agent ends up like "shift workers who change shifts without any handover".
In a November 2025 article, Anthropic said that summarizing (compaction) alone is not enough, and showed the following setup.

| Role | When it runs | What it does |
| --- | --- | --- |
| Initializer agent | Once, at the start | Creates a startup script `init.sh`, a progress log `claude-progress.txt`, and a feature list, then makes the first commit |
| Coding agent | Every run after that | Reads the progress log and Git history, implements and verifies **only one** unfinished feature, commits, and writes down the progress |

This setup prevents the following failures.

| Failure | Countermeasure |
| --- | --- |
| Tries to build everything at once and runs out of context halfway | Limit each run to one feature |
| Looks at earlier progress and decides "it is already done" | Give the feature list a pass/fail field so unfinished features are explicit |
| Marks work as done without testing | Mark it as passing only after checking it with the same actions a user would take, for example with browser automation |
| Figures out how to start the app again every time | Put the startup steps in `init.sh` |

The feature list is written in **JSON**, not Markdown.
This is because models are less likely to rewrite JSON on their own, and the agent is forbidden to change anything except the pass/fail field (`passes`).
This is the same idea as "keep progress in files" and "separate the builder from the checker" in [Loop engineering](/ai-tech-notes/en/agents/loop-engineering/).

## Context management techniques

Anthropic's September 2025 article on context engineering starts from **context rot**: as the number of tokens grows, recall accuracy drops.
Based on this, it aims for "the smallest possible set of high-signal tokens that gets the desired result".

| Technique | What it is | Good for |
| --- | --- | --- |
| Compaction | When the limit gets close, summarize the conversation and start again. The lightest form is removing old tool results | Work with long back-and-forth exchanges |
| Structured notes | Keep records outside the context, such as `NOTES.md` or a TODO list | Iterative development with clear milestones |
| Subagents | Have research done in a separate context and receive only a summary (often 1,000–2,000 tokens) | Research that can run in parallel |
| Read when needed | Keep only file paths or links, and read them with tools when needed | Large codebases and document sets |

In Claude Code, `CLAUDE.md` is in the context from the start, and other files are read with glob or grep when needed.
Unlike [RAG](/ai-tech-notes/en/rag/), which searches in advance and passes the results, this is a method where the agent searches by itself.

## Feed failures back into the harness

Osmani recommends that when an agent fails, you **fix the harness, not the model**.

- **For each failure, add one mechanism.** For example, add a rule to `CLAUDE.md`, add a hook that blocks dangerous operations, or make type checks mandatory.
- **Every line in a good `CLAUDE.md` can be traced to a real failure.** Adding rules based on imagination only makes it longer. Keep it short.
- **Remove mechanisms that are no longer needed as models improve.** A harness that only grows becomes heavy.
- **Be quiet on success, detailed on failure.** If hooks print nothing on success and return a reason only on failure, they do not pollute the context.

:::caution[Tool descriptions are instructions too]
The descriptions of tools, such as those from MCP servers, go into the context as instructions to the model.
Connecting an untrusted server is the same as making the model read untrusted instructions (→ [MCP server design](/ai-tech-notes/en/mcp/server-design/)).
:::

## Mapping to Claude Code

| What you want to do | Mechanism to use |
| --- | --- |
| Make the agent follow project rules every time | `CLAUDE.md` |
| Have long instruction guides read only when needed | [Skills](/ai-tech-notes/en/agents/skills/) |
| Separate research or review from the main context | [Subagents](/ai-tech-notes/en/agents/subagents/) |
| Checks that must always run (tests, lint), or operations to forbid | Hooks (PreToolUse, PostToolUse, Stop) |
| Keep working until verification passes | `/goal`, Stop hook (→ [Loop engineering](/ai-tech-notes/en/agents/loop-engineering/)) |
| Connect to external data and services | MCP servers (→ [Using MCP](/ai-tech-notes/en/mcp/)) |
| Limit the scope of operations | `permissions` allow / deny, permission modes |
| Build an agent into your own app | Claude Agent SDK / Claude Managed Agents |

## Design checklist

- [ ] Is `CLAUDE.md` short, and is each rule based on a real failure?
- [ ] Are long instruction guides split into Skills instead of written directly in `CLAUDE.md`?
- [ ] Is work with a lot of output, such as research, split into subagents?
- [ ] Are checks that must always be followed enforced with **hooks**, not with instructions?
- [ ] Are progress and state kept in **files and Git**, so a new session can resume?
- [ ] Do irreversible operations have confirmation or deny settings?
- [ ] Are fixed parts placed at the start of the context, in an order that lets caching work?
- [ ] When you update the model, do you review mechanisms that are no longer needed?

## References

- [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence](https://claude.com/resources/articles/harnessing-claudes-intelligence) — Anthropic (2026-04-02)
- [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) — Anthropic (2025-11-26)
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) — Anthropic (2025-09-29)
- [Agent Harness Engineering](https://addyosmani.com/blog/agent-harness-engineering/) — Addy Osmani (2026-04-19)
- [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) — Anthropic
