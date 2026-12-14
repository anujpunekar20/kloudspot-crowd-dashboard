export type PageItem = number | 'gap'

/** Page links to show: first, last, and a window of 5 around `page`, with gaps where pages are skipped. */
export function pageWindow(page: number, total: number): PageItem[] {
  if (total < 1) return []
  const start = Math.max(1, Math.min(page - 2, total - 4))
  const end = Math.min(total, start + 4)
  const pages = [...new Set([1, ...Array.from({ length: end - start + 1 }, (_, i) => start + i), total])]
  return pages.flatMap((p, i) => (i > 0 && p - pages[i - 1] > 1 ? ['gap' as const, p] : [p]))
}
