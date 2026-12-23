import { useState } from 'react'

function listText(values) {
  return Array.isArray(values) ? values.join(', ') : ''
}

function parseList(value) {
  return value.split(',').map((item) => item.trim()).filter(Boolean)
}

export default function PackageEditor({
  initialPackage,
  coaches = [],
  coachId,
  submitting,
  onCancel,
  onSave,
}) {
  const [title, setTitle] = useState(initialPackage?.title ?? '')
  const [description, setDescription] = useState(initialPackage?.description ?? '')
  const [price, setPrice] = useState(initialPackage?.price ?? '')
  const [duration, setDuration] = useState(initialPackage?.duration_minutes ?? '')
  const [lessons, setLessons] = useState(initialPackage?.lessons_count ?? '')
  const [trainingFormat, setTrainingFormat] = useState(initialPackage?.training_format ?? '')
  const [includedServices, setIncludedServices] = useState(listText(initialPackage?.included_services))
  const [active, setActive] = useState(initialPackage?.is_active ?? true)
  const [selectedCoachId, setSelectedCoachId] = useState(initialPackage?.coach_id ?? coachId ?? '')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!selectedCoachId) {
      setError('Ընտրիր մարզչին։')
      return
    }

    try {
      await onSave({
        coachId: selectedCoachId,
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        durationMinutes: duration === '' ? null : Number(duration),
        lessonsCount: lessons === '' ? null : Number(lessons),
        trainingFormat: trainingFormat || null,
        includedServices: parseList(includedServices),
        isActive: active,
      })
    } catch (saveError) {
      setError(saveError.message || 'Փաթեթը պահպանել չհաջողվեց։')
    }
  }

  return (
    <form className="dashboard-panel dashboard-form" onSubmit={handleSubmit}>
      {error && <p className="dashboard-feedback is-error dashboard-field is-wide" role="alert">{error}</p>}
      {!coachId && (
        <label className="dashboard-field">
          Մարզիչ
          <select required value={selectedCoachId} onChange={(event) => setSelectedCoachId(event.target.value)}>
            <option value="">Ընտրել մարզչին</option>
            {coaches.map((coach) => (
              <option key={coach.id} value={coach.id}>{coach.first_name} {coach.last_name}</option>
            ))}
          </select>
        </label>
      )}
      <label className="dashboard-field">
        Փաթեթի անվանում
        <input required minLength={1} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label className="dashboard-field">
        Գին (դրամ)
        <input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
      </label>
      <label className="dashboard-field">
        Դասերի քանակ
        <input type="number" min="1" max="100" value={lessons} onChange={(event) => setLessons(event.target.value)} />
      </label>
      <label className="dashboard-field">
        Մեկ դասի տևողությունը (րոպե)
        <input type="number" min="1" max="240" value={duration} onChange={(event) => setDuration(event.target.value)} />
      </label>
      <label className="dashboard-field">
        Ձևաչափ
        <select value={trainingFormat} onChange={(event) => setTrainingFormat(event.target.value)}>
          <option value="">Մարզչի հետ պայմանավորվել</option>
          <option value="online">Առցանց</option>
          <option value="in_person">Առկա</option>
          <option value="hybrid">Առցանց և առկա</option>
        </select>
      </label>
      <label className="dashboard-field is-wide">
        Նկարագրություն
        <textarea maxLength={5000} value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <label className="dashboard-field is-wide">
        Ներառված ծառայություններ (ստորակետերով)
        <input value={includedServices} onChange={(event) => setIncludedServices(event.target.value)} />
      </label>
      <label className="dashboard-check dashboard-field is-wide">
        <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
        Ակտիվ փաթեթ
      </label>
      <div className="dashboard-form-actions">
        <button className="dashboard-button is-gold" type="submit" disabled={submitting}>
          {submitting ? 'Պահպանվում է…' : 'Պահպանել'}
        </button>
        <button className="dashboard-button is-quiet" type="button" disabled={submitting} onClick={onCancel}>Չեղարկել</button>
      </div>
    </form>
  )
}
