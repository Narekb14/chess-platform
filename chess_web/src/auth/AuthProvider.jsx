import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from './authContext'
import { getSupabaseClient } from '../lib/supabase'

const profileFields = 'id, full_name, role, avatar_url'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [configurationError, setConfigurationError] = useState('')
  const [profileState, setProfileState] = useState({ userId: null, version: -1, profile: null, error: '', applicationError: '' })
  const [profileVersion, setProfileVersion] = useState(0)
  const profileRequests = useRef(new Map())

  const refreshProfile = useCallback(() => {
    setProfileVersion((version) => version + 1)
  }, [])

  useEffect(() => {
    let active = true
    let authSubscription

    async function initializeAuth() {
      try {
        const supabase = await getSupabaseClient()
        if (!active) return

        const { data: subscriptionData } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          if (active) setSession(nextSession)
        })
        authSubscription = subscriptionData.subscription

        const { data, error } = await supabase.auth.getSession()
        if (error) throw error
        if (active) setSession(data.session ?? null)
      } catch (error) {
        if (active) setConfigurationError(error.message || 'Supabase-ի հետ կապ հաստատել չհաջողվեց։')
      } finally {
        if (active) setLoading(false)
      }
    }

    initializeAuth()

    return () => {
      active = false
      authSubscription?.unsubscribe()
    }
  }, [])

  const user = session?.user ?? null
  const userId = user?.id ?? null
  const coachApplicationRequested = user?.user_metadata?.coach_application_requested === true
  const profileLoading = Boolean(userId && (
    profileState.userId !== userId || profileState.version !== profileVersion
  ))
  const profile = profileState.userId === userId ? profileState.profile : null
  const profileError = profileState.userId === userId ? profileState.error : ''
  const coachApplicationError = profileState.userId === userId ? profileState.applicationError : ''
  const coachApplicationLoading = profileLoading && coachApplicationRequested

  useEffect(() => {
    if (!userId) return undefined

    let active = true
    const requestKey = `${userId}:${profileVersion}`
    let request = profileRequests.current.get(requestKey)

    if (!request) {
      request = getSupabaseClient().then(async (supabase) => {
        const { data: initialProfile, error } = await supabase
          .from('profiles')
          .select(profileFields)
          .eq('id', userId)
          .maybeSingle()

        if (error) throw error
        if (!initialProfile) throw new Error('Օգտահաշվի տվյալները հասանելի չեն։')

        let currentProfile = initialProfile
        let applicationError = ''
        if (coachApplicationRequested && currentProfile.role === 'student') {
          const { error: submissionError } = await supabase.rpc('submit_coach_application')
          if (submissionError) {
            applicationError = 'Մարզչական հայտը ստեղծել չհաջողվեց։ Կարող ես կրկին փորձել։'
          } else {
            const { data: updatedProfile, error: refreshError } = await supabase
              .from('profiles')
              .select(profileFields)
              .eq('id', userId)
              .maybeSingle()
            if (refreshError) throw refreshError
            if (!updatedProfile) throw new Error('Օգտահաշվի տվյալները հասանելի չեն։')
            currentProfile = updatedProfile
          }
        }

        return { profile: currentProfile, error: '', applicationError }
      })

      profileRequests.current.set(requestKey, request)
      request.then(
        () => profileRequests.current.delete(requestKey),
        () => profileRequests.current.delete(requestKey),
      )
    }

    request.then((result) => {
      if (active) setProfileState({ userId, version: profileVersion, ...result })
    }).catch(() => {
      if (active) {
        setProfileState({
          userId,
          version: profileVersion,
          profile: null,
          error: 'Օգտահաշվի տվյալները բեռնել չհաջողվեց։ Ստուգիր կապը և փորձիր կրկին։',
          applicationError: '',
        })
      }
    })

    return () => {
      active = false
    }
  }, [userId, coachApplicationRequested, profileVersion])

  const retryCoachApplication = useCallback(() => {
    refreshProfile()
  }, [refreshProfile])

  const value = useMemo(() => ({
    session,
    user,
    profile,
    role: profile?.role ?? null,
    loading,
    profileLoading,
    coachApplicationLoading,
    coachApplicationError,
    configurationError,
    profileError,
    refreshProfile,
    retryCoachApplication,
    signUp: async ({ email, password, fullName, registrationType }) => (
      await getSupabaseClient()
    ).auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          coach_application_requested: registrationType === 'coach',
        },
      },
    }),
    signIn: async ({ email, password }) => (
      await getSupabaseClient()
    ).auth.signInWithPassword({ email, password }),
    signOut: async () => (await getSupabaseClient()).auth.signOut(),
    resendConfirmation: async (email) => (await getSupabaseClient()).auth.resend({ type: 'signup', email }),
    resetPassword: async (email, redirectTo) => (
      await getSupabaseClient()
    ).auth.resetPasswordForEmail(email, { redirectTo }),
    updatePassword: async (password) => (await getSupabaseClient()).auth.updateUser({ password }),
  }), [
    session,
    user,
    profile,
    loading,
    profileLoading,
    coachApplicationLoading,
    coachApplicationError,
    configurationError,
    profileError,
    refreshProfile,
    retryCoachApplication,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
