import { useEffect, useState } from 'react'
import { StoreProvider, localBackend } from './store'
import { Home, Professional, RatingSheet, SelfReport, Service, Settings, Teaching } from './pages'

const NAV: [string, string, () => JSX.Element][] = [['home', 'Home', Home], ['teaching', 'Teaching', Teaching], ['pa', 'Professional Activity', Professional], ['service', 'Service', Service], ['rating', 'Rating Sheet', RatingSheet], ['report', 'Self-report', SelfReport], ['settings', 'Settings', Settings]]
const route = () => (location.hash.replace(/^#\/?/, '') || 'home')
export default function App() {
  const [r, setR] = useState(route()); const [open, setOpen] = useState(false)
  useEffect(() => { const f = () => { setR(route()); setOpen(false); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  const cur = NAV.find(n => n[0] === r) ?? NAV[0]; const Page = cur[2]
  return <StoreProvider be={localBackend}><div className="shell">
    <header className="topbar"><button className="burger" aria-label="Menu" onClick={() => setOpen(!open)}>{'\u2630'}</button><b>Athar</b><span>{cur[1]}</span></header>
    <aside className={'side' + (open ? ' open' : '')}><h2>Athar</h2><p>Evidence tracker + parallel appraisal</p><nav>{NAV.map(n => <a key={n[0]} href={'#/' + n[0]} className={n[0] === cur[0] ? 'on' : ''}>{n[1]}</a>)}</nav><div className="foot">Saved in this browser only.<br />Dashboard sync: phase 2.</div></aside>
    <main><Page /></main></div></StoreProvider>
}
