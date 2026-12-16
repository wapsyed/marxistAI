# References — collectives & organizations (English)

The References section collects texts from political collectives and organizations as
**reference material**, kept **in English** alongside the classic works.

## Repository layout

```
references/
  <org-slug>/
    <text-slug>.md
```

Each `.md` starts with YAML front matter and then the clean text (blank line between
paragraphs):

```markdown
---
title: "Text title"
org: "Organization display name"
published: "2024"
source_url: "https://example.org/original"
lang: "en"
---

First paragraph…

Second paragraph…
```

Rules:

- **English only** for reference texts; if the original is in another language,
  translate and note the original source in `source_url` + a short translator credit.
- One work per file; keep the original wording, do not modernise quotes without saying so.
- Credit the author/collective, date and URL. Only store texts you may keep locally
  (public domain, CC, permission, or research excerpt); do not bulk-copy paywalled books.
- Keep titles concise; slugs lowercase kebab-case.

## Database & site

The site reads the `refs` table from Neon Postgres:

| Column | Notes |
| --- | --- |
| `id` | serial primary key |
| `slug` | unique, kebab-case (`text-slug`) |
| `org` | organization display name (grouping key on `/pt/referencias`) |
| `title` | text title |
| `published` | year or date string, optional |
| `source_url` | original URL, optional |
| `path` | repo path, e.g. `references/<org>/<slug>.md` |
| `body` | plain text, paragraphs separated by blank lines |

To publish a new text:

1. Create the markdown file under `references/<org-slug>/<text-slug>.md`.
2. Upsert it into `refs` (Neon `DATABASE_URL_UNPOOLED`):

   ```sql
   INSERT INTO refs (slug, org, title, published, source_url, path, body)
   VALUES ($1, $2, $3, $4, $5, $6, $7)
   ON CONFLICT (slug) DO UPDATE SET
     org = EXCLUDED.org, title = EXCLUDED.title, published = EXCLUDED.published,
     source_url = EXCLUDED.source_url, path = EXCLUDED.path, body = EXCLUDED.body;
   ```

   (Run through a small Node script with `pg` and `--env-file=web/.env.local`, or the
   Neon SQL editor.)
3. Verify `/pt/referencias` and `/en/referencias`: texts grouped by organization, each
   opens its own reader page `/pt/referencias/<slug>` and `/en/referencias/<slug>`.
4. The empty state ("Em breve" / "Coming soon") disappears automatically once `refs`
   has rows.

No texts are bundled yet; the section is ready and waiting for the first documents.
