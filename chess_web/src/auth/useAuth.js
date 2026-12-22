import { useContext } from 'react'
import { AuthContext } from './authContext'

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth-ը պետք է օգտագործվի AuthProvider-ի ներսում։')
  return context
}
