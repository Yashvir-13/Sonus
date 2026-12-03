import React, { useEffect, useState, useRef } from 'react'
import { ClerkLoaded, ClerkLoading, SignIn, SignUp, useClerk } from '@clerk/react'
import { X } from 'lucide-react'
import { useTheme } from '@/hooks/use-theme'
import {
  clearPendingClerkAuthState,
  hasPendingClerkAuthHash,
  isUnregisteredSignInVerification,
  PENDING_AUTH_MODAL_STORAGE_KEY,
  type SignInVerificationSnapshot,
} from '@/lib/auth/clerk-auth-helpers'

export type SignInModalProps = {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  returnUrl?: string
  initialMode?: 'sign-in' | 'sign-up'
  isSignedIn?: boolean
}

function ClerkAuthTransferMonitor({
  authMode,
  onUnregisteredUser,
}: {
  authMode: 'sign-in' | 'sign-up'
  onUnregisteredUser: () => void
}): null {
  const clerk = useClerk()
  const triggeredRef = useRef(false)

  useEffect(() => {
    if (authMode !== 'sign-in') {
      triggeredRef.current = false
      return
    }

    const inspectVerification = (verification: SignInVerificationSnapshot) => {
      if (!triggeredRef.current && isUnregisteredSignInVerification(verification)) {
        triggeredRef.current = true
        onUnregisteredUser()
      }
    }

    inspectVerification(clerk.client?.signIn?.firstFactorVerification)

    const unsubscribe = clerk.addListener((resources) => {
      inspectVerification(resources.client?.signIn?.firstFactorVerification)
    })

    return () => {
      unsubscribe()
    }
  }, [authMode, clerk, onUnregisteredUser])

  return null
}

export function SignInModal({
  isOpen,
  onClose,
  onSuccess,
  returnUrl = '/practice',
  initialMode = 'sign-in',
  isSignedIn = false,
}: SignInModalProps): React.JSX.Element | null {
  const { isDark } = useTheme()
  const [authMode, setAuthMode] = useState<'sign-in' | 'sign-up'>(initialMode)
  const [prevInitialMode, setPrevInitialMode] = useState(initialMode)
  const [authNotice, setAuthNotice] = useState<string | null>(null)
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const closingFromEffectRef = useRef(false)
  const pointerStartedOutsideRef = useRef(false)

  const handleExplicitClose = () => {
    clearPendingClerkAuthState()
    setAuthNotice(null)
    onClose()
  }

  useEffect(() => {
    if (isSignedIn && isOpen) {
      clearPendingClerkAuthState()
      setAuthNotice(null)
      if (onSuccess) onSuccess()
      onClose()
    }
  }, [isSignedIn, isOpen, onSuccess, onClose])

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return
    const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
    const hasClerkKey = Boolean(publishableKey && publishableKey !== '<YOUR_CLERK_PUBLISHABLE_KEY>')
    if (!hasClerkKey) return
    try {
      window.sessionStorage.setItem(PENDING_AUTH_MODAL_STORAGE_KEY, authMode)
    } catch {
      // Ignore storage failures
    }
  }, [isOpen, authMode])

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return
    const syncHashMode = () => {
      const h = window.location.hash.toLowerCase()
      if (h.startsWith('#/sign-up')) setAuthMode('sign-up')
      else if (h.startsWith('#/sign-in')) setAuthMode('sign-in')
    }
    syncHashMode()
    window.addEventListener('hashchange', syncHashMode)
    return () => window.removeEventListener('hashchange', syncHashMode)
  }, [isOpen])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen) {
      if (!dialog.open) {
        try {
          if (typeof dialog.showModal === 'function') {
            dialog.showModal()
          } else {
            dialog.setAttribute('open', '')
          }
        } catch {
          dialog.setAttribute('open', '')
        }
      }
    } else if (dialog.open) {
      closingFromEffectRef.current = true
      try {
        dialog.close?.()
      } finally {
        closingFromEffectRef.current = false
      }
    }

    return () => {
      if (dialog.open) {
        closingFromEffectRef.current = true
        try {
          dialog.close?.()
        } catch {
          // ignore teardown errors
        } finally {
          closingFromEffectRef.current = false
        }
      }
    }
  }, [isOpen])

  if (initialMode !== prevInitialMode) {
    setPrevInitialMode(initialMode)
    setAuthMode(initialMode)
  }

  if (!isOpen) return null

  const publishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY
  const hasClerkKey = Boolean(publishableKey && publishableKey !== '<YOUR_CLERK_PUBLISHABLE_KEY>')

  const handleDemoSuccess = () => {
    if (typeof window !== 'undefined' && returnUrl && returnUrl !== window.location.pathname) {
      window.history.pushState(null, '', returnUrl)
    }
    if (onSuccess) onSuccess()
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Sign in to Sonus"
      closedby="any"
      onClose={() => {
        if (!closingFromEffectRef.current) {
          handleExplicitClose()
        }
      }}
      onPointerDown={(e) => {
        const dialog = dialogRef.current
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
          pointerStartedOutsideRef.current = false
          return
        }
        const r = dialog.getBoundingClientRect()
        pointerStartedOutsideRef.current =
          e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
      }}
      onPointerUp={(e) => {
        const dialog = dialogRef.current
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
        if (!pointerStartedOutsideRef.current) return
        pointerStartedOutsideRef.current = false
        const r = dialog.getBoundingClientRect()
        const outside =
          e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
        if (outside) {
          handleExplicitClose()
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white dark:bg-[#111114] border border-zinc-200 dark:border-zinc-800 p-6 sm:p-8 shadow-2xl text-zinc-900 dark:text-zinc-100 max-h-[92vh] overflow-y-auto scrollbar-none backdrop:bg-black/75 backdrop:backdrop-blur-md"
    >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleExplicitClose}
          className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        {hasClerkKey ? (
          <div className="pt-1 flex flex-col items-center">
            {/* Sonus Branded Header */}
            <div className="w-full text-center mb-4">
              <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500 font-bold mb-1">
                <span>§</span>
                <span>SONUS</span>
              </div>
              <h2 className="font-brand text-xl font-bold text-zinc-900 dark:text-zinc-100">
                {authMode === 'sign-in' ? 'Sign in to Sonus' : 'Create your Sonus account'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Save practice takes, track mastery, and join piece leaderboards.
              </p>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex border-b border-zinc-200 dark:border-zinc-800 mb-5 w-full">
              <button
                type="button"
                onClick={() => {
                  setAuthNotice(null)
                  setAuthMode('sign-in')
                }}
                className={`flex-1 py-2.5 text-xs font-mono font-semibold text-center border-b-2 transition-colors cursor-pointer ${
                  authMode === 'sign-in'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-500'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('sign-up')}
                className={`flex-1 py-2.5 text-xs font-mono font-semibold text-center border-b-2 transition-colors cursor-pointer ${
                  authMode === 'sign-up'
                    ? 'border-amber-500 text-amber-600 dark:text-amber-500'
                    : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                Create Account
              </button>
            </div>

            {authNotice && (
              <div
                role="alert"
                data-testid="auth-user-not-found-banner"
                className="w-full mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs font-mono text-red-700 dark:text-red-300"
              >
                <strong className="font-bold block mb-0.5">Account not found</strong>
                <span>{authNotice}</span>
              </div>
            )}

            {(() => {
              const clerkAppearance = {
                variables: {
                  colorPrimary: '#f59e0b',
                  colorBackground: isDark ? '#111114' : '#ffffff',
                  colorInputBackground: isDark ? '#09090b' : '#ffffff',
                  colorInputText: isDark ? '#f4f4f5' : '#18181b',
                  colorText: isDark ? '#f4f4f5' : '#18181b',
                  colorTextSecondary: isDark ? '#a1a1aa' : '#52525b',
                  colorNeutral: isDark ? '#e4e4e7' : '#27272a',
                  borderRadius: '0.5rem',
                },
                elements: {
                  rootBox: 'w-full',
                  cardBox: 'w-full shadow-none border-0 bg-transparent',
                  card: 'w-full shadow-none border-0 bg-transparent p-0',
                  header: 'hidden',
                  headerTitle: 'hidden',
                  headerSubtitle: 'hidden',
                  footer: { display: 'none' },
                  footerAction: { display: 'none' },
                  footerActionText: { display: 'none' },
                  footerActionLink: { display: 'none' },
                  footerAction__signIn: { display: 'none' },
                  footerAction__signUp: { display: 'none' },
                },
              }

              return (
                <div className="w-full min-h-[210px]">
                  <ClerkLoading>
                    <div
                      aria-label="Loading sign in form"
                      className="space-y-4 animate-pulse py-2"
                    >
                      <div className="space-y-2">
                        <div className="h-3 w-24 rounded bg-zinc-200 dark:bg-zinc-800" />
                        <div className="h-10 w-full rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800" />
                      </div>
                      <div className="h-10 w-full rounded-lg bg-amber-500/30" />
                    </div>
                  </ClerkLoading>
                  <ClerkLoaded>
                    <ClerkAuthTransferMonitor
                      authMode={authMode}
                      onUnregisteredUser={() => {
                        setAuthNotice("This user doesn't exist. Create an account below to continue.")
                        setAuthMode('sign-up')
                        if (
                          typeof window !== 'undefined' &&
                          hasPendingClerkAuthHash(window.location.hash)
                        ) {
                          window.history.replaceState(
                            null,
                            '',
                            `${window.location.pathname}${window.location.search}`
                          )
                        }
                      }}
                    />
                    {authMode === 'sign-in' ? (
                      <SignIn
                        routing="hash"
                        transferable={false}
                        signUpUrl="#/sign-up"
                        fallbackRedirectUrl={returnUrl}
                        forceRedirectUrl={returnUrl}
                        appearance={clerkAppearance}
                      />
                    ) : (
                      <SignUp
                        routing="hash"
                        signInUrl="#/sign-in"
                        fallbackRedirectUrl={returnUrl}
                        forceRedirectUrl={returnUrl}
                        appearance={clerkAppearance}
                      />
                    )}
                  </ClerkLoaded>
                </div>
              )
            })()}
          </div>
        ) : (
          <div className="space-y-6">
            {/* Brand Header */}
            <div className="flex flex-col items-start gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded bg-amber-500/15 border border-amber-500/40 text-amber-500 font-mono font-bold text-sm">
                  §
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
                  SONUS WORKSTATION AUTH
                </span>
              </div>
              <h3 className="font-sans text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 pt-1">
                Sign in to Sonus
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 font-sans leading-relaxed">
                Launch the acoustic practice workstation, inspect measure-level timing and voicing errors, and run closed-loop habit drills.
              </p>
            </div>

            {/* Quick Demo Sign-In Action */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleDemoSuccess}
                className="w-full flex items-center justify-between rounded-lg bg-amber-500 text-zinc-950 py-3 px-4 text-xs font-mono font-bold uppercase tracking-wider hover:bg-amber-400 transition-all cursor-pointer"
              >
                <span>Continue to Workstation</span>
                <span>→</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#F8F8F6] dark:bg-[#09090B] py-2.5 px-4 text-xs font-mono text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer"
              >
                Explore Repertoire First
              </button>
            </div>

            {/* Config Notice for Live Clerk Key */}
            <div className="rounded-lg border border-zinc-200 dark:border-zinc-800/80 bg-[#F8F8F6] dark:bg-[#09090B] p-3 text-[11px] font-mono text-zinc-600 dark:text-zinc-500 text-left">
              <span className="font-bold text-amber-600 dark:text-amber-500 block mb-0.5">Local Session Mode</span>
              Set <code className="text-zinc-800 dark:text-zinc-300">VITE_CLERK_PUBLISHABLE_KEY</code> in <code className="text-zinc-800 dark:text-zinc-300">apps/web/.env</code> to sync longitudinal habit records with Clerk JWT identity.
            </div>
          </div>
        )}
    </dialog>
  )
}
