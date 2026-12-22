import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Award, BookOpen, Clock3, GraduationCap, MessageCircle, Phone, Send, ShieldCheck, Star, Trophy } from 'lucide-react'
import { coaches } from '../data/coaches'
import PackageCard from '../components/PackageCard'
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
  const achievements = coach.achievements ?? []

  return (
    <main className="profile-page">
      <div className="container profile-container">
        <Link className="back-link" to="/coaches"><ArrowLeft size={16} /> Վերադառնալ մարզիչներին</Link>
        <section className="profile-hero">
          <div className="profile-photo-wrap">
            <img src={coach.photo} alt={`${coach.name}՝ շախմատի մարզիչ`} fetchPriority="high" />
            {coach.title && <span className="profile-photo-tag"><Award size={14} /> {coach.title}</span>}
          </div>
          <div className="profile-head-content">
            <span className="eyebrow">ՇԱԽՄԱՏԻ ՄԱՐԶՉԻ ՑՈՒՑԱԴՐԱԿԱՆ ՊՐՈՖԻԼ</span>
            <h1>{coach.name}</h1>
            <p className="profile-specialty">{coach.specialization}</p>
            <div className="profile-facts">
              {coach.fideRating != null && <span><Trophy size={16} /><strong>{coach.fideRating}</strong> ՖԻԴԵ վարկանիշ</span>}
              {coach.experience != null && <span><Clock3 size={16} /><strong>{coach.experience} տարի</strong> փորձ</span>}
              <span><Star size={16} /><strong>{reviews.length}</strong> կարծիքի օրինակ</span>
            </div>
            <div className="coach-tags profile-tags">
              {(coach.languages ?? []).map((language) => <span key={language}>{language}</span>)}
              {(coach.formats ?? []).map((format) => <span key={format}>{format}</span>)}
            </div>
            <div className="profile-actions">
              <Link className="button button-gold" to="/#contact"><Phone size={16} /> Ուղարկել հարցում</Link>
              <span className="profile-location">{coach.location}, Հայաստան</span>
            </div>
          </div>
        </section>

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
              <ProfileSection eyebrow="ՁԵՌՔԲԵՐՈՒՄՆԵՐԻ ՕՐԻՆԱԿՆԵՐ" title="Նվաճումներ">
                <ul className="achievement-list">{achievements.map((achievement) => <li key={achievement}><span><Award size={16} /></span>{achievement}</li>)}</ul>
              </ProfileSection>
            )}

            <ProfileSection eyebrow="ԸՆՏՐԻՐ ՔՈ ԾՐԱԳԻՐԸ" title="Ուսուցման փաթեթներ">
              {packages.length > 0
                ? <div className="profile-packages">{packages.map((pack, index) => <PackageCard key={pack.name} coach={coach} pack={pack} featured={packages.length > 1 && index === 1} />)}</div>
                : <p className="profile-biography">Այս ցուցադրական պրոֆիլում փաթեթների օրինակներ դեռ չկան։</p>}
            </ProfileSection>

            <ProfileSection eyebrow="ԱՇԱԿԵՐՏՆԵՐԻ ԿԱՐԾԻՔՆԵՐԻ ՕՐԻՆԱԿՆԵՐ" title="Կարծիքներ">
              {reviews.length > 0
                ? <div className="reviews-list">{reviews.map((review) => (
                  <article className="review-card" key={review.name}>
                    <div className="review-stars" aria-label={`${review.rating} աստղ՝ ցուցադրական գնահատական`}>
                      {Array.from({ length: review.rating }, (_, index) => <Star key={index} size={14} fill="currentColor" />)}
                    </div>
                    <p>«{review.text}»</p>
                    <strong>{review.name}</strong>
                  </article>
                ))}</div>
                : <p className="profile-biography">Այս ցուցադրական պրոֆիլում կարծիքների օրինակներ դեռ չկան։</p>}
            </ProfileSection>
          </div>

          <aside className="profile-sidebar" id="contact-coach">
            <div className="sidebar-card">
              <span className="eyebrow">ԿԱՊԻ ՏՎՅԱԼՆԵՐԻ ՕՐԻՆԱԿ</span>
              <h2>Կապվիր մարզչի հետ</h2>
              <p>Ստորև բերված տվյալները օրինակային են և իրական կապի համար օգտագործելի չեն։</p>
              <div className="contact-channel"><Phone size={16} /><span>Հեռախոս՝ {coach.contact?.phone ?? 'նշված չէ'}</span></div>
              <div className="contact-channel"><Send size={16} /><span>Թելեգրամ՝ {coach.contact?.telegram ?? 'նշված չէ'}</span></div>
              <div className="contact-channel"><MessageCircle size={16} /><span>Ուոթսափ՝ {coach.contact?.whatsapp ?? 'նշված չէ'}</span></div>
              <Link className="button button-gold sidebar-cta" to="/#contact">Բացել հարցման ձևը <ArrowRight size={15} /></Link>
              <div className="sidebar-note"><ShieldCheck size={15} /><span>Ձևը ցուցադրական է․ տվյալները սերվեր չեն ուղարկվում։</span></div>
            </div>
            {coach.priceFrom != null && <div className="sidebar-card sidebar-price"><small>Մեկ դասը՝ սկսած</small><strong>{formatPrice(coach.priceFrom)}</strong><span>Այս արժեքը ցուցադրական է։</span></div>}
          </aside>
        </div>
      </div>
    </main>
  )
}

export default function CoachProfilePage() {
  const { slug } = useParams()
  const coach = coaches.find((item) => item.slug === slug)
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
