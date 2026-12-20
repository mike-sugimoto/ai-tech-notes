---
title: Subagents
description: How subagents work in a separate context and return only the result. Built-in subagents, how to write definition files, how work gets delegated, and how they differ from agent teams.
sidebar:
  label: Subagents
  order: 6
lastUpdated: 2026-11-28
---

A **subagent** is a **specialized agent** that is given a specific task by the main conversation.
Each one has **its own context window**, and runs with its own system prompt, tools, and permissions.
When the work is done, it returns **only the final result** to the main conversation.

```mermaid
flowchart LR
    M[Main conversation] -->|Assign a task| S1[Subagent<br/>research]
    M -->|Assign a task| S2[Subagent<br/>review]
    S1 -->|Return only a summary| M
    S2 -->|Return only a summary| M
    S1 <--> F[(Large search results and<br/>file contents)]
```

## Why split the work?

| Benefit | What it means |
| --- | --- |
| Keeps the context clean | Large outputs such as search results, logs, and file contents do not enter the main conversation |
| Specialization | You can assign a prompt, tools, and model that fit the role |
| Safety | You can limit tools and permissions, for example to read-only |
| Parallelism | Independent tasks can run at the same time |
| Cost | Simple tasks can go to a cheaper model (such as Haiku) |

Anthropic's article on context engineering describes a setup where a subagent uses tens of thousands of tokens or more for research,
and returns **a summary of about 1,000–2,000 tokens**.
This keeps the main context much smaller than continuing a large research task in a single conversation.

## Built-in subagents

Claude Code comes with the following subagents (as of November 2026).

| Name | Role | Tools |
| --- | --- | --- |
| Explore | Fast search and analysis of a codebase. Used with a specified search breadth (quick / medium / very thorough) | Read-only (cannot write or edit) |
| Plan | Research in Plan Mode | Read-only |
| general-purpose | Multi-step work that needs both research and changes | All |

## Define your own

You define a subagent in a Markdown file with frontmatter. The body becomes the system prompt.

```markdown
---
name: doc-reviewer
description: Reviewer for knowledge documents. Use proactively after documents are added or updated. Checks for missing metadata and inconsistent wording.
tools: Read, Glob, Grep
model: haiku
---

You are a reviewer for knowledge documents.
1. Check that the frontmatter has the required metadata (doc_id, title, updated_at, status, acl)
2. Point out wording that differs from the glossary
3. Return only the problems, as a list with file names and line numbers
```

Only `name` and `description` are required. The main fields are as follows.

| Field | What it does |
| --- | --- |
| `name` | Identifier |
| `description` | **When to hand work to it**. Claude reads this to decide whether to delegate |
| `tools` / `disallowedTools` | Tools it can use (all if omitted) / tools it must not use |
| `model` | An alias such as `haiku`, `sonnet`, or `opus`, a model ID, or `inherit` (same as the main conversation) |
| `permissionMode` | Permission mode (`default`, `acceptEdits`, `plan`, etc.) |
| `maxTurns` | Maximum number of turns |
| `skills` | [Skills](/ai-tech-notes/en/agents/skills/) to load at startup |
| `mcpServers` | MCP servers used only by this subagent |
| `hooks` | Hooks that apply only to this subagent |
| `memory` | Scope of memory kept across conversations (`user`, `project`, `local`) |
| `isolation` | If set to `worktree`, it works in a temporary Git worktree (a separate copy of the repository) |

### Locations and priority

| Location | Scope | Priority |
| --- | --- | --- |
| Organization managed settings | The whole organization | 1 (highest) |
| `--agents` option (JSON) | That session only | 2 |
| `.claude/agents/` | That project (commit it to share with the team) | 3 |
| `~/.claude/agents/` | All of your projects | 4 |
| A plugin's `agents/` | Where the plugin is enabled | 5 |

When there are subagents with the same name, the one with the higher priority is used.

## How to delegate

| Method | Example |
| --- | --- |
| Automatic | Claude compares the request with the `description` and delegates. Writing "use proactively" in the description makes delegation more likely |
| By name | "Use the doc-reviewer agent to review the documents I added" |
| @ mention | `@agent-doc-reviewer` |
| Whole session | `claude --agent doc-reviewer` starts that subagent as the main agent |

## What a subagent receives and what it does not

| Receives | Does not receive |
| --- | --- |
| Its own system prompt (the body of the definition file) | The main conversation's history |
| The request written by Claude | Contents of files read in the main conversation |
| Skills listed in `skills` | Skills used in the main conversation |
| `CLAUDE.md` (except for Explore, Plan, etc.) | |

A subagent **does not know the conversation so far**.
Assumptions agreed in the main conversation, or rules you especially want followed, must be written into the request.
Also, only the final result comes back to the main conversation, so write **the format you want back** (a list, with file names and line numbers, etc.) in the definition file.

## Difference from agent teams

Claude Code also has **agent teams** as an experimental feature.
It is disabled by default and is enabled with the environment variable `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS`.
A leader session and **teammates**, each an independent Claude Code instance, work together through a shared task list and messages.

| | Subagents | Agent teams |
| --- | --- | --- |
| Context | Its own. Results go back to the caller | Its own. Fully independent |
| Communication | Only returns results to the caller | Teammates send messages directly to each other |
| Coordination | The main agent manages everything | Each member picks up work from a shared task list |
| Good for | Focused work where only the result is needed | Complex work that needs discussion or cross-checking |
| Tokens | Fewer | More (in proportion to the number of teammates) |

The official documentation recommends starting with a team of 3–5, using it first for **research and review** rather than parallel implementation,
and not letting multiple teammates edit the same file.

## Rules of thumb

| Situation | Recommendation |
| --- | --- |
| You want to search a wide area and get only the conclusion | A subagent (Explore) |
| You want a review from a different angle than the implementation | A read-only review subagent |
| You hand off the same kind of work many times | Create a definition file |
| You only want to teach steps, without separating context | [Skill](/ai-tech-notes/en/agents/skills/) |
| You want multiple viewpoints to discuss and verify each other's conclusions | Agent teams |
| Small tasks, or tasks tightly tied to the surrounding context | Do not split; do it in the main conversation |

:::tip[Separate the builder from the checker]
As explained in [Loop engineering](/ai-tech-notes/en/agents/loop-engineering/), letting the agent that did the work judge its own pass or fail easily leads to fake completion.
If you do the implementation in the main conversation and hand verification to **a review subagent with its own separate context**, the judgment is not influenced by how the implementation went.
:::

:::caution[Watch the cost]
Subagents use the same usage quota as the main conversation.
Because the context is separate, they may also re-read the same files several times.
Be careful: splitting even small tasks into pieces can actually increase token usage.
:::

## Examples in knowledge AI development

| Subagent | Role | Key settings |
| --- | --- | --- |
| `source-explorer` | Investigates documents in a data source and reports what to ingest and how it is structured | Read-only, cheaper model |
| `doc-reviewer` | Checks metadata and wording in documents before ingestion | Read-only, returns results as a list |
| `eval-runner` | Runs the [RAG evaluation](/ai-tech-notes/en/rag/evaluation/) and returns only the numbers and failure examples | Allowed to run only the evaluation script |
| `answer-auditor` | Checks that generated answers match their sources and evidence | Judges with a different model and a different context from the implementation |

## References

- [Create custom subagents](https://code.claude.com/docs/en/sub-agents) — Claude Code Docs
- [Agent teams](https://code.claude.com/docs/en/agent-teams) — Claude Code Docs
- [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) — Anthropic (2025-09-29)
- [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence](https://claude.com/resources/articles/harnessing-claudes-intelligence) — Anthropic (2026-04-02)
