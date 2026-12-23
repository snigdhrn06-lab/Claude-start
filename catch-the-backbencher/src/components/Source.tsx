import { ChevronLeft, ChevronRight, ExternalLink, Loader2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { deckById } from '../content/slides.ts'
import type { Slide } from '../content/types.ts'
import { loadPdf } from '../lib/files.ts'
import { useStore } from '../lib/store.ts'
import { btn, Modal, Sample } from './ui.tsx'

/** One slide, laid out like the page in the PDF, with the cited words marked. */
export function SlideCard({ slide, no, total, quote, compact }: { slide: Slide; no: number; total: number; quote?: string; compact?: boolean }) {
  return (
    <div className={`flex w-full flex-col rounded-lg border-t-[7px] border-cobalt bg-white text-navy shadow-card ring-1 ring-line ${compact ? 'gap-2.5 p-4' : 'min-h-64 gap-4 p-5 sm:aspect-video sm:p-9'}`}>
      <p className={`font-display font-bold ${compact ? 'text-lg' : 'text-xl sm:text-3xl'}`}>{slide.title}</p>
      <div className={compact ? 'space-y-2' : 'space-y-3 sm:space-y-4'}>
        {slide.lines.map((l) => (
          <p key={l} className={`border-l-[3px] border-amber pl-3 ${compact ? 'text-[15px] leading-snug' : 'sm:text-xl'}`}>{quote === l ? <mark className="mark-sweep box-decoration-clone bg-transparent text-inherit">{l}</mark> : l}</p>
        ))}
      </div>
      <p className="mt-auto flex justify-between pt-1 text-sm text-soft"><span>{compact ? 'Sample slide' : 'Sample slide written for this demo'}</span><span>Slide {no} of {total}</span></p>
    </div>
  )
}

type Box = { left: number; top: number; width: number; height: number }

/** A page of an uploaded PDF, drawn from the real file. */
export function PdfPage({ fileId, page, quote }: { fileId: string; page: number; quote?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [boxes, setBoxes] = useState<Box[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'gone'>('loading')
  useEffect(() => {
    let live = true
    setState('loading'); setBoxes([])
    void (async () => {
      try {
        const [stored, pdf] = await Promise.all([loadPdf(fileId), import('../lib/pdf.ts')])
        if (!live) return
        if (!stored) return setState('gone')
        const b = await pdf.drawPage(stored.data, page, canvas.current!, wrap.current!.clientWidth, quote)
        if (live) { setBoxes(b); setState('ready') }
      } catch (e) { console.warn('Could not draw the page', e); if (live) setState('gone') }
    })()
    return () => { live = false }
  }, [fileId, page, quote])
  return (
    <div ref={wrap} className="relative min-h-56 w-full overflow-hidden rounded-lg bg-white ring-1 ring-line">
      {/* A fresh canvas per page: pdf.js refuses to draw twice on one that is still busy. */}
      <canvas key={`${fileId}-${page}`} ref={canvas} className={`w-full ${state === 'ready' ? '' : 'opacity-0'}`} aria-label={`Page ${page}`} />
      {boxes.map((b, i) => <span key={i} className="absolute rounded-sm bg-amber/40 mix-blend-multiply" style={{ left: `${b.left}%`, top: `${b.top}%`, width: `${b.width}%`, height: `${b.height}%` }} />)}
      {state !== 'ready' && <p className="absolute inset-0 grid place-items-center p-6 text-center text-soft">{state === 'loading' ? <Loader2 className="animate-spin" aria-label="Loading page" /> : "This file isn't in this browser any more. Upload it again to see the page."}</p>}
    </div>
  )
}

export function SourceModal({ fileId, page, quote, onClose }: { fileId: string; page: number; quote?: string; onClose: () => void }) {
  const file = useStore((s) => s.files.find((f) => f.id === fileId))
  const deck = deckById(fileId)
  const [at, setAt] = useState(page)
  const total = deck?.slides.length ?? file?.pages ?? page
  const word = deck ? 'Slide' : 'Page'
  return (
    <Modal wide title={`${word} ${at}`} onClose={onClose}>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-soft"><span className="break-all">{deck?.name ?? file?.name ?? 'File removed'}</span>{deck && <Sample>Sample file</Sample>}</div>
      {deck ? <SlideCard slide={deck.slides[at - 1]} no={at} total={total} quote={at === page ? quote : undefined} /> : <PdfPage fileId={fileId} page={at} quote={at === page ? quote : undefined} />}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button type="button" className={btn('line')} disabled={at <= 1} onClick={() => setAt(at - 1)} aria-label={`Previous ${word.toLowerCase()}`}><ChevronLeft size={18} /></button>
          <button type="button" className={btn('line')} disabled={at >= total} onClick={() => setAt(at + 1)} aria-label={`Next ${word.toLowerCase()}`}><ChevronRight size={18} /></button>
          {at !== page && <button type="button" className={btn('ghost')} onClick={() => setAt(page)}>Back to {word.toLowerCase()} {page}</button>}
        </div>
        {deck && <a className={btn('line')} href={`/demo/${deck.name}#page=${at}`} target="_blank" rel="noreferrer">Open the PDF <ExternalLink size={16} /></a>}
      </div>
    </Modal>
  )
}
