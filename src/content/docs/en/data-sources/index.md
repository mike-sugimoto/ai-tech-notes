---
title: Data sources overview
description: Where internal knowledge lives (mainly Microsoft systems) and how to connect to it.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

Internal knowledge is spread across many systems. This section describes
**connection strategies for the main data sources, with a focus on Microsoft systems**.
(Google Workspace is out of scope for this site.)

## Target data sources

| Source | Main content | Example connection methods | Details |
| --- | --- | --- | --- |
| Network File Server | Office documents, PDFs, drawings | Copilot connector (File Share) / batch ingestion | [File Server](/ai-tech-notes/en/data-sources/file-server/) |
| Confluence | Wiki, specs, procedures | Official remote MCP / Copilot connector / REST API | [Confluence](/ai-tech-notes/en/data-sources/confluence/) |
| JIRA | Tickets, requirements, history | Official remote MCP / Copilot connector / REST API | [JIRA](/ai-tech-notes/en/data-sources/jira/) |
| GitHub | Code, PRs, issues | Official MCP server / Copilot connector / API | [GitHub](/ai-tech-notes/en/data-sources/github/) |
| SharePoint | Documents, internal portal | Retrieval API / Azure AI Search / Graph API | [SharePoint](/ai-tech-notes/en/data-sources/sharepoint/) |

## Basic connection strategy

```mermaid
flowchart LR
    SRC[Each data source] --> MODE{Update frequency and volume}
    MODE -->|Large and static| BATCH[Batch ingestion → RAG index]
    MODE -->|Freshness matters| LIVE["Fetch at run time via MCP / API"]
    BATCH --> IDX[(Index)]
    LIVE --> AGENT[Agent]
```

## Connection options (as of 2026)

A few years ago, the only option was "call each API and ingest the data yourself". Today, there are many **ready-made connection options**.
Before you build your own, check whether one of the following options meets your requirements.

| Connection option | How it works | How permissions are handled | Good for |
| --- | --- | --- | --- |
| **Copilot connector (Synced)** | Ingests external data into the Microsoft 365 index | Imports and applies the source system's ACLs (varies by connector) | Letting M365 Copilot / Copilot Studio search across sources |
| **Copilot connector (Federated)** | Fetches data at run time via MCP and does not index it | Fetches with the user's own permissions | Data where freshness is important |
| **Microsoft 365 Retrieval API** | An API that returns relevant text chunks from the same index that M365 Copilot uses | **Trimmed by the user's permissions at query time** | Using SharePoint / OneDrive / connector content for RAG from your own agent (no index of your own needed) |
| **Azure AI Search indexers** | Ingests from SharePoint, Blob, and so on at regular intervals and builds your own index | Supports ACL ingestion (partly in preview) | Fine-tuning search yourself (chunking, reranking, evaluation) |
| **Official remote MCP servers** | MCP servers provided by the vendor fetch and operate on data at run time | OAuth authorization as the user | Reading and operating on the current state of JIRA / Confluence / GitHub |
| **Build your own with APIs** | Fetch from each service's REST API / Graph API | You must fetch and apply ACLs yourself | When none of the above meets your requirements |

:::tip[More options that do not need your own index]
If you mainly use SharePoint, the Retrieval API lets you build RAG **without copying data, with permissions applied at query time**.
If you limit your own index to cases where you "want to fine-tune search quality" or "want to combine data from outside M365",
you can avoid [the problems of duplicated data](/ai-tech-notes/en/data-modeling/versioning/) and the work of syncing permissions.
:::

:::caution[End of Atlassian Data Center]
Atlassian has announced the **end of life (read-only) of its Data Center products, such as Jira and Confluence, on March 28, 2029**.
If you are building a new connection to an on-premises version, plan it together with a migration to Cloud.
:::

## Points that apply to all sources

- **Inherit permissions:** Apply the source system's access rights to answers as well
- **Remove duplicates:** The same document can exist in several sources → [Handling duplicates](/ai-tech-notes/en/data-modeling/versioning/)
- **Normalize:** After ingestion, [normalize to Markdown or similar formats](/ai-tech-notes/en/data-modeling/)
- **Incremental updates:** Re-ingest only the changes to keep costs down

## Data formats and features of each source

How accurately AI can work with data depends heavily on the **data format** it is stored in.
The basic policy is: **Markdown** for text, **CSV** for tables, and **metadata** for everything.
How to choose formats, conversion tools, and anti-patterns that apply to all sources are covered in [Data format policy](/ai-tech-notes/en/data-modeling/).

### Quick reference: what matters for each source

| Source | Markdown | CSV / tables | Where metadata comes from |
| --- | --- | --- | --- |
| File Server | Office → MD | Excel → extract to CSV | Folder / modified date / owner (thin → needs to be supplemented) |
| Confluence | Page → MD | Table → MD table / CSV | Space / labels / hierarchy (good quality) |
| JIRA | Description and comments = MD | Export to CSV | Fields (best, already structured) |
| GitHub | README / docs = MD (best) | Config = YAML/JSON, data = CSV | Path / repository / PR and issue labels |
| SharePoint | Office → MD | List → CSV / structured | Library columns (good quality) |

### Handling large data and capacity (all sources)

Each storage system has **limits on file size, item count, and storage**, so you cannot handle large data as-is.
The rule is to ingest a **narrowed-down** set based on the data's characteristics, not "everything".

- **Do not index huge files as a whole**. Put only extracted text, summaries, or the needed parts into the index
- Turn video, images, and scans into text with **transcription / OCR / alt text**
- Avoid full scans. Fetch with **incremental sync + paging**
- Decide what to ingest using **size / count thresholds**

Typical limits for each source (rough guide; they change, so check the latest official docs):

| Source | Examples of limits that matter |
| --- | --- |
| SharePoint | List view **5,000 items**, about 250 GB per file, about 25 TB per site |
| GitHub | **Blocked at 100 MB** per file (use Git LFS for large files), API rate limits |
| Confluence / JIRA | Attachment size limit (depends on environment), paging limit on search results |
| File Server | Depends on storage, but watch out for huge files such as video and CAD |

## Note: what does "exclude from the index" actually mean?

This section often uses phrases such as "exclude from the index" and "do not ingest".
Here we explain what processing these phrases actually mean.

### Background: "index" and "ingestion"

To make data searchable by RAG, you process the source data in the following order and **save it in a vector DB**.
This series of steps is called **ingestion**.

```mermaid
flowchart LR
    SRC[Each data source] --> LIST[List files / pages]
    LIST --> FILTER{"Ingestion filter<br/>extension / size / path / modified date"}
    FILTER -->|Excluded| SKIP["Skip<br/>= do not index"]
    FILTER -->|Included| EXT[Extract text]
    EXT --> CHUNK[Split into chunks]
    CHUNK --> EMB[Generate embeddings]
    EMB --> DB[("Vector DB = index")]
```

In other words, **"index" = the state of being stored in the DB as a search target**, and
**"exclude from the index / do not ingest" = reject it at the entrance filter of this ingestion, so it is not extracted, embedded, or saved (= nothing is done)**.

### How to "exclude" (filtering before ingestion)

Set **exclusion rules** in the ingestion job. Typical conditions:

- **Extension / type (MIME)**: reject non-targets such as `.zip` `.mp4` `.iso` `.dwg`
- **File size**: for example, "do not ingest anything over 25 MB"
- **Path / folder**: exclude `**/_archive/**`, `**/old/**`, and so on
- **Modified date**: "documents older than 5 years are excluded" (optional)
- **Naming rules / metadata and labels**: exclude items with a status such as `draft`

Example setup (a pseudo ingestion config file):

```yaml
ingest:
  include:
    extensions: [.md, .docx, .pdf, .csv, .txt]
  exclude:
    extensions: [.zip, .mp4, .iso, .dwg]   # Do not index video or binaries
    max_size_mb: 25                          # Do not ingest files larger than this
    path_globs: ["**/_archive/**", "**/old/**"]
    status_not_in: ["draft"]                 # Exclude drafts
  transform:
    extract_text: true        # Extract body text from docx/pdf, etc.
    ocr: true                 # Turn image PDFs into text with OCR
    summarize_over_tokens: 8000  # Summarize very long documents before indexing
```

### Excluding items that are already indexed

To remove something you already ingested, or when the source has been deleted, **delete the matching document from the vector DB**.

- Give each chunk a `doc_id` ([metadata](/ai-tech-notes/en/data-modeling/metadata/))
- When an item matches an exclusion rule, or the source is deleted or updated → **delete** the chunks with that `doc_id` **from the DB** (for updates, delete and then re-ingest)
- Running this as a regular job is **expiration sync** ([Sync jobs and expiration rules](/ai-tech-notes/en/data-modeling/versioning/#sync-jobs-and-expiration-rules))

### Glossary (vague phrase → actual processing)

| Phrase in the text | What you actually do |
| --- | --- |
| Exclude from the index / do not ingest | Skip it in the ingestion filter (no extraction, no saving) |
| Extract text | Pull the body text (MD/CSV) out of docx/pdf/xlsx, etc. |
| Summarize before indexing | After extraction, summarize long text with an LLM, then chunk and embed the summary |
| Transcription / OCR | Video and audio → transcription; image PDFs → OCR to get text |
| Incremental sync / paging | Re-ingest only the changes (modified date / delta) and fetch in pages |
| Expiration (reflect deletions at the source) | Detect deletions or updates at the source, and delete or re-ingest the matching `doc_id` in the DB |

Recommended formats, anti-patterns, and capacity handling for each source are covered on each source's page.

## References

- [Microsoft 365 Copilot connectors overview](https://learn.microsoft.com/microsoftsearch/connectors-overview) — Microsoft Learn
- [Copilot connectors gallery (Microsoft-provided)](https://learn.microsoft.com/microsoft-365/copilot/connectors/connectors-gallery-microsoft) — Microsoft Learn
- [Retrieval API overview](https://learn.microsoft.com/microsoft-365-copilot/extensibility/api-reference/retrieval-api-overview) — Microsoft Learn
- [Index data from SharePoint document libraries](https://learn.microsoft.com/azure/search/search-howto-index-sharepoint-online) — Microsoft Learn
- [Data Center end of life](https://www.atlassian.com/licensing/data-center-end-of-life) — Atlassian
