import { getSupabaseClient } from '../lib/supabase'

const DASHBOARD_PACKAGE_FIELDS = 'id,coach_id,title,description,price,duration_minutes,lessons_count,included_services,training_format,is_active,created_at,updated_at'

function throwQueryError(error) {
  if (error) throw new Error(error.message || 'Տվյալները բեռնելիս խնդիր առաջացավ։', { cause: error })
}

export async function getMyCoachProfile() {
  const client = await getSupabaseClient()
  const { data, error } = await client.rpc('get_my_coach_profile')
  throwQueryError(error)
  if (!Array.isArray(data)) throw new Error('Մարզչի պրոֆիլի պատասխանը անվավեր է։')
  if (data.length > 1) throw new Error('Հաշվին կցված են մի քանի մարզչական պրոֆիլներ։')
  return data[0] ?? null
}

export async function getAdminDashboardStats() {
  const client = await getSupabaseClient()
  const [users, coaches, pending, packages, activePackages] = await Promise.all([
    client.from('profiles').select('id', { count: 'exact', head: true }),
    client.from('coaches').select('id', { count: 'exact', head: true }),
    client.from('coaches').select('id', { count: 'exact', head: true }).eq('is_approved', false).eq('is_active', true),
    client.from('packages').select('id', { count: 'exact', head: true }),
    client.from('packages').select('id', { count: 'exact', head: true }).eq('is_active', true),
  ])
  for (const result of [users, coaches, pending, packages, activePackages]) throwQueryError(result.error)

  return {
    users: users.count ?? 0,
    coaches: coaches.count ?? 0,
    pending: pending.count ?? 0,
    packages: packages.count ?? 0,
    activePackages: activePackages.count ?? 0,
  }
}

export async function getAdminCoaches({ search = '', status = 'all', page = 0, pageSize = 25 } = {}) {
  const client = await getSupabaseClient()
  const { data, error } = await client.rpc('admin_list_coaches', {
    p_search: search.trim() || null,
    p_status: status,
    p_limit: pageSize,
    p_offset: page * pageSize,
  })
  throwQueryError(error)
  if (!data || !Array.isArray(data.coaches) || typeof data.total_count !== 'number') {
    throw new Error('Մարզիչների ցանկի պատասխանը անվավեր է։')
  }
  return { coaches: data.coaches, count: data.total_count }
}

export async function getAdminUsers({ search = '', page = 0, pageSize = 25 } = {}) {
  const client = await getSupabaseClient()
  const { data, error } = await client.rpc('admin_list_users', {
    p_search: search.trim() || null,
    p_limit: pageSize,
    p_offset: page * pageSize,
  })
  throwQueryError(error)
  if (!data || !Array.isArray(data.users) || typeof data.total_count !== 'number') {
    throw new Error('Օգտատերերի ցանկի պատասխանը անվավեր է։')
  }
  return { users: data.users, count: data.total_count }
}

export async function getAdminCoachOptions() {
  const client = await getSupabaseClient()
  const { data, error } = await client
    .from('coaches')
    .select('id,first_name,last_name')
    .order('first_name', { ascending: true })
  throwQueryError(error)
  return data ?? []
}

export async function getAdminPackages({ search = '', active = 'all', page = 0, pageSize = 25 } = {}) {
  const client = await getSupabaseClient()
  let query = client
    .from('packages')
    .select(`${DASHBOARD_PACKAGE_FIELDS},coaches(first_name,last_name)`, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * pageSize, (page + 1) * pageSize - 1)

  if (search.trim()) query = query.ilike('title', `%${search.trim().slice(0, 60)}%`)
  if (active === 'active') query = query.eq('is_active', true)
  if (active === 'inactive') query = query.eq('is_active', false)

  const { data, error, count } = await query
  throwQueryError(error)
  return { packages: data ?? [], count: count ?? 0 }
}

export async function getManagedCoachPackages(coachId) {
  const client = await getSupabaseClient()
  const { data, error } = await client
    .from('packages')
    .select(DASHBOARD_PACKAGE_FIELDS)
    .eq('coach_id', coachId)
    .order('created_at', { ascending: false })
  throwQueryError(error)
  return data ?? []
}

export async function reviewCoach(coachId, decision) {
  const client = await getSupabaseClient()
  const { error } = await client.rpc('admin_review_coach', {
    target_coach_id: coachId,
    decision,
  })
  throwQueryError(error)
}

export async function setCoachActive(coachId, active) {
  const client = await getSupabaseClient()
  const { error } = await client.rpc('admin_set_coach_active', {
    target_coach_id: coachId,
    active,
  })
  throwQueryError(error)
}

export async function deleteCoach(coachId) {
  const client = await getSupabaseClient()
  const { error } = await client.rpc('admin_delete_coach', {
    target_coach_id: coachId,
  })
  throwQueryError(error)
}

export async function setAdminUserRole(userId, role) {
  const client = await getSupabaseClient()
  const { error } = await client.rpc('admin_set_user_role', {
    target_user_id: userId,
    desired_role: role,
  })
  throwQueryError(error)
}
