import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Award, BookOpen, Clock3, GraduationCap, ShieldCheck, Star, Trophy } from 'lucide-react'
import PackageCard from '../components/PackageCard'
import { getCoachBySlug } from '../services/coachService'
import { formatPrice } from '../utils/formatPrice'

function ProfileSection({ eyebrow, title, children, className = '' }) {
  return (
    <section className={`profile-block${className ? ` ${className}` : ''}`}>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

function CoachProfile({ coach }) {
  const packages = coach.packages ?? []
  const reviews = coach.reviews ?? []
  const achievements = coach.isApproved ? coach.achievements ?? [] : []

  return (
    <main className="profile-page">
      <div className="container profile-container">
        <Link className="back-link" to="/coaches"><ArrowLeft size={16} /> Վերադառնալ մարզիչներին</Link>
        <section className="profile-hero">
          <div className="profile-photo-wrap">
            {coach.photo && <img src={coach.photo} alt={`${coach.name}՝ շախմատի մարզիչ`} fetchPriority="high" />}
            {!coach.photo && <span className="profile-photo-placeholder" aria-hidden="true">♞</span>}
            {coach.isApproved && coach.title && <span className="profile-photo-tag"><Award size={14} /> {coach.title}</span>}
          </div>
          <div className="profile-head-content">
            <span className="eyebrow">ՇԱԽՄԱՏԻ ՄԱՐԶՉԻ ՊՐՈՖԻԼ</span>
            <h1>{coach.name}</h1>
            <p className="profile-specialty">{coach.specialization}</p>
            <div className="profile-facts">
              {coach.isApproved && coach.fideRating != null && <span><Trophy size={16} /><strong>{coach.fideRating}</strong> ՖԻԴԵ վարկանիշ</span>}
              {coach.experience != null && <span><Clock3 size={16} /><strong>{coach.experience} տարի</strong> փորձ</span>}
            </div>
            <div className="coach-tags profile-tags">
              {(coach.languages ?? []).map((language) => <span key={language}>{language}</span>)}
              {(coach.formats ?? []).map((format) => <span key={format}>{format}</span>)}
            </div>
            <div className="profile-actions">
              <Link className="button button-gold" to={`/?coach=${encodeURIComponent(coach.slug)}#contact`}>Ուղարկել հարցում</Link>
              <span className="profile-location">{coach.location || 'Հայաստան'}</span>
            </div>
          </div>
        </section>
        {!coach.isApproved && <p className="form-note" role="status">Այս պրոֆիլը դեռ սպասում է հարթակի հաստատմանը և հանրությանը տեսանելի չէ։</p>}

        <div className="profile-columns">
          <div className="profile-main-column">
            <ProfileSection eyebrow="ՄԱՐԶՉԻ ՄԱՍԻՆ" title="Փորձ, մոտեցում և շախմատային ուղի">
              <p className="profile-biography">{coach.biography}</p>
              <div className="profile-detail-list">
                {coach.education && <div><GraduationCap size={18} /><span><strong>Կրթություն</strong><small>{coach.education}</small></span></div>}
                {coach.career && <div><Trophy size={18} /><span><strong>Շախմատային ուղի</strong><small>{coach.career}</small></span></div>}
                {coach.coaching && <div><BookOpen size={18} /><span><strong>Մարզչական փորձ</strong><small>{coach.coaching}</small></span></div>}
              </div>
            </ProfileSection>

            {achievements.length > 0 && (
              <ProfileSection eyebrow="ՍՏՈՒԳՎԱԾ ՁԵՌՔԲԵՐՈՒՄՆԵՐ" title="Նվաճումներ">
                <ul className="achievement-list">{achievements.map((achievement) => <li key={achievement}><span><Award size={16} /></span>{achievement}</li>)}</ul>
              </ProfileSection>
            )}

            <ProfileSection eyebrow="ԸՆՏՐԻՐ ՔՈ ԾՐԱԳԻՐԸ" title="Ուսուցման փաթեթներ">
              {packages.length > 0
                ? <div className="profile-packages">{packages.map((pack) => <PackageCard key={pack.id} coach={coach} pack={pack} />)}</div>
                : <p className="profile-biography">Ակտիվ ուսուցման փաթեթներ դեռ չեն հրապարակվել։</p>}
            </ProfileSection>

            <ProfileSection eyebrow="ԱՇԱԿԵՐՏՆԵՐԻ ԿԱՐԾԻՔՆԵՐ" title="Կարծիքներ">
              {reviews.length > 0
                ? <div className="reviews-list">{reviews.map((review) => (
                  <article className="review-card" key={review.name}>
                    <div className="review-stars" aria-label={`${review.rating} աստղ`}>
                      {Array.from({ length: review.rating }, (_, index) => <Star key={index} size={14} fill="currentColor" />)}
                    </div>
                    <p>«{review.text}»</p>
                    <strong>{review.name}</strong>
                  </article>
                ))}</div>
                : <p className="profile-biography">Հաստատված կարծիքներ դեռ չեն հրապարակվել։</p>}
            </ProfileSection>
          </div>

          <aside className="profile-sidebar" id="contact-coach">
            <div className="sidebar-card">
              <span className="eyebrow">ԿԱՊ</span>
              <h2>Կապվիր մարզչի հետ</h2>
              <p>Ուղարկիր հարցում հարթակի միջոցով․ քո տվյալները հասանելի կլինեն միայն ընտրված մարզչին և ադմինիստրատորներին։</p>
              <Link className="button button-gold sidebar-cta" to={`/?coach=${encodeURIComponent(coach.slug)}#contact`}>Ուղարկել հարցում <ArrowRight size={15} /></Link>
              <div className="sidebar-note"><ShieldCheck size={15} /><span>Անձնական տվյալները հրապարակային չեն։</span></div>
            </div>
            {coach.priceFrom != null && <div className="sidebar-card sidebar-price"><small>Մեկ դասը՝ սկսած</small><strong>{formatPrice(coach.priceFrom)}</strong></div>}
          </aside>
        </div>
      </div>
    </main>
  )
}

export default function CoachProfilePage() {
  const { slug } = useParams()
  const [profile, setProfile] = useState({ slug: null, coach: null, error: '' })

  useEffect(() => {
    let active = true
    getCoachBySlug(slug).then((result) => {
      if (active) setProfile({ slug, coach: result, error: '' })
    }).catch((requestError) => {
      if (active) setProfile({ slug, coach: null, error: requestError.message || 'Մարզչի տվյալները բեռնել չհաջողվեց։' })
    })
    return () => { active = false }
  }, [slug])

  const isCurrentProfile = profile.slug === slug
  const coach = isCurrentProfile ? profile.coach : null
  const error = isCurrentProfile ? profile.error : ''

  useEffect(() => {
    if (coach) document.title = `${coach.name}՝ շախմատի մարզիչ | Շախմատիստ`
  }, [coach])

  if (!isCurrentProfile) return <main className="route-loading" role="status">Մարզչի պրոֆիլը բեռնվում է…</main>
  if (error) return <main className="not-found container" role="alert"><h1>Պրոֆիլը բեռնել չհաջողվեց</h1><p>{error}</p><Link className="button button-outline" to="/coaches">Վերադառնալ մարզիչների ցանկ</Link></main>
  if (!coach) {
    return (
      <main className="not-found container">
        <span className="eyebrow">ՇԱԽՄԱՏԻՍՏ</span>
        <h1>Այս էջը չգտնվեց</h1>
        <p>Հնարավոր է՝ հասցեն սխալ է կամ էջն այլևս հասանելի չէ։</p>
        <Link className="button button-gold" to="/">Վերադառնալ գլխավոր էջ <ArrowRight size={16} /></Link>
      </main>
    )
  }
  return <CoachProfile coach={coach} />
}
