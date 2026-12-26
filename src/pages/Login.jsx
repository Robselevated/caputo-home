import { useState } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { Logo } from '../components/Logo'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { BUILD_ID } from '../lib/buildId'

export default function Login() {
  const { user, signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error } = await signIn(email, password)
    if (error) setError(error.message)
    setSubmitting(false)
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col bg-ground px-6 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)] pt-[max(env(safe-area-inset-top,0px),1rem)]">
      <div className="mt-[9vh]"><Logo size={112} /></div>
      <h1 className="mt-7 font-heading text-[38px] font-extrabold leading-[1.02] tracking-[-0.035em] text-olive-dark">Caputo Home</h1>
      <p className="mb-[22px] mt-1.5 text-ink-2">Sign in to your household</p>

      <form onSubmit={handleSubmit} aria-label="Sign in" className="flex flex-col gap-3.5">
        <Field label="Email" htmlFor="login-email">
          <Input id="login-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Password" htmlFor="login-password">
          <Input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Field>
        {error && <p role="alert" className="rounded-row bg-danger-tile px-4 py-3 text-sm font-semibold text-danger-ink">{error}</p>}
        <Button type="submit" className="mt-1.5 w-full" disabled={submitting}>
          {submitting ? 'Signing in' : 'Sign in'}
        </Button>
      </form>
      <p className="mt-auto pt-8 text-center text-[13px] text-ink-2">v{BUILD_ID}</p>
    </div>
  )
}
