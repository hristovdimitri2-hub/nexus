'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Activity, Loader2 } from 'lucide-react'

export default function RegisterPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!name.trim()) {
      setError('Въведете име')
      return
    }

    if (password !== confirmPassword) {
      setError('Паролите не съвпадат')
      return
    }

    if (password.length < 6) {
      setError('Паролата трябва да е поне 6 символа')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })
      const data = await res.json()
      if (data.user) {
        router.push('/')
      } else {
        setError(data.error || 'Грешка при регистрация')
      }
    } catch {
      setError('Възникна грешка')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0b10] flex items-center justify-center p-4">
      <Card className="w-full max-w-sm bg-[#12141c] border-white/5">
        <CardContent className="p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 flex items-center justify-center mb-3">
              <Activity className="h-6 w-6 text-black" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">NEXUS</h1>
            <p className="text-[10px] text-white/40 tracking-widest uppercase">Discovery Engine</p>
            <p className="text-sm text-white/50 mt-4">Създаване на нов акаунт</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <Label className="text-xs text-white/50">Име</Label>
              <Input
                value={name}
                onChange={e => setName(e.target.value)}
                className="bg-white/5 border-white/10 text-white mt-1"
                placeholder="Вашето име"
                required
              />
            </div>
            <div>
              <Label className="text-xs text-white/50">Имейл</Label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="bg-white/5 border-white/10 text-white mt-1"
                placeholder="email@example.com"
                required
              />
            </div>
            <div>
              <Label className="text-xs text-white/50">Парола</Label>
              <Input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="bg-white/5 border-white/10 text-white mt-1"
                placeholder="Поне 6 символа"
                required
                minLength={6}
              />
            </div>
            <div>
              <Label className="text-xs text-white/50">Потвърди парола</Label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                className="bg-white/5 border-white/10 text-white mt-1"
                placeholder="Повторете паролата"
                required
                minLength={6}
              />
            </div>

            {error && (
              <p className="text-xs text-red-400 text-center">{error}</p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white gap-2"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {loading ? 'Регистрация...' : 'Регистрация'}
            </Button>
          </form>

          <p className="text-sm text-white/40 text-center mt-6">
            Вече имате акаунт?{' '}
            <Link href="/login" className="text-emerald-400 hover:text-emerald-300 transition-colors">
              Вход
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
