import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  keStaff,
  setPenggunaAktif,
  simpanPengguna,
  wilayahUntukPengguna,
} from './user-registry.server'

const dbMock = vi.hoisted(() => ({
  select: vi.fn(),
  update: vi.fn(),
  insert: vi.fn(),
}))

const sessionMock = vi.hoisted(() => ({
  revokeUserSessions: vi.fn(),
}))

vi.mock('@/lib/server/db.server', () => ({ db: dbMock }))
vi.mock('@/lib/auth/session.server', () => sessionMock)

describe('keStaff', () => {
  it('tidak membocorkan email maupun nomor HP ke proyeksi rekap non-admin', () => {
    const staff = keStaff({
      id: 'u-1',
      nama: 'Siti Aminah',
      email: 'siti@puskesmas.id',
      hasPassword: true,
      isAdmin: true,
      phone: '08123456789',
      aktif: true,
      fasKesId: 1,
      fasKes: 'Melati 1',
      kel: 'Trajeng',
      kecamatan: 'PANGGUNGREJO',
    })

    expect(staff).toEqual({
      nama: 'Siti Aminah',
      kel: 'Trajeng',
      posy: 'Melati 1',
      on: true,
    })
  })
})

describe('wilayah akun kader', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mengambil wilayah dari fasilitas yang ditetapkan ke akun', async () => {
    const limit = vi
      .fn()
      .mockResolvedValue([{ kelurahan: 'Ngemplak', kecamatan: 'Panggungrejo' }])
    const where = vi.fn(() => ({ limit }))
    const innerJoinWilayah = vi.fn(() => ({ where }))
    const innerJoinFaskes = vi.fn(() => ({ innerJoin: innerJoinWilayah }))
    dbMock.select.mockReturnValue({
      from: () => ({ innerJoin: innerJoinFaskes }),
    })

    await expect(wilayahUntukPengguna('kader-1')).resolves.toEqual({
      kelurahan: 'Ngemplak',
      kecamatan: 'Panggungrejo',
    })
  })

  it('menolak akun kader yang belum diberi wilayah kerja', async () => {
    const limit = vi.fn().mockResolvedValue([])
    const innerJoinWilayah = vi.fn(() => ({ where: () => ({ limit }) }))
    const innerJoinFaskes = vi.fn(() => ({ innerJoin: innerJoinWilayah }))
    dbMock.select.mockReturnValue({
      from: () => ({ innerJoin: innerJoinFaskes }),
    })

    await expect(wilayahUntukPengguna('kader-1')).rejects.toThrow(
      'Akun kader belum memiliki wilayah kerja.',
    )
  })
})

describe('perlindungan nonaktifkan akun sendiri', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('menolak nonaktifkan akun sendiri lewat setPenggunaAktif', async () => {
    await expect(setPenggunaAktif('admin-1', false, 'admin-1')).rejects.toThrow(
      /sedang Anda pakai/,
    )
    expect(dbMock.update).not.toHaveBeenCalled()
  })

  it('menolak nonaktifkan akun sendiri lewat simpanPengguna (on: false)', async () => {
    dbMock.select.mockReturnValueOnce({
      from: () => ({
        where: () => ({
          limit: vi.fn().mockResolvedValue([
            {
              id: 'admin-1',
              email: 'admin@puskesmas.id',
              isAdmin: true,
              passwordHash: 'scrypt$32768$8$1$aa$bb',
            },
          ]),
        }),
      }),
    })

    await expect(
      simpanPengguna(
        'admin-1',
        {
          nama: 'Admin Satu',
          email: 'admin@puskesmas.id',
          fasKesId: null,
          on: false,
        },
        { actorId: 'admin-1' },
      ),
    ).rejects.toThrow(/sedang Anda pakai/)
    expect(dbMock.update).not.toHaveBeenCalled()
  })
})
