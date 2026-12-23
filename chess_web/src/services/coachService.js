import { getSupabaseClient } from '../lib/supabase'

const COACH_FIELDS = [
  'id',
  'first_name',
  'last_name',
  'slug',
  'bio',
  'experience_years',
  'chess_title',
  'rating',
  'hourly_price',
  'location',
  'teaching_languages',
  'teaching_formats',
  'specializations',
  'avatar_url',
  'created_at',
].join(',')

const COACH_PROFILE_FIELDS = `${COACH_FIELDS},achievements`

const PACKAGE_FIELDS = [
  'id',
  'coach_id',
  'title',
  'description',
  'price',
  'duration_minutes',
  'lessons_count',
  'included_services',
  'training_format',
  'is_active',
].join(',')

const PAGE_SIZE = 24
const MAX_QUERY_LENGTH = 60
const FORMAT_LABELS = {
  online: 'Առցանց',
  in_person: 'Առկա',
  hybrid: 'Առցանց և առկա',
}

function throwQueryError(error) {
  if (error) throw new Error('Տվյալները բեռնելիս խնդիր առաջացավ։ Խնդրում ենք կրկին փորձել։', { cause: error })
}

function toCoachRecord(data) {
  return {
    ...(Object.hasOwn(data, 'firstName') && { first_name: data.firstName.trim() }),
    ...(Object.hasOwn(data, 'lastName') && { last_name: data.lastName.trim() }),
    ...(Object.hasOwn(data, 'slug') && { slug: data.slug.trim() }),
    ...(Object.hasOwn(data, 'bio') && { bio: data.bio.trim() || null }),
    ...(Object.hasOwn(data, 'experienceYears') && { experience_years: data.experienceYears }),
    ...(Object.hasOwn(data, 'chessTitle') && { chess_title: data.chessTitle?.trim() || null }),
    ...(Object.hasOwn(data, 'rating') && { rating: data.rating }),
    ...(Object.hasOwn(data, 'hourlyPrice') && { hourly_price: data.hourlyPrice }),
    ...(Object.hasOwn(data, 'location') && { location: data.location?.trim() || null }),
    ...(Object.hasOwn(data, 'languages') && { teaching_languages: data.languages }),
    ...(Object.hasOwn(data, 'formats') && { teaching_formats: data.formats }),
    ...(Object.hasOwn(data, 'specializations') && { specializations: data.specializations }),
    ...(Object.hasOwn(data, 'avatarPath') && { avatar_url: data.avatarPath || null }),
    ...(Object.hasOwn(data, 'achievements') && { achievements: data.achievements }),
  }
}

function toPackageRecord(data) {
  return {
    ...(Object.hasOwn(data, 'coachId') && { coach_id: data.coachId }),
    ...(Object.hasOwn(data, 'title') && { title: data.title.trim() }),
    ...(Object.hasOwn(data, 'description') && { description: data.description?.trim() || null }),
    ...(Object.hasOwn(data, 'price') && { price: data.price }),
    ...(Object.hasOwn(data, 'durationMinutes') && { duration_minutes: data.durationMinutes }),
    ...(Object.hasOwn(data, 'lessonsCount') && { lessons_count: data.lessonsCount }),
    ...(Object.hasOwn(data, 'includedServices') && { included_services: data.includedServices }),
    ...(Object.hasOwn(data, 'trainingFormat') && { training_format: data.trainingFormat }),
    ...(Object.hasOwn(data, 'isActive') && { is_active: data.isActive }),
  }
}

function mapPackage(pack, coachFormats = []) {
  const format = pack.training_format ?? coachFormats[0] ?? null
  return {
    id: pack.id,
    name: pack.title,
    description: pack.description ?? '',
    price: Number(pack.price),
    duration: pack.duration_minutes,
    lessons: pack.lessons_count,
    format: FORMAT_LABELS[format] ?? 'Պայմանավորվում է մարզչի հետ',
    includes: pack.included_services ?? [],
  }
}

function mapCoach(row, avatarUrl = null) {
  const formats = row.teaching_formats ?? []
  const packages = (row.packages ?? []).map((pack) => mapPackage(pack, formats))
  const achievements = Array.isArray(row.achievements)
    ? row.achievements.filter((item) => typeof item === 'string')
    : []

  return {
    id: row.id,
    slug: row.slug,
    name: [row.first_name, row.last_name].filter(Boolean).join(' '),
    photo: avatarUrl || '',
    fideRating: row.rating,
    title: row.chess_title,
    experience: row.experience_years,
    specialization: (row.specializations ?? []).join(' · ') || null,
    biography: row.bio,
    education: null,
    career: null,
    coaching: null,
    achievements,
    languages: row.teaching_languages ?? [],
    formats: formats.map((format) => FORMAT_LABELS[format] ?? format),
    location: row.location,
    priceFrom: row.hourly_price == null ? null : Number(row.hourly_price),
    packages,
    reviews: [],
    contact: null,
    isApproved: row.is_approved ?? true,
  }
}

async function signAvatarPaths(rows) {
  const client = await getSupabaseClient()
  const paths = [...new Set(rows.map((row) => row.avatar_url).filter(Boolean))]
  if (!paths.length) return new Map()

  const { data, error } = await client.storage.from('coach-avatars').createSignedUrls(paths, 60 * 60 * 24)
  if (error || data?.signedUrls?.some(({ signedUrl }) => !signedUrl)) {
    throw new Error('Մարզիչների լուսանկարները բեռնել չհաջողվեց։ Խնդրում ենք կրկին փորձել։', { cause: error })
  }
  return new Map((data?.signedUrls ?? []).map(({ path, signedUrl }) => [path, signedUrl]))
}

async function buildCoachQuery(filters, page, pageSize) {
  const client = await getSupabaseClient()
  const activeFilters = {
    search: '',
    experience: 'all',
    rating: 'all',
    format: 'all',
    price: 'all',
    sort: 'featured',
    ...filters,
  }
  let query = client
    .from('coaches')
    .select(`${COACH_FIELDS},packages(${PACKAGE_FIELDS})`, { count: 'exact' })
    .eq('is_approved', true)
    .eq('is_active', true)
    .eq('packages.is_active', true)

  if (activeFilters.experience !== 'all') query = query.gte('experience_years', Number(activeFilters.experience))
  if (activeFilters.rating !== 'all') query = query.gte('rating', Number(activeFilters.rating))
  if (activeFilters.format === 'online') query = query.overlaps('teaching_formats', ['online', 'hybrid'])
  else if (activeFilters.format === 'in_person') query = query.overlaps('teaching_formats', ['in_person', 'hybrid'])
  else if (activeFilters.format === 'hybrid') query = query.contains('teaching_formats', ['hybrid'])
  if (activeFilters.price !== 'all') query = query.lte('hourly_price', Number(activeFilters.price))

  const search = activeFilters.search.trim().slice(0, MAX_QUERY_LENGTH).replace(/[^\p{L}\p{N}\s-]/gu, ' ')
  if (search) {
    const term = search.replace(/\s+/g, ' ').trim()
    if (term) query = query.or(`search_name.ilike.%${term}%,location.ilike.%${term}%`)
  }

  if (activeFilters.sort === 'rating') query = query.order('rating', { ascending: false, nullsFirst: false })
  else if (activeFilters.sort === 'price') query = query.order('hourly_price', { ascending: true, nullsFirst: false })
  else query = query.order('created_at', { ascending: false })

  return query
    .range(page * pageSize, (page + 1) * pageSize - 1)
}

export async function getCoaches({ filters = {}, page = 0, pageSize = PAGE_SIZE } = {}) {
  const { data, error, count } = await buildCoachQuery(filters, page, pageSize)
  throwQueryError(error)

  const rows = data ?? []
  const signedAvatars = await signAvatarPaths(rows)

  return {
    coaches: rows.map((row) => mapCoach(row, signedAvatars.get(row.avatar_url) ?? null)),
    count: count ?? 0,
    hasMore: (page + 1) * pageSize < (count ?? 0),
  }
}

export async function getCoachBySlug(slug) {
  const client = await getSupabaseClient()
  const { data, error } = await client
    .from('coaches')
    .select(`${COACH_PROFILE_FIELDS},is_approved,packages(${PACKAGE_FIELDS})`)
    .eq('slug', slug)
    .maybeSingle()
  throwQueryError(error)
  if (!data) return null

  const signedAvatars = await signAvatarPaths([data])
  return mapCoach(data, signedAvatars.get(data.avatar_url) ?? null)
}

export async function getCoachPackages(coachId) {
  const client = await getSupabaseClient()
  const { data, error } = await client
    .from('packages')
    .select(PACKAGE_FIELDS)
    .eq('coach_id', coachId)
    .eq('is_active', true)
    .order('created_at', { ascending: true })
  throwQueryError(error)
  return (data ?? []).map((pack) => mapPackage(pack))
}

export async function createCoachProfile(data) {
  const client = await getSupabaseClient()
  const { data: userData, error: userError } = await client.auth.getUser()
  throwQueryError(userError)
  if (!userData.user) throw new Error('Մարզչի պրոֆիլ ստեղծելու համար նախ պետք է մուտք գործել։')
  const { data: result, error } = await client
    .from('coaches')
    .insert({ ...toCoachRecord(data), user_id: userData.user.id })
    .select(COACH_PROFILE_FIELDS)
    .single()
  throwQueryError(error)
  return result
}

export async function updateCoachProfile(id, data) {
  const client = await getSupabaseClient()
  const { data: result, error } = await client
    .from('coaches')
    .update(toCoachRecord(data))
    .eq('id', id)
    .select(COACH_PROFILE_FIELDS)
    .single()
  throwQueryError(error)
  return result
}

export async function createCoachPackage(data) {
  const client = await getSupabaseClient()
  const { data: result, error } = await client
    .from('packages')
    .insert(toPackageRecord(data))
    .select(PACKAGE_FIELDS)
    .single()
  throwQueryError(error)
  return result
}

export async function updateCoachPackage(id, data) {
  const client = await getSupabaseClient()
  const { data: result, error } = await client
    .from('packages')
    .update(toPackageRecord(data))
    .eq('id', id)
    .select(PACKAGE_FIELDS)
    .single()
  throwQueryError(error)
  return result
}

export async function deleteCoachPackage(id) {
  const client = await getSupabaseClient()
  const { error } = await client.from('packages').delete().eq('id', id)
  throwQueryError(error)
}

export async function uploadCoachAvatar(coachId, file) {
  const allowedTypes = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  }
  if (!file || !allowedTypes[file.type] || file.size < 1 || file.size > 5 * 1024 * 1024) {
    throw new Error('Ընտրիր JPEG, PNG կամ WebP պատկեր՝ առավելագույնը 5 ՄԲ չափով։')
  }

  const client = await getSupabaseClient()
  const path = `${coachId}/${crypto.randomUUID()}.${allowedTypes[file.type]}`
  const { error: uploadError } = await client.storage
    .from('coach-avatars')
    .upload(path, file, { cacheControl: '3600', contentType: file.type, upsert: false })
  throwQueryError(uploadError)

  const { error: updateError } = await client
    .from('coaches')
    .update({ avatar_url: path })
    .eq('id', coachId)
    .select('id')
    .single()
  if (updateError) {
    const { error: cleanupError } = await client.storage.from('coach-avatars').remove([path])
    if (cleanupError) {
      throw new Error('Լուսանկարը պրոֆիլին կցել չհաջողվեց, իսկ ժամանակավոր ֆայլը մաքրելը չհաջողվեց։ Կապվիր ադմինիստրատորի հետ։', { cause: cleanupError })
    }
    throw new Error('Լուսանկարը պրոֆիլին կցել չհաջողվեց։ Ստուգիր մուտքի իրավունքներդ։', { cause: updateError })
  }
  return path
}

export async function submitInquiry(data) {
  const client = await getSupabaseClient()
  const payload = {
    coach_id: data.coachId || null,
    customer_name: data.name.trim(),
    customer_email: data.email.trim().toLowerCase(),
    customer_phone: data.phone.trim() || null,
    message: data.message.trim(),
  }

  const { error } = await client.from('inquiries').insert(payload)
  if (error) throw new Error('Հայտը չհաջողվեց ուղարկել։ Տվյալները պահպանվել են ձևում․ փորձիր կրկին։', { cause: error })
}

export { mapCoach, mapPackage }
