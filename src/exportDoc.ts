import { AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx'
import { chosen, compute, fmt, overall, PILLARS, pillarScore, type State } from './model'
import type { Backend } from './store'

const P = (t: string, o: { bold?: boolean; italics?: boolean; color?: string; size?: number } = {}) => new Paragraph({ spacing: { after: 100 }, children: [new TextRun({ text: t, ...o })] })
const H = (t: string, l: (typeof HeadingLevel)[keyof typeof HeadingLevel] = HeadingLevel.HEADING_1) => new Paragraph({ heading: l, spacing: { before: 240, after: 120 }, children: [new TextRun(t)] })
const B = (t: string) => new Paragraph({ bullet: { level: 0 }, children: [new TextRun(t)] })
const lines = (t: string) => t.split(/\n+/).map(x => x.trim()).filter(Boolean)
const text = (t: string, fallback: string) => (lines(t).length ? lines(t).map(l => P(l)) : [P(fallback, { italics: true, color: '8a6d00' })])
const edge = { style: BorderStyle.SINGLE, size: 4, color: 'BBBBBB' }
const cell = (t: string, head = false) => new TableCell({ borders: { top: edge, bottom: edge, left: edge, right: edge }, shading: head ? { fill: 'E9E2C0' } : undefined, margins: { top: 50, bottom: 50, left: 80, right: 80 }, children: [new Paragraph({ children: [new TextRun({ text: t, bold: head, size: 18 })] })] })
const tbl = (head: string[], body: string[][]) => new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ tableHeader: true, children: head.map(h => cell(h, true)) }), ...body.map(r => new TableRow({ children: r.map(c => cell(c)) }))] })
const pack = (children: (Paragraph | Table)[]) => Packer.toBlob(new Document({ styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } }, sections: [{ children }] }))
const rate = (p: number | null) => (p === null ? 'not rated' : String(p))

// Student names are never exported: advising rows are exported as counts and topics only.
export async function selfReportDoc(s: State): Promise<Blob> {
  const n = s.narrative, cs = compute(s)
  const termCourses = s.courses.map(c => [c.term + ' ' + c.year, c.code, fmt(c.students, 0), fmt(c.contactHours, 0), c.evalScore === null ? '[missing]' : fmt(c.evalScore, 2) + (c.evalResponded !== null && c.evalEnrolled ? ` (${c.evalResponded}/${c.evalEnrolled} responded)` : ''), c.note])
  const ch: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun('Faculty Member/Teaching Assistant Self-Report')] }),
    P(`${s.name || '[Name]'}${s.rank ? ', ' + s.rank : ''}. Period: ${s.period}.`),
    ...(s.sample ? [P('SAMPLE DATA: this report was generated from sample entries.', { bold: true, color: 'B00020' })] : []),
    H('1) Current Curriculum Vitae'), ...text(n.cv, '[Add a note on the attached CV]'),
    H('2) Quality and Effectiveness as a Teacher'), P('Courses taught, students, contact hours and evaluations', { bold: true }),
    s.courses.length ? tbl(['Term', 'Course', 'Students', 'Weekly contact hours', 'Evaluation', 'Note'], termCourses) : P('[No courses entered]', { italics: true }),
    P('Teaching responsibilities and practice', { bold: true }), ...text(n.teachingPractice, '[Describe your teaching practice]'),
    P('Student evaluations and feedback', { bold: true }), ...text(n.feedbackSummary, '[Summarize the evaluations]'),
    ...(s.feedback.length ? [tbl(['Comment theme', 'Count', 'Action planned'], s.feedback.map(f => [f.theme, fmt(f.count, 0), f.action]))] : []),
    P('Plan to use student feedback', { bold: true }), ...text(n.feedbackPlan, '[Describe the plan]'),
    H('3) Professional Activity'), P('Scholarly endeavors', { bold: true }), ...text(n.scholarly, '[PhD progress and scholarly work]'),
    ...(s.milestones.length ? s.milestones.map(m => B(`${m.title}: ${m.status === 'done' ? 'completed' : m.status === 'doing' ? 'in progress' : 'planned'}${m.note ? ' (' + m.note + ')' : ''}`)) : []),
    P('Presentations, conferences, workshops and courses', { bold: true }), ...text(n.presentations, '[Add presentations and conferences]'),
    ...(s.activities.length ? [tbl(['Item', 'Type', 'Review', 'Status', 'Points'], s.activities.map(a => [a.title, a.kind, a.review === 'peer' ? 'peer-reviewed' : a.review === 'non' ? 'non-peer' : '-', a.status, fmt(a.points, 0)]))] : []),
    H('4) Service'), P('Committees', { bold: true }), ...(s.committees.length ? s.committees.map(c => B(`${c.name}${c.role ? ', ' + c.role : ''}`)) : text(n.committees, 'None this period.')),
    P('TA supervision', { bold: true }), ...text(n.taNotes, '[TA supervision notes]'),
    ...(s.tas.length ? [tbl(['TA', 'Course', 'Meetings held / planned', 'Task completion'], s.tas.map(t => [t.label, t.course, `${fmt(t.held, 0)} / ${fmt(t.planned, 0)}`, t.taskPct === null ? '-' : t.taskPct + '%']))] : []),
    P('Student advising', { bold: true }), ...text(n.advisingNotes, '[Advising notes]'), P(`Advising sessions logged: ${s.advising.length}. Student names are not included.`),
    P('University-level contribution', { bold: true }), ...text(n.university, '[Contributions]'),
    ...(s.events.length ? s.events.map(e => B(`${e.title}${e.role ? ', ' + e.role : ''}${e.done ? '' : ' (planned)'}`)) : []),
    H('5) Additional Information'), P('Goals for next year', { bold: true }), ...text(n.goals, '[Goals]'), P('How well last year\'s goals were met', { bold: true }), ...text(n.lastGoals, '[Review of last year\'s goals]'),
    H('Self-ratings (1 to 5 scale)'),
    tbl(['Area', 'Self-rating', 'Justification'], PILLARS.map(p => [p.label, rate(chosen(s, cs, p.id)), s.just['pillar:' + p.id] || ''])),
    P('Ratings of 4 to 5 or 1 to 2 are supported by the evidence listed in the rating sheet appendix.', { italics: true }),
    new Paragraph({ spacing: { before: 400 }, children: [new TextRun("Faculty Member's signature: ____________________     Date submitted: ____________")] }),
  ]
  return pack(ch)
}

export async function ratingSheetDoc(s: State, be: Backend): Promise<Blob> {
  const cs = compute(s), ov = overall(s, cs), tot = PILLARS.reduce((a, p) => a + s.weights[p.id], 0) || 1
  const names = async (ids: string[]) => (await Promise.all(ids.map(i => be.proofName(i)))).join(', ')
  const ev: string[][] = []
  const add = async (area: string, title: string, ids: string[]) => ev.push([area, title, ids.length ? await names(ids) : 'no proof yet'])
  for (const c of s.courses) await add('Teaching', `${c.term} ${c.code}`, c.proofs)
  for (const f of s.feedback) await add('Teaching', 'Feedback: ' + f.theme, f.proofs)
  for (const o of s.observations) await add('Teaching', 'Peer observation: ' + o.title, o.proofs)
  for (const m of s.milestones) await add('Professional Activity', m.title, m.proofs)
  for (const a of s.activities) await add('Professional Activity', a.title, a.proofs)
  for (const t of s.tas) await add('Service', 'TA supervision: ' + t.label, t.proofs)
  for (const e of s.events) await add('Service', e.title, e.proofs)
  for (const c of s.committees) await add('Service', c.name, c.proofs)
  const ch: (Paragraph | Table)[] = [
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun('Parallel Rating Sheet')] }),
    P(`${s.name || '[Name]'}${s.rank ? ', ' + s.rank : ''}. Period: ${s.period}. Same three factors as the university form, 1 to 5 scale, with measures.`),
    ...(s.sample ? [P('SAMPLE DATA: thresholds and entries are samples.', { bold: true, color: 'B00020' })] : []),
    H('Factor scores and overall'),
    tbl(['Factor', 'Weight', 'Computed score', 'Self-rating'], PILLARS.map(p => [p.label, Math.round(100 * s.weights[p.id] / tot) + '%', fmt(pillarScore(cs, p.id)), rate(chosen(s, cs, p.id))])),
    P(`Overall (weighted average of computed factor scores): ${fmt(ov, 2)}`, { bold: true }),
    H('Indicators'),
    tbl(['Indicator', 'How measured', 'Thresholds 3 / 4 / 5', 'Value', 'Rating', 'Justification'], cs.map(c => [c.ind.name, c.ind.how, `${c.ind.t3} / ${c.ind.t4} / ${c.ind.t5} ${c.ind.unit}${c.ind.dir === 'lower' ? ' (lower is better)' : ''}`, c.value === null ? 'no data' : c.value + ' ' + c.ind.unit, rate(c.rating), s.just[c.ind.id] || ''])),
    H('Missing evidence'), ...(cs.flatMap(c => c.missing).length ? cs.flatMap(c => c.missing).map(B) : [P('None listed.')]),
    H('Appendix: evidence list'), ev.length ? tbl(['Area', 'Item', 'Files'], ev) : P('No evidence entered.'),
  ]
  return pack(ch)
}
