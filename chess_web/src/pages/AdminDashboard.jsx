import { useEffect, useState } from 'react'
import { Check, Pencil, Plus, Search, ShieldCheck, Trash2, UserRound, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import PackageEditor from '../components/PackageEditor'
import { useAuth } from '../auth/useAuth'
import {
  createCoachPackage,
  deleteCoachPackage,
  updateCoachPackage,
  updateCoachProfile,
} from '../services/coachService'
import {
  deleteCoach,
  getAdminCoachOptions,
  getAdminCoaches,
  getAdminDashboardStats,
  getAdminPackages,
  getAdminUsers,
  reviewCoach,
  setAdminUserRole,
  setCoachActive,
} from '../services/dashboardService'
import DashboardShell, {
  DashboardBadge,
  DashboardFeedback,
  DashboardLoading,
  DashboardPager,
} from './DashboardShell'

const PAGE_SIZE = 25
const formatLabels = { online: 'Առցանց', in_person: 'Առկա', hybrid: 'Առցանց և առկա' }
const roleLabels = { student: 'Սովորող', coach: 'Մարզիչ', admin: 'Ադմինիստրատոր' }
const statusLabels = {
  pending: 'Սպասում է',
  rejected: 'Մերժված',
  approved: 'Հաստատված',
  inactive: 'Ապաակտիվացված',
}

function localDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.valueOf()) ? '—' : new Intl.DateTimeFormat('hy-AM', { dateStyle: 'medium' }).format(date)
}

function Stat({ label, value, note }) {
  return (
    <article className="dashboard-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      {note && <span>{note}</span>}
    </article>
  )
}

function AdminOverview() {
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState({ refresh: -1, stats: null, pending: [], error: '' })
  const loading = result.refresh !== refresh
  const stats = loading ? null : result.stats
  const pending = loading ? [] : result.pending
  const error = loading ? '' : result.error

  useEffect(() => {
    let active = true
    Promise.all([
      getAdminDashboardStats(),
      getAdminCoaches({ status: 'pending', pageSize: 5 }),
    ]).then(([nextStats, pendingResult]) => {
      if (active) {
        setResult({ refresh, stats: nextStats, pending: pendingResult.coaches, error: '' })
      }
    }).catch((requestError) => {
      if (active) setResult({ refresh, stats: null, pending: [], error: requestError.message || 'Տվյալները բեռնել չհաջողվեց։' })
    })
    return () => { active = false }
  }, [refresh])

  return (
    <div className="dashboard-page">
      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-kicker">ՇԱԽՄԱՏԻՍՏ ՀԱՐԹԱԿ</span>
          <h2>Կառավարման կենտրոն</h2>
          <p>Հետևիր մարզչական համայնքի ընթացիկ վիճակին։</p>
        </div>
      </div>
      <DashboardFeedback error={error} />
      {loading && <DashboardLoading />}
      {!loading && stats && (
        <>
          <div className="dashboard-grid">
            <Stat label="Օգտատերեր" value={stats.users} note="Գրանցված հաշիվներ" />
            <Stat label="Մարզիչներ" value={stats.coaches} note="Բոլոր դիմումներն ու պրոֆիլները" />
            <Stat label="Սպասող դիմումներ" value={stats.pending} note="Ադմինի դիտարկման համար" />
            <Stat label="Ակտիվ փաթեթներ" value={stats.activePackages} note={`${stats.packages} փաթեթից`} />
          </div>
          <section className="dashboard-panel">
            <div className="dashboard-panel-heading">
              <h2>Սպասող մարզչական դիմումներ</h2>
              <Link className="dashboard-button is-quiet" to="/admin/coaches">Բոլոր մարզիչները</Link>
            </div>
            {pending.length === 0
              ? <div className="dashboard-empty">Նոր սպասող դիմումներ չկան։</div>
              : (
                <div className="dashboard-record-list">
                  {pending.map((coach) => (
                    <article className="dashboard-record" key={coach.id}>
                      <div className="dashboard-record-heading">
                        <div>
                          <h3>{coach.first_name} {coach.last_name}</h3>
                          <p>{coach.email || coach.account_name || 'Հաշվի տվյալը հասանելի չէ'} · Դիմել է {localDate(coach.created_at)}</p>
                        </div>
                        <DashboardBadge status="pending">Սպասում է</DashboardBadge>
                      </div>
                    </article>
                  ))}
                </div>
              )}
          </section>
          <div className="dashboard-grid dashboard-shortcuts">
            <Link className="dashboard-panel dashboard-shortcut" to="/admin/coaches"><ShieldCheck size={19} /><strong>Դիտարկել դիմումները</strong><span>Հաստատել, մերժել կամ խմբագրել մարզչի պրոֆիլը</span></Link>
            <Link className="dashboard-panel dashboard-shortcut" to="/admin/packages"><Plus size={19} /><strong>Կառավարել փաթեթները</strong><span>Ստեղծել, խմբագրել և հրապարակել դասերի փաթեթներ</span></Link>
            <Link className="dashboard-panel dashboard-shortcut" to="/admin/users"><UserRound size={19} /><strong>Կառավարել օգտատերերին</strong><span>Դիտել հաստատված հաշիվներն ու դերերը</span></Link>
          </div>
        </>
      )}
      {!loading && !stats && !error && <button className="dashboard-button" type="button" onClick={() => setRefresh((value) => value + 1)}>Կրկին փորձել</button>}
      {!loading && error && <button className="dashboard-button" type="button" onClick={() => setRefresh((value) => value + 1)}>Կրկին փորձել</button>}
    </div>
  )
}

function CoachEditor({ coach, onCancel, onSave, saving }) {
  const [firstName, setFirstName] = useState(coach.first_name ?? '')
  const [lastName, setLastName] = useState(coach.last_name ?? '')
  const [slug, setSlug] = useState(coach.slug ?? '')
  const [bio, setBio] = useState(coach.bio ?? '')
  const [experience, setExperience] = useState(coach.experience_years ?? '')
  const [rating, setRating] = useState(coach.rating ?? '')
  const [title, setTitle] = useState(coach.chess_title ?? '')
  const [price, setPrice] = useState(coach.hourly_price ?? '')
  const [location, setLocation] = useState(coach.location ?? '')
  const [languages, setLanguages] = useState((coach.teaching_languages ?? []).join(', '))
  const [formats, setFormats] = useState(coach.teaching_formats ?? [])
  const [specializations, setSpecializations] = useState((coach.specializations ?? []).join(', '))
  const [achievements, setAchievements] = useState((coach.achievements ?? []).join('\n'))
  const [error, setError] = useState('')

  function toggleFormat(format) {
    setFormats((current) => current.includes(format)
      ? current.filter((value) => value !== format)
      : [...current, format])
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    try {
      await onSave({
        firstName,
        lastName,
        slug,
        bio,
        experienceYears: experience === '' ? null : Number(experience),
        rating: rating === '' ? null : Number(rating),
        chessTitle: title,
        hourlyPrice: price === '' ? null : Number(price),
        location,
        languages: languages.split(',').map((item) => item.trim()).filter(Boolean),
        formats,
        specializations: specializations.split(',').map((item) => item.trim()).filter(Boolean),
        achievements: achievements.split('\n').map((item) => item.trim()).filter(Boolean),
      })
    } catch (saveError) {
      setError(saveError.message || 'Մարզչի պրոֆիլը պահպանել չհաջողվեց։')
    }
  }

  return (
    <form className="dashboard-panel dashboard-form" onSubmit={handleSubmit}>
      <div className="dashboard-panel-heading dashboard-field is-wide">
        <h2>Խմբագրել՝ {coach.first_name} {coach.last_name}</h2>
        <button className="dashboard-icon-button" type="button" aria-label="Փակել խմբագրումը" onClick={onCancel}><X size={18} /></button>
      </div>
      {error && <p className="dashboard-feedback is-error dashboard-field is-wide" role="alert">{error}</p>}
      <label className="dashboard-field">Անուն<input required maxLength={100} value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
      <label className="dashboard-field">Ազգանուն<input required maxLength={100} value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
      <label className="dashboard-field">Հղման հասցե (slug)<input required maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(event) => setSlug(event.target.value)} /></label>
      <label className="dashboard-field">Փորձ (տարի)<input type="number" min="0" max="80" value={experience} onChange={(event) => setExperience(event.target.value)} /></label>
      <label className="dashboard-field">ՖԻԴԵ վարկանիշ<input type="number" min="0" max="4000" value={rating} onChange={(event) => setRating(event.target.value)} /></label>
      <label className="dashboard-field">Շախմատային կոչում<input maxLength={60} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label className="dashboard-field">Մեկ ժամի գին<input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
      <label className="dashboard-field">Գտնվելու վայր<input maxLength={120} value={location} onChange={(event) => setLocation(event.target.value)} /></label>
      <label className="dashboard-field is-wide">Կենսագրություն<textarea maxLength={5000} value={bio} onChange={(event) => setBio(event.target.value)} /></label>
      <label className="dashboard-field">Լեզուներ (ստորակետերով)<input value={languages} onChange={(event) => setLanguages(event.target.value)} /></label>
      <label className="dashboard-field">Մասնագիտացումներ (ստորակետերով)<input value={specializations} onChange={(event) => setSpecializations(event.target.value)} /></label>
      <fieldset className="dashboard-field is-wide">
        <legend>Դասավանդման ձևաչափ</legend>
        <div className="dashboard-checks">
          {Object.entries(formatLabels).map(([format, label]) => (
            <label className="dashboard-check" key={format}>
              <input type="checkbox" checked={formats.includes(format)} onChange={() => toggleFormat(format)} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="dashboard-field is-wide">Ստուգված նվաճումներ (յուրաքանչյուրը՝ նոր տողում)<textarea value={achievements} onChange={(event) => setAchievements(event.target.value)} /></label>
      <div className="dashboard-form-actions">
        <button className="dashboard-button is-gold" type="submit" disabled={saving}>{saving ? 'Պահպանվում է…' : 'Պահպանել'}</button>
        <button className="dashboard-button is-quiet" type="button" disabled={saving} onClick={onCancel}>Չեղարկել</button>
      </div>
    </form>
  )
}

function AdminCoaches() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState({ key: '', coaches: [], count: 0, error: '' })
  const [actionError, setActionError] = useState('')
  const [status, setStatus] = useState('')
  const [busyId, setBusyId] = useState('')
  const [editingCoach, setEditingCoach] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const requestKey = `${search}\u0000${statusFilter}\u0000${page}\u0000${refresh}`
  const loading = result.key !== requestKey
  const coaches = loading ? [] : result.coaches
  const count = loading ? 0 : result.count
  const error = loading ? '' : actionError || result.error

  useEffect(() => {
    let active = true
    getAdminCoaches({ search, status: statusFilter, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (active) {
          setResult({ key: requestKey, coaches: result.coaches, count: result.count, error: '' })
        }
      })
      .catch((requestError) => {
        if (active) setResult({ key: requestKey, coaches: [], count: 0, error: requestError.message || 'Մարզիչների ցանկը բեռնել չհաջողվեց։' })
      })
    return () => { active = false }
  }, [search, statusFilter, page, refresh, requestKey])

  async function runAction(coach, action, successMessage) {
    setActionError('')
    setStatus('')
    setBusyId(coach.id)
    try {
      await action()
      setStatus(successMessage)
      setRefresh((value) => value + 1)
      setEditingCoach(null)
    } catch (actionError) {
      setActionError(actionError.message || 'Գործողությունը չհաջողվեց։')
    } finally {
      setBusyId('')
    }
  }

  function confirmDelete(coach) {
    const confirmed = window.confirm('Հեռացնե՞լ այս չհաստատված մարզչի պրոֆիլը։ Կապակցված փաթեթները կջնջվեն, իսկ օգտատիրոջ դերը կվերականգնվի սովորողի։')
    if (confirmed) {
      runAction(coach, () => deleteCoach(coach.id), 'Մարզչի չհաստատված պրոֆիլը հեռացվեց։')
    }
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-kicker">ԴԻՄՈՒՄՆԵՐ ԵՎ ՊՐՈՖԻԼՆԵՐ</span>
          <h2>Մարզիչների կառավարում</h2>
          <p>Հաստատիր կամ մերժիր դիմումները, կառավարիր հաստատված պրոֆիլների հրապարակումը։</p>
        </div>
      </div>
      <DashboardFeedback error={error} status={status} />
      <section className="dashboard-toolbar">
        <div className="dashboard-toolbar-fields">
          <label className="dashboard-field">
            Որոնել մարզիչ
            <span className="dashboard-search"><Search size={16} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Անուն, էլ․ հասցե կամ պրոֆիլ" /></span>
          </label>
          <label className="dashboard-field">
            Դիմումի վիճակ
            <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(0) }}>
              <option value="all">Բոլորը</option>
              <option value="pending">Սպասող</option>
              <option value="rejected">Մերժված</option>
              <option value="approved">Հաստատված</option>
              <option value="inactive">Ապաակտիվացված</option>
            </select>
          </label>
        </div>
      </section>
      {editingCoach && (
        <CoachEditor
          key={editingCoach.id}
          coach={editingCoach}
          saving={busyId === editingCoach.id}
          onCancel={() => setEditingCoach(null)}
          onSave={(payload) => runAction(editingCoach, () => updateCoachProfile(editingCoach.id, payload), 'Մարզչի պրոֆիլը պահպանվեց։')}
        />
      )}
      {loading && <DashboardLoading label="Մարզիչների ցանկը բեռնվում է…" />}
      {!loading && error && <button className="dashboard-button" type="button" onClick={() => { setActionError(''); setRefresh((value) => value + 1) }}>Կրկին փորձել</button>}
      {!loading && !error && coaches.length === 0 && <div className="dashboard-empty">Այս ընտրության համար մարզիչներ չկան։</div>}
      {!loading && coaches.length > 0 && (
        <div className="dashboard-record-list">
          {coaches.map((coach) => (
            <article className="dashboard-record" key={coach.id}>
              <div className="dashboard-record-heading">
                <div>
                  <h3>{coach.first_name} {coach.last_name}</h3>
                  <p>{coach.email || coach.account_name || 'Հաշվի տվյալը հասանելի չէ'} · {coach.slug} · {localDate(coach.created_at)}</p>
                </div>
                <DashboardBadge status={coach.review_status}>{statusLabels[coach.review_status] || coach.review_status}</DashboardBadge>
              </div>
              {coach.bio && <p>{coach.bio}</p>}
              <div className="dashboard-record-actions">
                <button className="dashboard-button is-quiet" type="button" disabled={Boolean(busyId)} onClick={() => setEditingCoach(coach)}><Pencil size={14} /> Խմբագրել</button>
                {coach.review_status === 'pending' && (
                  <>
                    <button className="dashboard-button is-gold" type="button" disabled={Boolean(busyId)} onClick={() => runAction(coach, () => reviewCoach(coach.id, 'approve'), 'Դիմումը հաստատվեց և պրոֆիլը հրապարակվեց։')}><Check size={14} /> Հաստատել</button>
                    <button className="dashboard-button is-danger" type="button" disabled={Boolean(busyId)} onClick={() => {
                      if (window.confirm('Մերժե՞լ այս մարզչական դիմումը։ Պրոֆիլը չի հրապարակվի։')) {
                        runAction(coach, () => reviewCoach(coach.id, 'reject'), 'Դիմումը մերժվեց։')
                      }
                    }}>Մերժել</button>
                  </>
                )}
                {coach.review_status === 'rejected' && (
                  <button className="dashboard-button is-gold" type="button" disabled={Boolean(busyId)} onClick={() => runAction(coach, () => reviewCoach(coach.id, 'approve'), 'Դիմումը հաստատվեց և պրոֆիլը հրապարակվեց։')}><Check size={14} /> Հաստատել</button>
                )}
                {!coach.is_approved && (
                  <button className="dashboard-button is-danger" type="button" disabled={Boolean(busyId)} onClick={() => confirmDelete(coach)}><Trash2 size={14} /> Հեռացնել</button>
                )}
                {coach.is_approved && (
                  <button className="dashboard-button is-quiet" type="button" disabled={Boolean(busyId)} onClick={() => runAction(coach, () => setCoachActive(coach.id, !coach.is_active), coach.is_active ? 'Պրոֆիլը ժամանակավորապես թաքցվեց։' : 'Պրոֆիլը կրկին ակտիվացվեց։')}>
                    {coach.is_active ? 'Ապաակտիվացնել' : 'Ակտիվացնել'}
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <DashboardPager page={page} pageSize={PAGE_SIZE} count={count} onPageChange={setPage} />
    </div>
  )
}

function AdminPackages() {
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [page, setPage] = useState(0)
  const [coaches, setCoaches] = useState([])
  const [result, setResult] = useState({ key: '', packages: [], count: 0, error: '' })
  const [coachError, setCoachError] = useState('')
  const [actionError, setActionError] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(undefined)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [optionsRefresh, setOptionsRefresh] = useState(0)
  const requestKey = `${search}\u0000${activeFilter}\u0000${page}\u0000${refresh}`
  const loading = result.key !== requestKey
  const packages = loading ? [] : result.packages
  const count = loading ? 0 : result.count
  const error = actionError || coachError || (loading ? '' : result.error)

  useEffect(() => {
    let active = true
    getAdminCoachOptions().then((rows) => { if (active) setCoaches(rows) })
      .catch((requestError) => { if (active) setCoachError(requestError.message || 'Մարզիչների ցանկը բեռնել չհաջողվեց։') })
    return () => { active = false }
  }, [optionsRefresh])

  useEffect(() => {
    let active = true
    getAdminPackages({ search, active: activeFilter, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (active) {
          setResult({ key: requestKey, packages: result.packages, count: result.count, error: '' })
        }
      })
      .catch((requestError) => { if (active) setResult({ key: requestKey, packages: [], count: 0, error: requestError.message || 'Փաթեթների ցանկը բեռնել չհաջողվեց։' }) })
    return () => { active = false }
  }, [search, activeFilter, page, refresh, requestKey])

  async function savePackage(payload) {
    setSaving(true)
    setActionError('')
    try {
      if (editing) await updateCoachPackage(editing.id, payload)
      else await createCoachPackage(payload)
      setEditing(undefined)
      setStatus(editing ? 'Փաթեթը թարմացվեց։' : 'Նոր փաթեթը ստեղծվեց։')
      setRefresh((value) => value + 1)
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(pack) {
    setActionError('')
    setStatus('')
    setBusyId(pack.id)
    try {
      await updateCoachPackage(pack.id, { isActive: !pack.is_active })
      setStatus(pack.is_active ? 'Փաթեթն ապաակտիվացվեց։' : 'Փաթեթն ակտիվացվեց։')
      setRefresh((value) => value + 1)
    } catch (actionError) {
      setActionError(actionError.message || 'Փաթեթի վիճակը փոխել չհաջողվեց։')
    } finally {
      setBusyId('')
    }
  }

  async function removePackage(pack) {
    if (!window.confirm(`Ջնջե՞լ «${pack.title}» փաթեթը։ Այս գործողությունը հնարավոր չէ հետարկել։`)) return
    setActionError('')
    setStatus('')
    setBusyId(pack.id)
    try {
      await deleteCoachPackage(pack.id)
      setStatus('Փաթեթը ջնջվեց։')
      setRefresh((value) => value + 1)
    } catch (actionError) {
      setActionError(actionError.message || 'Փաթեթը ջնջել չհաջողվեց։')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-kicker">ԲՈՎԱՆԴԱԿՈՒԹՅՈՒՆ</span>
          <h2>Դասերի փաթեթներ</h2>
          <p>Կառավարիր մարզիչների առաջարկները, գները և հրապարակման վիճակը։</p>
        </div>
        <button className="dashboard-button is-gold" type="button" onClick={() => setEditing(null)}><Plus size={15} /> Ավելացնել փաթեթ</button>
      </div>
      <DashboardFeedback error={error} status={status} />
      {!loading && error && <button className="dashboard-button" type="button" onClick={() => { setActionError(''); setCoachError(''); setOptionsRefresh((value) => value + 1); setRefresh((value) => value + 1) }}>Կրկին փորձել</button>}
      {editing !== undefined && (
        <PackageEditor
          key={editing?.id ?? 'new'}
          initialPackage={editing}
          coaches={coaches}
          submitting={saving}
          onCancel={() => setEditing(undefined)}
          onSave={savePackage}
        />
      )}
      <section className="dashboard-toolbar">
        <div className="dashboard-toolbar-fields">
          <label className="dashboard-field">Որոնել փաթեթ<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Փաթեթի անվանում" /></label>
          <label className="dashboard-field">Վիճակ<select value={activeFilter} onChange={(event) => { setActiveFilter(event.target.value); setPage(0) }}><option value="all">Բոլորը</option><option value="active">Ակտիվ</option><option value="inactive">Ապաակտիվացված</option></select></label>
        </div>
      </section>
      {loading && <DashboardLoading label="Փաթեթները բեռնվում են…" />}
      {!loading && !error && packages.length === 0 && <div className="dashboard-empty">Փաթեթներ դեռ չկան։</div>}
      {!loading && packages.length > 0 && (
        <div className="dashboard-record-list">
          {packages.map((pack) => (
            <article className="dashboard-record" key={pack.id}>
              <div className="dashboard-record-heading">
                <div>
                  <h3>{pack.title}</h3>
                  <p>{pack.coaches ? `${pack.coaches.first_name} ${pack.coaches.last_name}` : 'Մարզիչը հասանելի չէ'} · {Number(pack.price).toLocaleString('hy-AM')} ֏ · {pack.lessons_count ?? '—'} դաս</p>
                </div>
                <DashboardBadge status={pack.is_active ? 'active' : 'inactive'}>{pack.is_active ? 'Ակտիվ' : 'Ապաակտիվացված'}</DashboardBadge>
              </div>
              <p>{pack.description || 'Նկարագրություն չկա։'}</p>
              <div className="dashboard-record-actions">
                <button className="dashboard-button is-quiet" type="button" disabled={Boolean(busyId)} onClick={() => setEditing(pack)}><Pencil size={14} /> Խմբագրել</button>
                <button className="dashboard-button is-quiet" type="button" disabled={Boolean(busyId)} onClick={() => toggleActive(pack)}>{pack.is_active ? 'Ապաակտիվացնել' : 'Ակտիվացնել'}</button>
                <button className="dashboard-button is-danger" type="button" disabled={Boolean(busyId)} onClick={() => removePackage(pack)}><Trash2 size={14} /> Ջնջել</button>
              </div>
            </article>
          ))}
        </div>
      )}
      <DashboardPager page={page} pageSize={PAGE_SIZE} count={count} onPageChange={setPage} />
    </div>
  )
}

function AdminUsers() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState({ key: '', users: [], count: 0, error: '' })
  const [actionError, setActionError] = useState('')
  const [status, setStatus] = useState('')
  const [busyId, setBusyId] = useState('')
  const [refresh, setRefresh] = useState(0)
  const requestKey = `${search}\u0000${page}\u0000${refresh}`
  const loading = result.key !== requestKey
  const users = loading ? [] : result.users
  const count = loading ? 0 : result.count
  const error = loading ? '' : actionError || result.error

  useEffect(() => {
    let active = true
    getAdminUsers({ search, page, pageSize: PAGE_SIZE })
      .then((result) => {
        if (active) {
          setResult({ key: requestKey, users: result.users, count: result.count, error: '' })
        }
      })
      .catch((requestError) => { if (active) setResult({ key: requestKey, users: [], count: 0, error: requestError.message || 'Օգտատերերի ցանկը բեռնել չհաջողվեց։' }) })
    return () => { active = false }
  }, [search, page, refresh, requestKey])

  async function changeRole(account, role) {
    if (role === account.role) return
    const warning = account.role === 'coach' && role === 'student'
      ? 'Փոխե՞լ դերը։ Մարզչական պրոֆիլը կմնա, բայց կդառնա մերժված և կհեռացվի հանրային ցանկից։'
      : `Փոխե՞լ ${account.email || 'այս օգտատիրոջ'} դերը ${roleLabels[role]}-ի։`
    if (!window.confirm(warning)) return

    setBusyId(account.user_id)
    setActionError('')
    setStatus('')
    try {
      await setAdminUserRole(account.user_id, role)
      setStatus('Օգտատիրոջ դերը թարմացվեց։')
      setRefresh((value) => value + 1)
    } catch (actionError) {
      setActionError(actionError.message || 'Օգտատիրոջ դերը փոխել չհաջողվեց։')
    } finally {
      setBusyId('')
    }
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-kicker">ՀԱՇԻՎՆԵՐ ԵՎ ԻՐԱՎՈՒՆՔՆԵՐ</span>
          <h2>Օգտատերեր</h2>
          <p>Դերերի փոփոխությունները կատարվում են ադմինիստրատորային տվյալների բազայի գործողությամբ։</p>
        </div>
      </div>
      <DashboardFeedback error={error} status={status} />
      {!loading && error && <button className="dashboard-button" type="button" onClick={() => { setActionError(''); setRefresh((value) => value + 1) }}>Կրկին փորձել</button>}
      <section className="dashboard-toolbar">
        <div className="dashboard-toolbar-fields">
          <label className="dashboard-field">Որոնել հաշիվ<input value={search} onChange={(event) => { setSearch(event.target.value); setPage(0) }} placeholder="Անուն կամ էլեկտրոնային հասցե" /></label>
        </div>
      </section>
      {loading && <DashboardLoading label="Օգտատերերը բեռնվում են…" />}
      {!loading && !error && users.length === 0 && <div className="dashboard-empty">Օգտատերեր չեն գտնվել։</div>}
      {!loading && users.length > 0 && (
        <div className="dashboard-table-wrap">
          <table className="dashboard-table">
            <thead><tr><th>Օգտատեր</th><th>Էլ․ հասցե</th><th>Հաստատում</th><th>Գրանցվել է</th><th>Դեր</th></tr></thead>
            <tbody>
              {users.map((account) => (
                <tr key={account.user_id}>
                  <td>{account.full_name || 'Անունը նշված չէ'}</td>
                  <td>{account.email || '—'}</td>
                  <td><DashboardBadge status={account.email_confirmed_at ? 'approved' : 'pending'}>{account.email_confirmed_at ? 'Հաստատված' : 'Չի հաստատվել'}</DashboardBadge></td>
                  <td>{localDate(account.created_at)}</td>
                  <td>
                    {account.role ? (
                      <select
                        className="dashboard-select"
                        aria-label={`${account.email || account.user_id} դերը`}
                        value={account.role}
                        disabled={account.user_id === user.id || busyId === account.user_id}
                        onChange={(event) => changeRole(account, event.target.value)}
                      >
                        {Object.entries(roleLabels).map(([role, label]) => (
                          <option value={role} key={role} disabled={role !== 'student' && !account.email_confirmed_at}>{label}</option>
                        ))}
                      </select>
                    ) : <span className="dashboard-muted">Պրոֆիլ չկա</span>}
                    {account.user_id === user.id && <small className="dashboard-self-note">Քո դերը փոխել հնարավոր չէ</small>}
                    {!account.email_confirmed_at && account.role === 'student' && <small className="dashboard-self-note">Դերը բարձրացնելուց առաջ հաստատիր էլ․ հասցեն</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <DashboardPager page={page} pageSize={PAGE_SIZE} count={count} onPageChange={setPage} />
      <p className="dashboard-muted">Auth հաշիվների գաղտնաբառերը և անվտանգությունը չեն ցուցադրվում։ Օգտատերերի արգելափակումը այս վահանակի մաս չէ։</p>
    </div>
  )
}

export default function AdminDashboard({ section = 'dashboard' }) {
  let content
  if (section === 'coaches') content = <AdminCoaches />
  else if (section === 'packages') content = <AdminPackages />
  else if (section === 'users') content = <AdminUsers />
  else content = <AdminOverview />

  return <DashboardShell requiredRole="admin">{content}</DashboardShell>
}
