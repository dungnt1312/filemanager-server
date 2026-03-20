import { useState } from 'react'
import { useAuth } from '@/hooks/use-auth'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/Card'
import { FolderOpen } from 'lucide-react'

export default function LoginPage() {
  const { login, register } = useAuth()
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (isRegister) {
        await register(email, password, name || undefined)
      } else {
        await login(email, password)
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto w-12 h-12 rounded-xl bg-accent flex items-center justify-center mb-3">
            <FolderOpen size={24} className="text-white" />
          </div>
          <CardTitle className="text-xl">Storage Manager</CardTitle>
          <CardDescription>{isRegister ? 'Create your account' : 'Sign in to continue'}</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="text-sm text-error bg-error/10 border border-error/30 rounded-lg px-3 py-2 mb-4 animate-slide-down">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            {isRegister && (
              <Input
                label="Name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoComplete="name"
              />
            )}
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
            <Button type="submit" className="w-full" loading={loading}>
              {isRegister ? 'Create Account' : 'Sign In'}
            </Button>
          </form>
          <button
            type="button"
            className="w-full mt-4 text-sm text-accent hover:underline"
            onClick={() => { setIsRegister(!isRegister); setError('') }}
          >
            {isRegister ? 'Already have an account? Sign in' : "Don't have an account? Register"}
          </button>
        </CardContent>
      </Card>
    </div>
  )
}
