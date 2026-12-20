---
title: Network File Server
description: Ingesting Office documents and PDFs from shared file servers.
sidebar:
  label: File Server
  order: 2
lastUpdated: 2026-11-27
---

Shared file servers (SMB / Windows shares) collect Office documents, PDFs, drawings, and more.
They typically hold **a lot of unstructured data with little metadata**.

## Ingestion flow

```mermaid
flowchart LR
    FS[(File Server)] --> CRAWL[Crawl / list]
    CRAWL --> EXT["Extract text<br/>docx/xlsx/pptx/pdf"]
    EXT --> MD[Normalize to Markdown]
    MD --> META["Add metadata<br/>path / modified date / owner"]
    META --> IDX[(Index)]
```

## Key points and cautions

- **Extraction quality is everything:** Scanned PDFs need OCR. Tables and figures are easily lost
- **Thin metadata:** Use folder structure, modified date, and owner as supporting metadata
- **A breeding ground for duplicates:** The `final_v2_really_final.docx` problem → [Handling duplicates](/ai-tech-notes/en/data-modeling/versioning/)
- **Permissions:** Apply NTFS / share permissions to access control on the index

## Connection options

| Option | What it does | Notes |
| --- | --- | --- |
| **Copilot connector (File Share)** | Install the connector agent on an internal Windows server and ingest file shares into the M365 index | The read account needs read access to all files. Check in advance how NTFS permissions map to Entra ID users and groups |
| **Migrate to SharePoint / Azure Files, then connect** | Move the file server itself to the cloud and use the cloud-side connection options | You can clean up duplicates and old files during migration. The best approach in the long run |
| **Your own crawler** | List and extract SMB shares into your own index | You must fetch NTFS ACLs and map them to Entra ID identities yourself |

:::caution[Do not "copy" files to the cloud just to index them]
If you copy the file server's content to Blob storage or similar just for indexing,
you start **managing two copies (and they drift apart)**. If you copy, treat it as a "migration" and retire the original, or choose a method that reads the original directly.
→ [Versioning and handling duplicates](/ai-tech-notes/en/data-modeling/versioning/)
:::

## Recommendations

- If possible, move primary information to [Markdown-centered](/ai-tech-notes/en/data-modeling/) management, or to SharePoint
- Reduce cost with incremental crawling (based on modified date)
- To extract text from Office files and PDFs, use **layout analysis** that keeps headings and tables (such as Azure AI Document Intelligence) → [Chunking strategy](/ai-tech-notes/en/rag/chunking/)

## Recommended data formats

The File Server holds a lot of unstructured data, so **the quality of conversion directly becomes the accuracy**.

| Source data | Recommended handling |
| --- | --- |
| Word / PowerPoint (docx/pptx) | **Convert to Markdown**, keeping the heading structure |
| Excel (xlsx) | **Extract as CSV**. Shape it so that 1 row = 1 record |
| PDF (text) | Extract text → convert to Markdown |
| Drawings, scanned PDFs | Turn into text with OCR and add alt text |

- Metadata is thin, so convert **folder structure, file naming rules, modified date, and owner** into supporting metadata
- In the medium to long term, accuracy becomes more stable if you move frequently referenced primary information to **Markdown + metadata** management

## Anti-patterns

| Anti-pattern | Why it is bad | Countermeasure |
| --- | --- | --- |
| `final_v2_really_final.docx` | Duplicate versions flood the index and answers use old information | Keep one source of truth ([Handling duplicates](/ai-tech-notes/en/data-modeling/versioning/)) |
| Excel used as "graph paper", merged cells | Tables break and cannot be turned into CSV | Stop using Excel for layout; shape it into a data table |
| Scanned PDFs (images only) | No text, so they cannot be searched | OCR, or convert the original to MD if possible |
| Password-protected files, proprietary binaries | Text cannot be extracted | Remove protection / convert to a standard format before ingesting |
| Meaning hidden in the folder hierarchy | It is not treated as metadata | Map the hierarchy to tags / metadata |

## Handling large data

File servers often contain **huge files** such as video, CAD drawings, and high-resolution PDFs.

- **Do not index large files as a whole**. Put only extracted text, summaries, or the needed pages into the index
- **Transcribe** video and audio into text
- Decide what to ingest with a **size threshold**, and exclude huge binaries
- Avoid full rescans. Keep costs down with **incremental crawling based on modified date**

## References

- [File share Microsoft 365 Copilot connector](https://learn.microsoft.com/microsoftsearch/fileshare-connector) — Microsoft Learn
- [What is Azure AI Document Intelligence?](https://learn.microsoft.com/azure/ai-services/document-intelligence/overview) — Microsoft Learn
