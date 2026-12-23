import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Menu,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import PackageCard from './components/PackageCard'
import { useAuth } from './auth/useAuth'
import { getCoachBySlug, getCoaches, submitInquiry } from './services/coachService'
import { formatPrice } from './utils/formatPrice'
import './App.css'

const CoachProfilePage = lazy(() => import('./pages/CoachProfile'))
const AuthPage = lazy(() => import('./pages/AuthPage'))
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboard'))
const CoachDashboardPage = lazy(() => import('./pages/CoachDashboard'))
const navLinks = [
  { label: 'Գլխավոր', href: '/' },
  { label: 'Մարզիչներ', href: '/#coaches' },
  { label: 'Ինչպես է աշխատում', href: '/#how-it-works' },
  { label: 'Մեր մասին', href: '/#about' },
  { label: 'Կապ', href: '/#contact' },
]

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (hash) {
      const frame = window.requestAnimationFrame(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
      })
      return () => window.cancelAnimationFrame(frame)
    } else {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })
    }
  }, [pathname, hash])

  return null
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const location = useLocation()
  const { user, role, signOut, profileError, coachApplicationError, retryCoachApplication } = useAuth()
  useEffect(() => {
    if (!menuOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  const activeSection = location.hash.slice(1)
  const coachSetupError = user?.user_metadata?.coach_application_requested
    ? profileError || coachApplicationError
    : ''

  async function handleSignOut() {
    setSignOutError('')
    try {
      const { error } = await signOut()
      if (error) setSignOutError('Հաշվից դուրս գալ չհաջողվեց։ Փորձիր կրկին։')
    } catch {
      setSignOutError('Հաշվից դուրս գալ չհաջողվեց։ Փորձիր կրկին։')
    }
  }

  return (
    <header className="site-header">
      <nav className="nav-shell container" aria-label="Գլխավոր նավիգացիա">
        <Link className="brand" to="/" aria-label="Շախմատիստ․ գլխավոր էջ" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">♞</span>
          <span>Շախմատիստ<span className="brand-dot">.</span></span>
        </Link>
        <button
          className="mobile-menu-toggle"
          type="button"
          aria-controls="primary-navigation"
          aria-label={menuOpen ? 'Փակել ընտրացանկը' : 'Բացել ընտրացանկը'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <div id="primary-navigation" className={`nav-content${menuOpen ? ' is-open' : ''}`}>
          <div className="nav-links">
            {navLinks.map((link) => {
              const isActive = (link.href === '/' && location.pathname === '/' && !activeSection)
                || (link.href === `/#${activeSection}` && Boolean(activeSection))
              return (
                <Link
                  key={link.label}
                  to={link.href}
                  className={isActive ? 'active' : ''}
                  aria-current={isActive ? (link.href === '/' ? 'page' : 'location') : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>
          <Link className="button button-gold nav-cta" to="/#coaches" onClick={() => setMenuOpen(false)}>
            Գտնել մարզիչ <ArrowRight size={16} />
          </Link>
          <div className="nav-auth">
            {user ? (
              <>
                {role === 'admin' && <Link className="nav-auth-action" to="/admin/dashboard">Ադմինի վահանակ</Link>}
                {role === 'coach' && <Link className="nav-auth-action" to="/coach/dashboard">Մարզչի վահանակ</Link>}
                <button className="nav-auth-action" type="button" onClick={handleSignOut}>Դուրս գալ</button>
              </>
            ) : (
              <>
                <Link className="nav-auth-action" to="/login" onClick={() => setMenuOpen(false)}>Մուտք</Link>
                <Link className="nav-auth-register" to="/register" onClick={() => setMenuOpen(false)}>Գրանցվել</Link>
              </>
            )}
            {coachSetupError && (
              <span className="nav-auth-error" role="alert">
                Մարզչական հայտը կարգավորել չհաջողվեց։
                <button type="button" onClick={retryCoachApplication}>Կրկին փորձել</button>
              </span>
            )}
            {signOutError && <span className="nav-auth-error" role="alert">{signOutError}</span>}
          </div>
        </div>
      </nav>
    </header>
  )
}

function Reveal({ children, className = '', delay = 0 }) {
  const elementRef = useRef(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const element = elementRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!element || reducedMotion || !('IntersectionObserver' in window)) {
      setIsVisible(true)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsVisible(true)
        observer.unobserve(entry.target)
      }
    }, { rootMargin: '-60px' })
    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={elementRef}
      className={`reveal${isVisible ? ' is-visible' : ''}${className ? ` ${className}` : ''}`}
      style={{ '--reveal-delay': `${delay}s` }}
    >
      {children}
    </div>
  )
}

function DirectoryNotice() {
  return (
    <div className="demo-notice" role="note">
      <ShieldCheck size={14} aria-hidden="true" />
      <span>Հանրային ցանկում ցուցադրվում են միայն հարթակի կողմից հաստատված և ակտիվ մարզիչները։</span>
    </div>
  )
}

function SectionHeading({ eyebrow, title, description, centered = false }) {
  return (
    <div className={`section-heading${centered ? ' centered' : ''}`}>
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  )
}

const chessPieces = {
  2: '♜', 4: '♚', 5: '♝', 8: '♟', 10: '♟', 11: '♟', 12: '♟', 13: '♟', 14: '♟', 15: '♟', 17: '♞', 20: '♛',
  27: '♟', 28: '♙', 35: '♙', 36: '♘', 42: '♙', 47: '♙', 48: '♙', 49: '♙', 50: '♙', 51: '♙', 52: '♙',
  53: '♙', 54: '♙', 55: '♙', 58: '♖', 59: '♗', 61: '♕', 62: '♔',
}

function Hero({ coaches, coachCount, loading, error }) {
  return (
    <section className="hero-section">
      <div className="hero-grid-pattern" aria-hidden="true" />
      <div className="container hero-layout">
        <div className="hero-copy">
          <span className="hero-kicker"><span className="kicker-line" /> Քո հաջորդ քայլը՝ հաղթանակին</span>
          <h1>Գտիր քո<br /><span>շախմատային</span><br />մարզչին</h1>
          <p className="hero-description">
            Զարգացրու քո շախմատային հմտությունները՝ սովորելով փորձառու մարզիչներից։ Ընտրիր քեզ համապատասխան մասնագետին և սկսիր քո ճանապարհը դեպի նոր հաղթանակներ։
          </p>
          <div className="hero-actions">
            <Link to="/#coaches" className="button button-gold">Գտնել մարզիչ <ArrowRight size={17} /></Link>
            <Link to="/#how-it-works" className="button button-outline">Ինչպես է աշխատում <ArrowDown size={16} /></Link>
          </div>
          <div className="hero-trust">
            <div className="trust-avatars" aria-hidden="true">
                {coaches.slice(0, 3).filter((coach) => coach.photo).map((coach) => <img key={coach.id} src={coach.photo} alt="" />)}
            </div>
            <div><strong>Շախմատի համայնք՝ քեզ համար</strong><span>Վստահիր փորձին, կառուցիր քո խաղը</span></div>
          </div>
        </div>
        <div className="hero-art">
          <div className="art-glow" aria-hidden="true" />
          <div className="art-caption"><span>Ամեն քայլը՝ առաջընթաց</span><Sparkles size={16} /></div>
          <div className="chess-stage" role="img" aria-label="Շախմատային դիրք՝ խաղատախտակի վրա">
            <div className="chessboard" aria-hidden="true">
              {Array.from({ length: 64 }, (_, index) => (
                <span key={index} className={`square ${(Math.floor(index / 8) + index % 8) % 2 === 0 ? 'light' : 'dark'}`}>{chessPieces[index] ?? ''}</span>
              ))}
            </div>
          </div>
          <div className="floating-note rating-note"><span className="note-icon"><Trophy size={17} /></span><span><strong>Անհատական մոտեցում</strong><small>Քո նպատակներին համապատասխան</small></span></div>
          <div className="floating-note lesson-note"><span className="lesson-check"><Check size={16} /></span><span><strong>Առաջին քայլը՝ այսօր</strong><small>Ընտրիր քեզ համապատասխան մարզչին</small></span></div>
          <span className="art-coordinate coordinate-one" aria-hidden="true">E4</span>
          <span className="art-coordinate coordinate-two" aria-hidden="true">G6</span>
        </div>
      </div>
      <div className="container stats-bar">
        <div className="stat-item">
          <strong>{loading ? '…' : error ? '—' : coachCount}</strong><span>հասանելի մարզիչ</span>
        </div>
        <div className="stats-note"><ShieldCheck size={16} /><span>Տվյալները բերվում են հարթակից</span></div>
      </div>
    </section>
  )
}

function CoachCard({ coach, index = 0 }) {
  return (
    <Reveal className="coach-card-wrap" delay={index % 3 * 0.06}>
      <article className="coach-card">
        <div className="coach-photo-wrap">
          {coach.photo
            ? <img className="coach-photo" src={coach.photo} alt={`${coach.name}՝ շախմատի մարզիչ`} loading="lazy" decoding="async" />
            : <span className="coach-photo-placeholder" aria-hidden="true">♞</span>}
          {coach.title && <span className="coach-title-badge"><Award size={13} /> {coach.title}</span>}
          {coach.location && <span className="coach-rating">{coach.location}</span>}
        </div>
        <div className="coach-info">
          <div className="coach-name-row"><h3>{coach.name}</h3></div>
          <p className="coach-specialty">{coach.specialization}</p>
          <div className="coach-stats">
            {coach.fideRating != null && <span><Trophy size={14} /> {coach.fideRating} ՖԻԴԵ</span>}
            {coach.experience != null && <span><Clock3 size={14} /> {coach.experience} տարվա փորձ</span>}
          </div>
          {coach.biography && <p className="coach-bio">{coach.biography}</p>}
          <div className="coach-tags">
            {(coach.languages ?? []).slice(0, 2).map((language) => <span key={language}>{language}</span>)}
            {(coach.formats ?? []).map((format) => <span key={format}>{format}</span>)}
          </div>
          <div className="coach-card-bottom">
            <div><small>{coach.priceFrom != null ? 'Մեկ դասը՝ սկսած' : 'Գինը'}</small><strong>{coach.priceFrom != null ? formatPrice(coach.priceFrom) : 'ճշտվում է'}</strong></div>
            <Link className="button button-small button-outline" to={`/coaches/${coach.slug}`} aria-label={`${coach.name} մարզչի պրոֆիլը`}>
              Պրոֆիլը <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </article>
    </Reveal>
  )
}

function CoachFilters({ filters, onChange, onReset }) {
  return (
    <div className="filters-panel">
      <label className="search-field">
        <Search size={17} aria-hidden="true" />
        <span className="sr-only">Որոնել մարզչի անունով</span>
        <input value={filters.search} onChange={(event) => onChange('search', event.target.value)} placeholder="Որոնել մարզչի անունով" />
      </label>
      <label className="filter-field">
        <span>Փորձ</span>
        <select value={filters.experience} onChange={(event) => onChange('experience', event.target.value)}>
          <option value="all">Ցանկացած</option><option value="5">5+ տարի</option><option value="10">10+ տարի</option><option value="15">15+ տարի</option>
        </select><ChevronDown size={14} aria-hidden="true" />
      </label>
      <label className="filter-field">
        <span>ՖԻԴԵ վարկանիշ</span>
        <select value={filters.rating} onChange={(event) => onChange('rating', event.target.value)}>
          <option value="all">Ցանկացած</option><option value="2100">2100+</option><option value="2200">2200+</option><option value="2300">2300+</option>
        </select><ChevronDown size={14} aria-hidden="true" />
      </label>
      <label className="filter-field">
        <span>Ձևաչափ</span>
        <select value={filters.format} onChange={(event) => onChange('format', event.target.value)}>
          <option value="all">Բոլորը</option><option value="online">Առցանց</option><option value="in_person">Առկա</option><option value="hybrid">Առցանց և առկա</option>
        </select><ChevronDown size={14} aria-hidden="true" />
      </label>
      <label className="filter-field">
        <span>Գին՝ մինչև</span>
        <select value={filters.price} onChange={(event) => onChange('price', event.target.value)}>
          <option value="all">Ցանկացած</option><option value="6000">6,000 ֏</option><option value="8000">8,000 ֏</option><option value="10000">10,000 ֏</option>
        </select><ChevronDown size={14} aria-hidden="true" />
      </label>
      <label className="filter-field sort-field">
        <span>Դասավորել</span>
        <select value={filters.sort} onChange={(event) => onChange('sort', event.target.value)}>
          <option value="featured">Առաջարկվող</option><option value="rating">Ըստ վարկանիշի</option><option value="price">Ըստ գնի</option>
        </select><ArrowUpDown size={14} aria-hidden="true" />
      </label>
      <button className="reset-filters" type="button" onClick={onReset}>Մաքրել</button>
    </div>
  )
}

const initialFilters = { search: '', experience: 'all', rating: 'all', format: 'all', price: 'all', sort: 'featured' }

function useCoachDirectory(pageSize) {
  const [filters, setFilters] = useState(initialFilters)
  const [coaches, setCoaches] = useState([])
  const [count, setCount] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [page, setPage] = useState(0)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError('')
      setPage(0)
      setCoaches([])
      setCount(0)
      setHasMore(false)
      try {
        const result = await getCoaches({ filters, page: 0, pageSize })
        if (!active) return
        setCoaches(result.coaches)
        setCount(result.count)
        setHasMore(result.hasMore)
      } catch (requestError) {
        if (active) setError(requestError.message || 'Մարզիչների ցանկը բեռնել չհաջողվեց։')
      } finally {
        if (active) setLoading(false)
      }
    }, filters.search ? 250 : 0)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [filters, pageSize])

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const loadMore = async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    setError('')
    try {
      const nextPage = page + 1
      const result = await getCoaches({ filters, page: nextPage, pageSize })
      setCoaches((current) => [...current, ...result.coaches])
      setPage(nextPage)
      setHasMore(result.hasMore)
    } catch (requestError) {
      setError(requestError.message || 'Մարզիչների հաջորդ էջը բեռնել չհաջողվեց։')
    } finally {
      setLoadingMore(false)
    }
  }

  return {
    filters,
    coaches,
    count,
    hasMore,
    loading,
    loadingMore,
    error,
    updateFilter,
    resetFilters: () => setFilters(initialFilters),
    loadMore,
  }
}

function CoachDirectory({ featured = false, directory }) {
  const { filters, coaches, count, hasMore, loading, loadingMore, error, updateFilter, resetFilters, loadMore } = directory
  const filtersActive = Object.keys(initialFilters).some((key) => filters[key] !== initialFilters[key])
  const heading = featured
    ? { eyebrow: 'ԸՆՏՐԻՐ ՔՈ ՈՒՂԵԿՑԻՆ', title: 'Մեր մարզիչները', description: 'Ծանոթացիր մեր հարթակում ներկայացված մասնագետներին և ընտրիր քեզ համապատասխան մարզչին։' }
    : { eyebrow: 'ՄԱՍՆԱԳԵՏՆԵՐԻ ՑԱՆԿ', title: 'Գտիր քո մարզչին', description: 'Համեմատի՛ր փորձը, մասնագիտացումն ու դասերի ձևաչափը՝ քեզ հարմար ընտրություն կատարելու համար։' }

  return (
    <section className={`section directory-section${featured ? ' home-directory' : ' page-directory'}`} id={featured ? 'coaches' : undefined}>
      <div className="container">
        <SectionHeading {...heading} centered={featured} />
        <CoachFilters filters={filters} onChange={updateFilter} onReset={resetFilters} />
        <div className="results-line" aria-live="polite"><span>Գտնվել է <strong>{loading ? '…' : error ? '—' : count}</strong> մարզիչ</span><span>Բոլոր գները նշված են դրամով</span></div>
        {error && !coaches.length ? (
          <div className="empty-state" role="alert"><h3>Տվյալները հասանելի չեն</h3><p>{error}</p></div>
        ) : coaches.length ? (
          <>
            {error && <p className="form-note" role="alert">{error}</p>}
          <div className="coaches-grid">{coaches.map((coach, index) => <CoachCard key={coach.id} coach={coach} index={index} />)}</div>
          </>
        ) : (
          <div className="empty-state" aria-live="polite"><span className="empty-icon">{loading ? <Clock3 size={22} /> : <Search size={22} />}</span><h3>{loading ? 'Մարզիչների ցանկը բեռնվում է…' : featured && !filtersActive ? 'Հաստատված մարզիչներ դեռ չկան' : 'Համապատասխան մարզիչ չի գտնվել'}</h3>{!loading && (filtersActive || !featured) && <><p>Փոխիր որոնման պայմանները կամ մաքրիր ֆիլտրերը։</p><button className="button button-outline" type="button" onClick={resetFilters}>Մաքրել ֆիլտրերը</button></>}</div>
        )}
        {!featured && hasMore && <div className="directory-more"><button className="button button-outline" type="button" onClick={loadMore} disabled={loadingMore}>{loadingMore ? 'Բեռնվում է…' : 'Բեռնել ավելին'}</button></div>}
        {featured && <div className="directory-more"><Link className="text-link" to="/coaches">Դիտել բոլոր մարզիչներին <ArrowRight size={17} /></Link></div>}
      </div>
    </section>
  )
}

function PackagesSection({ coaches, loading, error }) {
  const selections = coaches
    .map((coach) => ({ coach, pack: coach.packages[1] ?? coach.packages[0] }))
    .filter(({ pack }) => pack)
  return (
    <section className="section packages-section" id="packages">
      <div className="container">
        <SectionHeading eyebrow="ՈՒՍՈՒՑՈՒՄ՝ ՔՈ ՆՊԱՏԱԿՈՎ" title="Ուսուցման փաթեթներ" description="Յուրաքանչյուր մարզիչ առաջարկում է իր փորձին ու ուսուցման ձևին համապատասխան անհատական փաթեթներ։" centered />
        {error
          ? <p className="packages-footnote" role="alert">Փաթեթները բեռնել չհաջողվեց։ {error}</p>
          : loading
            ? <p className="packages-footnote" role="status">Փաթեթները բեռնվում են…</p>
            : selections.length
          ?           <div className="packages-grid">{selections.map(({ coach, pack }, index) => <Reveal key={coach.id} delay={index * 0.07}><PackageCard coach={coach} pack={pack} /></Reveal>)}</div>
          : <p className="packages-footnote">Հաստատված փաթեթներ դեռ չկան։</p>}
        <p className="packages-footnote"><ShieldCheck size={15} /> Փաթեթների գներն ու պայմանները սահմանում է յուրաքանչյուր մարզիչ։</p>
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    { icon: Search, number: '01', title: 'Ընտրիր մարզիչ', text: 'Դիտիր մասնագետների փորձը, մասնագիտացումն ու դասերի ձևաչափերը։' },
    { icon: BookOpen, number: '02', title: 'Ընտրիր փաթեթ', text: 'Գտիր քո նպատակներին, ժամանակացույցին և բյուջեին համապատասխան ծրագիր։' },
    { icon: MessageCircle, number: '03', title: 'Սկսիր պարապմունքները', text: 'Կապվիր ընտրված մարզչի հետ և պայմանավորվիր առաջին դասի մասին։' },
  ]
  return (
    <section className="section how-section" id="how-it-works">
      <div className="container">
        <SectionHeading eyebrow="ՊԱՐԶ ԵՎ ՀԱՍԿԱՆԱԼԻ" title="Քո շախմատային ուղին՝ երեք քայլով" description="Մեզ հետ քո առաջընթացը սկսելու համար ընդամենը մի քանի պարզ քայլ է պետք։" centered />
        <div className="steps-grid">{steps.map(({ icon: Icon, number, title, text }, index) => (
          <Reveal key={number} delay={index * 0.08}>
            <article className="step-card"><div className="step-top"><span className="step-icon"><Icon size={20} /></span><span className="step-number">{number}</span></div><h3>{title}</h3><p>{text}</p></article>
          </Reveal>
        ))}</div>
      </div>
    </section>
  )
}

function AboutSection() {
  return (
    <section className="section about-section" id="about">
      <div className="container about-layout">
        <Reveal className="about-visual">
          <div className="about-board" aria-hidden="true"><span>♞</span><span>♜</span><span>♟</span><span>♕</span></div>
          <div className="about-stamp"><span>Մեկ քայլ</span><strong>դեպի<br />նոր խաղ</strong></div>
          <div className="about-note"><Sparkles size={16} /><span>Գիտելիքը՝ քո հաջորդ քայլը</span></div>
        </Reveal>
        <Reveal className="about-copy" delay={0.08}>
          <span className="eyebrow">ՇԱԽՄԱՏԻ ՀԱՄԱՅՆՔ՝ ՀԱՅԱՍՏԱՆՈՒՄ</span>
          <h2>Լավ խաղը սկսվում է ճիշտ <span>մարզչից</span></h2>
          <p>«Շախմատիստ»-ը միավորում է Հայաստանի շախմատի մարզիչներին և սովորողներին մեկ հարթակում։ Մեր նպատակն է օգնել յուրաքանչյուրին գտնել իր նպատակներին համապատասխան մասնագետ, համեմատել ուսուցման տարբերակներն ու վստահ սկսել շախմատային ուղին։</p>
          <div className="about-values">
              <div><span className="value-icon"><ShieldCheck size={17} /></span><span><strong>Տեղեկություն՝ մեկ տեղում</strong><small>Պրոֆիլներ, փորձ և ուսուցման ձևաչափեր</small></span></div>
              <div><span className="value-icon"><Sparkles size={17} /></span><span><strong>Անհատական ընտրություն</strong><small>Քեզ հարմար մարզիչ ու ուսուցման ձևաչափ</small></span></div>
          </div>
          <Link className="text-link" to="/coaches">Ծանոթանալ մարզիչներին <ArrowRight size={17} /></Link>
        </Reveal>
      </div>
    </section>
  )
}

function ContactForm() {
  const [submitted, setSubmitted] = useState(false)
  const [errors, setErrors] = useState({})
  const [requestError, setRequestError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [coachLoading, setCoachLoading] = useState(false)
  const [selectedCoach, setSelectedCoach] = useState(null)
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  const [searchParams] = useSearchParams()
  const coachSlug = searchParams.get('coach')
  const submitLock = useRef(false)

  useEffect(() => {
    let active = true
    if (!coachSlug) {
      Promise.resolve().then(() => {
        if (!active) return
        setSelectedCoach(null)
        setCoachLoading(false)
        setRequestError('')
      })
      return () => { active = false }
    }

    Promise.resolve().then(() => {
      if (!active) return null
      setCoachLoading(true)
      setRequestError('')
      return getCoachBySlug(coachSlug)
    }).then((coach) => {
      if (active) {
        setSelectedCoach(coach)
        if (!coach) setRequestError('Ընտրված մարզչի պրոֆիլն այլևս հասանելի չէ։')
      }
    }).catch(() => {
      if (active) setRequestError('Ընտրված մարզչի տվյալները բեռնել չհաջողվեց։ Կարող ես ուղարկել ընդհանուր հարցում։')
    }).finally(() => {
      if (active) setCoachLoading(false)
    })

    return () => { active = false }
  }, [coachSlug])
  const selectedFormCoach = selectedCoach?.slug === coachSlug ? selectedCoach : null

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
    setSubmitted(false)
    setRequestError('')
  }
  const submit = async (event) => {
    event.preventDefault()
    if (submitLock.current || (coachSlug && !selectedFormCoach)) return
    const nextErrors = {}
    if (form.name.trim().length < 2) nextErrors.name = 'Անունը պետք է պարունակի առնվազն 2 նիշ։'
    if (form.email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = 'Մուտքագրիր վավեր էլեկտրոնային հասցե։'
    if (form.phone && !/^[+()\d\s-]{7,20}$/.test(form.phone.trim())) nextErrors.phone = 'Ստուգիր հեռախոսահամարի ձևաչափը։'
    if (form.message.trim().length < 10 || form.message.trim().length > 5000) nextErrors.message = 'Հաղորդագրությունը պետք է պարունակի 10-ից 5000 նիշ։'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    submitLock.current = true
    setSubmitting(true)
    setRequestError('')
    try {
      await submitInquiry({ ...form, coachId: selectedFormCoach?.id })
      setSubmitted(true)
      setForm({ name: '', email: '', phone: '', message: '' })
    } catch (error) {
      setRequestError(error.message || 'Հայտը ուղարկել չհաջողվեց։ Փորձիր կրկին։')
    } finally {
      submitLock.current = false
      setSubmitting(false)
    }
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {selectedFormCoach && <div className="form-success" role="note">Հարցումն ուղարկվում է՝ <strong>{selectedFormCoach.name}</strong> մարզչին։</div>}
      {coachSlug && coachLoading && <p className="form-note" role="status">Մարզչի տվյալները բեռնվում են…</p>}
      {submitted && <div className="form-success" role="status"><Check size={17} /> Շնորհակալություն։ Հայտը հաջողությամբ գրանցվեց։</div>}
      {requestError && <div className="field-error" role="alert">{requestError}</div>}
      {coachSlug && requestError && !selectedFormCoach && <p className="form-note">Ընդհանուր հարցում ուղարկելու համար <Link to="/#contact">բացիր ընդհանուր ձևը</Link>։</p>}
      <div className="form-row">
        <label className="form-field"><span>Անուն և ազգանուն <i>*</i></span><input name="name" value={form.name} onChange={update} maxLength={120} placeholder="Օրինակ՝ Անի Պետրոսյան" autoComplete="name" required aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? 'name-error' : undefined} />{errors.name && <small className="field-error" id="name-error" role="alert">{errors.name}</small>}</label>
        <label className="form-field"><span>Էլեկտրոնային հասցե <i>*</i></span><input name="email" type="email" value={form.email} onChange={update} maxLength={254} placeholder="Քո էլեկտրոնային հասցեն" autoComplete="email" required aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'email-error' : undefined} />{errors.email && <small className="field-error" id="email-error" role="alert">{errors.email}</small>}</label>
      </div>
      <label className="form-field"><span>Հեռախոսահամար <small>ըստ ցանկության</small></span><input name="phone" type="tel" value={form.phone} onChange={update} maxLength={20} placeholder="+374 00 000 000" autoComplete="tel" aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? 'phone-error' : undefined} />{errors.phone && <small className="field-error" id="phone-error" role="alert">{errors.phone}</small>}</label>
      <label className="form-field"><span>Հաղորդագրություն <i>*</i></span><textarea name="message" rows="4" maxLength={5000} value={form.message} onChange={update} placeholder="Ինչո՞վ կարող ենք օգնել քեզ։" required aria-invalid={Boolean(errors.message)} aria-describedby={errors.message ? 'message-error' : undefined} />{errors.message && <small className="field-error" id="message-error" role="alert">{errors.message}</small>}</label>
      <button className="button button-gold submit-button" type="submit" disabled={submitting || (Boolean(coachSlug) && (coachLoading || !selectedFormCoach))}>{submitting ? 'Ուղարկվում է…' : 'Ուղարկել հայտը'} <Send size={16} /></button>
      <p className="form-note">* Պարտադիր դաշտեր։ Հայտի անձնական տվյալները հանրային չեն։</p>
    </form>
  )
}

function ContactSection() {
  return (
    <section className="section contact-section" id="contact">
      <div className="container contact-layout">
        <Reveal className="contact-copy">
          <span className="eyebrow">ՄԵՆՔ ՊԱՏՐԱՍՏ ԵՆՔ ՕԳՆԵԼ</span>
          <h2>Քո շախմատային պատմությունը կարող է սկսվել այստեղից</h2>
          <p>Հարց ունե՞ս հարթակի կամ մարզիչների ընտրության մասին։ Գրիր մեզ, և մենք կօգնենք կողմնորոշվել։</p>
          <div className="contact-direct"><span className="contact-icon"><MessageCircle size={18} /></span><span><small>Գրիր մեզ</small><strong>Բարև ասա, մենք կօգնենք</strong></span></div>
        </Reveal>
        <Reveal className="contact-form-wrap" delay={0.08}><ContactForm /></Reveal>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-main">
          <div className="footer-brand">
            <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">♞</span><span>Շախմատիստ<span className="brand-dot">.</span></span></Link>
            <p>Գտիր քո մարզչին, զարգացրու խաղդ և քայլ առ քայլ մոտեցիր նոր հաղթանակներին։</p>
            <p className="footer-social-note">Սոցիալական էջերը կհրապարակվեն շուտով։</p>
          </div>
          <div className="footer-links"><h3>Հարթակ</h3><Link to="/#coaches">Մարզիչներ</Link><Link to="/#packages">Ուսուցման փաթեթներ</Link><Link to="/#how-it-works">Ինչպես է աշխատում</Link><Link to="/#about">Մեր մասին</Link></div>
          <div className="footer-links"><h3>Կապ</h3><Link to="/#contact">Գրել հարթակին</Link><span>Երևան, Հայաստան</span><span>Կապի տվյալները կհրապարակվեն շուտով։</span></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Շախմատիստ։ Բոլոր իրավունքները պաշտպանված են։</span><span>Ստեղծված է շախմատի սիրով <span className="footer-heart">♥</span></span></div>
      </div>
    </footer>
  )
}

function HomePage() {
  const directory = useCoachDirectory(3)
  return (
    <main className="home-page">
      <Hero coaches={directory.coaches} coachCount={directory.count} loading={directory.loading} error={directory.error} />
      <CoachDirectory featured directory={directory} />
      <PackagesSection coaches={directory.coaches} loading={directory.loading} error={directory.error} />
      <HowItWorks />
      <AboutSection />
      <ContactSection />
    </main>
  )
}

function DirectoryPage() {
  const directory = useCoachDirectory(24)
  return <main className="directory-page"><div className="container directory-page-intro"><Link className="back-link" to="/"><ArrowLeft size={16} /> Գլխավոր էջ</Link></div><CoachDirectory directory={directory} /></main>
}

function NotFound() {
  return <main className="not-found container"><span className="eyebrow">ՇԱԽՄԱՏԻՍՏ</span><h1>Այս էջը չգտնվեց</h1><p>Հնարավոր է՝ հասցեն սխալ է կամ էջն այլևս հասանելի չէ։</p><Link className="button button-gold" to="/">Վերադառնալ գլխավոր էջ <ArrowRight size={16} /></Link></main>
}

export default function App() {
  const location = useLocation()
  useEffect(() => {
    const authTitles = {
      '/login': 'Մուտք գործել | Շախմատիստ',
      '/register': 'Գրանցվել | Շախմատիստ',
      '/forgot-password': 'Գաղտնաբառի վերականգնում | Շախմատիստ',
      '/reset-password': 'Նոր գաղտնաբառ | Շախմատիստ',
      '/admin/dashboard': 'Կառավարման կենտրոն | Շախմատիստ',
      '/admin/coaches': 'Մարզիչների կառավարում | Շախմատիստ',
      '/admin/packages': 'Փաթեթների կառավարում | Շախմատիստ',
      '/admin/users': 'Օգտատերերի կառավարում | Շախմատիստ',
      '/coach/dashboard': 'Մարզչի վահանակ | Շախմատիստ',
      '/coach/profile': 'Իմ մարզչական պրոֆիլը | Շախմատիստ',
      '/coach/packages': 'Իմ փաթեթները | Շախմատիստ',
    }
    document.title = authTitles[location.pathname]
      || (location.pathname === '/coaches'
        ? 'Շախմատի մարզիչներ | Շախմատիստ'
        : location.pathname.startsWith('/coaches/')
          ? 'Շախմատի մարզչի պրոֆիլ | Շախմատիստ'
          : 'Շախմատիստ | Գտիր քո շախմատային մարզչին')
    const description = document.querySelector('meta[name="description"]')
    if (description) {
      description.content = location.pathname === '/coaches'
        ? 'Ծանոթացիր հաստատված շախմատի մարզիչների պրոֆիլներին, համեմատի՛ր դասերի փաթեթներն ու ընտրիր քեզ հարմար ձևաչափը։'
        : location.pathname.startsWith('/coaches/')
          ? 'Ծանոթացիր շախմատի մարզչի հաստատված պրոֆիլին և ուսուցման փաթեթներին։'
          : location.pathname === '/register'
            ? 'Ստեղծիր սովորողի հաշիվ կամ ներկայացրու մարզչական հայտ Շախմատիստ հարթակում։'
            : ['/login', '/forgot-password', '/reset-password'].includes(location.pathname)
              ? 'Ապահով մուտք գործիր կամ վերականգնիր Շախմատիստ հաշվի գաղտնաբառը։'
              : 'Գտիր քո շախմատային մարզչին․ համեմատի՛ր հաստատված մասնագետների պրոֆիլներն ու ուսուցման փաթեթները։'
    }
  }, [location.pathname])
  const isDashboardRoute = location.pathname.startsWith('/admin/') || location.pathname.startsWith('/coach/')
  return (
    <>
      <ScrollManager />
      {!isDashboardRoute && <Navbar key={`${location.pathname}${location.hash}`} />}
      {!isDashboardRoute && <DirectoryNotice />}
      <Suspense fallback={<main className="route-loading" role="status">Էջը բեռնվում է…</main>}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/coaches" element={<DirectoryPage />} />
          <Route path="/coaches/:slug" element={<CoachProfilePage />} />
          <Route path="/login" element={<AuthPage mode="login" />} />
          <Route path="/register" element={<AuthPage mode="register" />} />
          <Route path="/forgot-password" element={<AuthPage mode="forgot-password" />} />
          <Route path="/reset-password" element={<AuthPage mode="reset-password" />} />
          <Route path="/admin/dashboard" element={<AdminDashboardPage section="dashboard" />} />
          <Route path="/admin/coaches" element={<AdminDashboardPage section="coaches" />} />
          <Route path="/admin/packages" element={<AdminDashboardPage section="packages" />} />
          <Route path="/admin/users" element={<AdminDashboardPage section="users" />} />
          <Route path="/coach/dashboard" element={<CoachDashboardPage section="dashboard" />} />
          <Route path="/coach/profile" element={<CoachDashboardPage section="profile" />} />
          <Route path="/coach/packages" element={<CoachDashboardPage section="packages" />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      {!isDashboardRoute && <Footer />}
    </>
  )
}
