---
title: Versioning and handling duplicates
description: Decide one latest version and keep old versions and copies out of the index. The pitfalls of copies made for AI, status management, duplicate detection, sync jobs, and propagating deletions.
sidebar:
  label: Versioning
  order: 4
lastUpdated: 2026-11-28
---

One of the most common causes of lower accuracy in knowledge AI is **old versions and copies mixed into the index**.
This page first looks at why this happens, then covers a design that keeps each version unique
and a sync mechanism that keeps the index following the original data.

## What happens — the pitfall of copies made for AI

"Copy the data to another place so the AI can read it" —
this looks convenient, but it is a typical anti-pattern that creates **duplicates and version mismatches** and leads to contradictory answers and lower accuracy.

```mermaid
flowchart TB
    SRC[Original data] -->|Copy| AISTORE[Copy for AI]
    SRC -->|Update| SRC2[Original data v2]
    AISTORE -.Stays old.-> STALE[Stale copy]
    SRC2 --> IDX1[(Index: new)]
    STALE --> IDX2[(Index: old)]
    IDX1 & IDX2 --> CONFLICT[Contradictory answers]
```

- The original is updated, but the copy stays old → **answers use old information**
- The same content is indexed in several versions → **search results are split and accuracy drops**
- Nobody knows which one is official → **loss of trust**

## Principle: one source of primary information (Single Source of Truth)

```mermaid
flowchart TB
    SSOT[Official version: managed in one place] --> IDX[(Index: latest version only)]
    OLD[Old versions] -. Excluded .-> IDX
    COPY[Copies / duplicates] -. Excluded .-> IDX
    SSOT --> REF[Other systems reference it<br/>and do not copy it]
```

| Countermeasure | Details |
| --- | --- |
| Reference by default | Reference the original instead of copying it ([Data sources](/ai-tech-notes/en/data-sources/)) |
| Don't keep an index at all | **Fetch directly from the original**: the Retrieval API for SharePoint, the official MCP for JIRA and others ([Connection options](/ai-tech-notes/en/data-sources/#connection-options-as-of-2026)) |
| Decide one official version | Decide where the official version of each document lives, and put a **link** elsewhere instead of a copy |
| Index only the latest version | Check the document's status and version, and index only the latest published version (see below) |
| Sync + propagate deletions | Keep reflecting updates and deletions in the original into the index ([Sync jobs and expiration rules](#sync-jobs-and-expiration-rules)) |

## Decide the document status (lifecycle)

Make it clear "which document statuses go into the index".

```mermaid
flowchart LR
    D[draft<br/>Draft] --> R[review<br/>In review]
    R --> P[published<br/>Published, official]
    P --> P2[published<br/>Revised version]
    P2 --> A[archived<br/>Retired]
```

| Status | Index | Notes |
| --- | --- | --- |
| draft / review | Don't include | Don't let the AI answer with information that is not final |
| published | **Include (only the latest one version)** | When revised, delete the old version's chunks and replace them |
| archived | Don't include (or use a separate index) | If people need to look up "past rules", search them explicitly, separate from normal search |

## How each source system handles the "latest version"

| Source | Versioning mechanism | Handling in the index |
| --- | --- | --- |
| SharePoint | Version history per file (same URL) | If you get only the current version, it is automatically the latest. **Copies saved under another name** cause duplicates |
| Confluence | Page version history, drafts, archives | Only the latest published version. Exclude archived spaces and pages |
| GitHub | Branches, tags | Only the content of the default branch (main). Pin release-specific documents with tags |
| File Server | No mechanism (distinguished by file name) | It is hard to determine the version from names like `_v2` or "final". Decide on an official folder and limit indexing to it |

## Key points for implementation

| Measure | Details |
| --- | --- |
| Mark the official version | Identify the official version with `status: published` / `canonical: true` |
| Index only the latest version | Use `version` / `updated_at` to take only the latest |
| Remove duplicates | Detect identical documents by a hash of the content, and "almost identical" documents by similarity, then merge them |
| Propagate expiration | When the original is updated or deleted, update the index too (incremental sync) |
| Unique source | `source_url` leads uniquely to the original text |

### How to detect duplicates

| Type | Detection method | Example |
| --- | --- | --- |
| Exact match | Compare hashes of the body (after normalization) | The same file is placed in two folders |
| Near match | Similarity (cosine similarity of embeddings, MinHash, etc.) above a threshold | Versions that differ only in the date, copies with only formatting fixes |
| Choosing the official version | Within a duplicate group, pick one official version based on `status`, storage location, and update date | Remove the others from the index and ask the owner to clean them up |

When you detect duplicates, **don't delete them automatically. First list them and check with the owners.**
If you delete the official version by mistake, the AI can no longer answer.

## Sync jobs and expiration rules

"Don't copy" is the ideal, but RAG ends up keeping **an index (a kind of copy)** anyway.
What matters is **keeping the index following the original data**. The common pattern for every source is as follows.

```mermaid
flowchart LR
    SRC[Original data] --> DET[Detect changes<br/>add/update/delete]
    DET --> UP[upsert: re-insert by doc_id]
    DET --> DEL[delete: remove that doc_id from the index]
    UP --> IDX[(Index)]
    DEL --> IDX
    REC[Regular reconciliation<br/>compare existing source IDs with index IDs] --> IDX
```

- **Stable doc_id:** Use the **immutable ID** from the original system as the doc_id (don't use paths or display names).
  Give each chunk a doc_id so you can delete and replace them together per document
- **upsert (idempotent):** When updating, delete the old chunks and then insert again (prevents duplicates and is safe to rerun)
- **Propagating deletions (expiration):** Detect deletions, archiving, and permission changes in the original and reflect them in the index.
  A method that looks only at update times **cannot detect deletions**, so also pick up deletions with something like a delta API
- **Reconciliation (inventory):** To catch deletions you missed, regularly compare "the set of IDs that exist in the original" with "the set of IDs in the index" and delete the difference
- **Event-driven or polling:** Reflect changes immediately with webhooks, or get differences with a regular batch

### Change detection by source (key points)

| Source | Change detection | Deletion detection | Real-time integration | Stable key |
| --- | --- | --- | --- | --- |
| SharePoint | Graph **delta query** | The `deleted` facet in delta | Graph change notifications (webhook) | driveItem / list item ID |
| Network File Server | Compare a manifest of update time + size + **content hash** | Difference in a full listing (present last time, missing now → deleted) | NTFS change journal (USN) / FileSystemWatcher | Content hash (paths are unstable) |
| Confluence | CQL `lastmodified` + `version.number` | Compare existing page IDs with index IDs | Confluence **webhook** | content id |
| JIRA | JQL `updated >= ...` (with the new search API) | Compare with existing issue IDs | Jira **webhook** | issue id |
| GitHub | Commit diff (since the commit of the last sync) | Deleted files included in the diff | GitHub **webhook** (push) | Repository + path (or blob SHA) |

### Concrete examples by source

#### SharePoint (Microsoft Graph)

- **Delta query:** Call `/delta` on a library/list to get all **additions, updates, and deletions** since the last deltaLink token.
  Deletions come back with the `deleted` facet, so delete the index chunks for that ID.
- **Versions:** Items have version history → **index only the latest version**. Use `eTag` / `cTag` to detect content changes.
- **Real-time:** Use Graph change notifications (subscription / webhook) for near-real-time sync. At large scale, combining them with delta is the standard approach.
- **Single official version:** Decide "SharePoint holds the official version of this document", and put a **link** elsewhere instead of a copy.

#### Network File Server (SMB / Windows shares)

The problem is that there is no change feed, so you need your own detection.

- **Manifest method (common):** Save `path → (update time, size, content hash)` from the last run.
  Detect differences by crawling, and delete from the index **paths that have disappeared = deleted**.
- **NTFS change journal (USN Journal) / FileSystemWatcher:** More immediate, more advanced event detection.
- **Key design:** File paths change when files are renamed or moved, so they are unstable. **Using the content hash as the doc_id** makes it robust to moves,
  and also removes duplicates at the same time (same hash = duplicate, merged into one item).
- **Single official version:** If possible, move primary information to a managed place such as Confluence / SharePoint and shrink the file server.

#### Confluence

- **Incremental fetch:** Use CQL (for example `lastmodified >= "2026/01/01 00:00"`) to get only updated pages. Use `version.number` to determine the version and index only the latest.
- **Deletion/archiving:** Deletions can be hard to pick up through the API → get **the set of existing page IDs** per space,
  compare it with the set of IDs in the index, and delete the difference (reconciliation). Also reflect the trash and archives.
- **Real-time:** Use Confluence **webhooks** (page_created / updated / removed / trashed) for event-driven sync.
- **Single official version:** Treat the wiki as "the official home of procedures and specs", and **link** to the pages from elsewhere (don't redistribute them as PDFs, etc.).

:::tip[Common key point]
**Missed deletions** are the most common failure. Use both **events (webhook / delta) and regular reconciliation**
to prevent "deleted or outdated information staying in the index".
:::

## Checklist

- [ ] Is the same document duplicated across several sources or paths? (Example: Copilot knowledge from SharePoint, and the same document also registered in your own index)
- [ ] Do copies made for AI keep up with updates to the original?
- [ ] Do old versions or drafts appear in search?
- [ ] Are deletions, archiving, and permission changes reflected in the index? (With how much delay?)
- [ ] Is there a person in charge of checking and cleaning up when duplicates are detected?

:::caution
Even if you have no choice but to copy data, always design **sync jobs and expiration rules** together with it.
:::

## References

- [Use delta query to track changes in Microsoft Graph data](https://learn.microsoft.com/graph/delta-query-overview) — Microsoft Learn
- [Microsoft Graph change notifications overview](https://learn.microsoft.com/graph/change-notifications-overview) — Microsoft Learn
- [Versioning in SharePoint](https://learn.microsoft.com/sharepoint/document-library-version-history-limits) — Microsoft Learn
- [Retrieval API overview](https://learn.microsoft.com/microsoft-365-copilot/extensibility/api-reference/retrieval-api-overview) — Microsoft Learn
- [Change journals (NTFS USN)](https://learn.microsoft.com/windows/win32/fileio/change-journals) — Microsoft Learn
- [Advanced searching using CQL](https://developer.atlassian.com/cloud/confluence/advanced-searching-using-cql/) — Atlassian Developer
- [Confluence webhooks](https://developer.atlassian.com/cloud/confluence/modules/webhook/) — Atlassian Developer
