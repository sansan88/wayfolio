import type { Session } from '@supabase/supabase-js'
import { expect, it, vi } from 'vitest'

import { CurrentPasswordNeeded, setPassword, signedInWithPassword } from './auth'
import { supabase } from './supabase'

const session = (...methods: string[]) =>
  ({ access_token: `x.${btoa(JSON.stringify({ amr: methods.map((method) => ({ method })) })).replace(/=+$/, '')}.y` }) as Session

it('erkennt eine Anmeldung mit Passwort (BR-082)', () => {
  expect(signedInWithPassword(session('password'))).toBe(true)
  expect(signedInWithPassword(session('otp'))).toBe(false)
  expect(signedInWithPassword(session())).toBe(false)
  expect(signedInWithPassword({ access_token: 'kaputt' } as Session)).toBe(false)
  expect(signedInWithPassword(null)).toBe(false)
})

const answer = (code: string) =>
  vi.spyOn(supabase.auth, 'updateUser').mockResolvedValue({
    data: { user: null },
    error: { code, message: 'Current password required when setting new password.' },
  } as never)

it('meldet ein fehlendes und ein falsches bisheriges Passwort verschieden (FR-128)', async () => {
  answer('current_password_required')
  await expect(setPassword('neues-passwort')).rejects.toBeInstanceOf(CurrentPasswordNeeded)
  answer('current_password_invalid')
  await expect(setPassword('neues-passwort', 'falsch')).rejects.toThrow('Das bisherige Passwort stimmt nicht.')
})
