import { useEffect, useMemo, useState } from 'react'
import { Link, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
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
  GraduationCap,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  X,
} from 'lucide-react'
import { coaches, platformStats } from './data/coaches'
import './App.css'

const formatPrice = (price) => `${new Intl.NumberFormat('hy-AM').format(price)} ֏`

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 80)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [pathname, hash])

  return null
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const links = [
    { label: 'Գլխավոր', href: '/' },
    { label: 'Մարզիչներ', href: '/#coaches' },
    { label: 'Ինչպես է աշխատում', href: '/#how-it-works' },
    { label: 'Մեր մասին', href: '/#about' },
    { label: 'Կապ', href: '/#contact' },
  ]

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
          aria-label={menuOpen ? 'Փակել ընտրացանկը' : 'Բացել ընտրացանկը'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <div className={`nav-content${menuOpen ? ' is-open' : ''}`}>
          <div className="nav-links">
            {links.map((link) => (
              <Link
                key={link.label}
                to={link.href}
                className={link.href === '/' && location.pathname === '/' && !location.hash ? 'active' : ''}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
          </div>
          <Link className="button button-gold nav-cta" to="/#coaches" onClick={() => setMenuOpen(false)}>
            Գտնել մարզիչ <ArrowRight size={16} />
          </Link>
        </div>
      </nav>
    </header>
  )
}

function Reveal({ children, className = '', delay = 0 }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.48, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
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

function Hero() {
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
              {coaches.slice(0, 3).map((coach) => <img key={coach.id} src={coach.photo} alt="" />)}
            </div>
            <div><strong>Շախմատի համայնք՝ քեզ համար</strong><span>Վստահիր փորձին, կառուցիր քո խաղը</span></div>
          </div>
        </div>
        <div className="hero-art" aria-label="Շախմատային տախտակ և խաղաքարեր">
          <div className="art-glow" aria-hidden="true" />
          <div className="art-caption"><span>Ամեն քայլը՝ առաջընթաց</span><Sparkles size={16} /></div>
          <div className="chess-stage">
            <div className="chessboard" aria-hidden="true">
              {Array.from({ length: 64 }, (_, index) => {
                const pieces = { 2: '♜', 4: '♚', 5: '♝', 8: '♟', 10: '♟', 11: '♟', 12: '♟', 13: '♟', 14: '♟', 15: '♟', 17: '♞', 20: '♛', 27: '♟', 28: '♙', 35: '♙', 36: '♘', 42: '♙', 47: '♙', 48: '♙', 49: '♙', 50: '♙', 51: '♙', 52: '♙', 53: '♙', 54: '♙', 55: '♙', 58: '♖', 59: '♗', 61: '♕', 62: '♔' }
                return <span key={index} className={`square ${(Math.floor(index / 8) + index % 8) % 2 === 0 ? 'light' : 'dark'}`}>{pieces[index] ?? ''}</span>
              })}
            </div>
          </div>
          <div className="floating-note rating-note"><span className="note-icon"><Trophy size={17} /></span><span><strong>Անհատական մոտեցում</strong><small>Քո նպատակներին համապատասխան</small></span></div>
          <div className="floating-note lesson-note"><span className="lesson-check"><Check size={16} /></span><span><strong>Առաջին քայլը՝ այսօր</strong><small>Ընտրիր քեզ համապատասխան մարզչին</small></span></div>
          <span className="art-coordinate coordinate-one" aria-hidden="true">E4</span>
          <span className="art-coordinate coordinate-two" aria-hidden="true">G6</span>
        </div>
      </div>
      <div className="container stats-bar">
        {platformStats.map((stat, index) => (
          <div className="stat-item" key={stat.label}>
            <strong>{stat.value}</strong><span>{stat.label}</span>
            {index < platformStats.length - 1 && <span className="stat-divider" aria-hidden="true" />}
          </div>
        ))}
        <div className="stats-note"><ShieldCheck size={16} /><span>Ստուգված մասնագետներ</span></div>
      </div>
    </section>
  )
}

function CoachCard({ coach, index = 0 }) {
  return (
    <Reveal className="coach-card-wrap" delay={index % 3 * 0.06}>
      <article className="coach-card">
        <div className="coach-photo-wrap">
          <img className="coach-photo" src={coach.photo} alt={`${coach.name}՝ շախմատի մարզիչ`} loading="lazy" />
          <span className="coach-title-badge"><Award size={13} /> {coach.title}</span>
          <span className="coach-rating"><Star size={13} fill="currentColor" /> 5.0</span>
        </div>
        <div className="coach-info">
          <div className="coach-name-row"><h3>{coach.name}</h3><span className="online-dot" title="Հասանելի է կապի համար" /></div>
          <p className="coach-specialty">{coach.specialization}</p>
          <div className="coach-stats">
            <span><Trophy size={14} /> {coach.fideRating} ՖԻԴԵ</span>
            <span><Clock3 size={14} /> {coach.experience} տարվա փորձ</span>
          </div>
          <p className="coach-bio">{coach.biography}</p>
          <div className="coach-tags">
            {coach.languages.slice(0, 2).map((language) => <span key={language}>{language}</span>)}
            {coach.formats.map((format) => <span key={format}>{format}</span>)}
          </div>
          <div className="coach-card-bottom">
            <div><small>Մեկ դասը՝ սկսած</small><strong>{formatPrice(coach.priceFrom)}</strong></div>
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
          <option value="all">Բոլորը</option><option value="Առցանց">Առցանց</option><option value="Առկա">Առկա</option>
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

function CoachDirectory({ featured = false }) {
  const [filters, setFilters] = useState(initialFilters)
  const filteredCoaches = useMemo(() => {
    const result = coaches.filter((coach) => {
      const search = filters.search.trim().toLocaleLowerCase('hy-AM')
      return (!search || `${coach.name} ${coach.specialization} ${coach.location}`.toLocaleLowerCase('hy-AM').includes(search))
        && (filters.experience === 'all' || coach.experience >= Number(filters.experience))
        && (filters.rating === 'all' || coach.fideRating >= Number(filters.rating))
        && (filters.format === 'all' || coach.formats.includes(filters.format))
        && (filters.price === 'all' || coach.priceFrom <= Number(filters.price))
    })
    if (filters.sort === 'rating') result.sort((a, b) => b.fideRating - a.fideRating)
    if (filters.sort === 'price') result.sort((a, b) => a.priceFrom - b.priceFrom)
    return featured ? result.slice(0, 3) : result
  }, [filters, featured])

  const updateFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }))
  const heading = featured
    ? { eyebrow: 'ԸՆՏՐԻՐ ՔՈ ՈՒՂԵԿՑԻՆ', title: 'Մեր մարզիչները', description: 'Ծանոթացիր մեր հարթակում ներկայացված մասնագետներին և ընտրիր քեզ համապատասխան մարզչին։' }
    : { eyebrow: 'ՄԱՍՆԱԳԵՏՆԵՐԻ ՑԱՆԿ', title: 'Գտիր քո մարզչին', description: 'Համեմատի՛ր փորձը, մասնագիտացումն ու դասերի ձևաչափը՝ քեզ հարմար ընտրություն կատարելու համար։' }

  return (
    <section className={`section directory-section${featured ? ' home-directory' : ' page-directory'}`} id={featured ? 'coaches' : undefined}>
      <div className="container">
        <SectionHeading {...heading} centered={featured} />
        <CoachFilters filters={filters} onChange={updateFilter} onReset={() => setFilters(initialFilters)} />
        <div className="results-line"><span>Գտնվել է <strong>{filteredCoaches.length}</strong> մարզիչ</span><span>Բոլոր գները նշված են դրամով</span></div>
        {filteredCoaches.length ? (
          <div className="coaches-grid">{filteredCoaches.map((coach, index) => <CoachCard key={coach.id} coach={coach} index={index} />)}</div>
        ) : (
          <div className="empty-state"><span className="empty-icon"><Search size={22} /></span><h3>Համապատասխան մարզիչ չի գտնվել</h3><p>Փոխիր որոնման պայմանները կամ մաքրիր ֆիլտրերը։</p><button className="button button-outline" type="button" onClick={() => setFilters(initialFilters)}>Մաքրել ֆիլտրերը</button></div>
        )}
        {featured && <div className="directory-more"><Link className="text-link" to="/coaches">Դիտել բոլոր մարզիչներին <ArrowRight size={17} /></Link></div>}
      </div>
    </section>
  )
}

function PackageCard({ coach, pack, featured = false }) {
  return (
    <article className={`package-card${featured ? ' package-featured' : ''}`}>
      {featured && <span className="package-popular">Մարզչի ընտրությունը</span>}
      <span className="package-coach">{coach.name}</span>
      <h3>{pack.name}</h3>
      <p className="package-description">{pack.description}</p>
      <div className="package-price"><strong>{formatPrice(pack.price)}</strong><span> / փաթեթ</span></div>
      <div className="package-details">
        <span><BookOpen size={15} /> {pack.lessons} դաս</span>
        <span><Clock3 size={15} /> {pack.duration} րոպե</span>
        <span><GraduationCap size={15} /> {pack.format}</span>
      </div>
      <ul className="package-includes">{pack.includes.map((item) => <li key={item}><Check size={14} /> {item}</li>)}</ul>
      <Link to={`/coaches/${coach.slug}#contact-coach`} className={`button package-button${featured ? ' button-gold' : ' button-outline'}`}>Կապվել մարզչի հետ <ArrowRight size={15} /></Link>
    </article>
  )
}

function PackagesSection() {
  const selections = coaches.slice(0, 3).map((coach) => ({ coach, pack: coach.packages[1] }))
  return (
    <section className="section packages-section" id="packages">
      <div className="container">
        <SectionHeading eyebrow="ՈՒՍՈՒՑՈՒՄ՝ ՔՈ ՆՊԱՏԱԿՈՎ" title="Ուսուցման փաթեթներ" description="Յուրաքանչյուր մարզիչ առաջարկում է իր փորձին ու ուսուցման ձևին համապատասխան անհատական փաթեթներ։" centered />
        <div className="packages-grid">{selections.map(({ coach, pack }, index) => <Reveal key={coach.id} delay={index * 0.07}><PackageCard coach={coach} pack={pack} featured={index === 1} /></Reveal>)}</div>
        <p className="packages-footnote"><ShieldCheck size={15} /> Փաթեթների գներն ու պայմանները սահմանում է յուրաքանչյուր մարզիչ։</p>
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps = [
    { icon: Search, number: '01', title: 'Ընտրիր մարզիչ', text: 'Դիտիր մասնագետների փորձը, մասնագիտացումն ու աշակերտների կարծիքները։' },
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
            <div><span className="value-icon"><ShieldCheck size={17} /></span><span><strong>Ստուգված մասնագետներ</strong><small>Փորձն ու մասնագիտական տվյալները՝ մեկ տեղում</small></span></div>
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
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' })
  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
    setSubmitted(false)
  }
  const submit = (event) => {
    event.preventDefault()
    const nextErrors = {}
    if (!form.name.trim()) nextErrors.name = 'Խնդրում ենք լրացնել անունը։'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) nextErrors.email = 'Մուտքագրիր վավեր էլեկտրոնային հասցե։'
    if (form.phone && !/^[+()\d\s-]{7,20}$/.test(form.phone.trim())) nextErrors.phone = 'Ստուգիր հեռախոսահամարի ձևաչափը։'
    if (form.message.trim().length < 10) nextErrors.message = 'Հաղորդագրությունը պետք է լինի առնվազն 10 նիշ։'
    setErrors(nextErrors)
    if (!Object.keys(nextErrors).length) setSubmitted(true)
  }

  return (
    <form className="contact-form" onSubmit={submit} noValidate>
      {submitted && <div className="form-success" role="status"><Check size={17} /> Շնորհակալություն։ Սա ցուցադրական հայտ է․ հաղորդագրությունը սերվեր չի ուղարկվել։</div>}
      <div className="form-row">
        <label className="form-field"><span>Անուն և ազգանուն <i>*</i></span><input name="name" value={form.name} onChange={update} placeholder="Օրինակ՝ Անի Պետրոսյան" autoComplete="name" aria-invalid={Boolean(errors.name)} />{errors.name && <small className="field-error">{errors.name}</small>}</label>
        <label className="form-field"><span>Էլեկտրոնային հասցե <i>*</i></span><input name="email" type="email" value={form.email} onChange={update} placeholder="Քո էլեկտրոնային հասցեն" autoComplete="email" aria-invalid={Boolean(errors.email)} />{errors.email && <small className="field-error">{errors.email}</small>}</label>
      </div>
      <label className="form-field"><span>Հեռախոսահամար <small>ըստ ցանկության</small></span><input name="phone" type="tel" value={form.phone} onChange={update} placeholder="+374 00 000 000" autoComplete="tel" aria-invalid={Boolean(errors.phone)} />{errors.phone && <small className="field-error">{errors.phone}</small>}</label>
      <label className="form-field"><span>Հաղորդագրություն <i>*</i></span><textarea name="message" rows="4" value={form.message} onChange={update} placeholder="Ինչո՞վ կարող ենք օգնել քեզ։" aria-invalid={Boolean(errors.message)} />{errors.message && <small className="field-error">{errors.message}</small>}</label>
      <button className="button button-gold submit-button" type="submit">Ուղարկել հայտը <Send size={16} /></button>
      <p className="form-note">* Նշված դաշտերը պարտադիր են։ Հայտը ցուցադրական է և չի ուղարկվում սերվեր։</p>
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
            <div className="footer-socials"><a href="https://t.me/" aria-label="Թելեգրամ" target="_blank" rel="noreferrer"><Send size={15} /></a><a href="https://www.instagram.com/" aria-label="Ինստագրամ" target="_blank" rel="noreferrer"><Sparkles size={15} /></a><a href="https://www.facebook.com/" aria-label="Ֆեյսբուք" target="_blank" rel="noreferrer"><MessageCircle size={15} /></a></div>
          </div>
          <div className="footer-links"><h3>Հարթակ</h3><Link to="/#coaches">Մարզիչներ</Link><Link to="/#packages">Ուսուցման փաթեթներ</Link><Link to="/#how-it-works">Ինչպես է աշխատում</Link><Link to="/#about">Մեր մասին</Link></div>
          <div className="footer-links"><h3>Կապ</h3><a href="mailto:barev@shakhmatist.am">barev@shakhmatist.am</a><a href="tel:+37410555000">+374 10 55 50 00</a><span>Երևան, Հայաստան</span></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Շախմատիստ։ Բոլոր իրավունքները պաշտպանված են։</span><span>Ստեղծված է շախմատի սիրով <span className="footer-heart">♥</span></span></div>
      </div>
    </footer>
  )
}

function HomePage() {
  return (
    <>
      <Hero />
      <CoachDirectory featured />
      <PackagesSection />
      <HowItWorks />
      <AboutSection />
      <ContactSection />
    </>
  )
}

function DirectoryPage() {
  return <main className="directory-page"><div className="container directory-page-intro"><Link className="back-link" to="/"><ArrowLeft size={16} /> Գլխավոր էջ</Link></div><CoachDirectory /></main>
}

function CoachProfile({ coach }) {
  return (
    <main className="profile-page">
      <div className="container profile-container">
        <Link className="back-link" to="/coaches"><ArrowLeft size={16} /> Վերադառնալ մարզիչներին</Link>
        <section className="profile-hero">
          <div className="profile-photo-wrap"><img src={coach.photo} alt={coach.name} /><span className="profile-photo-tag"><Award size={14} /> {coach.title}</span></div>
          <div className="profile-head-content">
            <span className="eyebrow">ՇԱԽՄԱՏԻ ՓՈՐՁԱՌՈՒ ՄԱՐԶԻՉ</span>
            <h1>{coach.name}</h1>
            <p className="profile-specialty">{coach.specialization}</p>
            <div className="profile-facts">
              <span><Trophy size={16} /><strong>{coach.fideRating}</strong> ՖԻԴԵ վարկանիշ</span>
              <span><Clock3 size={16} /><strong>{coach.experience} տարի</strong> փորձ</span>
              <span><Star size={16} fill="currentColor" /><strong>5.0</strong> ({coach.reviews.length} կարծիք)</span>
            </div>
            <div className="coach-tags profile-tags">{coach.languages.map((language) => <span key={language}>{language}</span>)}{coach.formats.map((format) => <span key={format}>{format}</span>)}</div>
            <div className="profile-actions"><a className="button button-gold" href={`tel:${coach.contact.phone.replace(/\s/g, '')}`}><Phone size={16} /> Կապվել մարզչի հետ</a><span className="profile-location">{coach.location}, Հայաստան</span></div>
          </div>
        </section>
        <div className="profile-columns">
          <div className="profile-main-column">
            <section className="profile-block">
              <span className="eyebrow">ՄԱՐԶՉԻ ՄԱՍԻՆ</span><h2>Փորձ, մոտեցում և շախմատային ուղի</h2>
              <p className="profile-biography">{coach.biography}</p>
              <div className="profile-detail-list"><div><GraduationCap size={18} /><span><strong>Կրթություն</strong><small>{coach.education}</small></span></div><div><Trophy size={18} /><span><strong>Շախմատային ուղի</strong><small>{coach.career}</small></span></div><div><BookOpen size={18} /><span><strong>Մարզչական փորձ</strong><small>{coach.coaching}</small></span></div></div>
            </section>
            <section className="profile-block">
              <span className="eyebrow">ՆՎԱՃՈՒՄՆԵՐ</span><h2>Ձեռքբերումներ</h2>
              <ul className="achievement-list">{coach.achievements.map((achievement) => <li key={achievement}><span><Award size={16} /></span>{achievement}</li>)}</ul>
            </section>
            <section className="profile-block" id="profile-packages">
              <span className="eyebrow">ԸՆՏՐԻՐ ՔՈ ԾՐԱԳԻՐԸ</span><h2>Ուսուցման փաթեթներ</h2>
              <div className="profile-packages">{coach.packages.map((pack, index) => <PackageCard key={pack.name} coach={coach} pack={pack} featured={index === 1} />)}</div>
            </section>
            <section className="profile-block">
              <span className="eyebrow">ԱՇԱԿԵՐՏՆԵՐԻ ԿԱՐԾԻՔՆԵՐԸ</span><h2>Նրանք արդեն սկսել են</h2>
              <div className="reviews-list">{coach.reviews.map((review) => <article className="review-card" key={review.name}><div className="review-stars" aria-label={`${review.rating} աստղ`}>{Array.from({ length: review.rating }, (_, index) => <Star key={index} size={14} fill="currentColor" />)}</div><p>«{review.text}»</p><strong>{review.name}</strong></article>)}</div>
            </section>
          </div>
          <aside className="profile-sidebar" id="contact-coach">
            <div className="sidebar-card">
              <span className="eyebrow">ՍԿՍԻՐ ԱՅՍՕՐ</span><h2>Կապվիր մարզչի հետ</h2><p>Պայմանավորվիր առաջին հանդիպման և քեզ հարմար դասաժամի մասին։</p>
              <a className="button button-gold sidebar-cta" href={`tel:${coach.contact.phone.replace(/\s/g, '')}`}><Phone size={16} /> {coach.contact.phone}</a>
              <a className="contact-channel" href={`https://t.me/${coach.contact.telegram}`} target="_blank" rel="noreferrer"><Send size={16} /> Թելեգրամ <ArrowRight size={14} /></a>
              <a className="contact-channel" href={`https://wa.me/${coach.contact.whatsapp}`} target="_blank" rel="noreferrer"><MessageCircle size={16} /> Ուոթսափ <ArrowRight size={14} /></a>
              <div className="sidebar-note"><ShieldCheck size={15} /><span>Կապ հաստատիր անմիջապես մարզչի հետ։</span></div>
            </div>
            <div className="sidebar-card sidebar-price"><small>Մեկ դասը՝ սկսած</small><strong>{formatPrice(coach.priceFrom)}</strong><span>Վերջնական արժեքը կախված է ընտրված փաթեթից։</span></div>
          </aside>
        </div>
      </div>
    </main>
  )
}

function CoachProfilePage() {
  const { pathname } = useLocation()
  const slug = pathname.split('/').filter(Boolean).at(-1)
  const coach = coaches.find((item) => item.slug === slug)
  if (!coach) return <NotFound />
  return <CoachProfile coach={coach} />
}

function NotFound() {
  return <main className="not-found container"><span className="eyebrow">ՇԱԽՄԱՏԻՍՏ</span><h1>Այս էջը չգտնվեց</h1><p>Հնարավոր է՝ հասցեն սխալ է կամ էջն այլևս հասանելի չէ։</p><Link className="button button-gold" to="/">Վերադառնալ գլխավոր էջ <ArrowRight size={16} /></Link></main>
}

export default function App() {
  const location = useLocation()
  useEffect(() => { document.title = location.pathname.startsWith('/coaches/') ? 'Մարզչի պրոֆիլ | Շախմատիստ' : 'Շախմատիստ | Գտիր քո շախմատային մարզչին' }, [location.pathname])
  return (
    <>
      <ScrollManager />
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.div key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/coaches" element={<DirectoryPage />} />
            <Route path="/coaches/:slug" element={<CoachProfilePage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
      <Footer />
    </>
  )
}
