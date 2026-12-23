import { clear, createStore, del, get, set } from 'idb-keyval'

/** Uploaded PDFs stay in this browser's IndexedDB. */
export interface StoredPdf { data: ArrayBuffer; pages: string[] }

let db: ReturnType<typeof createStore> | undefined
const store = () => (db ??= createStore('ctb-files', 'pdfs'))

export const savePdf = (id: string, v: StoredPdf) => set(id, v, store())
export const loadPdf = (id: string) => get<StoredPdf>(id, store())
export const dropPdf = (id: string) => del(id, store()).catch(() => {})
export const clearPdfs = () => (typeof indexedDB === 'undefined' ? Promise.resolve() : clear(store()).catch(() => {}))
