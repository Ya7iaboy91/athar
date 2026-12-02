// Athar data model, sample data and the rating maths. No student names are stored by default.
export type Term = 'Summer' | 'Fall' | 'Winter'
export type Proofs = string[] // proof ids (files live in the proof store)
export type Course = { id: string; term: Term; year: string; code: string; students: number | null; contactHours: number | null; evalScore: number | null; evalEnrolled: number | null; evalResponded: number | null; deptMean: number | null; classAvg: number | null; passRate: number | null; passNorm: number | null; turnaround: number | null; note: string; proofs: Proofs; auto: boolean }
export type Feedback = { id: string; theme: string; count: number | null; action: string; proofs: Proofs }
export type Milestone = { id: string; title: string; status: 'done' | 'doing' | 'todo'; note: string; proofs: Proofs }
export type Activity = { id: string; title: string; kind: string; review: 'peer' | 'non' | 'na'; status: string; points: number | null; proofs: Proofs }
export type TARow = { id: string; label: string; course: string; held: number | null; planned: number | null; taskPct: number | null; proofs: Proofs }
export type Advising = { id: string; date: string; label: string; topic: string; followUp: 'done' | 'open'; proofs: Proofs }
export type EventRow = { id: string; title: string; role: string; done: boolean; proofs: Proofs }
export type Committee = { id: string; name: string; role: string; proofs: Proofs }
export type Observation = { id: string; title: string; date: string; proofs: Proofs }
export type Pillar = 'teaching' | 'pa' | 'service'
export type Indicator = { id: string; pillar: Pillar; name: string; unit: string; dir: 'higher' | 'lower'; t3: number; t4: number; t5: number; how: string; manual?: boolean }
export type Narrative = { cv: string; teachingPractice: string; feedbackSummary: string; feedbackPlan: string; scholarly: string; presentations: string; committees: string; taNotes: string; advisingNotes: string; university: string; goals: string; lastGoals: string }
export type State = {
  v: 1; sample: boolean; lastBackup?: string; name: string; rank: string; period: string
  weights: Record<Pillar, number>; indicators: Indicator[]
  deadlines: { id: string; label: string; date: string }[]
  courses: Course[]; feedback: Feedback[]; observations: Observation[]
  milestones: Milestone[]; activities: Activity[]
  tas: TARow[]; advising: Advising[]; events: EventRow[]; committees: Committee[]
  narrative: Narrative
  manual: Record<string, number | null> // typed values for manual indicators (the agreed KPI set can add more)
  just: Record<string, string>      // justification per indicator id or pillar:<id>
  final: Partial<Record<Pillar, number>> // chosen self-rating per pillar (1..5)
}
export const PILLARS: { id: Pillar; label: string }[] = [{ id: 'teaching', label: 'Teaching' }, { id: 'pa', label: 'Professional Activity' }, { id: 'service', label: 'Service' }]
export const uid = () => Math.random().toString(36).slice(2, 10)

export const DEFAULT_INDICATORS: Indicator[] = [
  { id: 'eval', pillar: 'teaching', name: 'Evaluation vs department mean', unit: 'pts', dir: 'higher', t3: 0, t4: 0.2, t5: 0.5, how: 'Average of (course evaluation minus department mean) over rated courses' },
  { id: 'turn', pillar: 'teaching', name: 'Grading turnaround', unit: 'days', dir: 'lower', t3: 7, t4: 5, t5: 3, how: 'Average days from assessment date to grades released' },
  { id: 'pass', pillar: 'teaching', name: 'Pass rate vs course norm', unit: 'pts', dir: 'higher', t3: 0, t4: 3, t5: 6, how: 'Average of (pass rate minus the course norm), in percentage points' },
  { id: 'peer', pillar: 'teaching', name: 'Peer class observations', unit: 'count', dir: 'higher', t3: 1, t4: 2, t5: 3, how: 'Observations completed in the period, each with a report' },
  { id: 'points', pillar: 'pa', name: 'Professional activity points', unit: 'pts', dir: 'higher', t3: 6, t4: 9, t5: 12, how: 'Sum of points on the activity list (each item needs proof to count)' },
  { id: 'phd', pillar: 'pa', name: 'PhD milestones completed', unit: 'count', dir: 'higher', t3: 1, t4: 2, t5: 3, how: 'Milestones marked done in the period, each with proof' },
  { id: 'tameet', pillar: 'service', name: 'TA supervision meetings held', unit: '%', dir: 'higher', t3: 80, t4: 90, t5: 100, how: 'Meetings held divided by meetings planned, over all TAs' },
  { id: 'adv', pillar: 'service', name: 'Advising sessions logged', unit: 'count', dir: 'higher', t3: 10, t4: 15, t5: 25, how: 'Logged advising sessions in the period' },
  { id: 'other', pillar: 'service', name: 'Service items beyond committees', unit: 'count', dir: 'higher', t3: 2, t4: 3, t5: 4, how: 'Events, outreach and committees, so rating does not depend on being appointed' },
]
const blankN = (): Narrative => ({ cv: '', teachingPractice: '', feedbackSummary: '', feedbackPlan: '', scholarly: '', presentations: '', committees: '', taNotes: '', advisingNotes: '', university: '', goals: '', lastGoals: '' })

export function emptyState(): State {
  return { v: 1, sample: false, name: '', rank: '', period: 'Summer to Winter', weights: { teaching: 50, pa: 25, service: 25 }, indicators: DEFAULT_INDICATORS, deadlines: [{ id: 'd1', label: 'Formative review with supervisor', date: '' }, { id: 'd2', label: 'Self-report due', date: '' }], courses: [], feedback: [], observations: [], milestones: [], activities: [], tas: [], advising: [], events: [], committees: [], narrative: blankN(), manual: {}, just: {}, final: {} }
}
const C = (term: Term, code: string, students: number | null, o: Partial<Course> = {}): Course => ({ id: uid(), term, year: '2026', code, students, contactHours: 3, evalScore: null, evalEnrolled: null, evalResponded: null, deptMean: null, classAvg: null, passRate: null, passNorm: 80, turnaround: null, note: '', proofs: [], auto: true, ...o })
export function sampleState(): State {
  const s = emptyState()
  s.sample = true; s.name = 'Sample Faculty Member'; s.rank = 'Lecturer'; s.period = 'Summer 2026 to Winter 2027'
  s.deadlines = [{ id: 'd1', label: 'Formative review with supervisor', date: '2026-12-20' }, { id: 'd2', label: 'Self-report due', date: '2027-07-01' }]
  s.courses = [
    C('Summer', 'COURSE 101', 7, { evalScore: 4.42, evalEnrolled: 7, evalResponded: 5, deptMean: 4.1, classAvg: 92, passRate: 86, turnaround: 1.8, note: 'complete' }),
    C('Fall', 'COURSE 102', 16, { classAvg: 81, passRate: 88, turnaround: 2.4, note: 'evaluation not released' }),
    C('Fall', 'COURSE 103', 8, { classAvg: 90, passRate: 100, turnaround: 1.5, note: 'evaluation not released' }),
    C('Fall', 'COURSE 104', 20, { classAvg: 74, passRate: 79, turnaround: 3.1, note: 'evaluation not released' }),
    C('Winter', 'COURSE 105', 60, { note: 'upcoming', auto: false }),
  ]
  s.feedback = [{ id: uid(), theme: 'Assignments too long for 5% weight', count: 6, action: 'Cut to 4 problems, cap 45 minutes', proofs: [] }, { id: uid(), theme: 'Pace too fast at times', count: 4, action: 'Checkpoint quiz each week', proofs: [] }, { id: uid(), theme: 'Want formula sheet and slides', count: 5, action: 'Publish on the course site by week 1', proofs: [] }]
  s.observations = []
  s.milestones = [{ id: uid(), title: 'Coursework completed', status: 'done', note: '', proofs: ['sample:transcript.pdf'] }, { id: uid(), title: 'Proposal drafted', status: 'doing', note: 'defense planned', proofs: [] }, { id: uid(), title: 'First paper submitted', status: 'todo', note: '', proofs: [] }, { id: uid(), title: 'Candidacy exam', status: 'todo', note: '', proofs: [] }]
  s.activities = [
    { id: uid(), title: 'Sample paper on regression methods', kind: 'Journal article', review: 'peer', status: 'Submitted', points: 1, proofs: [] },
    { id: uid(), title: 'Sample poster, math education day', kind: 'Poster', review: 'non', status: 'Presented', points: 1, proofs: ['sample:poster.pdf'] },
    { id: uid(), title: 'Teaching with technology workshop', kind: 'Workshop', review: 'na', status: 'Attended', points: 1, proofs: ['sample:certificate.pdf'] },
    { id: uid(), title: 'Online course: statistical learning', kind: 'Course', review: 'na', status: 'In progress 60%', points: 1, proofs: ['sample:enrollment.png'] },
    { id: uid(), title: 'Conference talk (regional)', kind: 'Conference', review: 'non', status: 'Accepted', points: 2, proofs: ['sample:acceptance.pdf'] },
  ]
  s.tas = [{ id: uid(), label: 'TA 1', course: 'COURSE 102', held: 4, planned: 4, taskPct: 95, proofs: [] }, { id: uid(), label: 'TA 2', course: 'COURSE 104', held: 3, planned: 4, taskPct: 88, proofs: [] }, { id: uid(), label: 'TA 3', course: 'COURSE 105', held: 4, planned: 4, taskPct: 92, proofs: [] }]
  s.advising = ['Course plan', 'At risk', 'Graduation project'].map((t, i) => ({ id: uid(), date: ['2026-11-12', '2026-11-19', '2026-11-26'][i], label: 'Student ' + 'ABC'[i], topic: t, followUp: i === 1 ? 'open' as const : 'done' as const, proofs: [] }))
  for (let i = 0; i < 18; i++) s.advising.push({ id: uid(), date: '2026-10-' + String(1 + i).padStart(2, '0'), label: 'Student', topic: 'Short session', followUp: 'done', proofs: [] })
  s.events = [{ id: uid(), title: 'Sample math event', role: 'Moderator', done: true, proofs: ['sample:photo.jpg'] }, { id: uid(), title: 'Graduation project guidance session', role: 'Organizer', done: true, proofs: [] }]
  s.committees = []
  s.narrative.goals = 'Sample: trim assignment volume, add slides, produce a first peer-reviewed paper, ask to join a committee.'
  s.just = { eval: 'Above the department mean in the one released course.', other: 'Two events done; committee seat requested.' }
  return s
}

// ---- rating maths ----
export type Computed = { ind: Indicator; value: number | null; rating: number | null; evidence: number; missing: string[] }
const avg = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null)
const round = (v: number | null, d = 2) => (v === null ? null : Math.round(v * 10 ** d) / 10 ** d)
export function rate(ind: Indicator, v: number | null): number | null {
  if (v === null) return null
  const up = ind.dir === 'higher'
  const ge = (x: number, t: number) => (up ? x >= t : x <= t)
  if (ge(v, ind.t5)) return 5
  if (ge(v, ind.t4)) return 4
  if (ge(v, ind.t3)) return 3
  const step = Math.abs(ind.t4 - ind.t3) || 1
  const t2 = up ? ind.t3 - step : ind.t3 + step
  return ge(v, t2) ? 2 : 1
}
export function indicatorValue(s: State, id: string): { value: number | null; evidence: number; missing: string[] } {
  const proofed = (p: Proofs) => (p.length > 0 ? 1 : 0)
  switch (id) {
    case 'eval': { const r = s.courses.filter(c => c.evalScore !== null && c.deptMean !== null); return { value: round(avg(r.map(c => c.evalScore! - c.deptMean!))), evidence: r.length, missing: s.courses.filter(c => c.evalScore === null && c.note !== 'upcoming').map(c => `${c.term} ${c.code}: evaluation score`) } }
    case 'turn': { const r = s.courses.filter(c => c.turnaround !== null); return { value: round(avg(r.map(c => c.turnaround!)), 1), evidence: r.length, missing: [] } }
    case 'pass': { const r = s.courses.filter(c => c.passRate !== null && c.passNorm !== null); return { value: round(avg(r.map(c => c.passRate! - c.passNorm!)), 1), evidence: r.length, missing: [] } }
    case 'peer': return { value: s.observations.length ? s.observations.length : null, evidence: s.observations.reduce((a, o) => a + proofed(o.proofs), 0), missing: s.observations.length === 0 ? ['Peer class observation report'] : s.observations.filter(o => !o.proofs.length).map(o => 'Proof for observation: ' + o.title) }
    case 'points': { const r = s.activities.filter(a => a.points !== null); return { value: r.length ? r.filter(a => a.proofs.length).reduce((x, a) => x + (a.points ?? 0), 0) : null, evidence: r.reduce((a, x) => a + proofed(x.proofs), 0), missing: r.filter(a => !a.proofs.length).map(a => 'Proof: ' + a.title) } }
    case 'phd': { const d = s.milestones.filter(m => m.status === 'done'); return { value: s.milestones.length ? d.filter(m => m.proofs.length).length : null, evidence: d.reduce((a, m) => a + proofed(m.proofs), 0), missing: d.filter(m => !m.proofs.length).map(m => 'Proof: ' + m.title) } }
    case 'tameet': { const r = s.tas.filter(t => t.held !== null && t.planned); const pl = r.reduce((a, t) => a + t.planned!, 0); return { value: pl ? round(100 * r.reduce((a, t) => a + t.held!, 0) / pl, 0) : null, evidence: s.tas.reduce((a, t) => a + proofed(t.proofs), 0), missing: s.tas.filter(t => !t.proofs.length).map(t => 'Meeting log: ' + t.label) } }
    case 'adv': return { value: s.advising.length ? s.advising.length : null, evidence: s.advising.reduce((a, x) => a + proofed(x.proofs), 0), missing: [] }
    case 'other': { const n = s.events.filter(e => e.done).length + s.committees.length; return { value: n || (s.events.length || s.committees.length ? 0 : null), evidence: s.events.reduce((a, e) => a + proofed(e.proofs), 0) + s.committees.reduce((a, c) => a + proofed(c.proofs), 0), missing: s.events.filter(e => e.done && !e.proofs.length).map(e => 'Proof: ' + e.title) } }
  }
  const mv = s.manual?.[id]
  return { value: mv === undefined ? null : mv, evidence: mv === undefined || mv === null ? 0 : 1, missing: mv === undefined || mv === null ? ['Value for: ' + (s.indicators.find(i => i.id === id)?.name ?? id)] : [] }
}
export function compute(s: State): Computed[] {
  return s.indicators.map(ind => { const r = indicatorValue(s, ind.id); return { ind, value: r.value, rating: rate(ind, r.value), evidence: r.evidence, missing: r.missing } })
}
export function pillarScore(cs: Computed[], p: Pillar): number | null { return round(avg(cs.filter(c => c.ind.pillar === p && c.rating !== null).map(c => c.rating!)), 1) }
export function overall(s: State, cs: Computed[]): number | null {
  let sum = 0, w = 0
  for (const p of PILLARS) { const sc = pillarScore(cs, p.id); if (sc !== null) { sum += sc * s.weights[p.id]; w += s.weights[p.id] } }
  return w ? round(sum / w) : null
}
export function evidencePct(cs: Computed[], p: Pillar): number { const l = cs.filter(c => c.ind.pillar === p); const n = l.filter(c => c.value !== null && c.missing.length === 0).length; return l.length ? Math.round(100 * n / l.length) : 0 }
export function chosen(s: State, cs: Computed[], p: Pillar): number | null { const v = s.final[p]; if (v) return v; const sc = pillarScore(cs, p); return sc === null ? null : Math.min(5, Math.max(1, Math.round(sc))) }
export const fmt = (v: number | null, d = 1, unit = '') => (v === null ? '-' : (Number.isInteger(v) ? String(v) : v.toFixed(d)) + unit)
