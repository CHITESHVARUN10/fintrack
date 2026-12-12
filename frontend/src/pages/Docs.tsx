import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PublicAccountLink } from '../components/layout/PublicAccountLink'
import { Icon } from '../components/ui/Icon'
import { CoverArt, PublicFooter, PublicPageHeader } from './docsPages/PublicPageHeader'
import { guides } from './docsPages/guides'
import './docsPages/docsPages.css'

export function Docs() {
  const { hash } = useLocation()
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const article = useRef<HTMLElement>(null)
  const tokens = query.trim().toLowerCase().split(/\s+/)
  const matches = guides.filter(guide => {
    const content = [guide.title, guide.summary, ...guide.steps.flat()].join(' ').toLowerCase()
    return tokens.every(token => content.includes(token))
  })
  const guide = matches.find(item => '#' + item.id === hash) ?? matches[0]
  const index = matches.indexOf(guide)
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && document.activeElement !== search.current) {
        e.preventDefault()
        search.current?.focus()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
  function readGuide() {
    setExpanded(false)
    requestAnimationFrame(() => { article.current?.focus({ preventScroll: true }); article.current?.scrollIntoView({ block: 'start' }) })
  }
  return <div className="public-page"><PublicPageHeader active="docs" />
    <main><div className="pub-hero"><div><h1>FinStack guides.</h1><p>From your first payment to a shared family budget.</p>
      <div className="pub-search"><Icon name="search" /><input ref={search} aria-label="Search guides" placeholder="Search guides" value={query}
        onChange={e => { setQuery(e.target.value); setExpanded(true) }} onKeyDown={e => { if (e.key === 'Escape') { setQuery(''); setExpanded(false) } }} />
        {query ? <button aria-label="Clear search" onClick={() => { setQuery(''); search.current?.focus() }}>×</button> : <kbd>/</kbd>}</div>
    </div><CoverArt /></div>
    <div className="pub-layout"><aside className="pub-index"><h2>Guide index</h2>
      <button className="pub-index-toggle" aria-expanded={expanded} aria-controls="guide-index" onClick={() => setExpanded(!expanded)}>Guide index <span>{expanded ? '−' : '+'}</span></button>
      <nav id="guide-index" data-open={expanded} aria-label="Guides">{matches.map(g => <Link key={g.id} to={'#'+g.id} onClick={readGuide} aria-current={g === guide ? 'page' : undefined}>{g.title}</Link>)}</nav>
    </aside><article ref={article} tabIndex={-1} className="pub-article">
      {guide ? <><h2>{guide.title}</h2><p className="pub-intro">{guide.summary}</p>
      <ol className="pub-steps">{guide.steps.map(([title, detail]) => <li key={title}><h3>{title}</h3><p>{detail}</p></li>)}</ol>
      {guide.route === '/register'
        ? <PublicAccountLink className="pub-action" signup signupLabel={guide.action}> →</PublicAccountLink>
        : <Link className="pub-action" to={guide.route}>{guide.action} →</Link>}
      <nav className="pub-pager" aria-label="Adjacent guides">{index > 0 && <Link to={'#'+matches[index-1].id} onClick={readGuide}>← Previous guide</Link>}{matches[index+1] && <Link to={'#'+matches[index+1].id} onClick={readGuide}>Next guide →</Link>}</nav>
      </> : <><h2>No matching guides</h2><p>Try a topic like “budget”, “screenshot” or “family”.</p><button className="pub-action" onClick={() => setQuery('')}>Show all guides</button></>}
    </article></div></main><PublicFooter /></div>
}
