import { useEffect, useState } from 'react'

// Top nav that jumps between the four sections and marks the one in view.

const SECTIONS = [
  { id: 'kpis', label: 'Signals' },
  { id: 'playback', label: 'Playback' },
  { id: 'topology', label: 'Topology' },
  { id: 'table', label: 'Register' },
]

export default function Nav({ mock }) {
  const [active, setActive] = useState('kpis')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActive(visible.target.id)
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: [0, 0.25, 0.5, 1] },
    )
    SECTIONS.forEach((s) => {
      const el = document.getElementById(s.id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  const jump = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__mark">KEYSTONE</span>
        <span className="brand__sub">cmdb modernization</span>
      </div>
      <nav className="nav" aria-label="Sections">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            className="nav__item"
            aria-current={active === s.id}
            onClick={() => jump(s.id)}
          >
            {s.label}
          </button>
        ))}
      </nav>
      <div className="topbar__spacer" />
      <span className={`source-flag ${mock ? '' : 'source-flag--live'}`}>
        <span className="source-flag__dot" aria-hidden="true" />
        {mock ? 'mock data' : 'live instance'}
      </span>
    </header>
  )
}
