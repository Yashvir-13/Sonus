import React from 'react'
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

type ClerkListener = (resources: {
  client?: {
    signIn?: {
      firstFactorVerification?: {
        status?: string | null
        error?: { code?: string | null; message?: string | null } | null
      } | null
    } | null
  } | null
}) => void

const mockClerkState = vi.hoisted(() => {
  const listeners = new Set<ClerkListener>()
  return {
    listeners,
    signInProps: null as Record<string, unknown> | null,
    client: {
      signIn: {
        firstFactorVerification: null as {
          status?: string | null
          error?: { code?: string | null; message?: string | null } | null
        } | null,
      },
    },
    emit(nextVerification: {
      status?: string | null
      error?: { code?: string | null; message?: string | null } | null
    } | null) {
      this.client.signIn.firstFactorVerification = nextVerification
      for (const listener of listeners) {
        listener({ client: this.client })
      }
    },
  }
})

vi.mock('@clerk/react', () => ({
  ClerkLoaded: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  ClerkLoading: () => null,
  SignIn: (props: Record<string, unknown>) => {
    mockClerkState.signInProps = props
    return <div data-testid="mock-clerk-signin">Mock SignIn</div>
  },
  SignUp: () => <div data-testid="mock-clerk-signup">Mock SignUp</div>,
  useClerk: () => ({
    client: mockClerkState.client,
    addListener: (cb: ClerkListener) => {
      mockClerkState.listeners.add(cb)
      return () => {
        mockClerkState.listeners.delete(cb)
      }
    },
  }),
}))

import { SignInModal } from '../sign-in-modal'
import {
  hasPendingClerkAuthHash,
  isUnregisteredSignInVerification,
  PENDING_AUTH_MODAL_STORAGE_KEY,
} from '@/lib/auth/clerk-auth-helpers'

describe('SignInModal Google OAuth & Unregistered User Handling', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', 'pk_test_example_key')
    mockClerkState.listeners.clear()
    mockClerkState.signInProps = null
    mockClerkState.client.signIn.firstFactorVerification = null
    window.sessionStorage.clear()
    window.history.replaceState(null, '', '/foundations')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    cleanup()
  })

  it('detects Clerk OAuth / callback hashes and unregistered verification states', () => {
    expect(hasPendingClerkAuthHash('#/sso-callback?after_sign_in_url=/practice')).toBe(true)
    expect(hasPendingClerkAuthHash('#/factor-one')).toBe(true)
    expect(hasPendingClerkAuthHash('#/continue')).toBe(true)
    expect(hasPendingClerkAuthHash('')).toBe(false)
    expect(hasPendingClerkAuthHash('#section-1')).toBe(false)

    expect(isUnregisteredSignInVerification({ status: 'transferable' })).toBe(true)
    expect(
      isUnregisteredSignInVerification({
        status: 'failed',
        error: { code: 'external_account_not_found' },
      })
    ).toBe(true)
    expect(
      isUnregisteredSignInVerification({
        status: 'failed',
        error: { code: 'form_identifier_not_found' },
      })
    ).toBe(true)
    expect(isUnregisteredSignInVerification({ status: 'verified' })).toBe(false)
    expect(isUnregisteredSignInVerification(null)).toBe(false)
  })

  it('disables silent opaque transfers, keeps modal open, shows "This user doesn\'t exist", and switches to Create Account when unregistered Google sign-in returns', () => {
    const onClose = vi.fn()
    render(<SignInModal isOpen={true} onClose={onClose} isSignedIn={false} />)

    expect(screen.getByTestId('mock-clerk-signin')).toBeDefined()
    expect(mockClerkState.signInProps?.transferable).toBe(false)
    expect(window.sessionStorage.getItem(PENDING_AUTH_MODAL_STORAGE_KEY)).toBe('sign-in')

    // Simulate Clerk returning from Google OAuth with a transferable (unregistered user) verification
    act(() => {
      mockClerkState.emit({ status: 'transferable' })
    })

    expect(onClose).not.toHaveBeenCalled()
    const banner = screen.getByTestId('auth-user-not-found-banner')
    expect(banner.textContent).toMatch(/this user doesn't exist/i)
    expect(screen.getByTestId('mock-clerk-signup')).toBeDefined()
  })

  it('clears pending session flag when user explicitly closes the modal', () => {
    const onClose = vi.fn()
    render(<SignInModal isOpen={true} onClose={onClose} isSignedIn={false} />)
    expect(window.sessionStorage.getItem(PENDING_AUTH_MODAL_STORAGE_KEY)).toBe('sign-in')

    fireEvent.click(screen.getByRole('button', { name: /Close dialog/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(window.sessionStorage.getItem(PENDING_AUTH_MODAL_STORAGE_KEY)).toBeNull()
  })
})
