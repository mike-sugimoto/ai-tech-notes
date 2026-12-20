---
title: Loop engineering
description: A design approach that sets a goal, a signal for judging, and stop conditions so an agent can run on its own, and how to choose between Claude Code's /loop, /goal, Stop hooks, and /schedule.
sidebar:
  order: 2
lastUpdated: 2026-11-28
---

**Loop engineering** is an approach where, instead of giving an agent one instruction at a time,
you **design a mechanism that keeps running by itself until the work is done**.
The term spread among Claude Code users in 2026. It is often introduced together with a remark by Boris Cherny, who leads Claude Code development,
to the effect of "I don't write prompts to Claude myself anymore. The loop writes them."

:::note[About the term]
"Loop engineering" is a name that spread in the community. It is not a term defined in Anthropic's official documentation.
However, the features that support it (`/loop`, `/goal`, Stop hooks, and scheduled runs) are officially provided in Claude Code.
:::

## Three elements of a loop

Every loop starts by deciding the following three things.

| Element | Question | Good example | Bad example |
| --- | --- | --- | --- |
| Goal | What must be achieved for the work to be done? | "All tests in `test/auth` pass, and lint has 0 errors" | "Make the auth code better" |
| Signal for judging | **What** do you use to check progress? | Test results, numbers from an evaluation script, type checks | The agent's own "I'm done" |
| Stop condition | **When** do you give up if the goal cannot be reached? | "Stop after 20 turns" or "Report to a person if the same error happens 3 times in a row" | None (costs have no ceiling) |

```mermaid
flowchart LR
    G[Set the goal] --> W[Work<br/>agent]
    W --> V{Judge<br/>check with a separate mechanism}
    V -->|Not met| W
    V -->|Met| D[Done]
    V -->|Limit reached or<br/>cannot be met| E[Report to a person]
```

## Separate the builder from the checker

The most important point in loop design is: **do not let the agent that did the work judge its own pass or fail**.
If the loop runs only on self-reports, you get **fake completion**, such as the agent deleting tests and reporting "all tests pass".

| How to judge | Reliability | Examples |
| --- | --- | --- |
| Mechanical checks | High | Tests, type checks, lint, numbers from an evaluation script |
| Judgment by a different model | Medium | The evaluator model of `/goal`, a review-only subagent |
| Self-report by the agent that did the work | Low | "Done." |

Use **mechanical checks** as the signal whenever possible.
For things machines cannot measure, such as writing quality, have a different model judge them with clearly stated criteria.

## Mechanisms available in Claude Code

Claude Code has four features for building loops (as of November 2026).

| Feature | What it does | Where it runs | Good for |
| --- | --- | --- | --- |
| `/goal` | Keeps working across turns until a condition is met | The running session | Implementing or fixing "until it is done" |
| `/loop` | Repeats the same prompt at a fixed interval, or at an interval Claude chooses | An open session | Watching CI or deployments, regular upkeep |
| Stop hook | Runs a script when Claude tries to finish a response, and can block it from finishing | Local (settings file) | Enforcing "do not finish until verification passes" |
| `/schedule` | Creates tasks that run on a schedule or once in the cloud (formerly called routines) | Anthropic's cloud environment | Morning reports, work that should run even when your PC is closed |

### `/goal` — keep going until done

```text
/goal All tests in test/auth pass and lint has 0 errors. Or stop after 20 turns
```

- After each turn, **a small, fast model separate from the worker** looks at the condition and the conversation, and judges "not met / met / cannot be met".
- The evaluator model **has no tools and does not read files**. It judges only from what is printed in the conversation, so
  write the condition in a form that **can be proven by output**, such as "run the tests and show the results".
- `/goal` alone shows the current status, and `/goal clear` removes it. Tokens used for evaluation are billed separately.

### `/loop` — run repeatedly

```text
/loop 5m Check whether the deployment has finished and tell me the result
/loop Check whether CI has passed, and handle any review comments
```

- If you give an interval, it runs at that interval (internally converted to cron format).
- If you leave out the interval, Claude decides the time until the next run each time, between 1 minute and 1 hour.
- It runs only while the session is open. Recurring tasks expire 30 days after they are created, and you can have up to 50 per session.

### Stop hook — do not finish until verification passes

If you register a Stop hook in `.claude/settings.json`, a script runs every time Claude finishes a response.
If the script exits with code 2, finishing is canceled, and what the script wrote to standard error is sent back to Claude as the reason.

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [{ "type": "command", "command": "${CLAUDE_PROJECT_DIR}/.claude/hooks/verify.sh" }] }
    ]
  }
}
```

```bash
#!/usr/bin/env bash
# Keep Claude working until the tests pass
if ! npm test --silent > /tmp/test.log 2>&1; then
  echo "Tests are failing. Fix them before finishing:" >&2
  tail -n 30 /tmp/test.log >&2
  exit 2
fi
exit 0
```

`/goal` is actually implemented as "a session-only, prompt-based Stop hook".
Choose like this: **use `/goal` if you want a model to judge, and a Stop hook if you want a script to judge reliably**.
Note that if a hook blocks finishing 8 times in a row without any tool use, Claude Code ignores the hook to prevent an infinite loop.

### `/schedule` — run on a schedule in the cloud

```text
/schedule Every morning at 9, summarize the PRs merged yesterday
```

- It runs as a full Claude Code session in Anthropic's cloud environment, so it works even when your own PC is closed.
- There are three kinds of triggers: a schedule, an API call, and GitHub events (such as a PR being opened).
- The shortest interval is 1 hour. It requires a paid claude.ai plan and must be enabled for your organization.

## Ralph loop — keep progress in files

The **Ralph loop**, popularized by Geoffrey Huntley, is a simple technique: give the agent the same prompt again and again.
The key point is to **keep progress in files, not in the conversation**.

- Each run starts with a fresh context, so you avoid the problem of a long conversation overflowing the context.
- The agent decides "what to do next" by reading files such as `TODO.md` or `progress.md`.
- Each run does only one small piece of work, and updates the files when it finishes.

In Claude Code, you can apply the same idea by writing the default prompt for `/loop` in `.claude/loop.md`.

## Design checklist

Before you start running a loop, check the following.

- [ ] Is the goal written in a form that **can be checked mechanically**?
- [ ] Is the judgment made by **something other than the agent that did the work** (tests, scripts, a different model)?
- [ ] Is there a **limit** (number of turns, time, cost)?
- [ ] Is there a path to **report to a person** when the goal cannot be reached?
- [ ] Is progress **kept in files or Git** so the work can resume midway?
- [ ] Are **permissions minimal** for allowed operations (file writes, commands, sending data outside)?

:::caution[Watch the cost]
Loops keep using tokens even while nobody is watching.
`/goal` evaluations and `/loop` with short intervals in particular can run many times,
so start with small limits, measure the cost per run, and then expand (→ [Cost optimization](/ai-tech-notes/en/cost-roi/optimization/)).
:::

## Example in knowledge AI: a RAG evaluation loop

If you have an evaluation set from [RAG evaluation](/ai-tech-notes/en/rag/evaluation/), you can let a loop tune the retrieval settings.

```text
/goal The accuracy shown when running scripts/eval.py is 0.85 or higher,
and the average input token count is 4000 or less. Only change config/retrieval.yaml.
Stop after 15 turns and report the best settings and numbers at that point
```

- The evaluator model does not read files, so the condition is written so that **the evaluation script's results are printed every time**.
- Limit the files that may be changed to one, so the agent cannot rewrite the evaluation script or the test data itself.
  If the evaluation set can be rewritten, the improvement will only be fake.

## References

- [Run prompts on a schedule (/loop and scheduled runs)](https://code.claude.com/docs/en/scheduled-tasks) — Claude Code Docs
- [Goal (/goal)](https://code.claude.com/docs/en/goal) — Claude Code Docs
- [Routines / cloud scheduled tasks (/schedule)](https://code.claude.com/docs/en/routines) — Claude Code Docs
- [Hooks reference](https://code.claude.com/docs/en/hooks) / [Hooks guide](https://code.claude.com/docs/en/hooks-guide) — Claude Code Docs
- [Loop Engineering: Claude Code Loops, Routines & Workflows](https://blakecrosley.com/guides/loop-engineering) — Blake Crosley
- [Loop Engineering for Coding Agents: A Practical Guide](https://www.agentastic.dev/loop-engineering) — Agentastic
- [loop-engineering (a Skill for loops with verification gates)](https://github.com/selmakcby/loop-engineering) — GitHub
