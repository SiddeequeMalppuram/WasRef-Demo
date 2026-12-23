//#region web/src/features/login/index.ts
/**
 * This file provides the main exports for the login feature, including components and API functions.
 * It serves as a central point for importing login-related functionality throughout the app.
 * Components:
 * - Login: The main login page component with username/password form.
 * - Users: A component for managing users (admin functionality).
 *
 * Login — authenticates the user, prefills the last credentials from localStorage (temp-login),
 * applies the optional "Paid Date (Optional)" Default IDP override (IDMain working dates like the
 * rail IDP select; — None — keeps the saved IDP), then navigates to the user's menu-group home
 * (fallback: /dashboard).
 *
 * Hierarchy:
 *   Page (centered on the app background)
 *     └─ Card — Sign In
 *         ├─ Header   → brand (Sparkles) + "Sign in to your account" + subtitle
 *         └─ Form
 *             ├─ Username  → AibLabel + Input
 *             ├─ Password  → AibLabel + Input + show/hide toggle
 *             ├─ Actions   → Sign In button (spinner while signing in)
 *             ├─ Paid Date → optional IDMain dropdown (— None — keeps the saved IDP)
 *             └─ Error     → inline error banner (validation / API failure)
 */
//#endregion

// -------------------------------------------------------------------------------
// -- Imports --------------------------------------------------------------------
// -------------------------------------------------------------------------------

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Sparkles } from 'lucide-react'
import { useAuthStore } from '../Auth.store'
import { getGroup } from '@/features/Sw/Sw.api'
import { getIDMain } from '@/features/Work/Work.api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { AibLabel } from '@/core/AibComponents/Aiblabel'
import { SESSION_EXPIRED_MESSAGE } from '@/core/lib/session'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

// -------------------------------------------------------------------------------
// -- Constants: temp-login persistence + reader ----------------------------------
// -------------------------------------------------------------------------------

/** localStorage key holding the last successful login (temp credentials). */
const TEMP_LOGIN_KEY = 'temp-login'

/** Read the temp saved credentials (username + password) from localStorage. */
const readTempLogin = (): { username: string; password: string } => {
  try {
    const raw = localStorage.getItem(TEMP_LOGIN_KEY)
    if (raw) return JSON.parse(raw) as { username: string; password: string }
  } catch {
    // Corrupted or unavailable storage - fall back to empty form
  }
  return { username: '', password: '' }
}

// -------------------------------------------------------------------------------
// -- Login ----------------------------------------------------------------------
// -------------------------------------------------------------------------------

export function Login() {
  const navigate = useNavigate()
  const { login, isLoading, updateUserField, sessionExpired } = useAuthStore()

  // -----------------------------------------------------------------------------
  // -- State: credentials, password visibility + error ---------------------------
  // -----------------------------------------------------------------------------

  // Form state - prefilled from the last successful login saved in localStorage
  const [username, setUsername] = useState(() => readTempLogin().username)
  const [password, setPassword] = useState(() => readTempLogin().password)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // -----------------------------------------------------------------------------
  // -- State: optional Default IDP (Paid Date) + IDMain dates --------------------
  // -----------------------------------------------------------------------------

  // Optional default IDP (Paid Date) override — 0 = — None — keeps the saved IDP
  const [defaultIdp, setDefaultIdp] = useState(0)
  // IDMain date list (YYYYMMDD) for the Default IDP dropdown, like the rail IDP select
  const [idMainDates, setIdMainDates] = useState<number[]>([])

  // -----------------------------------------------------------------------------
  // -- Effects: load the IDMain working dates for the Paid Date dropdown ---------
  // -----------------------------------------------------------------------------

  // Load the working-date list once on mount; offline just leaves — None —
  useEffect(() => {
    const loadIdMain = async () => {
      try {
        const res = await getIDMain()
        setIdMainDates(res.map((item) => Number(item.IDDate)))
      } catch {
        // API unavailable — the dropdown keeps only the — None — option
      }
    }
    void loadIdMain()
  }, [])

  // -----------------------------------------------------------------------------
  // -- Handlers: submit (validate → login → IDP override → navigate) -------------
  // -----------------------------------------------------------------------------

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    // Normalize the username: mobile keyboards/autocomplete often append a
    // trailing space that is invisible in the field, and the login endpoint
    // matches the username exactly. Password is left untouched.
    const normalizedUsername = username.trim()

    // Validate inputs - ensure both fields are filled
    if (!normalizedUsername || !password) {
      setError('Please enter both username and password')
      return
    }

    // Attempt login process - calls auth store's login function which interacts with backend API
    const result = await login(normalizedUsername, password)

    if (result.success) {
      // Save the successful credentials as temp so the form prefills next time
      try {
        localStorage.setItem(TEMP_LOGIN_KEY, JSON.stringify({ username: normalizedUsername, password }))
      } catch {
        // Storage unavailable (private mode) - prefill is best-effort only
      }

      // Apply the optional default IDP (Paid Date) override before navigating
      if (defaultIdp) {
        try {
          await updateUserField('idp', defaultIdp)
        } catch {
          // Non-fatal — forms keep using the IDP already saved on the user
        }
      }

      // Navigate to group's home page if set, otherwise fall back to dashboard
      const menuGroupId = result.user?.menuGroupId
      let targetPath = '/dashboard'
      if (menuGroupId) {
        try {
          const group = await getGroup(menuGroupId)
          if (group.href) {
            targetPath = group.href
          }
        } catch {
          // Fallback to dashboard if group lookup fails
        }
      }
      navigate(targetPath, { replace: true })
    } else {
      // Show error message returned from login attempt or a generic message if none provided
      setError(result.error || 'Login failed')
    }
  }

  return (
    /* Card for  Sign In page (centered on the app background) */
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      {/* ======================================================================== */}
      {/* Card — Sign In                                                          */}
      {/* ======================================================================== */}
      <Card className="w-full max-w-md shadow-lg">
        {/* ======================================================================== */}
        {/* Header — brand + title + subtitle                                       */}
        {/* ======================================================================== */}
        <CardHeader className="space-y-1">
          {/* Card for  Brand */}
          <div className="flex items-center gap-2 mb-2">
            {/* Card for  Brand logo */}
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center shadow-md">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="text-2xl font-bold text-foreground">Axiom</span>
          </div>
          <CardTitle className="text-2xl font-bold">Sign in to your account</CardTitle>
          <CardDescription>
            Enter your username and password to continue
          </CardDescription>
        </CardHeader>

        {/* ======================================================================== */}
        {/* Form — Username | Password | Actions | Paid Date | Error                */}
        {/* ======================================================================== */}
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Card for  Username field */}
            <div className="space-y-2">
              {/* AibLabel for  Username */}
              <AibLabel htmlFor="username">Username</AibLabel>
              {/* Input for  Username */}
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                disabled={isLoading}
              />
            </div>

            {/* Card for  Password field (show/hide toggle) */}
            <div className="space-y-2">
              {/* AibLabel for  Password */}
              <AibLabel htmlFor="password">Password</AibLabel>
              <div className="relative">
                {/* Input for  Password */}
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  disabled={isLoading}
                  className="pr-10"
                />
                {/* Button for Toggle Password Visibility */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground disabled:opacity-50"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {/* Icon for Toggle Password */}
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Button for Sign In */}
            <Button type="submit" className="w-full shadow-md" disabled={isLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>

            {/* Card for  Paid Date field (optional Default IDP) */}
            <div className="space-y-2">
              {/* AibLabel for  Default IDP */}
              <AibLabel htmlFor="defaultIdp">Paid Date (Optional)</AibLabel>
              {/* Select for  Default IDP (IDMain dates, DD/MM/YY; — None — keeps the saved IDP) */}
              <select
                id="defaultIdp"
                value={defaultIdp}
                onChange={(e) => setDefaultIdp(Number(e.target.value))}
                disabled={isLoading}
                className="h-10 w-full rounded-md border border-border bg-white px-3 py-1 text-lg shadow-sm"
              >
                <option value={0}>— None —</option>
                {idMainDates.map((idDate) => {
                  const s = String(idDate)
                  return (
                    <option key={idDate} value={idDate}>
                      {s.slice(6, 8)}/{s.slice(4, 6)}/{s.slice(2, 4)}
                    </option>
                  )
                })}
              </select>
            </div>

            {/* Card for Session expired notice (shown after a rejected token) */}
            {sessionExpired && !error && (
              <div className="text-sm text-amber-900 bg-amber-50 p-3 rounded-md">
                {SESSION_EXPIRED_MESSAGE}
              </div>
            )}

            {/* Card for Error message */}
            {error && (
              <div className="text-sm text-destructive bg-destructive-bg p-3 rounded-md">
                {error}
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
