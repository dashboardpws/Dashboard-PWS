import type { db } from '@/lib/server/db.server'

type Db = typeof db
type DbTx = Parameters<Parameters<Db['transaction']>[0]>[0]

class SelesaiTransaksiUji extends Error {
  constructor() {
    super('transaksi uji selesai, harus dibatalkan')
    this.name = 'SelesaiTransaksiUji'
  }
}

export type TransactionRunner = Db['transaction']

const BELUM_ADA = Symbol('belum-ada')

// Jangan panggil fungsi yang membuka db.transaction sendiri (mis. buildFormVersion/terbitkanVersiForm/buatFormBaru) di dalam fn: koneksi pool terpisah bisa deadlock atau commit diam-diam.
export async function dalamTransaksiUji<T>(
  fn: (tx: DbTx) => Promise<T>,
  transaction?: TransactionRunner,
): Promise<T> {
  // Impor lazy agar unit test dengan runner suntikan tidak memicu cek DATABASE_URL di db.server.
  const runner =
    transaction ?? (await import('@/lib/server/db.server')).db.transaction
  let hasil: T | typeof BELUM_ADA = BELUM_ADA

  try {
    await runner(async (tx) => {
      hasil = await fn(tx)
      throw new SelesaiTransaksiUji()
    })
  } catch (err) {
    if (!(err instanceof SelesaiTransaksiUji)) throw err
  }

  if (hasil === BELUM_ADA) {
    throw new Error(
      'dalamTransaksiUji: transaksi selesai tanpa menjalankan callback.',
    )
  }
  return hasil
}
