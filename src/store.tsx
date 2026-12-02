import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { emptyState, sampleState, type State } from './model'

// Data layer. Local mode keeps everything in this browser (localStorage + IndexedDB for proof files).
// An online adapter (login + database + file storage) plugs in here later without touching the pages.
export interface Backend {
  mode: 'local' | 'online'
  load(): Promise<State>
  save(s: State): Promise<void>
  putProof(f: File): Promise<string>
  getProof(id: string): Promise<{ name: string; blob: Blob } | null>
  delProof(id: string): Promise<void>
  proofName(id: string): Promise<string>
  exportProofs(): Promise<Record<string, { name: string; type: string; data: string }>>
  importProofs(p: Record<string, { name: string; type: string; data: string }>): Promise<void>
}
const b64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] ?? ''); r.onerror = () => no(r.error); r.readAsDataURL(b) })
const unb64 = (d: string, type: string) => { const bin = atob(d); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type }) }
const KEY = 'athar-v1'
const DB = 'athar-proofs'
const idb = (): Promise<IDBDatabase> => new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
const tx = async <T,>(mode: IDBTransactionMode, f: (st: IDBObjectStore) => IDBRequest<T>): Promise<T> => { const db = await idb(); return new Promise((ok, no) => { const r = f(db.transaction('p', mode).objectStore('p')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) }) }
export const localBackend: Backend = {
  mode: 'local',
  async load() { try { const t = localStorage.getItem(KEY); if (t) { const s = JSON.parse(t) as State; if (s.v === 1) return s } } catch { /* start fresh */ } return sampleState() },
  async save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { alert('Browser storage is full. Download a backup now.') } },
  async putProof(f) { const id = 'p' + Math.random().toString(36).slice(2, 10); await tx('readwrite', st => st.put({ name: f.name, blob: f }, id)); return id },
  async getProof(id) { if (id.startsWith('sample:')) return null; const r = await tx<{ name: string; blob: Blob } | undefined>('readonly', st => st.get(id)); return r ?? null },
  async delProof(id) { if (!id.startsWith('sample:')) await tx('readwrite', st => st.delete(id)) },
  async exportProofs() {
    const db = await idb(); const out: Record<string, { name: string; type: string; data: string }> = {}
    const keys = await new Promise<IDBValidKey[]>((ok, no) => { const r = db.transaction('p').objectStore('p').getAllKeys(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) })
    for (const k of keys) { const v = await tx<{ name: string; blob: Blob } | undefined>('readonly', st => st.get(k)); if (v) out[String(k)] = { name: v.name, type: v.blob.type, data: await b64(v.blob) } }
    return out
  },
  async importProofs(p) { await tx('readwrite', st => st.clear()); for (const [id, v] of Object.entries(p)) await tx('readwrite', st => st.put({ name: v.name, blob: unb64(v.data, v.type) }, id)) },
  async proofName(id) { if (id.startsWith('sample:')) return id.slice(7); const r = await localBackend.getProof(id); return r?.name ?? 'file' },
}

type Ctx = { s: State; set: (f: (d: State) => State) => void; be: Backend; reset: (sample: boolean) => void; restore: (s: State) => void }
const Context = createContext<Ctx | null>(null)
export const useStore = () => { const c = useContext(Context); if (!c) throw new Error('no store'); return c }
export function StoreProvider({ be, children }: { be: Backend; children: ReactNode }) {
  const [s, setS] = useState<State | null>(null)
  const ready = useRef(false)
  useEffect(() => { void navigator.storage?.persist?.() }, [])
  useEffect(() => { be.load().then(x => { setS(x); ready.current = true }) }, [be])
  useEffect(() => { if (s && ready.current) { const t = setTimeout(() => { void be.save(s) }, 250); return () => clearTimeout(t) } }, [s, be])
  const ctx = useMemo<Ctx | null>(() => s ? { s, be, set: f => setS(p => (p ? f(p) : p)), reset: sample => setS(sample ? sampleState() : (p => ({ ...emptyState(), name: p?.name ?? '', rank: p?.rank ?? '', weights: p?.weights ?? emptyState().weights, indicators: p?.indicators ?? emptyState().indicators }))(s)), restore: x => setS(x) } : null, [s, be])
  if (!ctx) return <p style={{ padding: 24 }}>Loading...</p>
  return <Context.Provider value={ctx}>{children}</Context.Provider>
}
