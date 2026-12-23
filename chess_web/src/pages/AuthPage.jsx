import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../auth/useAuth'

const signupPendingMessage = 'Եթե այս հասցեով գրանցումը հնարավոր է, հաստատման հրահանգներ կուղարկվեն։ Ստուգիր մուտքային նամակներն ու Spam-ը։ Եթե արդեն հաշիվ ունես, մուտք գործիր կամ վերականգնիր գաղտնաբառը։ Անվտանգության համար չենք հայտնում՝ հասցեն գրանցվա՞ծ է։'
const resendResultMessage = 'Supabase-ը պատասխանել է հաստատման նամակի հարցմանը, բայց դա չի հաստատում, որ նամակը գեներացվել կամ առաքվել է։ Ստուգիր մուտքային նամակներն ու Spam-ը, իսկ եթե նամակ չստանաս՝ փորձիր ավելի ուշ։ Եթե արդեն հաշիվ ունես, մուտք գործիր կամ վերականգնիր գաղտնաբառը։ Անվտանգության համար չենք հայտնում՝ հասցեն գրանցվա՞ծ է։'

function isRateLimitError(error) {
  const message = String(error?.message ?? '').toLowerCase()
  const code = String(error?.code ?? '').toLowerCase()
  return Number(error?.status ?? error?.statusCode) === 429
    || code.includes('rate_limit')
    || code.includes('too_many')
    || message.includes('rate limit')
    || message.includes('too many requests')
}

function isNetworkError(error) {
  const message = String(error?.message ?? error ?? '').toLowerCase()
  return message.includes('failed to fetch')
    || message.includes('network')
    || message.includes('load failed')
}

function isExistingAccountError(error) {
  const message = String(error?.message ?? '').toLowerCase()
  const code = String(error?.code ?? '').toLowerCase()
  return code.includes('user_already_exists')
    || code.includes('user_already_registered')
    || code.includes('email_exists')
    || message.includes('already registered')
    || message.includes('user already exists')
}

function isEmailDeliveryError(error) {
  const message = String(error?.message ?? '').toLowerCase()
  const code = String(error?.code ?? '').toLowerCase()
  return code.includes('email_provider')
    || message.includes('error sending confirmation email')
    || message.includes('failed to send confirmation email')
    || message.includes('email delivery')
    || message.includes('smtp')
}

function authErrorMessage(error) {
  const message = String(error?.message ?? error ?? '').toLowerCase()

  if (isRateLimitError(error)) {
    return 'Շատ հարցումներ են կատարվել։ Մի փոքր անց փորձիր կրկին։'
  }
  if (isNetworkError(error)) {
    return 'Կապը չհաջողվեց։ Ստուգիր ինտերնետային կապդ և փորձիր կրկին։'
  }
  if (message.includes('invalid login credentials') || message.includes('invalid_credentials')) {
    return 'Էլեկտրոնային հասցեն կամ գաղտնաբառը սխալ է։'
  }
  if (message.includes('email not confirmed')) {
    return 'Մուտք գործելուց առաջ հաստատիր էլեկտրոնային հասցեդ։ Ստորև կարող ես նորից ուղարկել հաստատման նամակը։'
  }
  if (message.includes('password') && (message.includes('weak') || message.includes('characters') || message.includes('length'))) {
    return 'Գաղտնաբառը չի համապատասխանում անվտանգության պահանջներին։ Ընտրիր ավելի երկար գաղտնաբառ։'
  }
  if (isEmailDeliveryError(error)) {
    return 'Հաստատման նամակն ուղարկել չհաջողվեց։ Փորձիր ավելի ուշ, կամ եթե արդեն հաշիվ ունես՝ մուտք գործիր կամ վերականգնիր գաղտնաբառը։'
  }
  if (message.includes('vite_supabase_') || message.includes('supabase-ի կարգավորումները')) {
    return 'Հարթակի Supabase կարգավորումները դեռ հասանելի չեն։'
  }
  return 'Գործողությունը չհաջողվեց։ Փորձիր կրկին։'
}

function transientResendErrorMessage(error) {
  // Keep account-dependent Auth responses on the same generic status path.
  if (isRateLimitError(error) || isNetworkError(error)) {
    return authErrorMessage(error)
  }
  return ''
}

function validateEmail(email) {
  const value = email.trim()
  if (!value) return 'Մուտքագրիր էլեկտրոնային հասցեդ։'
  if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Մուտքագրիր վավեր էլեկտրոնային հասցե։'
  }
  return ''
}

function AuthCard({ eyebrow, title, description, children }) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-brand" to="/" aria-label="Շախմատիստ․ գլխավոր էջ">
          <span className="brand-mark" aria-hidden="true">♞</span>
          <span>Շախմատիստ<span className="brand-dot">.</span></span>
        </Link>
        <span className="eyebrow">{eyebrow}</span>
        <h1 id="auth-title">{title}</h1>
        {description && <p className="auth-description">{description}</p>}
        {children}
      </section>
    </main>
  )
}

function AuthField({ id, label, type = 'text', value, onChange, autoComplete, error, maxLength }) {
  return (
    <label className="form-field auth-field" htmlFor={id}>
      <span>{label}</span>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        required
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <small className="field-error" id={`${id}-error`} role="alert">{error}</small>}
    </label>
  )
}

function PasswordField({ id, label, value, onChange, autoComplete, visible, onToggle, error }) {
  return (
    <label className="form-field auth-field" htmlFor={id}>
      <span>{label}</span>
      <span className="auth-password-wrap">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required
          autoComplete={autoComplete}
          maxLength={128}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          className="auth-password-toggle"
          type="button"
          aria-label={visible ? 'Թաքցնել գաղտնաբառը' : 'Ցուցադրել գաղտնաբառը'}
          onClick={onToggle}
        >
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
      {error && <small className="field-error" id={`${id}-error`} role="alert">{error}</small>}
    </label>
  )
}

function Feedback({ error, status }) {
  return (
    <>
      {error && <p className="auth-feedback auth-feedback-error" role="alert">{error}</p>}
      {status && <p className="auth-feedback auth-feedback-status" role="status">{status}</p>}
    </>
  )
}

function LoginPage() {
  const { signIn, resendConfirmation, configurationError } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [canResend, setCanResend] = useState(false)
  const [resending, setResending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    setCanResend(false)
    const nextEmailError = validateEmail(email)
    const nextPasswordError = password ? '' : 'Մուտքագրիր գաղտնաբառդ։'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    if (nextEmailError || nextPasswordError) return

    setSubmitting(true)
    try {
      const { error: signInError } = await signIn({ email: email.trim(), password })
      if (signInError) {
        setError(authErrorMessage(signInError))
        setCanResend(String(signInError.message).toLowerCase().includes('email not confirmed'))
        return
      }
      navigate(location.state?.from?.pathname || '/', { replace: true })
    } catch (requestError) {
      setError(authErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    setError('')
    setStatus('')
    const resendEmailError = validateEmail(email)
    setEmailError(resendEmailError)
    if (resendEmailError) return

    setResending(true)
    try {
      const { error: resendError } = await resendConfirmation(email.trim())
      const requestErrorMessage = transientResendErrorMessage(resendError)
      if (requestErrorMessage) {
        setError(requestErrorMessage)
        return
      }
      setStatus(resendResultMessage)
    } catch (requestError) {
      setError(authErrorMessage(requestError))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthCard
      eyebrow="ԱՆՁՆԱԿԱՆ ՀԱՇԻՎ"
      title="Մուտք գործիր"
      description="Շարունակիր քո շախմատային ճանապարհը։"
    >
      {configurationError && <Feedback error={authErrorMessage(configurationError)} />}
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <AuthField
          id="login-email"
          label="Էլեկտրոնային հասցե"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailError('')
            setCanResend(false)
            setStatus('')
          }}
          autoComplete="email"
          maxLength={254}
          error={emailError}
        />
        <PasswordField
          id="login-password"
          label="Գաղտնաբառ"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setPasswordError('')
          }}
          autoComplete="current-password"
          visible={visible}
          onToggle={() => setVisible((value) => !value)}
          error={passwordError}
        />
        <div className="auth-links-row">
          <Link to="/forgot-password">Մոռացե՞լ ես գաղտնաբառը</Link>
          <span>Նիստը կպահպանվի այս սարքում։</span>
        </div>
        <Feedback error={error} status={status} />
        {canResend && (
          <button className="auth-text-button" type="button" disabled={resending} onClick={handleResend}>
            {resending ? 'Ուղարկվում է…' : 'Նորից ուղարկել հաստատման նամակը'}
          </button>
        )}
        <button className="button button-gold auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Մուտք է կատարվում…' : 'Մուտք գործել'}
        </button>
      </form>
      <p className="auth-bottom-link">Դեռ հաշիվ չունե՞ս։ <Link to="/register">Գրանցվել</Link></p>
    </AuthCard>
  )
}

function RegisterPage() {
  const {
    signUp,
    resendConfirmation,
    profileLoading,
    profileError,
    role,
    coachApplicationLoading,
    coachApplicationError,
    retryCoachApplication,
  } = useAuth()
  const [registrationType, setRegistrationType] = useState('student')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [confirmVisible, setConfirmVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [resending, setResending] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false)
  const [registeredCoach, setRegisteredCoach] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    const cleanName = fullName.trim().replace(/\s+/g, ' ')
    const nextFieldErrors = {}
    if (cleanName.length < 2 || cleanName.length > 120) {
      nextFieldErrors.fullName = 'Անունն ու ազգանունը պետք է պարունակեն 2-ից 120 նիշ։'
    }
    if (registrationType === 'coach' && cleanName.split(' ').length < 2 && !nextFieldErrors.fullName) {
      nextFieldErrors.fullName = 'Մարզչական հայտի համար մուտքագրիր անունն ու ազգանունը։'
    }
    const emailError = validateEmail(email)
    if (emailError) nextFieldErrors.email = emailError
    if (password.length < 8) {
      nextFieldErrors.password = 'Գաղտնաբառը պետք է պարունակի առնվազն 8 նիշ։'
    }
    if (password !== confirmPassword) {
      nextFieldErrors.confirmPassword = 'Գաղտնաբառերն իրար չեն համապատասխանում։'
    }
    setFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length) return

    setSubmitting(true)
    try {
      const { data, error: signUpError } = await signUp({
        email: email.trim(),
        password,
        fullName: cleanName,
        registrationType,
      })

      const noIdentities = Array.isArray(data?.user?.identities)
        && data.user.identities.length === 0

      if (isRateLimitError(signUpError)) {
        setError(authErrorMessage(signUpError))
        return
      }

      if (
        noIdentities
        || isExistingAccountError(signUpError)
        || isEmailDeliveryError(signUpError)
      ) {
        setRegisteredCoach(registrationType === 'coach')
        setAwaitingConfirmation(true)
        setStatus(signupPendingMessage)
        return
      }

      if (signUpError) {
        setError(authErrorMessage(signUpError))
        return
      }

      if (!data?.user) {
        setError('Գրանցման պատասխանը ստանալ չհաջողվեց։ Փորձիր կրկին։')
        return
      }

      setRegisteredCoach(registrationType === 'coach')
      const awaitingEmailConfirmation = !data.session
      setAwaitingConfirmation(awaitingEmailConfirmation)
      setStatus(awaitingEmailConfirmation
        ? signupPendingMessage
        : registrationType === 'coach'
          ? 'Հաշիվը ստեղծվել է։ Մարզչական հայտը կստեղծվի և կմնա ադմինիստրատորի հաստատման սպասման մեջ։'
          : 'Հաշիվը հաջողությամբ ստեղծվել է։')
    } catch (requestError) {
      setError(authErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    setError('')
    setStatus('')
    const resendEmailError = validateEmail(email)
    if (resendEmailError) {
      setError(resendEmailError)
      return
    }

    setResending(true)
    try {
      const { error: resendError } = await resendConfirmation(email.trim())
      const requestErrorMessage = transientResendErrorMessage(resendError)
      if (requestErrorMessage) {
        setError(requestErrorMessage)
        return
      }
      setStatus(resendResultMessage)
    } catch (requestError) {
      setError(authErrorMessage(requestError))
    } finally {
      setResending(false)
    }
  }

  return (
    <AuthCard
      eyebrow="ՄԻԱՑԻՐ ՀԱՐԹԱԿԻՆ"
      title={status || awaitingConfirmation ? 'Գրանցման ընթացքը' : 'Ստեղծիր հաշիվ'}
      description={status || awaitingConfirmation ? '' : 'Գրանցվիր որպես սովորող կամ ներկայացրու մարզչական հայտ։'}
    >
      {status || awaitingConfirmation ? (
        <div className="auth-confirmation">
          <Feedback error={error} status={status} />
          {registeredCoach && !awaitingConfirmation && (profileLoading || coachApplicationLoading || !role) && (
            <p className="auth-feedback auth-feedback-status" role="status">Մարզչական հայտը գրանցվում է…</p>
          )}
          {registeredCoach && !awaitingConfirmation && (coachApplicationError || profileError) && (
            <>
              <Feedback error={coachApplicationError || profileError} />
              <button
                className="auth-text-button"
                type="button"
                onClick={retryCoachApplication}
              >
                Կրկին փորձել
              </button>
            </>
          )}
          {registeredCoach && !awaitingConfirmation && role === 'coach' && !coachApplicationLoading && !coachApplicationError && (
            <p className="auth-feedback auth-feedback-status" role="status">Մարզչի պրոֆիլը դեռ հաստատված չէ և հանրությանը տեսանելի չէ։</p>
          )}
          {awaitingConfirmation && (
            <button className="button button-outline auth-submit" type="button" disabled={resending} onClick={handleResend}>
              {resending ? 'Ուղարկվում է…' : 'Նորից ուղարկել հաստատման նամակը'}
            </button>
          )}
          <Link className="button button-gold auth-submit" to={awaitingConfirmation ? '/login' : '/'}>
            {awaitingConfirmation ? 'Վերադառնալ մուտքի էջ' : 'Գլխավոր էջ'}
          </Link>
        </div>
      ) : (
        <form className="auth-form" noValidate onSubmit={handleSubmit}>
          <fieldset className="auth-type-picker">
            <legend>Հաշվի տեսակը</legend>
            <label className={registrationType === 'student' ? 'is-selected' : ''}>
              <input
                type="radio"
                name="registration-type"
                value="student"
                checked={registrationType === 'student'}
                onChange={() => setRegistrationType('student')}
              />
              <span>Սովորող</span>
            </label>
            <label className={registrationType === 'coach' ? 'is-selected' : ''}>
              <input
                type="radio"
                name="registration-type"
                value="coach"
                checked={registrationType === 'coach'}
                onChange={() => setRegistrationType('coach')}
              />
              <span>Մարզիչ</span>
            </label>
          </fieldset>
          {registrationType === 'coach' && (
            <p className="auth-hint">Մարզչի պրոֆիլը մնում է չհաստատված և հանրությանը չի ցուցադրվում, մինչև ադմինիստրատորի հաստատումը։</p>
          )}
          <AuthField
            id="register-full-name"
            label="Անուն և ազգանուն"
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value)
              setFieldErrors((current) => ({ ...current, fullName: '' }))
            }}
            autoComplete="name"
            maxLength={120}
            error={fieldErrors.fullName}
          />
          <AuthField
            id="register-email"
            label="Էլեկտրոնային հասցե"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setFieldErrors((current) => ({ ...current, email: '' }))
            }}
            autoComplete="email"
            maxLength={254}
            error={fieldErrors.email}
          />
          <PasswordField
            id="register-password"
            label="Գաղտնաբառ"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setFieldErrors((current) => ({ ...current, password: '' }))
            }}
            autoComplete="new-password"
            visible={passwordVisible}
            onToggle={() => setPasswordVisible((value) => !value)}
            error={fieldErrors.password}
          />
          <PasswordField
            id="register-confirm-password"
            label="Կրկնիր գաղտնաբառը"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              setFieldErrors((current) => ({ ...current, confirmPassword: '' }))
            }}
            autoComplete="new-password"
            visible={confirmVisible}
            onToggle={() => setConfirmVisible((value) => !value)}
            error={fieldErrors.confirmPassword}
          />
          <Feedback error={error} />
          <button className="button button-gold auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Գրանցումը կատարվում է…' : 'Գրանցվել'}
          </button>
        </form>
      )}
      {!status && <p className="auth-bottom-link">Արդեն հաշիվ ունե՞ս։ <Link to="/login">Մուտք գործել</Link></p>}
    </AuthCard>
  )
}

function ForgotPasswordPage() {
  const { resetPassword } = useAuth()
  const [email, setEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [emailError, setEmailError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setStatus('')
    const nextEmailError = validateEmail(email)
    setEmailError(nextEmailError)
    if (nextEmailError) {
      return
    }
    setSubmitting(true)
    try {
      const { error: resetError } = await resetPassword(email.trim(), `${window.location.origin}/reset-password`)
      if (resetError) throw resetError
      setStatus('Եթե այս հասցեն գրանցված է, գաղտնաբառը վերականգնելու հղումը կուղարկվի էլեկտրոնային փոստով։')
    } catch (requestError) {
      setError(authErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      eyebrow="ՀԱՇՎԻ ՎԵՐԱԿԱՆԳՆՈՒՄ"
      title="Վերականգնել գաղտնաբառը"
      description="Մուտքագրիր հաշվի էլեկտրոնային հասցեն՝ վերականգնման հղում ստանալու համար։"
    >
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <AuthField
          id="recovery-email"
          label="Էլեկտրոնային հասցե"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            setEmailError('')
          }}
          autoComplete="email"
          maxLength={254}
          error={emailError}
        />
        <Feedback error={error} status={status} />
        <button className="button button-gold auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Ուղարկվում է…' : 'Ուղարկել վերականգնման հղումը'}
        </button>
      </form>
      <p className="auth-bottom-link"><Link to="/login">Վերադառնալ մուտքի էջ</Link></p>
    </AuthCard>
  )
}

function ResetPasswordPage() {
  const { updatePassword, session, loading } = useAuth()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [visible, setVisible] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Գաղտնաբառը պետք է պարունակի առնվազն 8 նիշ։')
      return
    }
    if (password !== confirmPassword) {
      setError('Գաղտնաբառերն իրար չեն համապատասխանում։')
      return
    }
    setSubmitting(true)
    try {
      const { error: updateError } = await updatePassword(password)
      if (updateError) throw updateError
      setComplete(true)
    } catch (requestError) {
      setError(authErrorMessage(requestError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCard
      eyebrow="ՆՈՐ ԳԱՂՏՆԱԲԱՌ"
      title="Ստեղծիր նոր գաղտնաբառ"
      description="Ընտրիր նոր, անվտանգ գաղտնաբառ քո հաշվի համար։"
    >
      {loading ? (
        <p className="auth-feedback auth-feedback-status" role="status">Հղումը ստուգվում է…</p>
      ) : complete ? (
        <div className="auth-confirmation">
          <Feedback status="Գաղտնաբառը հաջողությամբ թարմացվեց։" />
          <Link className="button button-gold auth-submit" to="/">Վերադառնալ գլխավոր էջ</Link>
        </div>
      ) : !session ? (
        <div className="auth-confirmation">
          <Feedback error="Վերականգնման հղումը անվավեր է կամ ժամկետանց։ Նոր հղում ստանալու համար սկսիր վերականգնումը կրկին։" />
          <Link className="button button-gold auth-submit" to="/forgot-password">Նոր հղում ստանալ</Link>
        </div>
      ) : (
        <form className="auth-form" noValidate onSubmit={handleSubmit}>
          <PasswordField
            id="new-password"
            label="Նոր գաղտնաբառ"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            visible={visible}
            onToggle={() => setVisible((value) => !value)}
          />
          <PasswordField
            id="confirm-new-password"
            label="Կրկնիր նոր գաղտնաբառը"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            visible={visible}
            onToggle={() => setVisible((value) => !value)}
          />
          <Feedback error={error} />
          <button className="button button-gold auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Պահպանվում է…' : 'Թարմացնել գաղտնաբառը'}
          </button>
        </form>
      )}
    </AuthCard>
  )
}

export default function AuthPage({ mode }) {
  if (mode === 'register') return <RegisterPage />
  if (mode === 'forgot-password') return <ForgotPasswordPage />
  if (mode === 'reset-password') return <ResetPasswordPage />
  return <LoginPage />
}
