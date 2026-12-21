import { afterEach, describe, expect, it, vi } from 'vitest'
import { pastikanDatabaseUji } from './validasi-database-uji'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('pastikanDatabaseUji', () => {
  it('melempar error saat DATABASE_URL kosong atau tidak bisa diparse', () => {
    vi.stubEnv('DATABASE_URL', '')
    expect(() => pastikanDatabaseUji()).toThrow('DATABASE_URL belum diisi.')

    vi.stubEnv('DATABASE_URL', 'bukan-url-tetapi-ada-katanya-uji')
    expect(() => pastikanDatabaseUji()).toThrow(/tidak valid/)
  })

  it('menolak database produksi pada host remote', () => {
    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://user:pass@db.production.internal:5432/dashboard_pws',
    )
    expect(() => pastikanDatabaseUji()).toThrow(/bukan database uji/)
  })

  it.each([
    'postgresql://uji:secret@db.production.internal/dashboard_pws',
    'postgresql://user:test@db.production.internal/dashboard_pws',
    'postgresql://user:pass@db.dev.production.internal/dashboard_pws',
    'postgresql://user:pass@db.production.internal/dashboard_pws?schema=staging',
    'postgresql://user:pass@db.production.internal/prod_localhost',
    'postgresql://user:pass@db.production.internal/prod_127.0.0.1',
  ])('menolak penanda uji di luar nama database: %s', (url) => {
    vi.stubEnv('DATABASE_URL', url)
    expect(() => pastikanDatabaseUji()).toThrow(/bukan database uji/)
  })

  it('menerima nama database uji di remote dan nama biasa di host lokal', () => {
    vi.spyOn(console, 'log').mockImplementation(() => {})

    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://user:pass@db.internal/DASHBOARD_UJI',
    )
    expect(pastikanDatabaseUji()).toBe('DASHBOARD_UJI')

    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://user:pass@LOCALHOST:5432/dashboard_pws',
    )
    expect(pastikanDatabaseUji()).toBe('dashboard_pws')

    vi.stubEnv(
      'DATABASE_URL',
      'postgresql://user:pass@127.0.0.1:5432/dashboard_pws',
    )
    expect(pastikanDatabaseUji()).toBe('dashboard_pws')
  })
})
