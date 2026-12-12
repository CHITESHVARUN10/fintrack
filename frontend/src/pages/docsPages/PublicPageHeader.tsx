import { PublicAccountLink } from '../../components/layout/PublicAccountLink'
import { Link } from 'react-router-dom'
import { Icon } from '../../components/ui/Icon'
import { useTheme } from '../../context/ThemeContext'

export function PublicPageHeader({ active }: { active: 'docs' | 'privacy' }) {
  const { theme, toggle } = useTheme()
  return <header className="pub-header">
    <Link className="pub-brand" to="/" aria-label="FinStack home"><img src="/finstack-logo.png" width="35" height="35" alt="" />FinStack</Link>
    <nav aria-label="Public pages">
      <Link to="/docs" aria-current={active === 'docs' ? 'page' : undefined}>Docs</Link>
      <Link to="/privacy" aria-current={active === 'privacy' ? 'page' : undefined}>Privacy</Link>
      <button type="button" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}><Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} /></button>
      <PublicAccountLink className="pub-login" />
    </nav>
  </header>
}

export function PublicFooter() {
  return <footer className="pub-footer"><span>© 2026 FinStack Inc.</span><nav aria-label="Footer"><Link to="/">Home</Link><Link to="/docs">Docs</Link><Link to="/privacy">Privacy</Link></nav></footer>
}

export function CoverArt({ privacy = false }: { privacy?: boolean }) {
  return <div className="pub-art" aria-hidden="true"><div className="pub-back-sheet" /><div className="pub-front-sheet">
    <div className="pub-bookmark" /><div className="pub-glyph"><Icon name={privacy ? 'lock' : 'menu_book'} /></div>
    <i /><i /><i />
  </div></div>
}
