---
title: Data format policy
description: How to think about data formats that AI handles well (Markdown recommended, CSV for tables), and how to choose tools that convert Office files and PDFs.
sidebar:
  order: 1
lastUpdated: 2026-11-27
---

How accurately AI can handle your data depends heavily on **the quality of the data format**.
This section covers recommended formats, metadata, tags, and versioning.

## Why we recommend Markdown

| Aspect | Advantages of Markdown |
| --- | --- |
| Structure | The heading hierarchy works well with chunk splitting → [Chunking strategy](/ai-tech-notes/en/rag/chunking/) |
| Lightweight | No decoration or layout information, so there is little noise and it uses tokens efficiently |
| Fit with LLMs | LLMs have been trained on a lot of Markdown, so they easily understand headings, tables, and code blocks correctly |
| Change tracking | Easy to version and review with Git |
| Portability | Easy to convert for other systems |

## Recommended format for each content type

| Content type | Recommended format | Reason |
| --- | --- | --- |
| Text, procedures, specs, FAQs | **Markdown** | Heading structure works very well with chunks, lightweight, easy to track changes |
| Tables, lists, master data, settings | **CSV** (Markdown tables for small tables) | "One row = one record" makes the meaning clear and is easy to search in a structured way |
| Strictly structured data, configuration | JSON / YAML | Has a schema and suits machine processing |
| Diagrams, images | Image + **descriptive text** (or a text diagram such as Mermaid) | With images alone, the content does not get into the search index |
| (For all of the above) supporting information | **+ metadata** | Source, update date, permissions, and tags make filtering and source citation work → [Metadata](/ai-tech-notes/en/data-modeling/metadata/) |

### Handling table data

- The most important thing is to **keep the link between headers and values (one row = one record)**. A chunk that contains only rows loses the meaning of the columns
- For large tables, **expand each row (or every few rows) into text like "column name: value"** before indexing. This makes them easier to hit in search
- For tables that need totals or comparisons (such as a sales list), it is more accurate to **look them up as structured data with SQL or a tool** than to have RAG search for them

### Handling diagrams and images

The main models in 2026 can read images, but **only text goes into the search index**.

- Add **a description (alt text)** to diagrams. If you draw flowcharts and architecture diagrams as text diagrams such as Mermaid, they work well for both search and change tracking
- You can also have a multimodal LLM generate descriptions of diagrams automatically during ingestion (decide after evaluating cost and accuracy)

## The recommended shape of data

```mermaid
flowchart LR
    RAW[Various documents<br/>docx / pptx / pdf / html] --> CONV[Convert to Markdown<br/>with a conversion tool]
    CONV --> FM[YAML front matter<br/>metadata and tags]
    FM --> BODY[Body<br/>keeps heading structure]
    BODY --> IDX[(Index)]
```

## Tools that convert Office files and PDFs to Markdown

| Tool | Type | Strengths | Cautions |
| --- | --- | --- | --- |
| **MarkItDown** (Microsoft) | OSS (Python) | Easily converts many formats, such as Word / Excel / PowerPoint / PDF, to Markdown | Limited ability to reproduce complex PDF layouts and tables. Sanitize untrusted input first |
| **Docling** | OSS (Python, LF AI & Data) | Strong at PDF layout analysis and restoring table structure. Outputs Markdown / JSON | Processing is fairly heavy (faster with a GPU) |
| **Pandoc** | OSS (CLI) | Reliable conversion between structured documents such as docx and HTML | Not good at converting from PDF |
| **Azure AI Document Intelligence** (Layout) | Managed | OCR for scanned PDFs, Markdown output that keeps headings and tables | Pay-as-you-go per page |
| **Conversion with a multimodal LLM** | API | Reads pages with diagrams and complex layouts and converts them to Markdown | Expensive, and it occasionally adds content that is not there. Not suited to large volumes |

How to choose:

- **Mainly Office documents (docx / pptx / xlsx)** → MarkItDown or Pandoc is often enough
- **Mainly PDFs (especially scanned, or with many tables)** → Docling or Document Intelligence
- **A small number of important documents with many diagrams or complex layouts** → Conversion with a multimodal LLM is also an option

:::tip[Look at the conversion results with your own eyes before choosing a tool]
Pick 10 to 20 typical documents, convert them with each tool, and compare the Markdown side by side.
Just checking whether headings are buried in the body text and whether table rows and columns are broken tells you which tool fits your documents.
:::

## Cross-cutting anti-patterns

| Anti-pattern | Why it is bad | Countermeasure |
| --- | --- | --- |
| Putting in scanned PDFs (images) as they are | There is no text, so they cannot be searched | OCR, or convert the original to MD if possible |
| Excel used as "graph paper" / merged cells | Rows are not records, so the table breaks | Reshape into a data table and convert to CSV |
| Pasting diagrams and tables as images (no text) | The content does not get into the index | Add alt text or a table (MD/CSV) alongside |
| Putting everything in without metadata | No filtering or source citation | Add metadata during ingestion |
| One huge file | Chunks become coarse and noise increases | Split it properly ([Chunking strategy](/ai-tech-notes/en/rag/chunking/)) |
| Converting back and forth between formats | The structure degrades with each conversion | Move primary information to Markdown and convert in one direction only |

For the features of each source (such as where good metadata is found), see [Data sources overview](/ai-tech-notes/en/data-sources/).

## Principles

1. **Keep primary information mainly in Markdown** (don't let it degrade with each conversion)
2. **Always add metadata** → [Metadata](/ai-tech-notes/en/data-modeling/metadata/)
3. **Control the tag vocabulary** → [YAML tags](/ai-tech-notes/en/data-modeling/yaml-tags/)
4. **Make each version unique** → [Versioning](/ai-tech-notes/en/data-modeling/versioning/)

## References

- [MarkItDown](https://github.com/microsoft/markitdown) — Microsoft (GitHub)
- [Docling](https://github.com/docling-project/docling) — Docling Project (GitHub)
- [Pandoc](https://pandoc.org/) — pandoc.org
- [Retrieval-Augmented Generation with Azure AI Document Intelligence](https://learn.microsoft.com/azure/ai-services/document-intelligence/concept/retrieval-augmented-generation) — Microsoft Learn
