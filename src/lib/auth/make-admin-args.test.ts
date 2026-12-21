import { describe, expect, it } from 'vitest'
import { parseMakeAdminArgs } from './make-admin-args'

describe('parseMakeAdminArgs', () => {
  it('menerima promosi akun biasa dengan email ternormalisasi', () => {
    expect(parseMakeAdminArgs(['  Admin@Puskesmas.ID '])).toEqual({
      help: false,
      email: 'admin@puskesmas.id',
      create: false,
      revoke: false,
      activate: false,
      nama: null,
      password: null,
      fasKesId: null,
    })
  })

  it('menerima --create beserta --nama, --faskes, dan --password', () => {
    expect(
      parseMakeAdminArgs([
        'admin@puskesmas.id',
        '--create',
        '--nama',
        'Admin Puskesmas',
        '--faskes=2',
        '--password=rahasia-panjang',
      ]),
    ).toMatchObject({
      email: 'admin@puskesmas.id',
      create: true,
      nama: 'Admin Puskesmas',
      fasKesId: 2,
      password: 'rahasia-panjang',
    })
  })

  it('menolak kombinasi flag yang tidak kompatibel atau input tidak valid', () => {
    expect(() => parseMakeAdminArgs([])).toThrow(/Email wajib/)
    expect(() => parseMakeAdminArgs(['bukan-email'])).toThrow(/tidak valid/)
    expect(() =>
      parseMakeAdminArgs(['a@b.co', '--create', '--revoke']),
    ).toThrow(/tidak bisa digabung/)
    expect(() =>
      parseMakeAdminArgs(['a@b.co', '--revoke', '--password', '12345678']),
    ).toThrow(/tidak bisa digabung/)
    expect(() => parseMakeAdminArgs(['a@b.co', '--nama', 'Nama Baru'])).toThrow(
      /hanya berlaku bersama --create/,
    )
    expect(() =>
      parseMakeAdminArgs(['a@b.co', '--create', '--faskes', '0']),
    ).toThrow(/bilangan bulat positif/)
    expect(() => parseMakeAdminArgs(['a@b.co', '--unknown'])).toThrow(
      /tidak dikenal/,
    )
  })

  it('mengembalikan help=true tanpa mewajibkan email', () => {
    expect(parseMakeAdminArgs(['--help']).help).toBe(true)
    expect(parseMakeAdminArgs(['-h']).help).toBe(true)
  })
})
