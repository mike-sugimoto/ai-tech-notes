---
title: SharePoint
description: Ingesting internal portals and document libraries (Microsoft Graph).
sidebar:
  order: 6
lastUpdated: 2026-11-27
---

SharePoint (and OneDrive for Business) is the center of internal portals and document libraries.
You can access it through the **Microsoft Graph API** and make use of its metadata columns.

## Key points

- Use **document library columns (metadata)** for search filters
- Extract text from Office documents → [normalize to Markdown](/ai-tech-notes/en/data-modeling/)
- Respect permissions per site / library (the Graph permission model)

## Connection options

Microsoft itself provides several RAG-oriented ways to connect to SharePoint, so there are more and more cases where **you do not need to build your own index**.

```mermaid
flowchart TB
    SP[(SharePoint / OneDrive)] --> A["M365 semantic index<br/>shared with Copilot"]
    A --> R["Retrieval API<br/>fetch from your own agent"]
    A --> CS[Copilot Studio<br/>knowledge source]
    SP --> AIS[Azure AI Search<br/>SharePoint indexer]
    AIS --> OWN[(Your own index)]
```

| Method | How it works | Permissions | Good for |
| --- | --- | --- | --- |
| **Retrieval API** | Gets relevant text from the same index that M365 Copilot uses | **Trimmed by the user's permissions at query time** | Using SharePoint for RAG in your own agent. No index or permission sync needed |
| **Copilot Studio knowledge source** | Specify sites / folders for grounding | The user's permissions apply | Building agents with no code |
| **Azure AI Search SharePoint indexer** | Ingests document libraries and builds your own index | Supports ACL ingestion (preview) | Fine-tuning search, combining with data outside M365 |
| **Build your own with the Graph API** | Get changes with delta queries into your own index | You fetch and apply permissions yourself | When none of the above meets your requirements |

:::tip[Consider the Retrieval API first]
If you copy data into your own index, permission changes in SharePoint are not passed along automatically, so you need to build permission sync yourself.
The Retrieval API evaluates permissions at query time, so it does not have this problem.
To use it, you need a Microsoft 365 Copilot license or pay-as-you-go billing (partly in preview).
:::

## Cautions

- In large tenants, **incremental sync (delta queries)** is a must
- There is version history, so **index only the latest version** ([Handling duplicates](/ai-tech-notes/en/data-modeling/versioning/))
- Watch out for throttling (rate limits)

## Recommended data formats

SharePoint's **document library columns (metadata)** are powerful. Besides format conversion,
how well you use these columns changes search accuracy.

| Element | Recommended handling |
| --- | --- |
| Library columns (department / type / review status, etc.) | Use as-is as **metadata** (the axes for search filters) |
| Office documents | **Convert to Markdown**, keeping the structure |
| SharePoint lists | Ingest as **CSV / structured data** |
| Diagrams and tables | Add alt text and tables (MD/CSV) alongside |

## Anti-patterns

| Anti-pattern | Why it is bad | Countermeasure |
| --- | --- | --- |
| Excel used as "graph paper", merged cells | Tables break and cannot be structured | Shape into a data table and convert to CSV |
| Metadata columns not set / not used | Filtering does not work | Define required columns and make rules for using them |
| Meaning hidden in the folder hierarchy | It is not treated as metadata | Move it to columns (metadata) |
| Indexing without distinguishing version history | Old versions mix in and accuracy drops | Index only the latest version |

## Capacity, limits, and handling large data

SharePoint Online has several limits, and **for large libraries they directly affect ingestion design**.

| Item | Typical limit (rough guide) |
| --- | --- |
| Maximum size of one file | About 250 GB |
| Items in a library / list | Up to about 30 million |
| **List view threshold** | **5,000 items** (the maximum you can list / filter at once) |
| Site storage | Up to about 25 TB per site |
| Total tenant storage | 1 TB + (number of licensed users × 10 GB) + purchased storage |

:::caution[The biggest pitfall is the "5,000-item threshold"]
If you naively list or filter a library with more than 5,000 items, you get an error.
**Filtering on indexed columns** and **paging** are required.
:::

Guidelines for handling large data:

- Avoid full scans with **incremental sync (delta queries)**
- Fetch with **paging**, and filter on **indexed columns** to stay under the 5,000 threshold
- For large files (video, large PDFs, CAD, etc.), **do not index the whole body**; extract only text / summaries (transcribe video)
- Set up a filter that **excludes files from ingestion by size threshold**
- Prepare for throttling (rate limits): ingest with backoff + nightly batches

:::note
Limits change with service updates. Always check Microsoft's latest official documentation before you implement.
:::

## References

- [Retrieval API overview](https://learn.microsoft.com/microsoft-365-copilot/extensibility/api-reference/retrieval-api-overview) — Microsoft Learn
- [Index data from SharePoint document libraries](https://learn.microsoft.com/azure/search/search-howto-index-sharepoint-online) — Microsoft Learn
- [SharePoint ACL ingestion with indexers](https://learn.microsoft.com/azure/search/search-indexer-sharepoint-access-control-lists) — Microsoft Learn
- [Use delta query to track changes in Microsoft Graph data](https://learn.microsoft.com/graph/delta-query-overview) — Microsoft Learn
- [Microsoft Graph throttling guidance](https://learn.microsoft.com/graph/throttling) — Microsoft Learn
- [SharePoint limits](https://learn.microsoft.com/office365/servicedescriptions/sharepoint-online-service-description/sharepoint-online-limits) — Microsoft Learn
- [Add SharePoint as a knowledge source (Copilot Studio)](https://learn.microsoft.com/en-us/microsoft-copilot-studio/knowledge-add-sharepoint) — Microsoft Learn
