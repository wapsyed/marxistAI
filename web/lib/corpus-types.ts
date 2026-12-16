// Shared types and path helpers for the static corpus files in public/corpus.

export const DOC_BUCKET = 500;

/** [id, title, author, lang, collection, source, year, word_count] */
export type CatalogRow = [number, string, string, string, string, string, number | null, number];

export type CorpusDoc = {
  id: number;
  url: string;
  lang: string;
  collection: string;
  author: string;
  title: string;
  heading: string;
  year: number | null;
  source: string;
  source_info: string;
  word_count: number;
  body: string;
};

export function docChunkPath(id: number): string {
  return `/corpus/docs/${Math.floor(id / DOC_BUCKET)}/${id}.json`;
}

export function catalogRowFromDoc(doc: CorpusDoc): CatalogRow {
  return [doc.id, doc.title, doc.author, doc.lang, doc.collection, doc.source, doc.year, doc.word_count];
}
