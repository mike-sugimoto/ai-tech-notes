---
title: YAML front matter and tag design
description: Improve search quality by tagging with a controlled vocabulary. A sample vocabulary dictionary, the operating flow, and automatic tagging and validation.
sidebar:
  label: YAML and tag design
  order: 3
lastUpdated: 2026-11-27
---

If you write metadata and tags in the **YAML front matter** of Markdown,
you can structure knowledge in a form that both people and machines can handle easily.

## Front matter example

```markdown
---
title: How to apply for a business trip
doc_type: procedure
team: general-affairs
status: published
version: 3
updated_at: 2026-04-01
tags: [general-affairs, application, workflow]
source: confluence://SPACE/12345
---

Body (keeping the heading structure)...
```

Match the meaning of each field and the required/optional split to the standard schema in [Adding metadata](/ai-tech-notes/en/data-modeling/metadata/).

## Principles of tag design

- **Controlled vocabulary:** Avoid free text and choose from an allowed list
- **Keep the granularity consistent:** Decide a hierarchy so that "HR", "HR system", and "hiring" are not mixed at the same level
- **Limit the number:** Too many tags on one document become noise (guideline: 3 to 5)
- **Absorb synonyms in the dictionary:** For different words with the same meaning, such as "business trip" and "travel expenses", register them as synonyms instead of adding more tags

## Sample tag vocabulary dictionary

Manage the vocabulary dictionary itself as a file, such as YAML, and review it and keep its history in Git.

```yaml
# tags.yaml — tag vocabulary dictionary
version: 2026-11
tags:
  - id: general-affairs
    description: Procedures and rules managed by the General Affairs department
    children:
      - id: application
        description: Procedures and forms for various applications
        synonyms: [notification, request]
      - id: business-trip
        synonyms: [travel-expenses, trip-expenses]
  - id: hr
    children:
      - id: hiring
      - id: evaluation
        synonyms: [performance-review]
  - id: it
    children:
      - id: account
        synonyms: [ID, password]
deprecated:
  - id: hr-system        # Deprecated in 2026-04. Reorganized under "hr"
    replaced_by: hr
```

- You can also reuse `synonyms` for query expansion at search time (a synonym map)
- Don't delete deprecated tags. Keep them under `deprecated` and show the new tag with `replaced_by` (used to convert older documents automatically)

## Operating flow

```mermaid
flowchart TB
    VOCAB[Tag vocabulary dictionary] --> A[Author chooses tags<br/>or an LLM suggests candidates]
    A --> VAL[Is it in the vocabulary?]
    VAL -->|Yes| OK[Accept]
    VAL -->|No| REQ[Request to add]
    REQ --> REV[Vocabulary owner reviews]
    REV -->|Approve| VOCAB
    REV -->|Use an existing tag instead| A
```

| Role | Who | Frequency |
| --- | --- | --- |
| Vocabulary dictionary owner | One person per department (plus one person to coordinate overall) | Review each time someone requests an addition |
| Inventory | Owner | Every quarter. Review unused tags, spelling variations, and categories that have grown too large |
| Usage check | Owner | Use search logs to check "are tags used for filtering?" and "which tags often get 0 hits?" |

## Automatic tagging and validation

### Automatic tagging with an LLM

When you tag a large number of existing documents, have an LLM read the body and suggest candidates.
If you **put the IDs from the vocabulary dictionary into the structured output schema as choices (an enum)**,
the LLM cannot invent tags that are not in the dictionary.

### Machine validation of front matter

People write front matter, so mistakes get in. **Validate it automatically before ingestion or when committing to Git.**

- Are the required fields (`title`, `status`, `updated_at`, etc.) all present?
- Do the `tags` values exist in the vocabulary dictionary? (Suggest replacements for deprecated tags)
- Are `status` and `doc_type` allowed values?
- Is the date format correct?

If you define the schema with something like JSON Schema and validate it in CI (pull request checks), you can stop mistakes before they reach the index.

## Cautions

- If you leave the vocabulary alone, spelling variations lower search accuracy → take inventory regularly
- Link tags with metadata filters ([Metadata](/ai-tech-notes/en/data-modeling/metadata/))
- Don't leave tagging entirely to authors. Make only a few important categories required, and fill in the rest with automatic tagging

## References

- [Structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) — Claude Platform Docs
- [Synonyms in Azure AI Search](https://learn.microsoft.com/azure/search/search-synonyms) — Microsoft Learn
- [JSON Schema](https://json-schema.org/) — json-schema.org
