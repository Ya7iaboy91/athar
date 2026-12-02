import { useState } from 'react'
import { useStore } from './store'
import { Card, Chip, EditTable, Note, download, type Col } from './ui'
import { chosen, compute, evidencePct, fmt, overall, PILLARS, pillarScore, uid, type Course, type Milestone, type Activity, type Advising, type Pillar, type State, type Indicator, emptyState } from './model'
import { ratingSheetDoc, selfReportDoc } from './exportDoc'

const SampleBanner = () => { const { s, reset } = useStore(); return s.sample ? <div className="banner"><b>Sample data.</b> Nothing here is real. <button onClick={() => { if (confirm('Remove all sample entries and start with your own?')) reset(false) }}>Start with my own data</button></div> : (!s.lastBackup || Date.now() - Date.parse(s.lastBackup) > 30 * 864e5) ? <div className="banner"><b>Back up your data.</b> {s.lastBackup ? 'Last backup was over 30 days ago.' : 'No backup yet.'} <a href="#/settings">Open Settings</a></div> : null }
export const Page = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => <><SampleBanner /><h1>{title}</h1><p className="sub">{sub}</p>{children}</>
const daysLeft = (d: string) => { if (!d) return null; const n = Math.ceil((new Date(d).getTime() - Date.now()) / 864e5); return n }

export function ExportButtons() {
  const { s, be } = useStore(); const [busy, setBusy] = useState('')
  const run = async (k: 'self' | 'sheet') => { setBusy(k); try { download(k === 'self' ? 'Self-Report.docx' : 'Rating-Sheet.docx', k === 'self' ? await selfReportDoc(s) : await ratingSheetDoc(s, be)) } finally { setBusy('') } }
  return <span className="btnrow"><button className="primary" disabled={!!busy} onClick={() => void run('self')}>{busy === 'self' ? 'Building...' : 'Export self-report to Word'}</button><button className="primary alt" disabled={!!busy} onClick={() => void run('sheet')}>{busy === 'sheet' ? 'Building...' : 'Export rating sheet to Word'}</button></span>
}

export function Home() {
  const { s } = useStore(); const cs = compute(s); const ov = overall(s, cs); const tot = PILLARS.reduce((a, p) => a + s.weights[p.id], 0) || 1
  const parts = PILLARS.map(p => { const sc = pillarScore(cs, p.id); return sc === null ? null : `${Math.round(100 * s.weights[p.id] / tot) / 100} x ${fmt(sc)}` }).filter(Boolean).join(' + ')
  return <Page title={'Home: ' + s.period} sub="Three pillars, scores out of 5, and the evidence still missing">
    <div className="grid3">{PILLARS.map(p => { const sc = pillarScore(cs, p.id); const pct = evidencePct(cs, p.id); const miss = cs.filter(c => c.ind.pillar === p.id).flatMap(c => c.missing)
      return <Card key={p.id}><small className="muted">{p.label} · weight {Math.round(100 * s.weights[p.id] / tot)}%</small><div className="big">{sc === null ? '-' : fmt(sc)}<span> / 5</span></div><small className="muted">Evidence complete: {pct}%</small><div className="bar"><i style={{ width: pct + '%' }} /></div><h4>Missing evidence</h4>
        {miss.length === 0 ? <p className="muted">Nothing missing.</p> : <ul>{miss.slice(0, 4).map((m, i) => <li key={i}>{m}</li>)}{miss.length > 4 && <li className="muted">and {miss.length - 4} more</li>}</ul>}</Card> })}</div>
    <div className="grid2">
      <Card title="Projected overall rating (formula, not a promise)"><div className="ovr">{fmt(ov, 2)}<small>{parts ? ' = ' + parts : ''}</small></div><p className="muted small">Weights are editable in the Rating Sheet. The rating is computed from indicators and thresholds.</p>
        <h4>Deadlines</h4><ul>{s.deadlines.map(d => { const n = daysLeft(d.date); return <li key={d.id}>{d.label}{d.date ? ': ' + d.date : ''} {n !== null && <Chip kind={n < 0 ? 'bad' : n < 42 ? 'warn' : 'ok'}>{n < 0 ? 'passed' : 'in ' + (n >= 14 ? Math.round(n / 7) + ' weeks' : n + ' days')}</Chip>}{!d.date && <Chip kind="bad">confirm date</Chip>}</li> })}</ul></Card>
      <Card title="Where each number comes from"><table className="legend"><tbody><tr><td><Chip kind="auto">Automatic</Chip></td><td>Dashboard: averages, pass rates, grading turnaround, student counts (phase 2; typed for now)</td></tr><tr><td><Chip kind="typed">Typed</Chip></td><td>Goals, reflections, advising notes, comments</td></tr><tr><td><Chip kind="up">Uploaded</Chip></td><td>Certificates, papers, letters, minutes</td></tr></tbody></table><ExportButtons /></Card>
    </div></Page>
}

const COURSE_COLS: Col<Course>[] = [
  { key: 'term', label: 'Term', type: 'select', options: [['Summer', 'Summer'], ['Fall', 'Fall'], ['Winter', 'Winter']] }, { key: 'year', label: 'Year', type: 'text', w: 60 }, { key: 'code', label: 'Course', type: 'text', w: 100 },
  { key: 'students', label: 'Students', type: 'num', auto: true }, { key: 'contactHours', label: 'Contact h', type: 'num' }, { key: 'evalScore', label: 'Evaluation', type: 'num' }, { key: 'evalEnrolled', label: 'Enrolled', type: 'num' }, { key: 'evalResponded', label: 'Responded', type: 'num' }, { key: 'deptMean', label: 'Dept mean', type: 'num' },
  { key: 'classAvg', label: 'Class avg %', type: 'num', auto: true }, { key: 'passRate', label: 'Pass rate %', type: 'num', auto: true }, { key: 'passNorm', label: 'Course norm %', type: 'num' }, { key: 'turnaround', label: 'Turnaround d', type: 'num', auto: true }, { key: 'note', label: 'Note', type: 'text', w: 140 }, { key: 'proofs', label: 'Proof', type: 'proof', w: 170 }]
export function Teaching() {
  const { s, set } = useStore(); const cs = compute(s).filter(c => c.ind.pillar === 'teaching'); const n = s.narrative
  const nar = (k: keyof typeof n) => (v: string) => set(d => ({ ...d, narrative: { ...d.narrative, [k]: v } }))
  return <Page title="Teaching" sub="Courses, results, student feedback and the action plan">
    <Card title="Courses by term" tags={<><Chip kind="auto">{'\u25c6'} dashboard in phase 2</Chip><Chip kind="typed">evaluation typed or uploaded</Chip></>}>
      <EditTable rows={s.courses} cols={COURSE_COLS} onChange={r => set(d => ({ ...d, courses: r }))} add="Add course" make={(): Course => ({ id: uid(), term: 'Fall', year: '2026', code: '', students: null, contactHours: 3, evalScore: null, evalEnrolled: null, evalResponded: null, deptMean: null, classAvg: null, passRate: null, passNorm: 80, turnaround: null, note: '', proofs: [], auto: false })} />
      <p className="muted small">The university counts three terms: Summer, Fall, Winter. Evaluation records enrolled, responded and the department mean so response rate and comparison are visible.</p></Card>
    <div className="grid2">
      <Card title="Student feedback to action"><EditTable rows={s.feedback} cols={[{ key: 'theme', label: 'Comment theme', type: 'text', w: 200 }, { key: 'count', label: 'Count', type: 'num' }, { key: 'action', label: 'Action planned', type: 'text', w: 200 }, { key: 'proofs', label: 'Proof', type: 'proof', w: 150 }]} onChange={r => set(d => ({ ...d, feedback: r }))} add="Add comment theme" make={() => ({ id: uid(), theme: '', count: null, action: '', proofs: [] })} /><p className="muted small">The result of each action is measured next term, for example the change in pass rate.</p></Card>
      <Card title="Peer class observations"><EditTable rows={s.observations} cols={[{ key: 'title', label: 'Observation', type: 'text', w: 180 }, { key: 'date', label: 'Date', type: 'date' }, { key: 'proofs', label: 'Report', type: 'proof', w: 150 }]} onChange={r => set(d => ({ ...d, observations: r }))} add="Add observation" make={() => ({ id: uid(), title: '', date: '', proofs: [] })} /></Card>
    </div>
    <Card title="Teaching indicators">{cs.map(c => <div className="indrow" key={c.ind.id}><Chip kind={c.value === null ? 'bad' : c.rating !== null && c.rating >= 3 ? 'ok' : 'warn'}>{c.value === null ? 'missing' : c.rating !== null && c.rating >= 3 ? 'met' : 'below'}</Chip> {c.ind.name}: <b>{c.value === null ? 'no data' : c.value + ' ' + c.ind.unit}</b> {c.rating !== null && <Chip kind="gold">{c.rating}</Chip>}</div>)}</Card>
    <Card title="Self-report text"><Note label="Teaching responsibilities and practice" value={n.teachingPractice} onChange={nar('teachingPractice')} /><Note label="Student evaluations and feedback (summary)" value={n.feedbackSummary} onChange={nar('feedbackSummary')} /><Note label="Plan to use student feedback" value={n.feedbackPlan} onChange={nar('feedbackPlan')} /></Card>
  </Page>
}

export function Professional() {
  const { s, set } = useStore(); const n = s.narrative; const cs = compute(s)
  const pts = cs.find(c => c.ind.id === 'points'); const t = s.indicators.find(i => i.id === 'points')
  const nar = (k: keyof typeof n) => (v: string) => set(d => ({ ...d, narrative: { ...d.narrative, [k]: v } }))
  const top = t ? t.t5 : 12; const val = pts?.value ?? 0
  return <Page title="Professional Activity" sub="PhD milestones, publications, conferences and courses, each with proof">
    <div className="grid2">
      <Card title="PhD milestones"><EditTable rows={s.milestones} cols={[{ key: 'title', label: 'Milestone', type: 'text', w: 170 }, { key: 'status', label: 'Status', type: 'select', options: [['todo', 'planned'], ['doing', 'in progress'], ['done', 'done']] }, { key: 'note', label: 'Note', type: 'text', w: 120 }, { key: 'proofs', label: 'Proof', type: 'proof', w: 150 }]} onChange={r => set(d => ({ ...d, milestones: r }))} add="Add milestone" make={(): Milestone => ({ id: uid(), title: '', status: 'todo', note: '', proofs: [] })} /></Card>
      <Card title="Points this year"><div className="big">{fmt(pts?.value ?? null, 0)}<span> / {top}</span></div><small className="muted">points with proof (level 3 = {t?.t3}, level 4 = {t?.t4}, level 5 = {t?.t5}). Items without proof do not count.</small><div className="bar"><i style={{ width: Math.min(100, 100 * val / top) + '%' }} /></div></Card>
    </div>
    <Card title="Publications and activities"><EditTable rows={s.activities} cols={[{ key: 'title', label: 'Item', type: 'text', w: 230 }, { key: 'kind', label: 'Type', type: 'select', options: ['Journal article', 'Conference', 'Poster', 'Workshop', 'Course', 'Grant', 'Other'].map(x => [x, x] as [string, string]) }, { key: 'review', label: 'Review', type: 'select', options: [['peer', 'peer-reviewed'], ['non', 'non-peer'], ['na', '-']] }, { key: 'status', label: 'Status', type: 'text', w: 120 }, { key: 'points', label: 'Points', type: 'num' }, { key: 'proofs', label: 'Proof', type: 'proof', w: 170 }]} onChange={r => set(d => ({ ...d, activities: r }))} add="Add item" make={(): Activity => ({ id: uid(), title: '', kind: 'Journal article', review: 'peer', status: '', points: 1, proofs: [] })} /></Card>
    <Card title="Self-report text"><Note label="Scholarly endeavors (PhD progress, papers in preparation)" value={n.scholarly} onChange={nar('scholarly')} /><Note label="Presentations and conferences" value={n.presentations} onChange={nar('presentations')} /></Card>
  </Page>
}

export function Service() {
  const { s, set } = useStore(); const n = s.narrative; const cs = compute(s)
  const nar = (k: keyof typeof n) => (v: string) => set(d => ({ ...d, narrative: { ...d.narrative, [k]: v } }))
  const meet = cs.find(c => c.ind.id === 'tameet')
  return <Page title="Service" sub="TA supervision, advising, committees and events">
    <div className="grid4"><Card><small className="muted">TAs supervised</small><div className="big sm">{s.tas.length}</div><small className="muted">weekly meetings: {meet?.value === null || meet === undefined ? '-' : meet.value + '% held'}</small></Card><Card><small className="muted">Advising sessions</small><div className="big sm">{s.advising.length}</div><small className="muted">logged this period</small></Card><Card><small className="muted">Committees</small><div className="big sm">{s.committees.length}</div><small className="muted">{s.committees.length ? 'served' : 'goal: join one'}</small></Card><Card><small className="muted">Events</small><div className="big sm">{s.events.length}</div><small className="muted">organized or moderated</small></Card></div>
    <div className="grid2">
      <Card title="TA supervision"><EditTable rows={s.tas} cols={[{ key: 'label', label: 'TA (label, no names)', type: 'text' }, { key: 'course', label: 'Course', type: 'text' }, { key: 'held', label: 'Held', type: 'num' }, { key: 'planned', label: 'Planned', type: 'num' }, { key: 'taskPct', label: 'Task %', type: 'num', auto: true }, { key: 'proofs', label: 'Meeting log', type: 'proof', w: 150 }]} onChange={r => set(d => ({ ...d, tas: r }))} add="Add TA" make={() => ({ id: uid(), label: 'TA', course: '', held: null, planned: null, taskPct: null, proofs: [] })} /></Card>
      <Card title="Student advising"><EditTable rows={s.advising} cols={[{ key: 'date', label: 'Date', type: 'date' }, { key: 'label', label: 'Student (label)', type: 'text' }, { key: 'topic', label: 'Topic', type: 'text', w: 140 }, { key: 'followUp', label: 'Follow-up', type: 'select', options: [['done', 'done'], ['open', 'open']] }]} onChange={r => set(d => ({ ...d, advising: r }))} add="Log session" make={(): Advising => ({ id: uid(), date: new Date().toISOString().slice(0, 10), label: 'Student', topic: '', followUp: 'open', proofs: [] })} /><p className="muted small">Use a label like "Student A". Names are never exported.</p></Card>
    </div>
    <div className="grid2">
      <Card title="Events and outreach"><EditTable rows={s.events} cols={[{ key: 'title', label: 'Event', type: 'text', w: 190 }, { key: 'role', label: 'Role', type: 'text' }, { key: 'done', label: 'Done', type: 'bool' }, { key: 'proofs', label: 'Proof', type: 'proof', w: 150 }]} onChange={r => set(d => ({ ...d, events: r }))} add="Add event" make={() => ({ id: uid(), title: '', role: '', done: true, proofs: [] })} /></Card>
      <Card title="Committees"><EditTable rows={s.committees} cols={[{ key: 'name', label: 'Committee', type: 'text', w: 190 }, { key: 'role', label: 'Role', type: 'text' }, { key: 'proofs', label: 'Proof', type: 'proof', w: 150 }]} onChange={r => set(d => ({ ...d, committees: r }))} add="Add committee" make={() => ({ id: uid(), name: '', role: '', proofs: [] })} /><p className="muted small">Rule in the sheet: items beyond committees count too, so the rating does not depend on being appointed.</p></Card>
    </div>
    <Card title="Self-report text"><Note label="Committees" value={n.committees} onChange={nar('committees')} rows={2} /><Note label="TA supervision" value={n.taNotes} onChange={nar('taNotes')} /><Note label="Student advising" value={n.advisingNotes} onChange={nar('advisingNotes')} /><Note label="University-level contribution" value={n.university} onChange={nar('university')} /></Card>
  </Page>
}

export function RatingSheet() {
  const { s, set } = useStore(); const cs = compute(s); const ov = overall(s, cs)
  const setJ = (k: string, v: string) => set(d => ({ ...d, just: { ...d.just, [k]: v } }))
  const tot = PILLARS.reduce((a, p) => a + s.weights[p.id], 0) || 1
  return <Page title="Rating Sheet" sub="Indicators, evidence, thresholds and a suggested self-rating with justification">
    <Card title="Parallel rating sheet: same 3 factors, 1 to 5 scale, with measures" tags={<span style={{ marginLeft: 'auto' }}><ExportButtons /></span>}>
      <div className="tw"><table className="rt"><thead><tr><th>Indicator</th><th>Evidence</th><th>Thresholds (3 / 4 / 5)</th><th>Your value</th><th>Suggested</th><th>Justification (editable)</th></tr></thead><tbody>
        {PILLARS.map(p => [<tr key={p.id} className="grp"><td colSpan={6}>{p.label}</td></tr>, ...cs.filter(c => c.ind.pillar === p.id).map(c => <tr key={c.ind.id}><td><b>{c.ind.name}</b><br /><small className="muted">{c.ind.how}</small></td>
          <td>{c.value === null ? <Chip kind="bad">missing</Chip> : c.missing.length ? <Chip kind="warn">{c.missing.length} without proof</Chip> : <Chip kind="up">{c.evidence} proofs</Chip>}</td>
          <td>{c.ind.t3} / {c.ind.t4} / {c.ind.t5} {c.ind.unit}{c.ind.dir === 'lower' && <small className="muted"> (lower is better)</small>}</td>
          <td>{c.ind.manual ? <input className="mini" type="number" step="any" value={s.manual[c.ind.id] ?? ''} onChange={e => set(d => ({ ...d, manual: { ...d.manual, [c.ind.id]: e.target.value === '' ? null : Number(e.target.value) } }))} /> : c.value === null ? '-' : c.value + ' ' + c.ind.unit}</td>
          <td>{c.rating === null ? <Chip kind="gold">-</Chip> : <span className="pill">{c.rating}</span>}</td>
          <td><textarea className="just" rows={2} value={s.just[c.ind.id] ?? ''} placeholder={c.rating === null ? 'Needs evidence before scoring' : 'Why this value'} onChange={e => setJ(c.ind.id, e.target.value)} /></td></tr>)])}
      </tbody></table></div></Card>
    <div className="grid2">
      <Card title="Factor scores, weights and self-rating"><table className="fs"><thead><tr><th>Factor</th><th>Weight</th><th>Computed</th><th>Your self-rating</th></tr></thead><tbody>{PILLARS.map(p => { const sc = pillarScore(cs, p.id), ch = chosen(s, cs, p.id); const need = ch !== null && (ch >= 4 || ch <= 2) && !(s.just['pillar:' + p.id] || '').trim()
        return <tr key={p.id}><td><b>{p.label}</b></td><td><input className="mini" type="number" min={0} value={s.weights[p.id]} onChange={e => set(d => ({ ...d, weights: { ...d.weights, [p.id]: Math.max(0, Number(e.target.value) || 0) } }))} /> <small className="muted">{Math.round(100 * s.weights[p.id] / tot)}%</small></td><td>{fmt(sc)}</td><td><select value={ch ?? ''} onChange={e => set(d => ({ ...d, final: { ...d.final, [p.id]: Number(e.target.value) || undefined } }))}><option value="">-</option>{[1, 2, 3, 4, 5].map(x => <option key={x}>{x}</option>)}</select>{need && <Chip kind="warn">needs written evidence</Chip>}</td></tr> })}</tbody></table>
        {PILLARS.map(p => <label className="note" key={p.id}><span>{p.label}: justification for the self-rating</span><textarea rows={2} value={s.just['pillar:' + p.id] ?? ''} onChange={e => setJ('pillar:' + p.id, e.target.value)} /></label>)}</Card>
      <Card title={`Overall (weights ${PILLARS.map(p => s.weights[p.id]).join(' / ')})`}><div className="ovr">{fmt(ov, 2)}<small> weighted average of computed factor scores</small></div><p className="muted small">Suggested ratings are computed from the thresholds. You can override a factor with a written reason. Weights and thresholds are editable here and in Settings.</p></Card>
    </div></Page>
}

export function SelfReport() {
  const { s, set } = useStore(); const n = s.narrative
  const nar = (k: keyof typeof n) => (v: string) => set(d => ({ ...d, narrative: { ...d.narrative, [k]: v } }))
  return <Page title="Self-report" sub="Follows the form: CV, teaching, professional activity, service, additional information, self-ratings">
    <Card title="1) Current Curriculum Vitae"><Note label="Note on the attached CV" value={n.cv} onChange={nar('cv')} rows={2} hint="For example: CV attached, last updated in ..." /></Card>
    <Card title="5) Additional Information"><Note label="Goals for next year" value={n.goals} onChange={nar('goals')} /><Note label="How well last year's goals were met" value={n.lastGoals} onChange={nar('lastGoals')} /></Card>
    <Card title="Export"><p className="muted">Sections 2, 3 and 4 come from the Teaching, Professional Activity and Service pages. Self-ratings come from the Rating Sheet. Student names are never included.</p><ExportButtons /></Card>
  </Page>
}

export function Settings() {
  const { s, set, restore, reset, be } = useStore()
  const upI = (id: string, p: Partial<Indicator>) => set(d => ({ ...d, indicators: d.indicators.map(i => (i.id === id ? { ...i, ...p } : i)) }))
  const num = (v: string) => Number(v) || 0
  const exportJson = async () => { const proofs = await be.exportProofs(); download(`athar-backup-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify({ ...s, lastBackup: new Date().toISOString(), proofs })], { type: 'application/json' })); set(d => ({ ...d, lastBackup: new Date().toISOString() })) }
  const importJson = async (f: File | undefined) => { if (!f) return; try { const x = JSON.parse(await f.text()) as State; if (x.v !== 1) throw new Error(); const { proofs, ...rest } = x as State & { proofs?: Record<string, { name: string; type: string; data: string }> }; if (!confirm('Replace everything in this browser with the backup?')) return; await be.importProofs(proofs ?? {}); restore({ ...emptyState(), ...rest }) } catch { alert('This file is not an Athar backup.') } }
  const exportKpi = () => download('athar-indicators.json', new Blob([JSON.stringify({ weights: s.weights, indicators: s.indicators }, null, 1)], { type: 'application/json' }))
  const importKpi = async (f: File | undefined) => { if (!f) return; try { const x = JSON.parse(await f.text()) as { weights?: State['weights']; indicators: Indicator[] }; if (!Array.isArray(x.indicators)) throw new Error(); set(d => ({ ...d, indicators: x.indicators, weights: x.weights ?? d.weights })) } catch { alert('This file is not an indicator set.') } }
  return <Page title="Settings" sub="Your details, indicators, thresholds, deadlines and backup">
    <Card title="Your details"><div className="form"><label>Name<input value={s.name} onChange={e => set(d => ({ ...d, name: e.target.value }))} /></label><label>Rank<input value={s.rank} onChange={e => set(d => ({ ...d, rank: e.target.value }))} /></label><label>Period<input value={s.period} onChange={e => set(d => ({ ...d, period: e.target.value }))} /></label></div></Card>
    <Card title="Indicators and thresholds" tags={<span style={{ marginLeft: 'auto' }} className="btnrow"><button className="ghostb" onClick={exportKpi}>Export set</button><label className="ghostb">Load set<input hidden type="file" accept="application/json" onChange={e => { void importKpi(e.target.files?.[0]); e.target.value = '' }} /></label></span>}>
      <div className="tw"><table className="et"><thead><tr><th>Indicator</th><th>Factor</th><th>Unit</th><th>Better</th><th>3</th><th>4</th><th>5</th><th>How measured</th><th /></tr></thead><tbody>{s.indicators.map(i => <tr key={i.id}>
        <td><input value={i.name} onChange={e => upI(i.id, { name: e.target.value })} /></td>
        <td><select value={i.pillar} onChange={e => upI(i.id, { pillar: e.target.value as Pillar })}>{PILLARS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></td>
        <td><input style={{ width: 60 }} value={i.unit} onChange={e => upI(i.id, { unit: e.target.value })} /></td>
        <td><select value={i.dir} onChange={e => upI(i.id, { dir: e.target.value as 'higher' | 'lower' })}><option value="higher">higher</option><option value="lower">lower</option></select></td>
        {(['t3', 't4', 't5'] as const).map(k => <td key={k}><input type="number" step="any" style={{ width: 70 }} value={i[k]} onChange={e => upI(i.id, { [k]: num(e.target.value) })} /></td>)}
        <td><input value={i.how} onChange={e => upI(i.id, { how: e.target.value })} /></td>
        <td>{i.manual && <button className="del" title="Remove indicator" onClick={() => set(d => ({ ...d, indicators: d.indicators.filter(x => x.id !== i.id) }))}>{'\u00d7'}</button>}</td></tr>)}</tbody></table></div>
      <button className="ghostb" onClick={() => set(d => ({ ...d, indicators: [...d.indicators, { id: 'k' + uid(), pillar: 'teaching', name: 'New indicator', unit: '', dir: 'higher', t3: 1, t4: 2, t5: 3, how: 'Typed value', manual: true }] }))}>+ Add indicator (typed value)</button>
      <p className="muted small">Built-in indicators fill from your entries. Added indicators take a typed value on the Rating Sheet. An agreed KPI set can be loaded from a file.</p></Card>
    <Card title="Deadlines"><EditTable rows={s.deadlines} cols={[{ key: 'label', label: 'Deadline', type: 'text', w: 240 }, { key: 'date', label: 'Date', type: 'date' }]} onChange={r => set(d => ({ ...d, deadlines: r }))} add="Add deadline" make={() => ({ id: uid(), label: '', date: '' })} /></Card>
    <Card title="Backup and data"><p className="muted">Everything is stored in this browser only (proof files too). Download a backup regularly: it includes all entries and proof files in one file.{s.lastBackup ? ` Last backup: ${s.lastBackup.slice(0, 10)}.` : ' No backup yet.'}</p><span className="btnrow"><button className="primary" onClick={exportJson}>Download backup</button><label className="primary alt">Restore backup<input hidden type="file" accept="application/json" onChange={e => { void importJson(e.target.files?.[0]); e.target.value = '' }} /></label><button className="ghostb" onClick={() => { if (confirm('Replace everything with sample data?')) reset(true) }}>Load sample data</button></span></Card>
  </Page>
}
