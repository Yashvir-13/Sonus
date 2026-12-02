---
name: sonus-prod-deploy-auth
description: >-
  Runbook for debugging Clerk production JWT verification failures (JWK_KID_MISMATCH),
  Azure Container Apps secret/revision updates, Vercel baked Vite keys, and Clerk
  Production Google SSO setup. Use when live auth fails or social SSO needs configuration.
---

# Sonus Production Auth & Deployment Runbook

Use this checklist when live authentication (`https://sonus.yashvirafterhours.me/api/me`) fails or when configuring Clerk Production SSO.

## 1. Diagnosing `401 JWK_KID_MISMATCH`

1. **Verify the baked frontend Publishable Key (`pk_live_...`):**
   - Remember Vite bakes `VITE_CLERK_PUBLISHABLE_KEY` at build time; changing Vercel env vars requires a **Redeploy**.
   - Confirm the live JS bundle contains the expected `pk_live_...` and inspect `https://clerk.<domain>/.well-known/jwks.json` to see the active `kid`.
2. **Distinguish stale browser `__session*` cookies from backend key mismatch:**
   - Opening `/api/me` directly in the browser address bar sends **cookies** instead of `Authorization: Bearer <token>`.
   - `clerk-backend-api`'s `_get_session_token` iterates cookies and picks the **first** cookie starting with `__session`. An old Development (`pk_test_...`) `__session` cookie left in the same browser profile triggers `JWK_KID_MISMATCH` even when production is healthy.
   - Compare direct navigation against an **Incognito/fresh browser**, or inspect SPA XHR `/api/me` requests (which send `Authorization: Bearer ...`). Unauthenticated `GET /api/me` without cookies should return `AuthErrorReason.SESSION_TOKEN_MISSING`.
3. **Check Azure Container Apps (`sonus-api`, `rg-sonus-product`) secret wiring & revisions:**
   - Remember `.github/workflows/deploy-azure.yml` pushes to `master` and updates the container image only — it does **not** rotate `CLERK_SECRET_KEY`.
   - In Clerk Dashboard (**Production** instance -> **Configure -> Developers -> API Keys**), masked keys (`sk_live_...`) cannot be viewed again; create a new secret key via **+ Add new key** (keep the old key until verified) and/or copy **JWKS Public Key** (`CLERK_JWT_KEY`).
   - In Azure Portal (**Containers -> Environment variables**), verify `CLERK_SECRET_KEY` references the updated secret (not a stale *Manual entry*), save to create a **new Revision**, and confirm in **Revision management** that the newest revision is **Active** with **100% traffic**.

## 2. Enabling Google SSO in Clerk Production

- Clerk Production does not support shared Google dev credentials (triggers `Error 400: invalid_request`).
1. In **Clerk Dashboard (Production)** -> **Configure -> User & authentication -> SSO connections -> Add connection -> Google**: enable **Use custom credentials** and copy the exact **Authorized Redirect URI** (`https://clerk.yashvirafterhours.me/v1/oauth_callback`).
2. In **Google Cloud Console -> OAuth consent screen & Clients (Web application)**:
   - Add `yashvirafterhours.me` under **Authorized domains** (and add test users if consent status is still *Testing*).
   - Add `https://sonus.yashvirafterhours.me` and `https://clerk.yashvirafterhours.me` to **Authorized JavaScript origins**, and paste Clerk's callback URI under **Authorized redirect URIs**.
3. Save the **Client ID** and **Client Secret** back into Clerk's Google SSO panel, and verify **Username** is not marked Required in Clerk **Email, phone, username** settings so first-time Google logins complete without stalling.
