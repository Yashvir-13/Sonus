export const PENDING_AUTH_MODAL_STORAGE_KEY = 'sonus_pending_auth_modal'

const CLERK_AUTH_HASH_PATTERN =
  /^#\/(sso-callback|factor-one|factor-two|continue|verify|reset-password|sign-in|sign-up)(?:[/?#]|$)/i

const UNREGISTERED_ERROR_CODES = new Set([
  'external_account_not_found',
  'form_identifier_not_found',
  'identifier_not_found',
])

export type SignInVerificationSnapshot = {
  status?: string | null
  error?: {
    code?: string | null
    message?: string | null
  } | null
} | null | undefined

/**
 * Returns true when window.location.hash holds an active Clerk hash route (such as #/sso-callback).
 */
export function hasPendingClerkAuthHash(hash: string): boolean {
  return CLERK_AUTH_HASH_PATTERN.test(hash.trim())
}

/**
 * Returns true when Clerk verified an OAuth/identifier attempt but no user account exists yet.
 */
export function isUnregisteredSignInVerification(
  verification: SignInVerificationSnapshot
): boolean {
  if (!verification) return false
  if (verification.status === 'transferable') return true
  const code = verification.error?.code ?? ''
  return UNREGISTERED_ERROR_CODES.has(code)
}

/**
 * Clears pending auth modal state and strips leftover Clerk callback hash fragments.
 */
export function clearPendingClerkAuthState(): void {
  if (typeof window === 'undefined') return
  try {
    window.sessionStorage.removeItem(PENDING_AUTH_MODAL_STORAGE_KEY)
  } catch {
    // Ignore restricted storage environments
  }
  if (hasPendingClerkAuthHash(window.location.hash)) {
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
  }
}
