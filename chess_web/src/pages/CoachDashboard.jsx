import { useEffect, useState } from 'react'
import { ArrowRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import PackageEditor from '../components/PackageEditor'
import { useAuth } from '../auth/useAuth'
import { createCoachPackage, deleteCoachPackage, updateCoachPackage, updateCoachProfile } from '../services/coachService'
import { getManagedCoachPackages, getMyCoachProfile } from '../services/dashboardService'
import DashboardShell, { DashboardBadge, DashboardFeedback, DashboardLoading } from './DashboardShell'

const formatLabels = { online: 'Առցանց', in_person: 'Առկա', hybrid: 'Առցանց և առկա' }

function applicationState(coach) {
  if (!coach.is_approved && coach.is_active) {
    return {
      status: 'pending',
      title: 'Դիմումը սպասում է դիտարկման',
      description: 'Մեր ադմինիստրատորը դեռ չի հաստատել պրոֆիլը։ Մինչև հաստատումը այն հանրային մարզիչների ցանկում չի ցուցադրվի։',
      label: 'Սպասում է',
    }
  }
  if (!coach.is_approved && !coach.is_active) {
    return {
      status: 'rejected',
      title: 'Դիմումը մերժվել է',
      description: 'Պրոֆիլը հանրությանը հասանելի չէ։ Հաջորդ քայլերի կամ վերանայման համար կապվիր հարթակի ադմինիստրատորի հետ։',
      label: 'Մերժված',
    }
  }
  if (coach.is_approved && !coach.is_active) {
    return {
      status: 'inactive',
      title: 'Պրոֆիլը հաստատված է, բայց ժամանակավորապես թաքցված',
      description: 'Ադմինիստրատորը ժամանակավորապես ապաակտիվացրել է հանրային ցուցադրումը։ Կապվիր ադմինիստրատորի հետ, եթե կարծում ես՝ սա սխալ է։',
      label: 'Ապաակտիվացված',
    }
  }
  return {
    status: 'approved',
    title: 'Պրոֆիլը հաստատված է և հրապարակված',
    description: 'Քո պրոֆիլը տեսանելի է հանրային մարզիչների ցանկում։ Ակտիվ փաթեթներդ նույնպես կարող են ցուցադրվել։',
    label: 'Հաստատված',
  }
}

function useCoachRecord() {
  const [refresh, setRefresh] = useState(0)
  const [result, setResult] = useState({ refresh: -1, coach: null, error: '' })
  const loading = result.refresh !== refresh
  const coach = loading ? null : result.coach
  const error = loading ? '' : result.error

  useEffect(() => {
    let active = true
    getMyCoachProfile().then((result) => {
      if (active) setResult({ refresh, coach: result, error: '' })
    }).catch((requestError) => {
      if (active) setResult({ refresh, coach: null, error: requestError.message || 'Մարզչի պրոֆիլը բեռնել չհաջողվեց։' })
    })
    return () => { active = false }
  }, [refresh])

  return {
    coach,
    setCoach: (nextCoach) => setResult({ refresh, coach: nextCoach, error: '' }),
    loading,
    error,
    reload: () => setRefresh((value) => value + 1),
  }
}

function CoachOverview() {
  const { user, profile } = useAuth()
  const { coach, loading, error, reload } = useCoachRecord()

  if (loading) return <DashboardLoading label="Մարզչի դիմումը բեռնվում է…" />
  if (error) return <div className="dashboard-page"><DashboardFeedback error={error} /><button className="dashboard-button" type="button" onClick={reload}>Կրկին փորձել</button></div>
  if (!coach) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-status-card">
          <h2>Մարզչական պրոֆիլ չի գտնվել</h2>
          <p>Այս հաշվին կցված մարզչական դիմում չկա։ Եթե գրանցվելիս ընտրել ես մարզչի հաշիվ, դուրս եկիր և կրկին մուտք գործիր կամ կապվիր ադմինիստրատորի հետ։</p>
        </div>
        <section className="dashboard-panel">
          <h2>Հաշվի տվյալներ</h2>
          <p className="dashboard-muted">{profile?.full_name || 'Անունը նշված չէ'} · {user.email}</p>
        </section>
      </div>
    )
  }

  const state = applicationState(coach)
  return (
    <div className="dashboard-page">
      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-kicker">ԲԱՐԻ ԳԱԼՈՒՍՏ</span>
          <h2>{coach.first_name} {coach.last_name}</h2>
          <p>Կառավարիր քո պրոֆիլը և ուսուցման փաթեթները։</p>
        </div>
        <DashboardBadge status={state.status}>{state.label}</DashboardBadge>
      </div>
      <section className="dashboard-status-card">
        <h2>{state.title}</h2>
        <p>{state.description}</p>
      </section>
      <div className="dashboard-grid">
        <article className="dashboard-stat"><span>Հաշիվ</span><strong className="dashboard-stat-text">{profile?.full_name || `${coach.first_name} ${coach.last_name}`}</strong><span>{user.email}</span></article>
        <article className="dashboard-stat"><span>Հրապարակման վիճակ</span><strong className="dashboard-stat-text">{state.label}</strong><span>{coach.is_active ? 'Ակտիվ' : 'Ապաակտիվացված'}</span></article>
      </div>
      <div className="dashboard-grid dashboard-shortcuts">
        <Link className="dashboard-panel dashboard-shortcut" to="/coach/profile"><Pencil size={18} /><strong>Խմբագրել պրոֆիլը</strong><span>Թարմացրու քո ներկայացումը և դասավանդման ձևաչափերը</span><ArrowRight size={15} /></Link>
        <Link className="dashboard-panel dashboard-shortcut" to="/coach/packages"><Plus size={18} /><strong>Կառավարել փաթեթները</strong><span>Ստեղծիր և խմբագրիր դասերի առաջարկները</span><ArrowRight size={15} /></Link>
      </div>
    </div>
  )
}

function CoachProfileEditor({ coach, onSaved }) {
  const [firstName, setFirstName] = useState(coach.first_name ?? '')
  const [lastName, setLastName] = useState(coach.last_name ?? '')
  const [slug, setSlug] = useState(coach.slug ?? '')
  const [bio, setBio] = useState(coach.bio ?? '')
  const [experience, setExperience] = useState(coach.experience_years ?? '')
  const [price, setPrice] = useState(coach.hourly_price ?? '')
  const [location, setLocation] = useState(coach.location ?? '')
  const [languages, setLanguages] = useState((coach.teaching_languages ?? []).join(', '))
  const [formats, setFormats] = useState(coach.teaching_formats ?? [])
  const [specializations, setSpecializations] = useState((coach.specializations ?? []).join(', '))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  function toggleFormat(format) {
    setFormats((current) => current.includes(format)
      ? current.filter((value) => value !== format)
      : [...current, format])
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setStatus('')
    try {
      const updated = await updateCoachProfile(coach.id, {
        firstName,
        lastName,
        slug,
        bio,
        experienceYears: experience === '' ? null : Number(experience),
        hourlyPrice: price === '' ? null : Number(price),
        location,
        languages: languages.split(',').map((item) => item.trim()).filter(Boolean),
        formats,
        specializations: specializations.split(',').map((item) => item.trim()).filter(Boolean),
      })
      onSaved(updated)
      setStatus('Պրոֆիլը պահպանվեց։')
    } catch (saveError) {
      setError(saveError.message || 'Պրոֆիլը պահպանել չհաջողվեց։')
    } finally {
      setSaving(false)
    }
  }

  const state = applicationState(coach)
  return (
    <div className="dashboard-page">
      <DashboardFeedback error={error} status={status} />
      <section className={`dashboard-status-card is-${state.status}`}>
        <DashboardBadge status={state.status}>{state.label}</DashboardBadge>
        <h2>{state.title}</h2>
        <p>{state.description}</p>
      </section>
      <form className="dashboard-panel dashboard-form" onSubmit={handleSubmit}>
        <label className="dashboard-field">Անուն<input required minLength={1} maxLength={100} value={firstName} onChange={(event) => setFirstName(event.target.value)} /></label>
        <label className="dashboard-field">Ազգանուն<input required minLength={1} maxLength={100} value={lastName} onChange={(event) => setLastName(event.target.value)} /></label>
        <label className="dashboard-field">Պրոֆիլի հղում<input required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={100} value={slug} onChange={(event) => setSlug(event.target.value)} /><small>Օգտագործիր փոքրատառեր, թվեր և գծիկներ։</small></label>
        <label className="dashboard-field">Փորձ (տարի)<input type="number" min="0" max="80" value={experience} onChange={(event) => setExperience(event.target.value)} /></label>
        <label className="dashboard-field">Մեկ ժամի գին<input type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
        <label className="dashboard-field">Գտնվելու վայր<input maxLength={120} value={location} onChange={(event) => setLocation(event.target.value)} /></label>
        <label className="dashboard-field is-wide">Կենսագրություն<textarea maxLength={5000} value={bio} onChange={(event) => setBio(event.target.value)} /></label>
        <label className="dashboard-field">Դասավանդման լեզուներ (ստորակետերով)<input value={languages} onChange={(event) => setLanguages(event.target.value)} /></label>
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
        <p className="dashboard-muted dashboard-field is-wide">Վարկանիշը, կոչումը, նվաճումները, հաստատման և ակտիվության վիճակները փոխում է միայն ադմինիստրատորը։</p>
        <div className="dashboard-form-actions">
          <button className="dashboard-button is-gold" type="submit" disabled={saving}>{saving ? 'Պահպանվում է…' : 'Պահպանել պրոֆիլը'}</button>
        </div>
      </form>
    </div>
  )
}

function CoachProfilePage() {
  const { coach, setCoach, loading, error, reload } = useCoachRecord()

  if (loading) return <DashboardLoading label="Պրոֆիլը բեռնվում է…" />
  if (error) return <div className="dashboard-page"><DashboardFeedback error={error} /><button className="dashboard-button" type="button" onClick={reload}>Կրկին փորձել</button></div>
  if (!coach) return <div className="dashboard-empty">Մարզչական պրոֆիլ չի գտնվել։ Կապվիր ադմինիստրատորի հետ։</div>

  return <CoachProfileEditor key={coach.id} coach={coach} onSaved={setCoach} />
}

function CoachPackages() {
  const { coach, loading: coachLoading, error: coachError } = useCoachRecord()
  const [packageResult, setPackageResult] = useState({ key: '', packages: [], error: '' })
  const [actionError, setActionError] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(undefined)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [refresh, setRefresh] = useState(0)
  const packageKey = `${coach?.id ?? ''}:${refresh}`
  const loading = Boolean(coach?.id) && packageResult.key !== packageKey
  const packages = packageResult.key === packageKey ? packageResult.packages : []
  const error = actionError || (loading ? '' : packageResult.key === packageKey ? packageResult.error : '')

  useEffect(() => {
    if (!coach?.id) return undefined
    let active = true
    getManagedCoachPackages(coach.id).then((rows) => {
      if (active) setPackageResult({ key: packageKey, packages: rows, error: '' })
    }).catch((requestError) => {
      if (active) setPackageResult({ key: packageKey, packages: [], error: requestError.message || 'Փաթեթները բեռնել չհաջողվեց։' })
    })
    return () => { active = false }
  }, [coach?.id, packageKey])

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
    setBusyId(pack.id)
    setActionError('')
    setStatus('')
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
    setBusyId(pack.id)
    setActionError('')
    setStatus('')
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

  if (coachLoading) return <DashboardLoading label="Մարզչի պրոֆիլը բեռնվում է…" />
  if (coachError) return <div className="dashboard-page"><DashboardFeedback error={coachError} /></div>
  if (!coach) return <div className="dashboard-empty">Մարզչական պրոֆիլ չի գտնվել։</div>

  return (
    <div className="dashboard-page">
      <div className="dashboard-page-heading">
        <div>
          <span className="dashboard-kicker">ԴԱՍԵՐԻ ԱՌԱՋԱՐԿՆԵՐ</span>
          <h2>Իմ փաթեթները</h2>
          <p>Փաթեթները կարող ես կառավարել նաև դիմումի դիտարկման ընթացքում։ Հրապարակվում են միայն հաստատված մարզիչների ակտիվ փաթեթները։</p>
        </div>
        <button className="dashboard-button is-gold" type="button" onClick={() => setEditing(null)}><Plus size={15} /> Ավելացնել փաթեթ</button>
      </div>
      <DashboardFeedback error={error} status={status} />
      {editing !== undefined && (
        <PackageEditor
          key={editing?.id ?? 'new'}
          initialPackage={editing}
          coachId={coach.id}
          submitting={saving}
          onCancel={() => setEditing(undefined)}
          onSave={savePackage}
        />
      )}
      {loading && <DashboardLoading label="Փաթեթները բեռնվում են…" />}
      {!loading && !error && packages.length === 0 && <div className="dashboard-empty">Փաթեթներ դեռ չկան։ Ավելացրու առաջին առաջարկդ։</div>}
      {!loading && packages.length > 0 && (
        <div className="dashboard-record-list">
          {packages.map((pack) => (
            <article className="dashboard-record" key={pack.id}>
              <div className="dashboard-record-heading">
                <div>
                  <h3>{pack.title}</h3>
                  <p>{Number(pack.price).toLocaleString('hy-AM')} ֏ · {pack.lessons_count ?? '—'} դաս · {formatLabels[pack.training_format] || 'Պայմանավորվում է'}</p>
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
    </div>
  )
}

export default function CoachDashboard({ section = 'dashboard' }) {
  let content
  if (section === 'profile') content = <CoachProfilePage />
  else if (section === 'packages') content = <CoachPackages />
  else content = <CoachOverview />

  return <DashboardShell requiredRole="coach">{content}</DashboardShell>
}
