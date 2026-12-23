// Shared by the browser and the server. A citation only counts if its words are on the page.

/** @param {string} s */
export function normalise(s) {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\u00ad/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Ignores spacing and line-break hyphens, which PDFs scatter around freely.
 * @param {string} s */
const squash = (s) => normalise(s).replace(/[\s-]+/g, '')

/**
 * @param {string} quote
 * @param {string} pageText
 */
export function quoteOnPage(quote, pageText) {
  const q = squash(quote)
  return q.length >= 12 && squash(pageText).includes(q)
}
