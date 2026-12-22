import { Link } from 'react-router-dom'
import { ArrowRight, BookOpen, Check, Clock3, GraduationCap } from 'lucide-react'
import { formatPrice } from '../utils/formatPrice'

export default function PackageCard({ coach, pack, featured = false }) {
  const includedServices = pack.includes ?? []

  return (
    <article className={`package-card${featured ? ' package-featured' : ''}`}>
      {featured && <span className="package-popular">Առաջարկվող</span>}
      <span className="package-coach">{coach.name}</span>
      <h3>{pack.name}</h3>
      <p className="package-description">{pack.description}</p>
      <div className="package-price"><strong>{formatPrice(pack.price)}</strong><span> / փաթեթ</span></div>
      <div className="package-details">
        <span><BookOpen size={15} /> {pack.lessons} դաս</span>
        <span><Clock3 size={15} /> {pack.duration} րոպե</span>
        <span><GraduationCap size={15} /> {pack.format}</span>
      </div>
      {includedServices.length > 0 && <ul className="package-includes">{includedServices.map((item) => <li key={item}><Check size={14} /> {item}</li>)}</ul>}
      <Link to={`/?coach=${encodeURIComponent(coach.slug)}#contact`} className={`button package-button${featured ? ' button-gold' : ' button-outline'}`}>Կապվել մարզչի հետ <ArrowRight size={15} /></Link>
    </article>
  )
}
