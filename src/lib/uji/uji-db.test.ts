import { describe, expect, it } from 'vitest'
import { dalamTransaksiUji } from './uji-db'
import type { TransactionRunner } from './uji-db'

function runnerPalsu(catatan: { commit: number; rollback: number }) {
  return (async (cb: (tx: unknown) => Promise<unknown>) => {
    try {
      await cb({})
    } catch (err) {
      catatan.rollback += 1
      throw err
    }
    catatan.commit += 1
    return undefined
  }) as unknown as TransactionRunner
}

describe('dalamTransaksiUji', () => {
  it('selalu membatalkan transaksi meski callback berhasil dan mengembalikan hasilnya', async () => {
    const catatan = { commit: 0, rollback: 0 }
    const hasil = await dalamTransaksiUji(
      async () => 'selesai',
      runnerPalsu(catatan),
    )
    expect(hasil).toBe('selesai')
    expect(catatan).toEqual({ commit: 0, rollback: 1 })
  })

  it('membatalkan transaksi dan meneruskan error maupun lemparan non-Error', async () => {
    const catatan = { commit: 0, rollback: 0 }
    await expect(
      dalamTransaksiUji(async () => {
        throw new Error('AssertionError: gagal')
      }, runnerPalsu(catatan)),
    ).rejects.toThrow('gagal')

    await expect(
      dalamTransaksiUji(async () => {
        throw 'bukan Error'
      }, runnerPalsu(catatan)),
    ).rejects.toBe('bukan Error')

    expect(catatan).toEqual({ commit: 0, rollback: 2 })
  })

  it('melempar error bila runner selesai tanpa menjalankan callback', async () => {
    // Mencegah uji terlihat lulus diam-diam jika transaksi tidak mengeksekusi callback.
    const tanpaCallback = (async () =>
      undefined) as unknown as TransactionRunner
    await expect(
      dalamTransaksiUji(async () => 1, tanpaCallback),
    ).rejects.toThrow(/tanpa menjalankan callback/)
  })
})
