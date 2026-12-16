import { loadCorpusStats, type BubbleStat, type HistogramBin } from './queries';

export type { BubbleStat };
export type HistogramData = { histogram: HistogramBin[]; medianWords: number; total: number };

export async function getHistogramData(): Promise<HistogramData> {
  const s = loadCorpusStats();
  return { histogram: s.histogram, medianWords: s.medianWords, total: s.histogramTotal };
}

export async function getBubbleStats(): Promise<BubbleStat[]> {
  return loadCorpusStats().bubbles;
}
