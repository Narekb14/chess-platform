let clientPromise

export async function getSupabaseClient() {
  if (clientPromise) return clientPromise

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
  const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase-ի կարգավորումները բացակայում են։ Լրացրու VITE_SUPABASE_URL և VITE_SUPABASE_PUBLISHABLE_KEY փոփոխականները .env.local ֆայլում։')
  }

  let url
  try {
    url = new URL(supabaseUrl)
  } catch {
    throw new Error('VITE_SUPABASE_URL-ը վավեր URL չէ։ Ստուգիր .env.local ֆայլի կարգավորումը։')
  }

  if (url.protocol !== 'https:' || !url.hostname.endsWith('.supabase.co')) {
    throw new Error('VITE_SUPABASE_URL-ը պետք է լինի HTTPS Supabase նախագծի հասցե։')
  }

  clientPromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  })).catch((error) => {
    clientPromise = null
    throw error
  })

  return clientPromise
}
