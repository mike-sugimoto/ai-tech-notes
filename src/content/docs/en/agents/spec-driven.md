---
title: Spec-driven development (SDD)
description: The flow of Spec-Driven Development, where you write the spec first and have an AI agent implement it, and how to choose between Spec Kit, Kiro, BMAD-METHOD, OpenSpec, cc-sdd, and others.
sidebar:
  label: Spec-driven development
  order: 3
lastUpdated: 2026-11-28
---

**Spec-Driven Development (SDD)** is a way of developing where you **first write a specification (spec) as a document, then have an AI agent design and implement from it**.
The process itself follows the same flow as behavior-driven development (BDD) and similar methods. What is different is that **artifacts such as the spec, plan, and tasks are created with help from AI**.

"Vibe coding", where you keep giving instructions as ideas come to you, is fast for small prototypes.
But as the project grows, "what we were trying to build" gets buried in the conversation, and rework increases.
SDD came into wide use in 2026 as a countermeasure.

## Why a spec helps

| Problem (without a spec) | With a spec |
| --- | --- |
| Instructions are vague, and the agent fills in the gaps on its own | Requirements and acceptance criteria are written down, so interpretations vary less |
| The original assumptions get lost in a long conversation | The spec file can be re-read every time (it stays outside the context) |
| The only thing to review is code | You can review at the spec and design stage, **before any code is written** |
| There is no standard for "done" | The acceptance criteria become the tests and the loop's stop conditions as they are |

You could also say this applies the principle from [Data design and formats](/ai-tech-notes/en/data-modeling/), "give AI information as structured Markdown", to the development process.

## The basic flow

Names differ between tools, but the flow is almost the same.

```mermaid
flowchart LR
    C[Principles<br/>project-wide rules] --> S[Spec<br/>requirements and acceptance criteria]
    S --> P[Plan and design<br/>technology choices and structure]
    P --> T[Tasks<br/>split into small units]
    T --> I[Implement]
    I --> V{Acceptance criteria<br/>met?}
    V -->|No| I
    V -->|Yes| D[Done]
```

| Stage | What to write | What a person checks |
| --- | --- | --- |
| Principles | Rules shared by all features, such as code quality, testing policy, and technology constraints | Decide once and reuse |
| Spec | **What** to build and **why**. User stories and acceptance criteria | Missing or conflicting requirements. This is the most important stage |
| Plan and design | **How** to build it. Structure, data flow, error handling, testing policy | Consistency with existing systems |
| Tasks | Units of implementation. Dependencies and order | Whether each task is small enough |
| Implementation and verification | Code and tests | Whether the acceptance criteria are met |

The basic rule is to **have a person review the output of each stage before moving to the next**.

## Main tools

These are the SDD tools and frameworks widely used as of 2026, listed from lightest to heaviest (by number of steps).
All of them work with Claude Code.

| Tool | In one sentence | Weight | Main artifacts | License |
| --- | --- | --- | --- | --- |
| [Claude Code alone](#claude-code-alone-plan-mode--plan-file) | Create a plan in Plan Mode and save it to a file | Lightest | `plan.md`, `CLAUDE.md` | — |
| [Superpowers](#superpowers) | Automates "idea → plan → implement with TDD → review" with a set of Skills | Light | Plan file (created by a Skill) | MIT |
| [Agent OS](#agent-os) | Prepares and injects **coding standards** before the spec | Light | Standards files | MIT |
| [OpenSpec](#openspec) | Proposal → implementation → archive, per change. Aimed at modifying existing systems | Light to medium | `proposal.md`, `design.md`, `tasks.md`, spec deltas | MIT |
| [cc-sdd](#cc-sdd) | Reproduces Kiro-style three files in Claude Code and other agents. Supports Japanese | Medium | `requirements.md`, `design.md`, `tasks.md` | MIT |
| [GitHub Spec Kit](#github-spec-kit) | Standardizes the stages principles → spec → plan → tasks → implementation, for any agent | Medium | Principles, spec, plan, tasks | MIT |
| [Kiro](#kiro) | An AI development environment built around specs (IDE, CLI, etc.) | Medium | `requirements.md`, `design.md`, `tasks.md` | Product (has paid plans) |
| [BMAD-METHOD](#bmad-method) | Runs from planning to implementation with **agents that have roles** such as analyst, PM, and architect | Heavy | PRD, plans, tickets | MIT |

### GitHub Spec Kit

An open-source SDD toolkit published by GitHub.
You use a command-line tool (`specify`) to add a template to your project, then run commands in order in the agent's chat.
Its strength is that it is not tied to a specific editor and works with many AI coding agents.

```bash
uv tool install specify-cli
specify init my-project --integration <agent-to-use>
```

| Command (as written in GitHub Copilot) | Stage |
| --- | --- |
| `/speckit-constitution` | Set the principles |
| `/speckit-specify` | Write the spec |
| `/speckit-plan` | Create the plan and design |
| `/speckit-tasks` | Split into tasks |
| `/speckit-implement` | Implement |
| `/speckit-converge` | Close the gap between spec and implementation. Repeat alternately with implement until it reaches "Converged" |

How commands are written differs by agent. Check the official list for supported agents and their command format.
There are also extensions for bug fixes and for evaluating ideas.

### Kiro

An AI development environment (IDE, CLI, etc.) built around specs.
The difference from Spec Kit is that Kiro does not add a spec mechanism to an existing editor; instead, **the spec is at the center from the start**.
The following three files are created for each spec.

| File | Contents |
| --- | --- |
| `requirements.md` | User stories and acceptance criteria (`bugfix.md` for bug fixes) |
| `design.md` | Structure, sequence diagrams, data flow, error handling, testing policy |
| `tasks.md` | Implementation tasks and their progress |

You can choose to start from requirements or from design. There is also a quick mode that creates all three files at once without approval steps.
Tasks are grouped by their dependencies and run in parallel.

### BMAD-METHOD

Short for "Breakthrough Method for Agile AI Driven Development". It is a framework that **reproduces the roles of an agile development team as agents**.
There is an agent for each role, such as business analyst, product manager, product owner, UX designer, architect, and developer,
and each one has a personal name (John the PM, Winston the architect, and so on).

```bash
npx bmad-method install
```

- The flow is "clarify (a vague idea) → plan (the big picture) → implement and verify (small changes)", and it loops back to feed what was learned into the plan.
- Depending on the size of the change, you choose from three planning tracks: small changes, groups of features (epics), or team and organization planning.
- The PM agent creates a PRD (product requirements document), and the tickets split from it carry the spec through to implementation.
- As of November 2026, the stable version is the v6 line, and v7, which is installed as Skills, is available as a preview.

It suits new development that starts from product planning, but the common view is that it has many steps and **takes time to learn**. It is too heavy for small changes.

### OpenSpec

A lightweight SDD framework that **manages specs in units of changes to an existing system**.
Its key feature is that it keeps the spec itself (`openspec/specs/`) separate from change proposals (`openspec/changes/`).

```bash
npm install -g @fission-ai/openspec@latest
openspec init
```

| Command | What it does |
| --- | --- |
| `/openspec-explore` | (Optional) Organize your thinking before making a plan |
| `/openspec-propose <what-you-want-to-build>` | Create a change and generate the proposal, spec deltas, design, and tasks |
| `/openspec-apply-change` | Implement the tasks |
| `/openspec-archive-change` | Archive the change and merge it into the main spec |

- Each change gets its own `openspec/changes/<change-name>/` folder, containing `proposal.md`, `specs/` (spec deltas), `design.md`, and `tasks.md`.
- Specs are written with headings such as "## ADDED Requirements" and "#### Scenario:", and scenarios in WHEN / THEN format.
- It is designed so you can move back and forth between stages instead of strictly separating them. It supports more than 30 AI assistants.

The flow of **reviewing the "spec delta" and merging it into the main spec when done** feels similar to a Git pull request.
It suits changes to systems that have been running for a long time.

### cc-sdd

A tool that **lets you use Kiro's three-file approach (requirements, design, tasks) with existing agents such as Claude Code**.
It is published by a Japanese developer, and a key feature is that **you can write specs in Japanese** (`--lang ja`).

```bash
npx cc-sdd@latest
```

| Command | What it does |
| --- | --- |
| `/kiro-discovery` | Organize the idea and the overall roadmap (`brief.md`, `roadmap.md`) |
| `/kiro-spec-init` | Start creating a spec |
| `/kiro-spec-requirements` | Write requirements in EARS notation (`requirements.md`) |
| `/kiro-spec-design` | Write the design (`design.md`) |
| `/kiro-spec-tasks` | Split into tasks (`tasks.md`) |
| `/kiro-impl` | Implement based on the approved spec |

EARS (Easy Approach to Requirements Syntax) is a notation for writing requirements in fixed patterns, such as "When ..., the system shall ...".
It reduces ambiguity and makes requirements easier to turn into acceptance criteria and tests.
Support for Claude Code and Codex is stable; Cursor, GitHub Copilot, Gemini CLI, and others are in beta.

### Superpowers

Strictly speaking, this is not an SDD-only tool. It is a library that **builds a whole development workflow into Claude Code as Skills**.
It is one of the Claude Code projects with the most stars on GitHub.

```text
/plugin install superpowers@claude-plugins-official
```

The following flow is **called automatically as Skills**, depending on the work.

1. Organizing the idea (brainstorming) — firm up the requirements by asking questions
2. Create a Git worktree for the work
3. Write a plan (writing-plans)
4. Execute the plan — either by handing tasks to subagents, or by running them in order
5. Test-driven development (RED → GREEN → REFACTOR)
6. Request a code review and finish the branch

Rather than centering on a spec file, it is a mechanism that **enforces the habits of "plan before building" and "write tests first"**.
You do not need to learn special commands, so it is a good entry point for trying SDD in personal projects.

### Agent OS

A tool that focuses on **preparing the codebase's standards and injecting them into the agent before writing specs**.
It is based on the idea that "even a good spec is wasted on an agent that does not know the standards".

| Command | What it does |
| --- | --- |
| `/discover-standards` | Find standards in existing code and document them |
| `/inject-standards` | Give the agent the standards relevant to the work |
| `/shape-spec` | Shape the spec in Plan Mode |

In v3 (January 2026), task splitting and execution management were removed, and the tool was narrowed down so that spec creation is left to Claude Code's Plan Mode.
You can also **combine it with other SDD tools and use it only for the standards part**.

### Claude Code alone (Plan Mode + plan file)

This method uses no special tool. You create a plan in Claude Code's **Plan Mode** (a mode that only researches and plans without changing code),
save it to a file such as `plan.md`, and then have the agent implement it.
Project-wide rules go in `CLAUDE.md`.
Steps you use repeatedly can also be put into a Skill.

## How to choose

| Situation | Recommendation | Why |
| --- | --- | --- |
| A feature one person can finish within a few days | Claude Code alone / Superpowers | Lightweight and quick to start |
| Changes to an existing system that has run for a long time | OpenSpec | You can review spec deltas per change and merge them into the main spec |
| You want Kiro-style three files, in Japanese | cc-sdd | Supports Japanese and works with Claude Code |
| A team with a mix of agents and editors | Spec Kit | Does not depend on the agent, so shared rules are easy to share |
| You want to keep preventing drift between spec and code | Kiro | The spec is at the center of the development environment, and task progress is tracked on the spec side |
| New development that starts from product planning | BMAD-METHOD | Covers the division of roles across planning, requirements, and design |
| Standards are implicit and the agent's output is inconsistent | Agent OS (together with another tool) | Document the standards before moving on to specs |
| Small fixes to a large existing system | Keep the spec light (acceptance criteria only) | Heavy procedures are not worth the effort |

:::note[Decide the "template" before the tool]
Every tool is, at its core, **Markdown spec files plus prompts (Skills or commands) that create them in order**.
If your team cannot decide, start with a light option (Claude Code alone or OpenSpec) to settle the template for "what to write in a spec".
Move to a heavier tool only when the procedure is no longer enough. That is the safe path.
:::

:::tip[Use acceptance criteria as the loop's stop conditions]
The acceptance criteria you write in SDD can be used as they are as stop conditions in [Loop engineering](/ai-tech-notes/en/agents/loop-engineering/).
For example, if an acceptance criterion says "all tests in `test/` pass", then in the implementation stage you can use `/goal` or a Stop hook to keep the agent working until that condition is met.
:::

## Common pitfalls

| Pitfall | Symptom | Countermeasure |
| --- | --- | --- |
| Drift between spec and implementation | Changes made during implementation are not reflected back in the spec, so the spec gets outdated | Make changes starting from the spec. Check the difference between spec and implementation when done |
| Writing too much spec | Long documents even for small fixes, which slows things down | Skip stages depending on the size. For small fixes, only acceptance criteria |
| Skipping review | An AI-written spec is accepted as is, and implementation proceeds on wrong assumptions | Spend the most time on **review at the spec stage** |
| Acceptance criteria that cannot be verified | Things like "easy to use" make it impossible to judge completion | Write them with numbers or concrete steps ("can do ... within 3 clicks") |

## Example in knowledge AI development

For example, for "add metadata to the Confluence ingestion process", the spec can be written like this.

```markdown
## Requirements
- Add the required metadata (doc_id, source_url, title, updated_at, status, acl) to every ingested page
  (→ follow the standard schema in Data design and formats, "Metadata")

## Acceptance criteria
- [ ] Ingesting the test space (50 pages) results in 0 pages missing required metadata
- [ ] Pages with status: archived are not added to the index
- [ ] No more than one version of the same page remains in the index
- [ ] All existing ingestion tests pass
```

All acceptance criteria can be checked mechanically, so you can hand implementation to an agent and judge completion with a validation script.

## References

- [github/spec-kit](https://github.com/github/spec-kit) — GitHub
- [Specs](https://kiro.dev/docs/specs/) — Kiro Docs
- [bmad-code-org/BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) / [BMad Method Docs](https://docs.bmad-method.org/) — BMad Code
- [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) — GitHub
- [gotalab/cc-sdd](https://github.com/gotalab/cc-sdd) — GitHub
- [obra/superpowers](https://github.com/obra/superpowers) — GitHub
- [buildermethods/agent-os](https://github.com/buildermethods/agent-os) / [Agent OS](https://buildermethods.com/agent-os) — Builder Methods
- [From Prompt to Process: a Process Taxonomy and Comparative Assessment of Frameworks Supporting AI Software Development Agents](https://arxiv.org/abs/2606.04967) — arXiv
- [Spec-Driven Frameworks Compared: Spec Kit vs OpenSpec vs BMAD vs Superpowers](https://developertoolkit.ai/en/ecosystem/frameworks/spec-driven-frameworks/) — Developer Toolkit
- [Spec-driven development](https://en.wikipedia.org/wiki/Spec-driven_development) — Wikipedia
- [GitHub Spec Kit vs Kiro vs Claude Code SDD Workflows](https://www.glukhov.org/ai-devtools/ai-coding-assistants/spec-kit-vs-kiro-vs-claude-code/) — Rost Glukhov
- [Spec Kit vs Kiro vs plan.md: A 2026 Field Log](https://www.devmoment.dev/journal/spec-kit-vs-kiro-field-log-2026) — devmoment
