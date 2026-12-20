---
title: Agent memory and RAG
description: How "file-system memory" that agents read and write themselves works, and how to decide between using it, RAG, or both.
sidebar:
  label: Agent memory
  order: 6
lastUpdated: 2026-11-28
---

RAG is a mechanism where "**AI reads documents that people prepared**".
In contrast, what spread in 2026 is memory that **the AI agent itself writes and reads back later**.
In Anthropic's Claude Managed Agents, memory is **mounted as a file system**,
and the agent handles it with its usual file operations (read, write, search).

The idea is "you don't need to build a vector DB, an embedding pipeline, or a search API; just write to files and read them".
Some people even call it "a replacement for RAG". However, **it cannot replace everything**.
This page sorts out how it works and its limits, and decides when to use it versus RAG.

## Differences between RAG and memory

| Aspect | RAG (index search) | Agent memory (file-based) |
| --- | --- | --- |
| Who writes | People and sync processes (the agent only reads) | **The agent itself** (people and APIs can also write) |
| Content | Large amounts of original documents such as policies, specifications, and wikis | Small amounts of knowledge such as lessons learned, corrections, preferences, and work progress |
| How to find things | Semantic search with embeddings + keywords | Listing files, grep, opening and reading files |
| Typical scale | Tens of thousands to millions of chunks | Tens to thousands of files (with limits, described below) |
| Updates | Reflected by sync batches (with delay) | Reflected immediately during the conversation |
| Main risks | Old versions mixed in, missed documents | Wrong knowledge taking root, contamination by prompt injection |

In short, RAG is a mechanism for **looking things up in the organization's "library"**, and memory is **the agent's "work notebook"**.

## How it works (Claude Managed Agents example)

Memory for Managed Agents became available as a public beta in April 2026 (still in beta as of November 2026).

```mermaid
flowchart LR
    subgraph Session["Agent session"]
        direction TB
        A[Agent] -->|read and write<br/>with normal file operations| FS["/mnt/memory/store-name/"]
    end
    FS <-->|sync| MS[(Memory store<br/>a set of text documents)]
    MS --> V[(Version history<br/>of all changes)]
    O[Another session<br/>another agent] <-->|shared| MS
```

| Element | Description |
| --- | --- |
| Memory store | A workspace-level "set of text documents optimized for Claude". You create it with a name and description, and the description is passed to the agent |
| Mount | If you specify it when creating a session, it appears at `/mnt/memory/<store-name>/`. You cannot attach or detach it later on a running session |
| Operations | The agent reads and writes with its standard file operation tools, not with special tools |
| Access rights | Set `read_write` (default) or `read_only` per store. Enforced at the file system layer |
| Sharing | One store can be used by multiple agents and sessions at the same time. Example: company-wide store is read-only, per-user stores are read-write |
| History | Every change leaves an immutable version. You can track which agent and session wrote it |
| Undo | There is no dedicated "restore" API; you get an old version and write its content back |
| Redaction | Leaked secrets or personal information can be removed from past versions while keeping the audit record (redact) |

### Limits (documentation as of November 2026)

| Item | Limit |
| --- | --- |
| One memory (one file) | 100 kB (about 25,000 tokens) |
| Memories per store | 10,000 |
| Stores attached to one session | 8 |
| Version history retention | 30 days (the latest version of an active memory is always kept) |

The official documentation also recommends "**many small files rather than a few large files**".
The limit of 10,000 files per store also shows that **putting hundreds of thousands of internal documents there as is is not an intended use**.

### Reported effects

In Anthropic's announcement, adopting companies reported the following numbers (all are **self-reported by the companies**, and the conditions are not published).

- **Rakuten:** Replaced its own search platform with memory; first-response errors down 97%, cost down 27%, latency down 34%
- **Wisedocs:** Document verification work 30% faster

Also, an Anthropic article on harness design reports that **just giving Sonnet 4.5 a memory folder** raised the accuracy on a browsing research benchmark (BrowseComp-Plus) from 60.4% to 67.2%.

## Deciding which to use

Check from the top, and choose the approach in the first row that applies.

| Step | What to check | Yes → | No → |
| --- | --- | --- | --- |
| 1 | Is the target **a large number of documents whose originals live elsewhere** (policies, specifications, wikis)? | **RAG** | Go to 2 |
| 2 | Is the target **knowledge the agent gained while working** (corrections, preferences, reasons for decisions)? | **Memory (read-write)** | Go to 3 |
| 3 | Is the target **a small amount of reference information you want to show almost entirely every time** (glossary, procedures, decision criteria)? | **Memory (read-only)** or CLAUDE.md / Skill | Go to 4 |
| 4 | Is the target **the latest state** (tickets, inventory, approval status)? | **MCP** (→ [RAG vs. MCP](/ai-tech-notes/en/mcp/rag-vs-mcp/)) | RAG |

### Common combined pattern

In practice, it is not "one or the other". The basic approach is to combine them: **look up the originals with RAG, and keep lessons in memory**.

```mermaid
flowchart LR
    Q[Question] --> AG[Agent]
    AG -->|1. Read first| MEM[(Memory<br/>past corrections,<br/>notes per department)]
    AG -->|2. Search originals| RAG[(RAG index<br/>policies, specifications)]
    AG --> ANS[Answer with sources]
    FB[User correction] -->|3. Write the lesson| MEM
```

Example: In an internal Q&A agent, a user corrects it: "That policy was abolished in the 2025 edition. Look at the XX policy now."

- **Fixing the original** (revising or abolishing the policy) is done by the owner of the original, and is reflected in the RAG index.
- **The agent's lesson** ("for this question, prioritize the XX policy") is written to memory, and is applied starting from answers to the next user.

Whether to remember corrections per user or share them with everyone is designed through how you split stores and set access rights.

## Cautions

:::caution[Do not copy originals into memory]
If you copy the body of policies or specifications into memory, the original and memory are **managed in two places**,
and old content remains even after the original is revised (→ [Duplicate version problem](/ai-tech-notes/en/data-modeling/versioning/)).
In memory, write **"which original to look at" and "what to watch out for"**, and look up the body with RAG.
:::

- **Prepare for contamination:** When handling untrusted input such as external documents or emails, the official documentation itself warns that prompt injection may write malicious content into memory. Make shared reference stores `read_only`, and separate writable stores by user and purpose.
- **Prepare for degradation:** Wrong or outdated knowledge also stays. Review it regularly, and merge or delete entries. Make sure the change history (versions) can be used for audits.
- **Check regulations and contracts:** In the documentation as of November 2026, memory for Managed Agents is not covered by ZDR (a contract where data is not retained) or HIPAA (for ZDR, excluding self-hosted setups). Check the latest scope before handling confidential data.
- **Include it in evaluation:** With memory, answers to the same question change over time. Measure the evaluation set from [RAG evaluation](/ai-tech-notes/en/rag/evaluation/) **both with empty memory and after memory has built up**.

## References

- [Built-in memory for Claude Managed Agents](https://claude.com/blog/claude-managed-agents-memory) — Anthropic (2026-04-23)
- [Managed Agents — Memory](https://platform.claude.com/docs/en/managed-agents/memory) — Claude Platform Docs
- [Agent Harness Design: 3 Patterns for Harnessing Claude's Intelligence](https://claude.com/resources/articles/harnessing-claudes-intelligence) — Anthropic (2026-04-02)
- [Knowledge and Memory Beyond RAG](https://medium.com/@Micheal-Lanham/knowledge-and-memory-beyond-rag-why-2026-agents-need-a-write-path-not-just-a-retriever-ae2547b7ffe9) — Micheal Lanham (Medium)
