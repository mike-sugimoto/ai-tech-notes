---
title: Skills
description: How Skills, instruction guides that are loaded only when needed, work. How to write SKILL.md, where to put it, how to control invocation, and when to use it instead of CLAUDE.md or subagents.
sidebar:
  label: Skills
  order: 5
lastUpdated: 2026-11-28
---

A **Skill (Agent Skills)** is a **folder containing an instruction guide** that teaches an agent how to do a specific task.
Just write the steps in `SKILL.md` and put it in place. Claude will load and use it by itself when the work is relevant.
A person can also call it directly by typing `/skill-name`.

Skills follow an open specification called [Agent Skills](https://agentskills.io), and they work in Claude Code, the Claude apps, and the Claude API.
Claude Code adds features on top of it, such as invocation control, running in a subagent, and embedding command output.

## Difference from CLAUDE.md — read only when needed

The biggest feature is that **the body is loaded only when it is used**.

| | `CLAUDE.md` | Skill |
| --- | --- | --- |
| Loading | The full text, every time, from the start | Normally only the name and description. The body is read when used |
| Good for | Short rules shared by all work | Steps for a specific task, long reference material, scripts |
| Effect of length | The longer it is, the more tokens every time | Almost no cost until it is used |

```mermaid
flowchart LR
    S[At startup<br/>name and description only] --> J{Relevant<br/>to the task?}
    J -->|Yes| B[Read the body<br/>of SKILL.md]
    B --> R[If needed,<br/>read reference files or<br/>run scripts]
    J -->|No| N[Do not read]
```

This step-by-step loading (progressive disclosure) is a typical example of the "let the model organize context" pattern in [Harness design](/ai-tech-notes/en/agents/harness/).

## Folder structure

```text
my-skill/
├── SKILL.md          # Required. Overview, steps, and pointers to other files
├── reference.md      # Detailed material read when needed
├── examples.md       # Examples read when needed
└── scripts/
    └── helper.py     # Run without being loaded
```

- If `SKILL.md` says something like "read reference.md when ...", the reference file is read in the right situation.
- Scripts are not loaded into the context; only their results come back. For fixed processing, a script is more reliable than written instructions and uses fewer tokens.
- The recommendation is to keep `SKILL.md` under 500 lines and move details into separate files.

## How to write SKILL.md

```markdown
---
name: release-notes
description: Create release notes. Collect changes from merged PRs and write them up for users. Use when asked to prepare a release or write a changelog.
disable-model-invocation: true
allowed-tools: Bash(gh pr list *)
---

## Steps
1. List the PRs merged since the previous tag
2. Group them into "New features", "Improvements", and "Fixes"
3. Leave out internal changes that do not matter to users
...
```

The main frontmatter fields are as follows (Claude Code as of November 2026).

| Field | What it does |
| --- | --- |
| `name` | The name used to call it with `/`. If omitted, the folder name is used |
| `description` | **What it does and when to use it**. Claude reads this to decide whether to use the Skill. Cut off at 1,536 characters in the list |
| `disable-model-invocation` | If `true`, Claude does not use it automatically (only when a person calls `/name`) |
| `user-invocable` | If `false`, it is hidden from the `/` menu (only Claude uses it) |
| `allowed-tools` | Tools that can be used without confirmation while the Skill runs |
| `context` / `agent` | `context: fork` runs the Skill in a separate subagent. `agent` picks which subagent to use |
| `paths` | Target file patterns. The Skill is used when working with matching files |

In the body, `$ARGUMENTS` refers to the arguments given at invocation, and `${CLAUDE_SKILL_DIR}` refers to the Skill's folder.
Also, a line written like `` !`git diff HEAD` `` is replaced with the command's output before Claude reads it.

:::tip[The description matters most]
Normally, Claude **sees only the description**, so the description decides whether the Skill gets used.
In addition to "what it does", write "for what kind of requests to use it" in concrete words.
Put the most important use first so it still gets across if the text is cut off.
:::

## Where to put Skills

| Location | Path | Scope |
| --- | --- | --- |
| Personal | `~/.claude/skills/<name>/SKILL.md` | All of your projects |
| Project | `.claude/skills/<name>/SKILL.md` | That repository (commit it to share with the team) |
| Subdirectory | `<subdirectory>/.claude/skills/<name>/SKILL.md` | When working with files in that directory |
| Plugin | `<plugin>/skills/<name>/SKILL.md` | Called as `/plugin-name:skill-name` |
| Organization | Managed settings directory | The whole organization |

When Skills have the same name, the order of priority is organization → personal → project.

## Controlling invocation

| Setting | A person calls `/name` | Claude uses it automatically | Good for |
| --- | --- | --- | --- |
| Default | Yes | Yes | Conventions, domain knowledge, and other things you always want used when relevant |
| `disable-model-invocation: true` | Yes | No | **Work with side effects**, such as deploying, committing, or sending data outside |
| `user-invocable: false` | No | Yes | Background knowledge that makes no sense for a person to call |

As a rule, add `disable-model-invocation: true` so Claude does not start work with side effects on its own judgment.

## Relationship with slash commands

The older **custom slash commands** (`.claude/commands/*.md`) have been merged into Skills.
Existing files in `.claude/commands/` keep working as they are.
To move one to a Skill, move `.claude/commands/deploy.md` to `.claude/skills/deploy/SKILL.md`. The folder name becomes the command name, so you can still call it with `/deploy`.
If both have the same name, the Skill takes priority.

## Choosing between CLAUDE.md, subagents, and MCP

| Mechanism | What it provides | When to use it |
| --- | --- | --- |
| `CLAUDE.md` | Short rules shared by all work | "Run tests with `npm test`", "Write commit messages in Japanese", etc. |
| Skill | **How to do** a specific task | "How to write release notes", "Format for internal documents" |
| [Subagent](/ai-tech-notes/en/agents/subagents/) | A **worker that does the job in a separate context** | Research, review, and other work where you only want the result |
| MCP server | A **connection** to external data and services | Reading and writing Jira, SharePoint, or databases |

MCP gives "what the agent can access", while a Skill teaches "how to use it".
For example, you combine a Jira MCP server with a Skill for "how to write incident tickets".

## Examples in knowledge AI development

| Skill | Contents | Invocation |
| --- | --- | --- |
| `doc-metadata` | The [standard metadata schema](/ai-tech-notes/en/data-modeling/metadata/) and rules for applying it | Automatic (when working with documents) |
| `rag-eval` | Steps for running the evaluation script, and how to read the results | `/rag-eval` |
| `answer-style` | Answer template, how to cite sources, banned expressions | Automatic |
| `ingest-confluence` | Steps for running and verifying the ingestion script | `/ingest-confluence` (not automatic, because it has side effects) |

:::caution[Treat Skills like code]
A Skill can include scripts and settings that let tools run without confirmation (`allowed-tools`).
Read the contents of any Skill you get from outside before you install it.
:::

## References

- [Extend Claude with skills](https://code.claude.com/docs/en/skills) — Claude Code Docs
- [Agent Skills](https://agentskills.io) — Agent Skills (open specification)
- [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence](https://claude.com/resources/articles/harnessing-claudes-intelligence) — Anthropic (2026-04-02)
