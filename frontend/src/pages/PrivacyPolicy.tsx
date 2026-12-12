import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CoverArt, PublicFooter, PublicPageHeader } from './docsPages/PublicPageHeader'
import './docsPages/docsPages.css'

const sections = [
  ['overview', 'Who this covers'], ['collect', 'Information we collect'], ['use', 'How we use it'],
  ['store', 'Storage and retention'], ['legal', 'Why we process data'], ['share', 'Who can see your data'],
  ['ai', 'Screenshot imports'], ['cookies', 'Cookies and browser storage'], ['security', 'Security and limitations'],
  ['rights', 'Your choices'], ['children', 'Age and transfers'], ['changes', 'Changes and contact'],
] as const

function Contact() {
  return <a href="mailto:privacy@fintrack.app">privacy@fintrack.app</a>
}

export function PrivacyPolicy() {
  const [active, setActive] = useState<string>('overview')
  const [expanded, setExpanded] = useState(false)
  // Deep links such as /privacy#ai arrive before this lazily loaded chunk
  // mounts, so the browser's own hash scroll has already been missed. Scroll
  // only; the position-based spy below sets the rail from the new offset.
  useEffect(() => {
    const id = window.location.hash.replace('#', '')
    if (!id) return
    document.getElementById(id)?.scrollIntoView()
  }, [])

  // Scroll-spy for the section rail. Position-based rather than
  // IntersectionObserver: the last card is shorter than any observer band, so
  // an observer alone can never mark it current at the bottom of the page.
  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.policy-section[id]'))
    if (cards.length === 0) return

    let frame = 0
    const update = () => {
      frame = 0
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      if (atBottom) {
        setActive(cards[cards.length - 1].id)
        return
      }
      let currentId = cards[0].id
      cards.forEach((card) => {
        if (card.getBoundingClientRect().top <= 160) currentId = card.id
      })
      setActive(currentId)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    update()

    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const content = [
    <><p>FinStack Inc. operates this personal and family finance service for adults in India. This policy covers the website and its API. Contact <Contact /> about information linked to your account.</p><p>You control copies of reports you download. External sites have their own privacy policies.</p></>,
    <><p><strong>Account details.</strong> We store your name, email address, password hash, family membership, role and invitation details so you can sign in and manage access.</p><p><strong>Financial records.</strong> These include income, transactions, investments, subscriptions, budgets and other records you enter. Payment records can include amounts, dates, notes, categories, payee names, UPI IDs and payment references.</p><p><strong>Import and service records.</strong> We keep extracted source details, filenames and file fingerprints to help match payments and recognize repeat uploads. Technical records can include IP addresses, browser information, timestamps and errors.</p></>,
    <><p>We use your records to show balances and spending, calculate tax estimates, track upcoming payments and generate reports. Corrections to a vendor or product help categorize future payments in your family directory.</p><p>We use sign-in and service records to protect accounts and diagnose problems. We do not sell your information or use financial records for advertising.</p></>,
    <><p>We store accounts, finance records and sessions in MongoDB. FinStack processes uploaded files in memory and saves the extracted records and import history.</p><p>Account and financial records are retained until deletion or account closure. Sessions have a seven-day lifetime. We retain logs for up to 90 days. Removing a family member deactivates access. To request permanent deletion, see <a href="#rights">Your choices</a>.</p></>,
    <p>We process information you supply to deliver the service you request, with your consent where applicable. We also use data to secure accounts, prevent abuse and meet legal obligations. Contact <Contact /> about withdrawing consent or requesting deletion.</p>,
    <><p><strong>Your household.</strong> Other members’ transactions appear in the family ledger for months those members share. Entries marked Private stay hidden from other members in that view. Vendor names and learned categories are part of the shared family directory.</p><p><strong>Service providers.</strong> Hosting and database providers process service traffic and stored records. The email provider handles recipient addresses and invitation messages. The website requests fonts and icons from Google Fonts. Google Gemini processes payment screenshots you choose to import.</p><p>We may disclose information when legally required or to prevent fraud or abuse. We will notify you unless prohibited.</p></>,
    <><p>Uploading a UPI screenshot sends the selected image to Google Gemini. It reads details such as the amount, date, recipient, UPI ID and payment reference. FinStack stores the extracted fields and uses them to create or match a ledger entry.</p><p>To keep an image on your device, enter the payment manually or upload a bank statement instead. FinStack parses bank statements on its server. <a href="https://ai.google.dev/gemini-api/terms">Read the Gemini API terms</a>.</p></>,
    <><p>The essential session cookie <code>fintrack.sid</code> keeps you signed in. It is HTTP-only and has a seven-day lifetime. Blocking it prevents sign-in.</p><p>Your browser also remembers settings such as your theme, recent searches and dismissed subscription suggestions. You can clear recent searches in the search panel or remove site data using your browser settings.</p></>,
    <><p>We hash passwords, limit repeated login attempts and use secure session cookies in production. Keep your password private and review imported amounts and payees before relying on a report.</p><p>If we learn of unauthorized access to personal data, we will notify affected users by email or in the app within 72 hours where feasible.</p><details><summary>Service limitations</summary><p>FinStack is not a bank, chartered accountant or SEBI-registered adviser. Imports, third-party services and tax estimates can contain errors. Keep copies of reports you need and check tax figures with a qualified professional.</p><p>The service is provided “as is”, without warranties of merchantability, fitness for a particular purpose or non-infringement. To the maximum extent permitted by law, liability is limited to the lesser of the amount paid in the last 12 months and ₹1,000.</p></details></>,
    <><p><strong>Review and correct.</strong> Open a transaction or finance record to inspect and edit its details. In Settings, choose which months you share with your household.</p><p><strong>Export.</strong> Open Reports to download the available PDF or Excel reports. Your downloaded copies stay under your control.</p><p><strong>Request deletion.</strong> Choose Delete Account in Settings and send the prepared email, or write directly to <Contact /> from your account email. Deletion is a request handled by the privacy team. We complete deletion requests within 30 days.</p></>,
    <p>FinStack is intended for people aged 18 or older. A guardian can label an education expense for a child without creating a child account. If you access the service from outside India, your data may be processed in India or in the region where the database is hosted.</p>,
    <><p>We update this policy when features or data practices change. Material changes are announced in the app. Continued use after the effective date constitutes acceptance.</p><p>For access, corrections or deletion, email <Contact />. We respond within seven days. You can also reach the data protection officer at <a href="mailto:dpo@fintrack.app">dpo@fintrack.app</a> or raise a grievance at <a href="mailto:grievance@fintrack.app">grievance@fintrack.app</a>.</p></>,
  ]
  return <div className="public-page pub-privacy"><PublicPageHeader active="privacy" />
    <main><div className="pub-hero"><div><h1>Privacy policy.</h1><p>What happens to your financial records, who can see them and how you can manage them.</p><div className="policy-date">Updated 11 December 2026 · Effective 21 November 2026</div></div><CoverArt privacy /></div>
    <div className="pub-layout"><aside className="pub-index"><h2>On this page</h2>
      <button className="pub-index-toggle" aria-expanded={expanded} aria-controls="policy-index" onClick={() => setExpanded(!expanded)}>On this page <span>{expanded ? '−' : '+'}</span></button>
      <nav id="policy-index" data-open={expanded} aria-label="Policy sections">{sections.map(([id,title]) => <a key={id} href={'#'+id} onClick={() => setExpanded(false)} aria-current={active === id ? 'location' : undefined}>{title}</a>)}</nav></aside>
      <div className="pub-policy-body">{sections.map(([id,title], i) => <section key={id} id={id} className="policy-section"><h2>{title}</h2>{content[i]}</section>)}
        <Link className="pub-action" to="/docs">Explore FinStack guides →</Link></div>
    </div></main><PublicFooter /></div>
}
