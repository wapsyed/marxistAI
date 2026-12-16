# Reading & citation reference

## Non-negotiables

1. **Read before you quote.** Fetch the document row (`SELECT body ... WHERE id = ?`) and
   copy the quotation verbatim from `body`. Do not reconstruct quotes from memory.
2. **Identify partial works.** A row may be a chapter, a preface or a part
   (`title`/`heading`/URL tell you). Say so: "Capítulo X de …", "prefácio a …", never
   present a fragment as the complete book.
3. **Label translations.** Corpus text stays in its original language. If you translate
   a passage into the other language, mark it as your translation and keep the original
   language next to it when precision matters.
4. **Attribute every claim.** Author + work + year (or "s.d." / "n.d.") + archive ID or
   URL. Multiple documents → one citation each.
5. **Respect credits.** `source_info` and the marxists.org URL carry transcription and
   translation credits. Keep them when reproducing passages; many translations are
   copyrighted and must not be republished in bulk. See the archive Terms of Use.

## Author names

| `author` slug | Portuguese | English |
| --- | --- | --- |
| `marx` | Karl Marx | Karl Marx |
| `engels` | Friedrich Engels | Friedrich Engels |
| `marx-engels` | Karl Marx & Friedrich Engels | Karl Marx & Friedrich Engels |
| `lenin` | V. I. Lenin | V. I. Lenin |
| `unknown` | Autoria não identificada | Unidentified author |

`year` is extracted from the URL/metadata and can be absent (`null`) or approximate —
if it matters, confirm against the work's page or a known edition.

## Citation templates

**Inline (short):**
- PT: `(MARX, 1867, O Capital, Livro I, cap. 25)`
- EN: `(Marx, 1867, Capital, Vol. I, ch. 25)`

**Site reference (with archive link):**
- PT: `MARX, Karl. *Título da obra*. [S.l.]: Marxists Internet Archive, [ano]. Disponível em: https://marxists.org/… Acesso via MarxistAI, obra #1234: https://wapsyed.github.io/marxistAI/pt/obra/1234.`
- EN: `MARX, Karl. *Work title*. Marxists Internet Archive, [year]. Available at: https://marxists.org/… Via MarxistAI, work #1234: https://wapsyed.github.io/marxistAI/en/obra/1234.`

**Bibliographic note (Chicago-like):**
`Marx, Karl. *Capital, Volume I*. 1867. Marxists Internet Archive. https://www.marxists.org/archive/marx/works/1867-c1/.`

**Quote block:** quotation in the original language, followed by the citation above; add
"tradução nossa / our translation" when you translated it.

## Source fields you can use

`documents.source_info` holds the bibliographic header captured from the page (for
example "Written: February 1848 … Source: Marx/Engels Selected Works … Public Domain:
…"). Show it in a "Source & credits" block; parse labels ending in `:` (see
`web/lib/format.ts → sourceLines`).

## Verification checklist

- [ ] Quotation appears verbatim in `body` (search for a distinctive 5–8 word fragment).
- [ ] Title/heading match the row; no invented chapter numbers.
- [ ] Year and author confirmed from row or original page; otherwise `s.d.`/`n.d.`.
- [ ] Archive ID/URL included; link resolves on the site and/or marxists.org.
- [ ] Translation labelled; credits and license note preserved.
- [ ] Comparative claims mention language and whether both texts were checked.
