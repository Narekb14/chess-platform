import { useState } from 'react'
import { ArrowLeft, LayoutDashboard, LogOut, Menu, Package, Shield, UserRound, Users, X } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import './Dashboard.css'

const navigation = {
  admin: [
    { path: '/admin/dashboard', label: 'Ընդհանուր պատկեր', icon: LayoutDashboard },
    { path: '/admin/coaches', label: 'Մարզիչներ', icon: Shield },
    { path: '/admin/packages', label: 'Փաթեթներ', icon: Package },
    { path: '/admin/users', label: 'Օգտատերեր', icon: Users },
  ],
  coach: [
    { path: '/coach/dashboard', label: 'Ընդհանուր պատկեր', icon: LayoutDashboard },
    { path: '/coach/profile', label: 'Իմ պրոֆիլը', icon: UserRound },
    { path: '/coach/packages', label: 'Իմ փաթեթները', icon: Package },
  ],
}

const pageTitles = {
  '/admin/dashboard': 'Ընդհանուր պատկեր',
  '/admin/coaches': 'Մարզիչների դիմումներ',
  '/admin/packages': 'Փաթեթների կառավարում',
  '/admin/users': 'Օգտատերերի կառավարում',
  '/coach/dashboard': 'Մարզչի վահանակ',
  '/coach/profile': 'Իմ մարզչական պրոֆիլը',
  '/coach/packages': 'Իմ փաթեթները',
}

function AccessMessage({ title, children, action }) {
  return (
    <main className="dashboard-access">
      <section className="dashboard-access-card">
        <span className="dashboard-kicker">ՇԱԽՄԱՏԻՍՏ</span>
        <h1>{title}</h1>
        <p>{children}</p>
        {action}
      </section>
    </main>
  )
}

export function DashboardFeedback({ error, status }) {
  return (
    <>
      {error && <p className="dashboard-feedback is-error" role="alert">{error}</p>}
      {status && <p className="dashboard-feedback is-status" role="status">{status}</p>}
    </>
  )
}

export function DashboardLoading({ label = 'Տվյալները բեռնվում են…' }) {
  return <div className="dashboard-loading" role="status"><span className="dashboard-spinner" />{label}</div>
}

export function DashboardBadge({ status, children }) {
  return <span className={`dashboard-badge is-${status}`}>{children}</span>
}

export function DashboardPager({ page, pageSize, count, onPageChange }) {
  const pageCount = Math.ceil(count / pageSize)
  if (pageCount <= 1) return null

  return (
    <nav className="dashboard-pager" aria-label="Էջերի ընտրություն">
      <span>{page * pageSize + 1}–{Math.min((page + 1) * pageSize, count)}՝ {count}-ից</span>
      <div>
        <button type="button" className="dashboard-button is-quiet" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          Նախորդ
        </button>
        <button type="button" className="dashboard-button is-quiet" disabled={page + 1 >= pageCount} onClick={() => onPageChange(page + 1)}>
          Հաջորդ
        </button>
      </div>
    </nav>
  )
}

export default function DashboardShell({ requiredRole, children }) {
  const {
    user,
    profile,
    role,
    loading,
    profileLoading,
    profileError,
    configurationError,
    refreshProfile,
    signOut,
  } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [navigationOpen, setNavigationOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  if (loading || (user && profileLoading)) return <DashboardLoading label="Օգտահաշիվը ստուգվում է…" />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  if (configurationError) {
    return <AccessMessage title="Մուտքի կարգավորումները հասանելի չեն">{configurationError}</AccessMessage>
  }
  if (profileError) {
    return (
      <AccessMessage
        title="Օգտահաշվի տվյալները չբեռնվեցին"
        action={<button className="dashboard-button is-gold" type="button" onClick={refreshProfile}>Կրկին փորձել</button>}
      >
        {profileError}
      </AccessMessage>
    )
  }
  if (role !== requiredRole) {
    return (
      <AccessMessage title="Այս բաժինը հասանելի չէ">
        Այս վահանակը հասանելի է միայն {requiredRole === 'admin' ? 'ադմինիստրատորներին' : 'մարզիչներին'}։
      </AccessMessage>
    )
  }

  const links = navigation[requiredRole]
  const accountName = profile?.full_name || user.email || 'Օգտատեր'
  const accountInitial = accountName.trim().charAt(0).toUpperCase() || 'Շ'

  async function handleSignOut() {
    setSigningOut(true)
    setSignOutError('')
    try {
      const { error } = await signOut()
      if (error) throw error
      navigate('/', { replace: true })
    } catch {
      setSignOutError('Հաշվից դուրս գալ չհաջողվեց։ Փորձիր կրկին։')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="dashboard-shell">
      <button
        className={`dashboard-scrim${navigationOpen ? ' is-visible' : ''}`}
        type="button"
        aria-label="Փակել նավիգացիան"
        onClick={() => setNavigationOpen(false)}
      />
      <aside className={`dashboard-sidebar${navigationOpen ? ' is-open' : ''}`}>
        <Link className="dashboard-brand" to="/" onClick={() => setNavigationOpen(false)}>
          <span className="brand-mark" aria-hidden="true">♞</span>
          <span>Շախմատիստ<span className="brand-dot">.</span></span>
        </Link>
        <div className="dashboard-sidebar-label">{requiredRole === 'admin' ? 'ԱԴՄԻՆԻՍՏՐԱՏՈՐ' : 'ՄԱՐԶԻՉ'}</div>
        <nav className="dashboard-nav" aria-label="Վահանակի նավիգացիա">
          {links.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              className={`dashboard-nav-link${location.pathname === path ? ' is-active' : ''}`}
              to={path}
              aria-current={location.pathname === path ? 'page' : undefined}
              onClick={() => setNavigationOpen(false)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="dashboard-sidebar-bottom">
          <Link className="dashboard-back-link" to="/" onClick={() => setNavigationOpen(false)}>
            <ArrowLeft size={16} /> Հանրային կայք
          </Link>
          <div className="dashboard-account">
            <span className="dashboard-avatar" aria-hidden="true">{accountInitial}</span>
            <span className="dashboard-account-copy">
              <strong>{accountName}</strong>
              <small>{user.email}</small>
            </span>
          </div>
          <button className="dashboard-signout" type="button" disabled={signingOut} onClick={handleSignOut}>
            <LogOut size={16} /> {signingOut ? 'Դուրս է գալիս…' : 'Դուրս գալ'}
          </button>
          {signOutError && <p className="dashboard-inline-error" role="alert">{signOutError}</p>}
        </div>
      </aside>
      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            className="dashboard-mobile-toggle"
            type="button"
            aria-label={navigationOpen ? 'Փակել ընտրացանկը' : 'Բացել ընտրացանկը'}
            aria-expanded={navigationOpen}
            onClick={() => setNavigationOpen((open) => !open)}
          >
            {navigationOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div>
            <span className="dashboard-kicker">{requiredRole === 'admin' ? 'ԿԱՌԱՎԱՐՈՒՄ' : 'ԱՆՁՆԱԿԱՆ ՎԱՀԱՆԱԿ'}</span>
            <h1>{pageTitles[location.pathname] || 'Վահանակ'}</h1>
          </div>
          <span className="dashboard-topbar-email">{user.email}</span>
        </header>
        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  )
}
