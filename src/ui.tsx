import { useEffect, useState, type ReactNode } from 'react'
import { useStore } from './store'

export const Card = ({ title, tags, children, className }: { title?: ReactNode; tags?: ReactNode; children: ReactNode; className?: string }) => <section className={'card ' + (className ?? '')}>{(title || tags) && <h3>{title}{tags}</h3>}{children}</section>
export const Chip = ({ kind, children }: { kind: 'auto' | 'typed' | 'up' | 'ok' | 'bad' | 'warn' | 'gold'; children: ReactNode }) => <span className={'chip ' + kind}>{children}</span>

export function download(name: string, blob: Blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000) }

function ProofName({ id }: { id: string }) { const { be } = useStore(); const [n, setN] = useState('...'); useEffect(() => { void be.proofName(id).then(setN) }, [id, be]); return <>{n}</> }
export function Proofs({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { be } = useStore()
  const open = async (id: string) => { const r = await be.getProof(id); if (r) download(r.name, r.blob) }
  const add = async (files: FileList | null) => { if (!files) return; const ids: string[] = []; for (const f of Array.from(files)) ids.push(await be.putProof(f)); onChange([...value, ...ids]) }
  const del = async (id: string) => { await be.delProof(id); onChange(value.filter(x => x !== id)) }
  return <span className="proofs">{value.length === 0 && <Chip kind="bad">no proof yet</Chip>}{value.map(id => <span key={id} className="chip up"><button className="lnk" onClick={() => void open(id)} title="Download"><ProofName id={id} /></button><button className="x" aria-label="Remove proof" onClick={() => void del(id)}>{'\u00d7'}</button></span>)}<label className="upl">+ proof<input type="file" multiple hidden onChange={e => { void add(e.target.files); e.target.value = '' }} /></label></span>
}

export type Col<T> = { key: keyof T & string; label: string; type: 'text' | 'num' | 'select' | 'proof' | 'bool' | 'date'; options?: [string, string][]; w?: number; auto?: boolean }
export function EditTable<T extends { id: string }>({ rows, cols, onChange, make, add }: { rows: T[]; cols: Col<T>[]; onChange: (r: T[]) => void; make: () => T; add: string }) {
  const upd = (id: string, k: string, v: unknown) => onChange(rows.map(r => (r.id === id ? { ...r, [k]: v } : r)))
  return <div className="tw"><table className="et"><thead><tr>{cols.map(c => <th key={c.key}>{c.label}{c.auto && <span className="dia" title="Fills from the dashboard in phase 2"> {'\u25c6'}</span>}</th>)}<th /></tr></thead>
    <tbody>{rows.map(r => <tr key={r.id}>{cols.map(c => { const v = r[c.key] as unknown; return <td key={c.key} style={c.w ? { minWidth: c.w } : undefined}>
      {c.type === 'text' && <input value={(v as string) ?? ''} onChange={e => upd(r.id, c.key, e.target.value)} />}
      {c.type === 'date' && <input type="date" value={(v as string) ?? ''} onChange={e => upd(r.id, c.key, e.target.value)} />}
      {c.type === 'num' && <input type="number" step="any" value={v === null || v === undefined ? '' : String(v)} onChange={e => upd(r.id, c.key, e.target.value === '' ? null : Number(e.target.value))} />}
      {c.type === 'bool' && <input type="checkbox" checked={!!v} onChange={e => upd(r.id, c.key, e.target.checked)} />}
      {c.type === 'select' && <select value={(v as string) ?? ''} onChange={e => upd(r.id, c.key, e.target.value)}>{c.options!.map(([a, b]) => <option key={a} value={a}>{b}</option>)}</select>}
      {c.type === 'proof' && <Proofs value={v as string[]} onChange={x => upd(r.id, c.key, x)} />}
    </td> })}<td><button className="del" aria-label="Delete row" title="Delete row" onClick={() => onChange(rows.filter(x => x.id !== r.id))}>{'\u00d7'}</button></td></tr>)}
      {rows.length === 0 && <tr><td colSpan={cols.length + 1} className="empty">Nothing here yet.</td></tr>}</tbody></table>
    <button className="ghostb" onClick={() => onChange([...rows, make()])}>+ {add}</button></div>
}
export function Note({ label, value, onChange, rows = 4, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  return <label className="note"><span>{label}</span><textarea rows={rows} value={value} onChange={e => onChange(e.target.value)} placeholder={hint ?? 'Type here'} /></label>
}
