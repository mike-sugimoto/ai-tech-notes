---
title: Adding metadata
description: A standard metadata schema (required / optional) that supports search filtering, permissions, and source citation, and how to automate adding it.
sidebar:
  order: 2
lastUpdated: 2026-11-27
---

Metadata is the foundation for **search filtering, access control, and source citation**.
If you index only the body text, you lose "when, whose, and which version", and accuracy drops.

## Proposed standard schema (required / optional)

Start with the following fields and add more depending on your use case.

### Required

| Field | Type | Purpose | Example |
| --- | --- | --- | --- |
| `doc_id` | String | Unique identifier of the document. Used to track updates and deletions | `sp:site-hr/doc-12345` |
| `source_url` | URL | Source link (URL in the **original system**) | `https://contoso.sharepoint.com/...` |
| `title` | String | Display and search | `How to apply for a business trip` |
| `updated_at` | Date-time | Filtering, sorting, and display by freshness | `2026-04-01T09:00:00Z` |
| `status` | Enum | Decides whether it is the latest, official version (`draft` / `published` / `archived`) | `published` |
| `acl` | Array of strings | IDs of users/groups that can view it. Used for **permission filtering at search time** | `["grp:hr-all"]` |

### Optional (recommended)

| Field | Type | Purpose |
| --- | --- | --- |
| `doc_type` | Enum | Filter by type (spec / procedure / meeting notes / FAQ, etc.) |
| `owner` / `team` | String | Who is responsible, filtering by department |
| `tags` | Array of enums | Filtering by topic → [YAML tags](/ai-tech-notes/en/data-modeling/yaml-tags/) |
| `version` | String/number | Identifies the version → [Versioning](/ai-tech-notes/en/data-modeling/versioning/) |
| `language` | String | Routing multilingual documents |
| `summary` | String | Summary of the document (used for displaying search results and for [contextual chunks](/ai-tech-notes/en/rag/chunking/#contextual-chunks-contextual-retrieval)) |
| `valid_until` | Date | Expiration management for rules and notices that have an end date |

:::tip[Make values "choose from a list"]
If `doc_type` and `tags` are free text, you get variations like "procedure doc", "procedure", and "manual", and filtering stops working.
Make people **choose from a list of allowed values (an enum)**.
:::

## Pass metadata down to chunks

```mermaid
flowchart LR
    DOC[Document metadata] --> CH1[Chunk 1<br/>+ heading path]
    DOC --> CH2[Chunk 2<br/>+ heading path]
    CH1 --> IDX[(Index<br/>with metadata)]
    CH2 --> IDX
    IDX --> FILTER[Filter at search time]
```

- Pass the document metadata down to each chunk and add the **heading path** (chapter > section) to make source citations precise
- An example of one chunk stored in the index:

```json
{
  "chunk_id": "sp:site-hr/doc-12345#3",
  "doc_id": "sp:site-hr/doc-12345",
  "title": "How to apply for a business trip",
  "heading_path": "How to apply for a business trip > 2. Application deadline",
  "content": "Apply for a business trip at least 5 business days before departure...",
  "source_url": "https://contoso.sharepoint.com/sites/hr/...",
  "updated_at": "2026-04-01T09:00:00Z",
  "status": "published",
  "doc_type": "procedure",
  "tags": ["general-affairs", "application"],
  "acl": ["grp:hr-all", "grp:all-employees"]
}
```

## Settings on the search platform

Metadata can be used in search only after you set it as **filterable** in the index schema.

| Setting | Target fields | Notes |
| --- | --- | --- |
| Filterable | `status`, `doc_type`, `team`, `tags`, `acl`, `updated_at` | String filters use exact match. Spelling variations cause misses |
| Sortable | `updated_at` | Used to show newest first |
| Facetable | `doc_type`, `tags` | For showing "count per type" on the search screen |
| Searchable | `title`, `content`, `summary` | You don't need to make every metadata field searchable |

In Azure AI Search and similar services, **changing attributes later may require rebuilding the index**. Settle the design first.

## Automating metadata

Adding all metadata by hand is not realistic. Automate it in the following order.

| Source | Fields you can automate | Method |
| --- | --- | --- |
| Attributes in the original system | `doc_id`, `source_url`, `title`, `updated_at`, `owner`, `acl` | Get them from connectors and APIs (the most reliable) |
| Storage location and naming rules | `team`, `doc_type` | Convert using a mapping table of folders / sites / spaces |
| Body content | `summary`, `tags`, `doc_type` | Extract with an LLM. **Fix the choices with structured output** so it cannot output values outside the vocabulary |

- For tags and types added by an LLM, have people spot-check a sample, measure the accuracy, and only then apply it to all documents
- Never let an LLM guess attributes from the original system (especially permissions). Always get them from the system

## References

- [Create an index in Azure AI Search (field attributes)](https://learn.microsoft.com/azure/search/search-how-to-create-search-index) — Microsoft Learn
- [Faceted navigation in Azure AI Search](https://learn.microsoft.com/azure/search/search-faceted-navigation) — Microsoft Learn
- [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) — Claude Platform Docs
