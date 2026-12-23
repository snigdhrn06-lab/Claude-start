import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { normalise } from '../../shared/ground.js'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

export class PdfProblem extends Error {}

type Item = { str: string; hasEOL: boolean; transform: number[]; width: number; height: number }

const open = (data: ArrayBuffer) => pdfjs.getDocument({ data: new Uint8Array(data.slice(0)), isEvalSupported: false } as Parameters<typeof pdfjs.getDocument>[0])

export async function extract(data: ArrayBuffer, onPage: (done: number, total: number) => void) {
  const task = open(data)
  let doc: pdfjs.PDFDocumentProxy
  try {
    doc = await task.promise
  } catch (e) {
    const name = (e as Error).name
    if (name === 'PasswordException') throw new PdfProblem('This PDF has a password. Save a copy without one and try again.')
    throw new PdfProblem("This file won't open as a PDF. It may be damaged, or saved with the wrong extension.")
  }
  try {
    const pages: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const { items } = await page.getTextContent()
      pages.push((items as Item[]).map((t) => (t.str ?? '') + (t.hasEOL ? '\n' : '')).join('').trim())
      onPage(i, doc.numPages)
    }
    if (pages.join('').replace(/\s/g, '').length < 80) throw new PdfProblem("There's no readable text in this PDF. It's probably a scan or photos. This version can't read images yet, so try a typed copy.")
    return pages
  } finally {
    void task.destroy()
  }
}

/** Draws one page and returns boxes around the quoted words, in percent of the page. */
export async function drawPage(data: ArrayBuffer, pageNo: number, canvas: HTMLCanvasElement, width: number, quote?: string) {
  const task = open(data)
  try {
    const doc = await task.promise
    const page = await doc.getPage(pageNo)
    const base = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: (width / base.width) * Math.min(2, window.devicePixelRatio || 1) })
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvas, viewport }).promise
    if (!quote) return []
    const items = ((await page.getTextContent()).items as Item[]).filter((i) => i.str)
    const flat = (s: string) => normalise(s).replace(/[\s-]+/g, '')
    let all = ''
    const spans = items.map((it) => { const from = all.length; all += flat(it.str); return { it, from, to: all.length } })
    const at = all.indexOf(flat(quote))
    if (at < 0) return []
    const end = at + flat(quote).length
    return spans.filter((s) => s.to > at && s.from < end).map(({ it, from, to }) => {
      const len = Math.max(1, to - from)
      const x0 = it.transform[4] + (Math.max(0, at - from) / len) * it.width
      const x1 = it.transform[4] + (Math.min(len, end - from) / len) * it.width
      const [ax, ay] = base.convertToViewportPoint(x0, it.transform[5] - it.height * 0.25)
      const [bx, by] = base.convertToViewportPoint(x1, it.transform[5] + it.height)
      return { left: (Math.min(ax, bx) / base.width) * 100, top: (Math.min(ay, by) / base.height) * 100, width: (Math.abs(bx - ax) / base.width) * 100, height: (Math.abs(by - ay) / base.height) * 100 }
    })
  } finally {
    void task.destroy()
  }
}
